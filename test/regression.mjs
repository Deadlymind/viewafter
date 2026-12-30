// Runs in Playwright and the local phone check. No external traffic.
export async function repairs() {
  const $=id=>document.getElementById(id)
  const step=n=>document.querySelector('button[data-step="'+n+'"]').click()
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  const result={}
  const original=window.fetch.bind(window)
  window.confirm=()=>true
  let answer
  window.fetch=async (url,...opts)=>{
    if(!String(url).startsWith('https:'))return original(url,...opts)
    return new Promise(resolve=>answer=()=>resolve(Response.json([{lat:1,lon:2,display_name:'Private'}])))
  }
  const store=await import('/src/storage.mjs')
  result.largeEnough=[...document.querySelectorAll('button,a,input')].every(node=>{
    const b=node.getBoundingClientRect()
    return !b.width||b.width>=44&&b.height>=44
  })
  // Apply a realistic 2x size to each control individually.
  const controls=[...document.querySelectorAll('nav button,header button,h1')]
  for(const node of controls)node.style.fontSize=2*parseFloat(getComputedStyle(node).fontSize)+'px'
  result.doubleText=controls.every(node=>node.scrollWidth<=node.clientWidth+1)&&document.documentElement.scrollWidth<=innerWidth
  for(const node of controls)node.style.removeProperty('font-size')
  result.firstPicture=(await (await fetch('/')).text()).includes('preview.webp')
  step(2)
  $('remove').click()
  $('recover')?.click()
  for(let i=0;i<150&&!$('progress').textContent.includes('4 of 4');i++)await sleep(20)
  result.undoCorner=$('progress').textContent.includes('4 of 4')
  step(1)
  $('query').value='private roof'
  $('search').requestSubmit()
  for(let i=0;i<150&&!answer;i++)await sleep(20)
  if(!answer)throw Error('Missing simulated request')
  $('erase').click()
  await sleep(100)
  answer()
  await sleep(200)
  result.deleted=!await store.read('q:private roof')
  $('recover')?.click()
  for(let i=0;i<150&&document.body.dataset.step!=='1';i++)await sleep(20)
  result.undoReset=document.body.dataset.step==='1'
  $('after').click()
  await sleep(100)
  const d=await store.read('study')
  d.corners=[]
  await store.save(d)
  return result
}
export function salvaged(){
  return Boolean(document.querySelector('#status')?.textContent && document.querySelector('#progress')?.textContent.includes('0 of 4') && document.querySelector('#photo').width!==300)
}
