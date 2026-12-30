// Run with node from the app root, or provide sw.js as the first argument.
// A design button was pressed offline and the browser restarted before the
// page could report its state. Exercise the real navigation handler twice.
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
const origin='https://example.org'
const file=process.argv[2]||'sw.js'
const handlers=new Map()
const self={location:new URL(origin),addEventListener:(type,fn)=>handlers.set(type,fn)}
let full=false
const entries=new Map([['/','classic'],['/?look=new','new']])
const key=x=>{const u=new URL(x.url||x,origin);return u.pathname+u.search}
const store={
 match:async x=>entries.has(key(x))?new Response(entries.get(key(x))):undefined,
 put:async(x,y)=>{if(full)throw new Error('full');entries.set(key(x),await y.text())}
}
const caches={open:async()=>store}
runInNewContext(readFileSync(file,'utf8'),{fetch:async()=>{throw new Error('offline')},URL,Request,Response,Headers,self,caches,console,AbortController,setTimeout,clearTimeout})
async function open(path){
 let reply
 const waits=[]
 handlers.get('fetch')({request:{url:origin+path,method:'GET',mode:'navigate'},respondWith(value){reply=value},waitUntil(value){waits.push(value)}})
 const response=await reply
 assert.equal(response.status,200)
 const body=await response.text()
 await Promise.all(waits)
 return body
}
for(const [look,want] of [['new-kept','new'],['classic','classic']]){
 assert.equal(await open('/?look='+look),want)
 assert.equal(await open('/'),want,'Offline restart before page message for '+look)
}
full=true
assert.equal(await open('/?look=new-kept'),'new','When storage fills, still serve the selected page')
console.log('Offline button choice survived immediate return in both directions and full storage still served the page.')
