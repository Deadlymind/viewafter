import {study,emptyCorner,simple} from './plan.mjs'

const inRange=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max
const whole=(n,min,max)=>Number.isInteger(n)&&inRange(n,min,max)
const point=p=>Array.isArray(p)&&p.length===2&&p.every(v=>inRange(v,-1e6,1e6))
const finish=v=>['model','brick','glass','plaster'].includes(v)
const height=n=>inRange(n,.1,1000)
const grade=n=>inRange(n,-500,500)
const pair=c=>c && (c.tap===null||point(c.tap)) && (c.place===null||point(c.place)) &&
  typeof c.roof==='boolean' && (c.height===null||height(c.height)) && grade(c.grade) &&
  (c.source===null||height(c.source))
const stroke=s=>s && inRange(s.radius,.001,.08)&&Array.isArray(s.points)&&s.points.length&&s.points.every(point)
function validMap(m){
  if(m===null)return true
  if(!m || (m.title!=null && typeof m.title!=='string') || (m.lat!=null && !inRange(m.lat,-90,90)))return false
  return ['roads','blocks','greens','water'].every(k=>Array.isArray(m[k])&&m[k].every(f=>
    f && Array.isArray(f.points)&&f.points.length>=2&&f.points.every(point) &&
    (k!=='roads'||(inRange(f.width,.01,100)&&(f.name==null||typeof f.name==='string'))) &&
    (k!=='blocks'||f.height===null||height(f.height))))
}

// A damaged pair must never silently become a reference from the example.
export function validate(raw){
  const data=study(false)
  let repaired=false
  function field(key,valid){
    if(valid(raw?.[key]))data[key]=raw[key]
    else repaired=true
  }
  field('demo',v=>typeof v==='boolean')
  field('step',v=>whole(v,0,4))
  field('index',v=>whole(v,0,3))
  field('split',v=>inRange(v,0,100))
  field('brush',v=>inRange(v,.4,14))
  field('height',height)
  if(raw?.finish!==undefined)field('finish',finish)
  if(raw?.latitude!==undefined)field('latitude',n=>n===null||inRange(n,-90,90))
  if(raw?.others!==undefined)field('others',list=>Array.isArray(list)&&list.length<6&&list.every(s=>
    s?.done===true&&height(s.height)&&grade(s.grade)&&finish(s.finish)&&
    Array.isArray(s.outline)&&s.outline.length>=3&&s.outline.length<=100&&s.outline.every(point)&&simple(s.outline)))
  if(raw?.active!==undefined)field('active',n=>whole(n,0,data.others.length))
  field('eye',height)
  field('floor',v=>whole(v,0,200))
  field('grade',grade)
  field('window',v=>v===null||point(v))
  field('map',validMap)
  field('outline',v=>Array.isArray(v)&&v.length<=100&&v.every(point))
  field('done',v=>v===false||(v===true&&data.outline.length>=3&&simple(data.outline)))
  field('strokes',v=>Array.isArray(v)&&v.every(stroke))
  if(!Array.isArray(raw?.corners)||raw.corners.length!==4)repaired=true
  data.corners=data.corners.map((_,i)=>{
    if(pair(raw?.corners?.[i]))return raw.corners[i]
    repaired=true
    return emptyCorner()
  })
  if(repaired)data.step= data.window ? 2 : 1
  return {data,repaired}
}
