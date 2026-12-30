// Walk every stage and modal. Intl dates, pure numbers, links to external
// addresses and text entered by the visitor are not translatable UI.
export async function brackets(){
  const misses=new Set()
  const $=id=>document.getElementById(id)
  const click=id=>$(id).click()
  let inspected=0
  const check=s=>{
    if(!s||!/[a-z]/i.test(s))return
    inspected++
    if(!s.includes('⟦')||!s.includes('⟧'))misses.add(s.trim())
  }
  const scan=()=>{
    check(document.title)
    const items=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
    while(items.nextNode()){
      const parent=items.currentNode.parentElement
      if(parent.closest('script,noscript,#hours,.printedHours,[data-language],[data-choose]'))continue
      check(items.currentNode.nodeValue)
    }
    for(const el of document.querySelectorAll('[placeholder],[title],[aria-label],[alt]')){
      for(const attribute of ['placeholder','title','aria-label','alt'])check(el.getAttribute(attribute))
    }
  }
  if(!$('photo')){scan();return {inspected,misses:[...misses]}}
  window.confirm=s=>{check(s);return true}
  const original=CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.fillText=function(s,...args){check(s);return original.call(this,s,...args)}
  const anchor=HTMLAnchorElement.prototype.click
  HTMLAnchorElement.prototype.click=function(){check(this.download)}
  for(let i=0;i<5;i++){
    document.querySelector('button[data-step="'+i+'"]').click()
    scan()
  }
  document.querySelector('button[data-step="0"]').click()
  for(const [id,modal] of [['help','guide'],['privacy','guide'],['sun','sunlight']]){
    click(id);scan();$(modal).close()
  }
  click('save')
  click('export')
  dispatchEvent(new Event('beforeprint'));scan()
  click('editPlan');click('clear');click('next');scan()
  click('remove');scan()
  click('find')
  await new Promise(r=>setTimeout(r,50))
  scan()
  click('erase')
  CanvasRenderingContext2D.prototype.fillText=original
  HTMLAnchorElement.prototype.click=anchor
  return {inspected,misses:[...misses]}
}
