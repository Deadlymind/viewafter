// Same full interaction in all three engines. Use only rendered UI and saved answers.
export async function checkStudy(roofs) {
  const get=id=>document.getElementById(id)
  const click=id=>get(id).click()
  const step=i=>document.querySelector('[data-step="'+i+'"]').click()
  const check=(condition,message)=>{if(!condition)throw Error(message+' / '+get('status').textContent)}
  const wait=async predicate=>{
    for(let i=0;i<100;i++){
      if(predicate())return
      await new Promise(resolve=>setTimeout(resolve,50))
    }
    throw Error('Timed out: '+get('status').textContent)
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
  check(get('metrics').textContent.includes('%'),'No initial estimate')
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
  await wait(()=>get('status').textContent.includes('JPEG'))
  file(new Blob([new Uint8Array(25*1024*1024)]))
  await wait(()=>get('status').textContent.includes('24 MB'))
  const image=document.createElement('canvas')
  image.width=1200
  image.height=800
  const ctx=image.getContext('2d')
  ctx.fillStyle='#abcdef'
  ctx.fillRect(0,0,1200,800)
  file(await new Promise(resolve=>image.toBlob(resolve)))
  await wait(()=>document.body.dataset.step==='1')
  click('find')
  await wait(()=>get('status').textContent.includes('Type'))
  set('query','Example plaza')
  check(!window.queries.length,'Premature request')
  click('find')
  await wait(()=>get('planLabel').textContent==='Site plan')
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
  check(metric.startsWith('78.0 m') && metric.includes('%')&&!get('save').hidden,'Estimate '+metric)
  step(4)
  set('brush',10)
  key('photo','Enter')
  check(get('metrics').textContent!==metric,'No change after brush')
  click('undoBrush')
  check(get('metrics').textContent===metric,'Undo')
  step(0)
  await new Promise(resolve=>setTimeout(resolve,250))
  return metric
}
