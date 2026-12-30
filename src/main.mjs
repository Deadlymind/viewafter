import {words as t,locale} from './words.mjs'
import {decimalFields,measuredValue,showValue} from './decimal.mjs'
import {arrive,languages} from './locale.mjs'
import {study,assess,snap,simple,emptyCorner} from './plan.mjs'
import {Viewport,drawPhoto,drawMap,interact} from './editor.mjs'
import {photo,download,building,applyBrush,estimate} from './picture.mjs'
import {readDraft,save,forget,encodePhoto,photoBytes} from './storage.mjs'
import {places,neighbourhood} from './map.mjs'
import {archive,unpack,activate,proposals} from './projects.mjs'
import {year} from './sun.mjs'
import {validate} from './validate.mjs'
import {modern,mountFrame} from './frame.mjs'
import {example as classicExample} from './example.mjs'
import {harbour} from './harbour.mjs'
const example=modern?harbour:classicExample

const el=id=>document.getElementById(id)
const show=(id,visible)=>el(id).hidden=!visible
const text=(id,value)=>el(id).textContent=value
const on=(id,fn)=>el(id).onclick=fn
const pressed=(btn,value)=>btn.setAttribute('aria-pressed',String(value))
let statusCode
function status(code){
  statusCode=code
  text('status',code==='found'?t.found:t.issue[code]||'')
}
arrive()
decimalFields()
const plan=new Viewport(el('map'),false)
const frame=new Viewport(el('photo'),true)
let data, image, fit, layer, percent, activeStroke, requestId=0
const corner=()=>data.corners[data.index]
const complete=c=>c.tap && c.place && (!c.roof || c.height)
let photoRecord=null, lookup, fileNumber=0, writing=0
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
  writing++
  try {
    await save(data,photoRecord)
    text('draftWarning','')
  } catch(error) {
    console.warn('IndexedDB',error?.name)
    text('draftWarning',t.issue.saved)
  }finally{writing--}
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
  show('sun',!!fit.low)
  show('print',!!fit.low && percent>0)
  if(el('sunlight').open)drawSun()
  text('metrics',fit.low?t.results(fit.distance,t.fraction(percent)):fit.camera?t.camera(fit.camera[3]):t.matched(data.corners.filter(complete).length))
  show('complete',!!fit.issue)
  const to=!data.window?1:(fit.issue==='needOutline'||fit.issue==='behind')?3:2
  text('complete',t.steps[to])
  on('complete',()=>go(to))
  heightTag()
  draw()
}
function heightTag(){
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
  if(label){
    const tag=el('heightLabel').getBoundingClientRect()
    const bounds=el('art').getBoundingClientRect()
    const estimate=el('estimate').getBoundingClientRect()
    const overlaps=tag.left<estimate.right+3 && tag.right>estimate.left-3 && tag.top<estimate.bottom+3
    if(overlaps||tag.top<bounds.top+3||tag.left<bounds.left+3||tag.right>bounds.right-3)show('heightLabel',false)
  }
}
function sync() {
  const focus=document.activeElement?.matches('button:focus-visible')?document.activeElement:null
  const i=data.step,c=corner()
  document.body.dataset.step=i
  for(const button of document.querySelectorAll('button[data-step]')) pressed(button,Number(button.dataset.step)===i)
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
    showValue(el(id),val)
  }
  show('buildings',i===0||i===3)
  show('chooseSite',!!data.others.length)
  const all=proposals(data)
  if(el('site').length!==all.length)
    el('site').replaceChildren(...all.map((_,j)=>new Option(t.building(j+1),j)))
  el('site').value=data.active
  el('finishType').value=data.finish
  show('deleteSite',!!data.others.length)
  show('addSite',all.length<6)
  el('rise').max=Math.max(100,data.height)
  el('rise').value=data.height
  show('next',!!i)
  text('next',i===2 && data.index<3?t.cornerNext:t.next(i))
  show('editPlan',!i)
  show('photoZoom',i===2)
  el('undoBrush').disabled=el('clearBrush').disabled=!data.strokes.length
  el('undo').disabled=el('clear').disabled=!data.outline.length
  show('finish',!data.done)
  el('finish').disabled=data.outline.length<3
  show('grid',!!data.map)
  text('instruction',i===1?t.issue.rough:i===2?t.location(t.marker(data.index),c.place?t.meterTip(...c.place):t.plan):data.map?.title||'')
  recompute()
  if(focus && (focus.disabled||!focus.getClientRects().length)){
    const target=focus.id==='finish'?'next':['photo','map','photo','map','photo'][i]
    el(target).focus()
  }
}
function change() {sync(); persist()}
let scene=0
function go(i,back=false) {
  if(!back && data.step!==i)history.pushState({step:i,scene},'')
  status()
  data.step=i
  frame.reset()
  plan.cursor=null
  change()
  if(innerWidth<900) document.querySelector('nav').scrollIntoView({block:'start'})
}
window.addEventListener('popstate',event=>{
  const state=event.state
  if(state?.scene===scene && Number.isInteger(state.step)&&state.step>=0&&state.step<=4)go(state.step,true)
})
function start(next,img,record) {
  scene++
  history.replaceState({step:next.step,scene},'')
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
  sync()
  show('preview',false)
  if(record!==undefined)persist()
}
function bind(id,fn) {
  const field=el(id)
  field.oninput=()=>{
    const value=measuredValue(field)
    field.setCustomValidity(value===null?t.issue.fill:'')
    if(value===null){status('fill');return}
    status()
    fn(value)
    change()
  }
  field.onblur=()=>{
    const value=measuredValue(field)
    if(value===null){sync();status('fill')}
    else showValue(field,value)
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
for(const b of document.querySelectorAll('button[data-step]')) b.onclick=()=>go(Number(b.dataset.step))
for(const b of document.querySelectorAll('[data-index]')) b.onclick=()=>{data.index=Number(b.dataset.index);status();change()}
on('help',()=>el('guide').showModal())
on('privacy',()=>{
  el('guide').showModal()
  el('privateNote').focus()
})
on('addSite',()=>{
  if(!data.done){status('more'); return}
  remember()
  const all=proposals(data)
  all.push({height:24,grade:0,done:false,outline:[],finish:data.finish})
  activate(data,all,all.length-1)
  go(3)
})
on('deleteSite',()=>{
  remember()
  const all=proposals(data)
  all.splice(data.active,1)
  activate(data,all,Math.min(all.length-1,data.active))
  change()
})
el('site').onchange=()=>{
  if(!data.done){el('site').value=data.active;status('more');return}
  activate(data,proposals(data),Number(el('site').value))
  status()
  change()
}
el('finishType').onchange=()=>{
  data.finish=el('finishType').value
  change()
}
on('open',()=>el('project').click())
el('project').onchange=async e=>{
  const [file]=e.target.files
  e.target.value=''
  if(!file)return
  cancel()
  const id=fileNumber
  status('loading')
  el('project').disabled=true
  try{
    const {data:next,blob}=await unpack(file)
    const img=blob?await photo(blob):example()
    const record=blob?await encodePhoto(blob):null
    if(id!==fileNumber)return
    if(!confirm(t.importConfirm)){status();return}
    remember()
    start(next,img,record)
    status('opened')
  }catch{if(id===fileNumber)status('badStudy')}
  finally{el('project').disabled=false}
}
on('export',()=>{
  try{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(archive(data,photoRecord))
    a.download=t.studyName
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }catch{status('tooBig')}
})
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
    el('file').disabled=true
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
  finally{el('file').disabled=false}
}

function setMap(map) {
  if((data.window||data.corners.some(c=>c.place)||data.outline.length) && !confirm(t.replaceMap)){status();return}
  cancel()
  remember()
  data.map=map
  data.latitude=map?.lat??null
  data.others=[]
  data.active=0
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
    status('found')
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

const calendar=()=>new Intl.DateTimeFormat(locale,{month:'short',calendar:'gregory',timeZone:'UTC'})
let monthName=calendar()
const month=i=>monthName.format(Date.UTC(2027,i,15))
function chartText(rows){
  const times=[]
  rows.forEach((row,m)=>row.forEach((v,h)=>{
    if(v==='blocked')times.push(t.sampleDate(month(m),h))
  }))
  return times.length?new Intl.ListFormat(locale).format(times):t.noShade
}
function drawSun(){
  const valid=data.latitude!==null
  show('missingLatitude',!valid)
  show('chart',valid)
  show('demoLatitude',data.demo&&data.latitude===-60)
  if(!valid)return
  const rows=year(data)
  const grid=el('hours')
  grid.replaceChildren()
  const cell=(label,name='')=>{
    const s=document.createElement('span')
    s.textContent=label||'\u00a0'
    s.className=name
    grid.append(s)
  }
  cell('')
  for(let h=0;h<24;h++)cell(h%3?'':t.numeric(h))
  rows.forEach((row,i)=>{
    cell(month(i))
    for(const v of row)cell('',v)
  })
  text('shadeTimes',chartText(rows))
}
on('sun',()=>{
  showValue(el('latitude'),data.latitude)
  drawSun()
  el('sunlight').showModal()
})
el('latitude').oninput=e=>{
  data.latitude=measuredValue(e.target)
  e.target.setCustomValidity(data.latitude===null&&e.target.value!==''?t.issue.fill:'')
  showValue(e.target,data.latitude)
  drawSun()
  persist()
}
el('latitude').onblur=()=>showValue(el('latitude'),data.latitude)
function sheet(){
  const print=el('sheet')
  print.replaceChildren()
  const line=(tag,s,parent=print)=>{
    const node=document.createElement(tag)
    node.textContent=s
    parent.append(node)
    return node
  }
  line('h2',t.reportTitle)
  if(!fit?.low||!percent){line('p',t.emptyReport);return}
  const pictures=line('div','')
  for(const id of ['before','after']){
    const fig=line('figure','',pictures)
    fig.append(estimate(image,id==='after'?layer:null))
    line('figcaption',el(id).textContent,fig)
  }
  line('h3',el('metrics').textContent)
  line('p',el('warning').textContent)
  line('p',t.cameraLine(data.eye,data.floor))
  proposals(data).forEach((s,i)=>line('p',t.siteLine(i+1,s.height,s.grade,t.material[s.finish])))
  line('p',t.assumptions)
  if(data.latitude!==null){
    const rows=year(data)
    line('p',t.sunAssumption(data.latitude))
    const chart=line('div','')
    chart.className='printedHours'
    chart.dir='ltr'
    const cell=(label,shade)=>{line('span',label,chart).className=shade||''}
    cell('\u00a0')
    for(let h=0;h<24;h++)cell(t.numeric(h))
    rows.forEach((row,i)=>{
      cell(month(i))
      for(const key of row)cell(key==='blocked'?'×':key==='clear'?'○':'–',key)
    })
  }
}
addEventListener('beforeprint',sheet)
addEventListener('afterprint',()=>el('sheet').replaceChildren())
on('print',()=>window.print())

async function restoreDraft(){
  const {study:draft,photo:snapshot}=await readDraft()
  const {data:saved,repaired}=draft?validate(draft):{}
  if(repaired)status('recovered')
  let lastImage
  if(saved && !saved.demo) {
    try {
      const record=await photoBytes(snapshot,draft.photoId)
      lastImage=await photo(new Blob([record.bytes],{type:record.type}))
      photoRecord=record
    } catch {status('restore')}
  }
  start(saved && (saved.demo||lastImage)?saved:study(true),lastImage||example())
}
await restoreDraft()
const monitor=new ResizeObserver(()=>{heightTag();draw()})
monitor.observe(el('art'))
monitor.observe(el('map'))
window.addEventListener('resize',draw)
let switchLanguage
mountFrame(t,{
  onLanguage:code=>switchLanguage(code),
  pending:()=>Boolean(writing || el('draftWarning').textContent || activeStroke || el('find').disabled || el('file').disabled || el('project').disabled)
})
switchLanguage=languages(()=>{
  monthName=calendar()
  status(statusCode)
  if(el('draftWarning').textContent)text('draftWarning',t.issue.saved)
  el('site').replaceChildren()
  sync()
  if(el('sheet').childElementCount)sheet()
})
