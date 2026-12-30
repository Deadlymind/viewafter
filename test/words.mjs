import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {words,markup,pageMarkup} from '../src/words.mjs'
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
