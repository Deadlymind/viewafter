const version='viewafter-5'
const app=['./','./index.html','./404.html','./style.css','./icon.svg','./app.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./preview.webp',
  ...['main','camera','editor','en','screen','example','map','picture','plan','projects','sun','storage','tiles','validate','words'].map(name=>'./src/'+name+'.mjs')]
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version)
  await cache.addAll(app.map(path=>new Request(path,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith('viewafter-')&&key!==version)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return
  const url=new URL(event.request.url)
  if(url.origin!==self.location.origin || url.pathname.endsWith('/search.json'))return
  event.respondWith((async()=>{
    const cached=await (await caches.open(version)).match(event.request,{ignoreSearch:true})
    if(cached)return cached
    try{return await fetch(event.request)}
    catch{return (await caches.open(version)).match('./404.html')}
  })())
})
