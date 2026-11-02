import webpush from 'web-push';
const URL='https://aczalekjbylvqfnknhdb.supabase.co';
const KEY='sb_publishable_afj9NUaUmpxcucgtaIgObQ_NA-eRw2z';
export default async function handler(req,res){
 if(req.method!=='POST')return res.status(405).end();
 const token=(req.headers.authorization||'').match(/^Bearer (.+)$/)?.[1];
 if(!token)return res.status(401).json({error:'Sign in required'});
 if(!process.env.VAPID_PRIVATE_KEY||!process.env.VAPID_PUBLIC_KEY)return res.status(503).json({error:'Push not configured'});
 try{
  const {createClient}=await import('@supabase/supabase-js');
  const supabase=createClient(URL,KEY,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false}});
  const {data:{user},error:authError}=await supabase.auth.getUser(token);
  if(authError||!user)return res.status(401).json({error:'Invalid session'});
  const {data:rows,error}=await supabase.from('push_subscriptions').select('endpoint,p256dh,auth_secret').eq('user_id',user.id);
  if(error)throw error;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT||'mailto:admin@get-moneyflow.vercel.app',process.env.VAPID_PUBLIC_KEY,process.env.VAPID_PRIVATE_KEY);
  let delivered=0;
  for(const row of rows||[]){
   try{
    await webpush.sendNotification({endpoint:row.endpoint,keys:{p256dh:row.p256dh,auth:row.auth_secret}},JSON.stringify({type:'weekly',body:'Test notification: MoneyFlow push is connected!'}));
    delivered++;
   }catch(e){if(e.statusCode===404||e.statusCode===410)await supabase.from('push_subscriptions').delete().eq('endpoint',row.endpoint).eq('user_id',user.id);}
  }
  return res.status(200).json({delivered});
 }catch(e){return res.status(500).json({error:'Push delivery failed'});}
}
