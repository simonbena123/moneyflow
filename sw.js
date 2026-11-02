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