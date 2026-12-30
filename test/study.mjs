// Same full interaction in all three engines. Use only rendered UI and saved answers.
export async function checkStudy(input) {
  const roofs=input.roofs||input, w=input.words
  const get=id=>document.getElementById(id)
  const click=id=>get(id).click()
  const step=i=>document.querySelector('[data-step="'+i+'"]').click()
  const check=(condition,message)=>{if(!condition)throw Error(message+' / '+get('status').textContent)}
  const wait=async predicate=>{
    for(let i=0;i<100;i++){
      if(predicate())return
      await new Promise(resolve=>setTimeout(resolve,50))
    }
    throw Error('Timed out waiting for '+String(predicate)+': '+get('status').textContent+' '+get('draftWarning').textContent)
  }
  const set=(id,value)=>{
    get(id).value=value
    get(id).dispatchEvent(new Event('input',{bubbles:true}))
  }
  const key=(id,value,shift=false)=>get(id).dispatchEvent(new KeyboardEvent('keydown',{key:value,shiftKey:shift}))
  const file=blob=>{
    const transfer=new DataTransfer()
    transfer.items.add(new File([blob],'test.png',{type:'image/png'}))
    get('file').files=transfer.files
    get('file').dispatchEvent(new Event('change'))
  }
  check(w ? get('metrics').textContent.length>0 : get('metrics').textContent.includes('%'),'No initial estimate')
  const initial=get('metrics').textContent
  set('height',17)
  check(initial!==get('metrics').textContent,'Height has no effect')
  click('before')
  check(get('compare').value==='100' && get('divider').hidden,'Before')
  click('after')
  check(get('compare').value==='0','After')
  set('compare',42)
  check(get('divider').style.left==='42%','Divider')
  file(new Blob(['wrong type']))
  await wait(()=>get('status').textContent.includes(w?.issue.invalid??'JPEG'))
  file(new Blob([new Uint8Array(25*1024*1024)]))
  await wait(()=>get('status').textContent.includes(w?.issue.size??'24 MB'))
  const image=document.createElement('canvas')
  image.width=1200
  image.height=800
  const ctx=image.getContext('2d')
  ctx.fillStyle='#abcdef'
  ctx.fillRect(0,0,1200,800)
  ctx.fillStyle='#e92367'
  ctx.fillRect(720,0,480,320)
  ctx.fillStyle='#257445'
  ctx.fillRect(0,480,480,320)
  file(await new Promise(resolve=>image.toBlob(resolve)))
  await wait(()=>document.body.dataset.step==='1')
  click('find')
  await wait(()=>get('status').textContent.includes(w?.issue.empty??'Type'))
  set('query','Example plaza')
  check(!window.queries.length,'Premature request')
  click('find')
  await wait(()=>get('planLabel').textContent===(w?.plan??'Site plan'))
  check(window.queries.length===3,'Unexpected request count')
  click('find')
  await wait(()=>!get('find').disabled)
  check(window.queries.length===3,'Missing cache')
  set('floor',4)
  check(+get('eye').value===13.5,'Floor')
  set('floor',5)
  click('mapIn')
  key('map','Enter')
  click('mapFit')
  click('next')
  check(document.body.dataset.step==='2','Window missing')
  const tap=(id,x,y)=>{
    const c=get(id)
    const rect=c.getBoundingClientRect()
    // CDP, Playwright and pen events dispatch different pointer IDs. A
    // synthetic pointer does not participate in browser pointer capture.
    const args={clientX:rect.x+c.clientWidth/2+x*c.clientWidth,clientY:rect.y+c.clientHeight/2+y*c.clientWidth,
      pointerId:0,button:0,isPrimary:true,bubbles:true}
    for(const event of ['pointerdown','pointerup'])c.dispatchEvent(new PointerEvent(event,args))
  }
  for (const [e,n,h] of roofs) {
    tap('map',e/230,-n/230)
    check(+get('known').value===h,'Incorrect roof height '+get('known').value)
    tap('photo',.91*e/n,.91*(16.5-h)/n)
    click('next')
  }
  check(document.body.dataset.step==='3','Camera fit')
  for(const [x,y] of [[-9,78],[12,78],[12,96],[-9,96]])tap('map',x/230,-y/230)
  set('tall',35)
  click('finish')
  click('next')
  const metric=get('metrics').textContent
  const distance=new Intl.NumberFormat(document.documentElement.lang,{minimumFractionDigits:1}).format(78)
  check((w?metric.includes(distance):metric.startsWith('78.0 m') && metric.includes('%'))&&!get('save').hidden,'Estimate '+metric)
  step(4)
  set('brush',10)
  key('photo','Enter')
  check(get('metrics').textContent!==metric,'No change after brush')
  click('undoBrush')
  check(get('metrics').textContent===metric,'Undo')
  step(0)
  await new Promise(resolve=>setTimeout(resolve,250))
  check(!get('draftWarning').textContent,'Draft did not save')
  return metric
}

// Verify the actual rendered photo and orange estimate after an offline
// reload. Distinct colour patches catch a blank, stale or flipped image.
export function checkRestored(input) {
  const expected=input.expected||input, yours=input.yours||'Your photo'
  const get=id=>document.getElementById(id)
  if(get('metrics').textContent!==expected || get('sample').textContent!==yours ||
     get('draftWarning').textContent || get('save').hidden) throw Error('Missing photo draft or estimate')
  const c=get('photo')
  const ctx=c.getContext('2d')
  const pixel=(x,y)=>ctx.getImageData(Math.floor(x*c.width),Math.floor(y*c.height),1,1).data
  for(const [x,y,rgb] of [[.2,.2,[171,205,239]],[.8,.2,[233,35,103]],[.2,.8,[37,116,69]]]) {
    const sample=pixel(x,y)
    if(rgb.some((v,i)=>Math.abs(v-sample[i])>10))throw Error('Wrong photo patch '+x+','+y+' = '+sample)
  }
  const [r,g,b]=pixel(.5,.5)
  if(r<=g || r<=b)throw Error('Missing building overlay')
  return expected
}
