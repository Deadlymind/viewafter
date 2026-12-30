import {choose,locale,pageMarkup,usePack,words} from './words.mjs'
import {modern,shareURL} from './frame.mjs'

// Translate the existing DOM in place. The template supplies only static
// text and labels. Canvases, inputs, search results and dialogs stay mounted.
function labels(target,source){
  for(const name of ['alt','aria-label','placeholder']){
    if(source.hasAttribute?.(name))target.setAttribute(name,source.getAttribute(name))
  }
  const texts=node=>Array.from(node.childNodes).filter(n=>n.nodeType===3&&n.data.trim())
  const current=texts(target)
  texts(source).forEach((n,i)=>{if(current[i])current[i].data=n.data})
  Array.from(source.children).forEach((node,i)=>labels(target.children[i],node))
}

function head(){
  document.title=words.title
  const pageURL=new URL(shareURL(''))
  if(locale!=='en')pageURL.searchParams.set('lang',locale)
  document.querySelector('link[rel="canonical"]').href=pageURL.href
  document.querySelector('meta[property="og:url"]').content=pageURL.href
  const image=locale==='en'?'/share.png':'/social/'+locale+'.jpg'
  for(const meta of document.querySelectorAll('meta[property="og:image"],meta[name="twitter:image"]')){
    meta.content=new URL(image,pageURL).href
  }
  for(const key of ['description','og:description','twitter:description','og:title','twitter:title','og:image:alt','twitter:image:alt']){
    const meta=document.querySelector('meta[name="'+key+'"],meta[property="'+key+'"]')
    if(meta)meta.content=key.endsWith(':alt')?words.previewAlt:key.endsWith(':title')?words.title:words.social
  }
}

export function arrive(){
  head()
  const template=document.createElement('template')
  template.innerHTML=pageMarkup(modern)
  labels(document.body,template.content)
  globalThis.loadoutShow?.()
}

export function languages(changed){
  const menu=document.querySelector('[data-language]')
  const select=()=>[menu,...document.querySelectorAll('[data-choose]')]
  let generation=0
  const change=async lang=>{
    if(!Array.from(menu.options).some(opt=>opt.value===lang))return
    const id=++generation
    let pack
    try{pack=await choose(lang)}catch{pack=await choose('en')}
    if(id!==generation)return
    usePack(pack)
    const page=document.documentElement
    page.lang=locale
    page.dir=['ar','ur'].includes(locale)?'rtl':'ltr'
    const url=new URL(location.href)
    url.searchParams.set('lang',locale)
    history.replaceState(history.state,'',url)
    try{localStorage.setItem('loadout.language',locale)}catch{}
    arrive()
    for(const el of select()){
      el.value=locale
      el.title=words.language
    }
    const switcher=document.querySelector('[data-switch]')
    switcher.title=modern?words.classicDesign:words.newDesign
    const toggle=document.querySelector('[data-theme-toggle]')
    if(toggle)toggle.title=toggle.ariaLabel=page.dataset.theme==='dark'?words.dayMode:words.nightMode
    try{navigator.serviceWorker?.controller?.postMessage({type:'page',look:modern?'new':'classic',lang:locale})}catch{}
    changed()
  }
  for(const dialog of document.querySelectorAll('[data-choose]')){
    dialog.replaceChildren(...Array.from(menu.options,option=>option.cloneNode(true)))
    dialog.title=words.language
    dialog.value=locale
    dialog.onchange=()=>change(dialog.value)
  }
  return change
}
