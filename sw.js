const CACHE='moneyflow-static-v2';
const SHELL=['/','/index.html','/offline.html','/favicon.svg','/icon-maskable.svg','/manifest.webmanifest'];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)));
 self.skipWaiting();
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('moneyflow-static-')&&key!==CACHE).map(key=>caches.delete(key)))));
 self.clients.claim();
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 if(request.mode==='navigate'){
  event.respondWith(fetch(request).catch(async()=>await caches.match(request,{ignoreSearch:true})||await caches.match('/index.html')||await caches.match('/offline.html')));
  return;
 }
 const path=new URL(request.url).pathname;
 if(SHELL.includes(path)){
  event.respondWith(caches.match(request).then(cached=>cached||fetch(request)));
 }
});
self.addEventListener('push',event=>{
 let payload={};
 try{payload=event.data?.json()||{}}catch{payload={}}
 const allowed=['budget','bills','weekly'];
 if(!allowed.includes(payload.type))return;
 const title='MoneyFlow';
 const body=typeof payload.body==='string'?payload.body.slice(0,180):'You have a new finance reminder.';
 event.waitUntil(self.registration.showNotification(title,{
  body,icon:'/icon-192.png',badge:'/icon-192.png',
  tag:'moneyflow-'+payload.type,renotify:false,
  data:{url:'/'}
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async clients=>{
  const existing=clients.find(c=>new URL(c.url).origin===self.location.origin);
  if(existing){await existing.focus();return}
  await self.clients.openWindow('/');
 }));
});
