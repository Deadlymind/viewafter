export async function controls(){
  const $=key=>document.getElementById(key)
  const act=key=>$(key).click()
  const set=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new Event('change'))}
  const check=(ok,message)=>{if(!ok)throw Error(message)}
  const wait=async fn=>{
    for(let i=0;i<100;i++){
      if(fn())return
      await new Promise(r=>setTimeout(r,40))
    }
    throw Error('Waiting '+fn+' / '+$('status').textContent)
  }
  const old=window.confirm
  window.confirm=()=>true
  const metric=$('metrics').textContent
  const colours=[]
  act('after')
  for(const kind of ['model','brick','plaster','glass']){
    set('finishType',kind)
    const canvas=$('photo')
    colours.push(canvas.getContext('2d').getImageData(canvas.width/2,canvas.height/2,1,1).data.join(','))
  }
  check(new Set(colours).size===4,'Material colours')
  act('sun')
  check($('hours').children.length===325 && $('hours').querySelector('.blocked')?.offsetWidth>0,'Sun grid')
  $('sunlight').close()
  act('addSite')
  check(document.body.dataset.step==='3','Add building')
  for(const [u,v] of [[-.11,.08],[-.02,.08],[-.02,-.02],[-.11,-.02]]){
    const c=$('map'),b=c.getBoundingClientRect()
    for(const type of ['pointerdown','pointerup'])c.dispatchEvent(new PointerEvent(type,{
      clientX:b.x+b.width*(.5+u),clientY:b.y+b.height/2+b.width*v,button:0,isPrimary:true
    }))
  }
  set('finishType','brick')
  act('finish')
  act('next')
  const after=$('metrics').textContent
  check($('site').length===2 && after!==metric&&after.includes('%'),'Second outline')
  set('site',0)
  check($('finishType').value==='glass','Selected first')
  set('site',1)
  check($('finishType').value==='brick','Selected second')
  dispatchEvent(new Event('beforeprint'))
  check($('sheet').querySelectorAll('canvas').length===2 && $('sheet').innerText.includes(after),'Comparison sheet')
  check($('sheet').querySelector('.printedHours')?.children.length===325,'Print hours')
  const original=HTMLAnchorElement.prototype.click
  let blob
  HTMLAnchorElement.prototype.click=function(){blob=fetch(this.href).then(r=>r.blob())}
  act('export')
  HTMLAnchorElement.prototype.click=original
  const file=await blob
  act('deleteSite')
  check($('site').length===1,'Removal')
  act('recover')
  await wait(()=>$('site').length===2)
  act('deleteSite')
  function fileInput(blob){
    const files=new DataTransfer()
    files.items.add(new File([blob],'study.viewafter'))
    $('project').files=files.files
    $('project').dispatchEvent(new Event('change'))
  }
  fileInput(new Blob(['Bad file']))
  await wait(()=>$('status').textContent.includes('48 MB'))
  check($('site').length===1,'Lost work')
  fileInput(file)
  await wait(()=>$('site').length===2)
  check($('metrics').textContent===after,'Reopened file')
  window.confirm=old
  return {metric,after,colours}
}
