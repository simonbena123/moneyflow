import webpush from 'web-push';
import {createClient} from '@supabase/supabase-js';
const supabaseUrl='https://aczalekjbylvqfnknhdb.supabase.co';
function localParts(timezone){
 const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',weekday:'short'});
 const parts=Object.fromEntries(fmt.formatToParts(new Date()).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
 return {month:parts.year+'-'+parts.month,day:Number(parts.day),weekday:parts.weekday,date:parts.year+'-'+parts.month+'-'+parts.day};
}
function notices(data,flags,now){
 const result=[],transactions=Array.isArray(data.transactions)?data.transactions:[];
 const expenses=transactions.filter(t=>t.type==='expense'&&typeof t.date==='string'&&t.date.startsWith(now.month));
 const spent={};
 for(const tx of expenses){const category=String(tx.category||'');spent[category]=(spent[category]||0)+(Number(tx.amount)||0)}
 if(flags.budget_enabled&&data.budgets&&typeof data.budgets==='object'){
  for(const [category,value] of Object.entries(data.budgets)){
   const limit=Number(value);if(!Number.isFinite(limit)||limit<=0)continue;
   const ratio=(spent[category]||0)/limit;
   const threshold=ratio>=1?100:ratio>=.8?80:0;
   if(threshold)result.push({type:'budget',key:'budget:'+now.month+':'+category+':'+threshold,body:threshold===100?'A monthly budget has been reached or exceeded.':'A monthly budget has reached 80%. Open MoneyFlow to review.'});
  }
 }
 if(flags.bills_enabled&&Array.isArray(data.bills)){
  const today=new Date(now.date+'T12:00:00Z');
  for(const bill of data.bills){
   const due=Number(bill.day);if(!Number.isInteger(due)||due<1||due>28)continue;
   const daysUntil=due-now.day;
   if(daysUntil===2||daysUntil===0){
    const label=daysUntil===0?'due today':'due in two days';
    result.push({type:'bills',key:'bill:'+now.month+':'+String(bill.id??bill.name)+':'+daysUntil,body:'A recurring bill is '+label+'. Check MoneyFlow for details.'});
   }
  }
 }
 if(flags.weekly_enabled&&now.weekday==='Mon'){
  const lastWeek=new Date(now.date+'T12:00:00Z');lastWeek.setUTCDate(lastWeek.getUTCDate()-7);
  const from=lastWeek.toISOString().slice(0,10);
  const recent=transactions.filter(t=>t.date>=from&&t.date<now.date);
  const income=recent.filter(t=>t.type==='income').reduce((sum,t)=>sum+(Number(t.amount)||0),0);
  const expense=recent.filter(t=>t.type==='expense').reduce((sum,t)=>sum+(Number(t.amount)||0),0);
  result.push({type:'weekly',key:'weekly:'+now.date,body:'Your weekly MoneyFlow summary is ready. '+recent.length+' transactions recorded last week.'});
 }
 return result;
}
export default async function handler(req,res){
 if(req.method!=='GET')return res.status(405).end();
 res.setHeader('Cache-Control','no-store');
 if(!process.env.CRON_SECRET||req.headers.authorization!=='Bearer '+process.env.CRON_SECRET)return res.status(401).json({error:'Unauthorized'});
 if(!process.env.SUPABASE_SERVICE_ROLE_KEY)return res.status(503).json({error:'Missing server-side Supabase credential'});
 if(!process.env.VAPID_PUBLIC_KEY||!process.env.VAPID_PRIVATE_KEY)return res.status(503).json({error:'Missing push configuration'});
 const db=createClient(supabaseUrl,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
 webpush.setVapidDetails(process.env.VAPID_SUBJECT||'https://get-moneyflow.vercel.app',process.env.VAPID_PUBLIC_KEY,process.env.VAPID_PRIVATE_KEY);
 let sent=0,failed=0,checked=0;
 for(let offset=0;;offset+=200){
  const {data:subs,error}=await db.from('push_subscriptions').select('id,user_id,endpoint,p256dh,auth_secret,budget_enabled,bills_enabled,weekly_enabled,timezone').range(offset,offset+199).order('id');
  if(error)return res.status(500).json({error:'Subscription query failed'});
  if(!subs?.length)break;
  const userIds=[...new Set(subs.map(s=>s.user_id))];
  const {data:states,error:stateError}=await db.from('app_state').select('user_id,data').in('user_id',userIds);
  if(stateError)return res.status(500).json({error:'Finance state query failed'});
  const byUser=new Map((states||[]).map(s=>[s.user_id,s.data]));
  for(const sub of subs){
   checked++;
   const data=byUser.get(sub.user_id);if(!data)continue;
   let now;try{now=localParts(sub.timezone||'UTC')}catch{now=localParts('UTC')}
   for(const item of notices(data,sub,now)){
    const {data:previous,error:previousError}=await db.from('notification_deliveries').select('id').eq('subscription_id',sub.id).eq('event_key',item.key).maybeSingle();
    if(previousError){failed++;continue}
    if(previous)continue;
    try{
     await webpush.sendNotification({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth_secret}},JSON.stringify({type:item.type,body:item.body}),{TTL:86400});
     const {error:insertError}=await db.from('notification_deliveries').insert({subscription_id:sub.id,event_key:item.key});
     if(insertError)failed++;else sent++;
    }catch(e){
     failed++;
     if(e.statusCode===404||e.statusCode===410)await db.from('push_subscriptions').delete().eq('id',sub.id);
    }
   }
  }
  if(subs.length<200)break;
 }
 return res.status(200).json({checked,sent,failed});
}
