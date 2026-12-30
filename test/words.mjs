import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {languages,loadPack} from '../tools/packs.mjs'
import {localPage,urlFor} from '../tools/pages.mjs'
import {words,markup,pageMarkup,escape,textFor} from '../src/words.mjs'
import en from '../src/en.mjs'

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8').replaceAll('\r','')
const html=read('index.html'),missing=read('404.html')
assert.ok(html.includes('<body>'+markup+'\n<noscript>'+words.noScript+'</noscript>'))
for(const s of [words.title,words.social,words.previewAlt])assert.ok(html.includes(s),s)
for(const s of [words.name,words.notFound,words.return])assert.ok(missing.includes(s),s)
assert.ok(!markup.includes('undefined'))
assert.ok(read('_new/index.html').includes(pageMarkup(true)))
assert.ok(read('_new/404.html').includes(words.notFound))
const walk=tree=>typeof tree==='string'?[tree]:Object.values(tree).flatMap(walk)
const all=walk(en)
assert.ok(all.every(t=>t.trim().length>0))
assert.ok(!all.some(s=>/<[a-z]/i.test(s)))
assert.equal(words.results(78,words.fraction(15)),'78.0 m away · 15.0% of view')
assert.equal(words.matched(3),'3 of 4 matched')
console.log(all.length,'English text entries. Static page, metadata, error page and formats match.')

const shared=new Set('location saveName studyName name nominatim openFreeMap openMapTiles github loadout english north unit metres'.split(' '))
const cognates={fr:['guide'],it:['privacy'],nl:['privacy']}
function translated(id,source,result,path=''){
  if(typeof source==='string'){
    if(source===result)assert(shared.has(path)||cognates[id]?.includes(path),id+' same as English: '+path)
  }else for(const key of Object.keys(source))translated(id,source[key],result[key],path?path+'.'+key:key)
}
for(const lang of languages){
  const pack=await loadPack(lang)
  const w=pack.words, t=textFor(w,lang,pack.forms)
  assert(w.contributors.includes('OpenStreetMap'),lang+' missing map provider')
  if(lang!=='en'){
    translated(lang,en,w)
    assert(!/\bcontributors\b/i.test(w.contributors),lang+' untranslated credit')
  }
  for(const modern of [false,true]){
    const source=modern?'_new/':''
    const page=localPage(read(source+'index.html'),pack,modern)
    const error=localPage(read(source+'404.html'),pack,modern,true)
    const dir=['ar','ur'].includes(lang)?'rtl':'ltr'
    for(const content of [page,error]){
      assert(content.includes('lang="'+lang+'" dir="'+dir+'"'))
      assert(!/undefined|[⟦⟧]/.test(content))
    }
    assert(error.includes(escape(w.notFound)) && error.includes(escape(w.return)))
    assert(page.includes(pageMarkup(modern,t)))
    const credit='<a href="https://www.openstreetmap.org/copyright">'+escape(w.contributors)+'</a>'
    assert.equal(page.split(credit).length-1,3,lang+' search, map and guide credits')
    for(const text of [w.title,w.social,w.previewAlt,w.noScript])assert(page.includes(escape(text)))
    assert(page.includes('<link rel="canonical" href="'+escape(urlFor(lang,modern))+'">'))
    assert.equal(page.match(/hreflang=/g)?.length,21)
    assert(page.includes(lang==='en'?'/share.png':'/social/'+lang+'.jpg'))
  }
  for(const n of [0,1,2,3,4]){
    assert(t.matched(n).includes(t.numeric(n)))
    assert(!t.matched(n).includes('{'))
  }
}
const example=textFor(en,'en',{matched:{one:'{count} corner',other:'{count} corners'}})
assert.equal(example.matched(1),'1 corner')
assert.equal(example.matched(3),'3 corners')
console.log('All twenty languages passed key, placeholder, format, static page, link and preview checks.')

// Simulate the blocking script before any translated DOM has been created.
async function arrival(search,saved,browserLanguages,expected,late=false){
  const root={lang:'en',dataset:{}}, window={}, requests=[]
  let timeout
  runInNewContext(read('language-start.js'),{
    document:{documentElement:root},window,location:{search},navigator:{languages:browserLanguages},
    localStorage:{getItem:()=>saved},URLSearchParams,AbortController,
    setTimeout:(fn,ms)=>{assert.equal(ms,800);timeout=fn},clearTimeout:()=>{},
    fetch:async (url,{signal})=>{
      requests.push(url)
      if(late) return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('late'))))
      return {ok:true,json:async()=>({words:{},lang:expected})}
    }
  })
  assert.equal(root.lang,expected)
  assert.equal(root.dir,['ar','ur'].includes(expected)?'rtl':'ltr')
  assert.equal('arriving' in root.dataset,expected!=='en')
  assert.deepEqual(requests,expected==='en'?[]:['/locales/'+expected+'.json'])
  if(late)timeout()
  await window.loadoutWords
  if(!late)window.loadoutShow?.()
  assert.equal(root.lang,late?'en':expected)
  assert(!('arriving' in root.dataset))
}
await arrival('?lang=ar','de',['fr-FR'],'ar')
await arrival('?lang=invalid','ur',['fr-FR'],'ur')
await arrival('',null,['xx','fr-CA'],'fr')
await arrival('',null,['xx'],'en')
await arrival('?lang=ja',null,['en'],'ja',true)
