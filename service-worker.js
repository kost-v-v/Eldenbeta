/* Eldenbeta PWA service worker. Never cache authenticated or Supabase data. */
'use strict';
const CACHE_PREFIX='eldenbeta-shell-';
const CACHE_NAME=CACHE_PREFIX+'v1';
const APP_ROOT=new URL('./',self.registration.scope);
const SHELL_FILES=[
 new URL('./',APP_ROOT).href,
 new URL('./index.html',APP_ROOT).href,
 new URL('./manifest.webmanifest',APP_ROOT).href,
 new URL('./assets/eldenbeta-icon.svg',APP_ROOT).href,
 new URL('./assets/eldenbeta-icon-192.png',APP_ROOT).href,
 new URL('./assets/eldenbeta-icon-512.png',APP_ROOT).href
];
const STATIC_FILE=/\.(?:css|js|mjs|svg|png|webp|jpe?g|gif|ico|woff2?|ttf|otf|webmanifest)$/i;
const PRIVATE_PATH=/\/(?:auth\/v1|rest\/v1|storage\/v1|functions\/v1|realtime\/v1|graphql\/v1)(?:\/|$)/i;
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE_NAME);
 await Promise.all(SHELL_FILES.map(async url=>{try{await cache.add(new Request(url,{cache:'reload'}));}catch(_){}}));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE_NAME).map(key=>caches.delete(key)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin||PRIVATE_PATH.test(url.pathname))return;
 if(request.mode==='navigate'){
  event.respondWith((async()=>{
   try{
    const response=await fetch(request);
    if(response&&response.ok){const cache=await caches.open(CACHE_NAME);await cache.put(new URL('./index.html',APP_ROOT).href,response.clone());}
    return response;
   }catch(_){
    const cached=await caches.match(new URL('./index.html',APP_ROOT).href);
    return cached||new Response('Eldenbeta недоступен офлайн. Подключитесь к интернету и попробуйте снова.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
   }
  })());
  return;
 }
 if(!STATIC_FILE.test(url.pathname))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME),cached=await cache.match(request);
  const update=fetch(request).then(response=>{if(response&&response.ok&&response.type==='basic')cache.put(request,response.clone());return response;}).catch(()=>null);
  if(cached){event.waitUntil(update);return cached;}
  const response=await update;
  return response||new Response('',{status:504,statusText:'Offline'});
 })());
});
