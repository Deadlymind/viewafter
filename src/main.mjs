import {words as t,markup} from './words.mjs'
import {study,assess,snap,simple,emptyCorner} from './plan.mjs'
import {Viewport,drawPhoto,drawMap,interact} from './editor.mjs'
import {photo,download,building,applyBrush} from './picture.mjs'
import {read,save,forget,encodePhoto,readPhoto} from './storage.mjs'
import {places,neighbourhood} from './map.mjs'
import {validate} from './validate.mjs'
import {example} from './example.mjs'

const el=id=>document.getElementById(id)
const show=(id,visible)=>el(id).hidden=!visible
const text=(id,value)=>el(id).textContent=value
const on=(id,fn)=>el(id).onclick=fn
const pressed=(btn,value)=>btn.setAttribute('aria-pressed',String(value))
const status=code=>text('status',t.issue[code]||'')
document.title=t.title
if(!document.getElementById('photo'))document.body.innerHTML=markup
const plan=new Viewport(el('map'),false)
const frame=new Viewport(el('photo'),true)
let data, image, fit, layer, percent, activeStroke, requestId=0
const corner=()=>data.corners[data.index]
const complete=c=>c.tap && c.place && (!c.roof || c.height)
let pendingPhoto, photoRecord, lookup, fileNumber=0
const undo=[]
function remember(){
  undo.push({data:structuredClone(data),record:photoRecord})
  if(undo.length>10)undo.shift()
  show('recover',true)
}
function cancel(){
  lookup?.abort()
  requestId++
  fileNumber++
  el('find').disabled=false
}
on('recover',async ()=>{
  const previous=undo.pop()
  if(!previous)return
  cancel()
  status()
  try{
    const record=previous.record
    const restored=previous.data.demo?example():await photo(new Blob([record.bytes],{type:record.type}))
    start(previous.data,restored,record)
    show('recover',!!undo.length)
  }catch{status('restore')}
})
async function persist() {
  // Keep the bytes for a retry if saving the new photo failed. Never save
  // its edits alongside a previous study's image.
  const record=pendingPhoto
  try {
    await save(data,record)
    if(pendingPhoto===record)pendingPhoto=undefined
    text('draftWarning','')
  } catch(error) {
    console.warn('IndexedDB',error?.name)
    text('draftWarning',t.issue.saved)
  }
}
function draw() {
  if(!image || !fit || !el('photo').clientWidth) return
  drawPhoto(frame,data,image,layer)
  drawMap(plan,data,fit)
  el('compare').value=data.split
  el('divider').style.left=data.split+'%'
  const p=plan.cursor || (data.step===2 ? corner().place : data.step===3 ? data.outline.at(-1) : data.window)
  text('coords',p?t.meterTip(...p):'')
}
function recompute() {
  fit=assess(data)
  ;({layer,percent}=building(image,data,fit))
  const problem=fit.issue || (percent===0?'outside':fit.warning)
  text('warning',fit.suspect!=null?t.mismatch(fit.suspect):t.issue[problem]||'')
  show('wipe',!data.step && !!fit.low)
  show('divider',!data.step && !!fit.low && data.split>0 && data.split<100)
  show('save',!!fit.low && data.step!==2 && percent>0)
  text('metrics',fit.low?t.results(fit.distance.toFixed(1),t.fraction(percent)):fit.camera?t.camera(fit.camera[3]):t.matched(data.corners.filter(complete).length))
  show('complete',!!fit.issue)
  const to=!data.window?1:(fit.issue==='needOutline'||fit.issue==='behind')?3:2
  text('complete',t.steps[to]+' →')
  on('complete',()=>go(to))
  let label=false
  if(fit.low && data.step!==2) {
    const p=fit.high.reduce((a,b)=>a[1]<b[1]?a:b)
    const x=p[0]+.5, y=p[1]*image.width/image.height+.5
    label=y>.085 && y<.9 && x>.1 && x<.9 && (!data.step?data.split/100<x-.06:true)
    el('heightLabel').style.left=x*100+'%'
    el('heightLabel').style.top=y*100+'%'
    text('heightLabel',t.metres(data.height))
  }
  show('heightLabel',label)
  draw()
}
function sync() {
  const i=data.step,c=corner()
  document.body.dataset.step=i
  for(const button of document.querySelectorAll('[data-step]')) pressed(button,Number(button.dataset.step)===i)
  for(const panel of document.querySelectorAll('[data-panel]')) panel.hidden=Number(panel.dataset.panel)!==i
  for(const b of document.querySelectorAll('[data-index]')) {
    const j=Number(b.dataset.index)
    pressed(b,j===data.index)
    b.classList.toggle('matched',Boolean(complete(data.corners[j])))
    b.setAttribute('aria-label',t.marker(j))
  }
  text('sample',data.demo?t.sample:t.yours)
  text('planLabel',data.map?.demo?t.example:data.map?t.plan:t.grid)
  show('credit',(!data.map?.demo && !!data.map)||!!el('places').childElementCount)
  text('progress',t.matched(data.corners.filter(complete).length))
  pressed(el('roof'),c.roof)
  pressed(el('ground'),!c.roof)
  el('known').disabled=!c.roof
  text('source',c.roof?c.source?t.height(c.source):t.unknown:t.ground)
  for(const [id,val] of Object.entries({floor:data.floor,eye:data.eye,height:data.height,
    tall:data.height,grade:data.grade,known:c.height,offset:c.grade,brush:data.brush})) {
    if(document.activeElement!==el(id)) el(id).value=val??''
  }
  el('rise').max=Math.max(100,data.height)
  el('rise').value=data.height
  show('next',!!i)
  text('next',i===2 && data.index<3?t.cornerNext+' →':t.next(i)+' →')
  show('editPlan',!i)
  show('photoZoom',i===2)
  el('undoBrush').disabled=el('clearBrush').disabled=!data.strokes.length
  el('undo').disabled=el('clear').disabled=!data.outline.length
  show('finish',!data.done)
  el('finish').disabled=data.outline.length<3
  show('grid',!!data.map)
  text('instruction',i===1?t.issue.rough:i===2?t.marker(data.index)+' · '+(c.place?t.meterTip(...c.place):t.plan):data.map?.title||'')
  recompute()
}
function change() {sync(); persist()}
function go(i) {
  status()
  data.step=i
  frame.reset()
  plan.cursor=null
  change()
  if(innerWidth<900) document.querySelector('nav').scrollIntoView({block:'start'})
}
function start(next,img,record) {
  cancel()
  el('places').replaceChildren()
  el('query').value=''
  el('find').disabled=false
  data=next
  image=img
  el('art').style.aspectRatio=image.width+'/'+image.height
  el('art').style.setProperty('--ratio',image.width/image.height)
  plan.reset()
  frame.reset()
  if(record!==undefined)photoRecord=record
  pendingPhoto=record
  sync()
  show('preview',false)
  if(record!==undefined)persist()
}
function bind(id,fn) {
  const field=el(id)
  field.oninput=()=>{
    if(!field.validity.valid) {status('fill');return}
    status()
    fn(Number(field.value))
    change()
  }
  field.onblur=()=>{
    if(!field.validity.valid) {field.value='';sync();status('fill')}
  }
}
bind('eye',v=>data.eye=v)
bind('floor',v=>{data.floor=v;data.eye=1.5+v*3})
bind('known',v=>corner().height=v)
bind('offset',v=>corner().grade=v)
bind('grade',v=>data.grade=v)
for(const id of ['rise','tall','height']) bind(id,v=>data.height=v)
bind('brush',v=>data.brush=v)
el('compare').oninput=e=>{data.split=Number(e.target.value);recompute()}
el('compare').onchange=()=>persist()
on('before',()=>{data.split=100;change()})
on('after',()=>{data.split=0;change()})
for(const b of document.querySelectorAll('[data-step]')) b.onclick=()=>go(Number(b.dataset.step))
for(const b of document.querySelectorAll('[data-index]')) b.onclick=()=>{data.index=Number(b.dataset.index);status();change()}
on('help',()=>el('guide').showModal())
on('pick',()=>el('file').click())
on('erase',async ()=>{
  if(!confirm(t.clear))return
  cancel()
  undo.length=0
  remember()
  status()
  start(study(true),example())
  photoRecord=null
  try{await forget()}catch{status('clearFailed')}
})
on('save',()=>download(image,layer))
on('roof',()=>{corner().roof=true;change()})
on('ground',()=>{corner().roof=false;change()})
on('remove',()=>{remember();data.corners[data.index]=emptyCorner();change()})
on('editPlan',()=>go(3))
on('undo',()=>{remember();data.outline.pop();data.done=false;change()})
on('clear',()=>{if(confirm(t.areYouSure)){remember();data.outline=[];data.done=false;change()}})
on('undoBrush',()=>{remember();data.strokes.pop();change()})
on('clearBrush',()=>{remember();data.strokes=[];change()})
function finishOutline() {
  if(!simple(data.outline)) {status('shape');return false}
  data.done=true
  status()
  change()
  return true
}
on('finish',finishOutline)
on('next',()=>{
  if(data.step===1) {
    if(!data.window) return status('needWindow')
    data.index=0
    go(2)
  } else if(data.step===2) {
    if(!complete(corner())) return status('matches')
    if(data.index<3) {data.index++;frame.reset();status();change()}
    else if(!fit.camera) status(fit.issue)
    else go(3)
  } else {
    if(data.step===3 && !data.done && !finishOutline()) return
    go(0)
  }
})

el('file').onchange=async event=>{
  const [file]=event.target.files
  event.target.value=''
  if(!file)return
  cancel()
  const id=fileNumber
  status('loading')
  try {
    const img=await photo(file)
    if(fileNumber!==id)return
    if(!data.demo && !confirm(t.replace)){status();return}
    const blob=await new Promise(resolve=>img.toBlob(resolve,'image/jpeg',.95))
    if(!blob) throw new Error('invalid')
    const record=await encodePhoto(blob)
    if(fileNumber!==id)return
    remember()
    start(study(false),img,record)
    status()
  } catch(error) {if(fileNumber===id)status(error.message==='size'?'size':'invalid')}
}

function setMap(map) {
  if((data.window||data.corners.some(c=>c.place)||data.outline.length) && !confirm(t.replaceMap)){status();return}
  cancel()
  remember()
  data.map=map
  data.window=null
  data.outline=[]
  data.done=false
  data.corners.forEach(c=>{c.place=null;c.source=c.height=null})
  plan.reset()
  plan.center=[0,0]
  el('places').replaceChildren()
  status('complete')
  change()
}
on('grid',()=>setMap(null))
async function load(place,id) {
  status('wait')
  const result=await neighbourhood(place,lookup.signal)
  if(id===requestId) setMap(result)
}
async function search(action) {
  cancel()
  lookup=new AbortController()
  const id=requestId
  el('find').disabled=true
  el('places').replaceChildren()
  try {
    await action(id)
  } catch(error) {
    if(id===requestId) status(Object.hasOwn(t.issue,error.message)?error.message:'network')
  } finally {
    if(id===requestId) el('find').disabled=false
  }
}
el('search').onsubmit=e=>{
  e.preventDefault()
  if(el('find').disabled)return
  search(async id=>{
    status('search')
    const list=await places(el('query').value,lookup.signal)
    if(id!==requestId)return
    if(!list.length)return status('noResult')
    if(list.length===1)return load(list[0],id)
    text('status',t.found)
    for(const place of list) {
      const b=document.createElement('button')
      b.type='button'
      b.textContent=place.title
      b.onclick=()=>search(i=>load(place,i))
      el('places').append(b)
    }
    show('credit',true)
  })
}

for(const [name,view] of [['map',plan],['photo',frame]]) {
  for(const [cmd,factor] of [['In',.55],['Out',1/.55],['Fit',0]]) on(name+cmd,()=>{
    if(factor) view.zoom(factor,view.cursor||view.center)
    else {
      view.reset()
      if(!view.photo && !data.map?.demo) view.center=data.window||[0,0]
    }
    draw()
  })
}

interact(plan,{
  mode:()=>[1,2,3].includes(data.step)?'tap':'pan',
  act(point) {
    status()
    if(data.step===1){if(data.window)remember();data.window=point}
    if(data.step===2) {
      if(corner().place)remember()
      const mapped=snap(data.map,point,Math.min(7,13/plan.scale()))
      Object.assign(corner(),mapped,{height:mapped.source})
    }
    if(data.step===3) {
      if(data.done)return status('drawing')
      if(data.outline.length>=100)return status('full')
      data.outline.push(point)
    }
    change()
  },
  move(){},render:draw,finish:draw
})
function compare([x,y]) {
  data.split=Math.min(100,Math.max(0,y===null?data.split+x:(x+.5)*100))
  show('divider',!!fit.low && data.split>0 && data.split<100)
  show('heightLabel',false)
  draw()
}
interact(frame,{
  mode:()=>['compare','none','tap','none',fit.low?'brush':'none'][data.step],
  act(p) {
    status()
    if(!data.step) compare(p)
    else if(data.step===2) {if(corner().tap)remember();corner().tap=p;change()}
    else if(data.step===4){
      activeStroke={points:[p],radius:data.brush*.005}
      data.strokes.push(activeStroke)
      applyBrush(layer.getContext('2d'),activeStroke)
      draw()
    }
  },
  move(p) {
    if(!data.step)compare(p)
    else if(activeStroke){
      activeStroke.points.push(p)
      applyBrush(layer.getContext('2d'),{...activeStroke, points:activeStroke.points.slice(-2)})
      draw()
    }
  },
  render:draw,
  finish(){activeStroke=null;change()}
})

const draft=await read('study')
const {data:saved,repaired}=draft?validate(draft):{}
if(repaired)status('recovered')
let lastImage
if(saved && !saved.demo) {
  try { const blob=await readPhoto();lastImage=await photo(blob);photoRecord=await encodePhoto(blob) } catch {status('restore')}
}
start(saved && (saved.demo||lastImage)?saved:study(true),lastImage||example())
new ResizeObserver(draw).observe(document.querySelector('.workspace'))
window.addEventListener('resize',draw)
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>status('offline'))
