import assert from 'node:assert/strict'
import {decimal} from '../src/decimal.mjs'
import {study,assess} from '../src/plan.mjs'
import {sunlight,blocks,year} from '../src/sun.mjs'
import {archive,unpack,proposals,activate} from '../src/projects.mjs'
import {validate} from '../src/validate.mjs'

for(const value of ['26.5','26,5','٢٦٫٥','۲۶٫۵','২৬,৫','२६.५'])assert.equal(decimal(value,.1,1000),26.5)
assert.equal(decimal('−3,5',-500,500),-3.5)
assert.equal(decimal('3,5',0,200,true),null)
for(const value of ['','1.2,3','1,2,3','26.5 m','3e5','2650'])assert.equal(decimal(value,.1,1000),null)

const demo=study(true)
const old=structuredClone(demo)
for(const key of ['active','finish','others','latitude'])delete old[key]
const migrated=validate(old)
assert.equal(migrated.repaired,false)
assert.ok(assess(migrated.data).low)
assert.equal(assess(migrated.data).distance,assess(demo).distance)
assert.equal(year(demo)[5][12],'blocked')
assert.equal(year(demo)[5][3],'night')
assert.equal(year(demo)[11][12],'clear')
const equator=year({...demo,latitude:0})
assert.ok(equator.every(m=>m[6]==='night'&&m[18]==='night'&&m[12]!=='night'),'Exactly horizontal sun')
assert.ok(sunlight(90,5,0)[2]>.39 && sunlight(-90,5,0)[2]<-.39)
assert.ok(sunlight(10,8,6)[0]>.95 && sunlight(10,8,18)[0]<-.95)
const all=proposals(demo)
all.push({height:47,grade:1,finish:'brick',done:true,outline:[[-21,42],[-1,42],[-1,60],[-21,60]]})
activate(demo,all,1)
assert.equal(assess(demo).parts.length,2)
assert.equal(assess(demo).distance,Math.hypot(1,42))
assert.ok(year(demo).flat().filter(v=>v==='blocked').length>3)
assert.deepEqual((await unpack(archive(demo,null))).data,demo)
await assert.rejects(unpack(new Blob(['<img src=x onerror=alert(1)>'])))
await assert.rejects(unpack(archive(demo,null).slice(0,120)))
await assert.rejects(unpack(archive({...demo,finish:'bad'},null)))
const photo=new Uint8Array([255,216,128,61])
const studyWithPhoto=await unpack(archive(study(false),{bytes:photo}))
assert.deepEqual(new Uint8Array(await studyWithPhoto.blob.arrayBuffer()),photo)
// Independent axis-aligned slab intersection, including sites above eye level.
let count=0
for(const latitude of [-80,-42,0,35,77])for(let m=0;m<12;m++)for(let h=0;h<24;h++){
  const ray=sunlight(latitude,m,h)
  assert.ok(Math.abs(Math.hypot(...ray)-1)<1e-10)
  const eye=m*3,grade=h-7
  const axis=[[-21,-1],[42,60],[grade-eye,grade+47-eye]].map(([a,b],i)=>[a/ray[i],b/ray[i]].sort((x,y)=>x-y))
  const expected=ray[2]>1e-12 && Math.max(0,...axis.map(v=>v[0]))<=Math.min(...axis.map(v=>v[1]))
  assert.equal(blocks([0,0],eye,{...demo,grade},ray),expected)
  if(expected)count++
}
assert.ok(count>5)
console.log('1,440 sun rays,',count,'blocked. Old draft, two buildings, archive and invalid files passed.')
