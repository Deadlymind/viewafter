const prefix='viewafter-';
const cacheName=prefix+'v6';
const files=[
  "/style.css",
  "/new.css",
  "/icon.svg",
  "/icon-180.png",
  "/icon-192.png",
  "/icon-512.png",
  "/preview.webp",
  "/new-preview.webp",
  "/app.webmanifest",
  "/fonts/sora.woff2",
  "/src/camera.mjs",
  "/src/editor.mjs",
  "/src/en.mjs",
  "/src/example.mjs",
  "/src/frame.mjs",
  "/src/harbour.mjs",
  "/src/main.mjs",
  "/src/map.mjs",
  "/src/picture.mjs",
  "/src/plan.mjs",
  "/src/projects.mjs",
  "/src/screen.mjs",
  "/src/storage.mjs",
  "/src/sun.mjs",
  "/src/tiles.mjs",
  "/src/validate.mjs",
  "/src/words.mjs"
];
// 'cacheName', 'prefix' and 'files' are defined in sw.js. Cache one
// complete shell before activation, never use cookies to populate it.
const preference='/__last-view';
const paths=['/','/?look=new','/404.html','/404.html?look=new'];
const own=path=>new URL(path,self.location.origin).href;
const plain=request=>new Request(own(request),{credentials:'omit',cache:'reload'});
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    await cache.addAll([...new Set([...paths,...files])].map(plain));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    const previous=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==cacheName);
    for(const key of previous){
      const last=await (await caches.open(key)).match(preference);
      if(last&&!await cache.match(preference))await cache.put(preference,last);
      await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('message',event=>{
  const data=event.data;
  if(data?.type!=='page'||!['classic','new'].includes(data.look))return;
  event.waitUntil(caches.open(cacheName).then(cache=>cache.put(preference,new Response(data.look))));
});

async function navigate(request,url,cache) {
  try {
    // The network applies the shared preference and any explicit choice.
    return await fetch(request);
  } catch {
    const requested=url.searchParams.get('look');
    const last=await cache.match(preference);
    const modern=requested?requested.startsWith('new'):last&&await last.text()==='new';
    const found=['/','/index.html'].includes(url.pathname);
    const key=(found?'/':'/404.html')+(modern?'?look=new':'');
    const response=await cache.match(key,{ignoreVary:true});
    return found?response:new Response(response.body,{status:404,headers:response.headers});
  }
}
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin || request.method!=='GET')return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    if(request.mode==='navigate')return navigate(request,url,cache);
    const hit=await cache.match(url.pathname,{ignoreVary:true});
    return hit||fetch(request);
  })());
});
