// Localised static pages for search engines and link previews. Editing and
// packing use the same screen renderer, including its label escaping.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {languages,loadPack} from './packs.mjs'
import {escape,pageMarkup,textFor} from '../src/words.mjs'

export const origin='https://viewafter.deadlymind.com/'
export function urlFor(lang,modern){
  const url=new URL(origin)
  if(modern)url.searchParams.set('look','new')
  if(lang!=='en')url.searchParams.set('lang',lang)
  return url.href
}
export function localPage(html,pack,modern=false,missing=false){
  const {lang,words:w,forms}=pack
  const langUrl=escape(urlFor(lang,modern))
  const rtl=lang==='ar'||lang==='ur'
  const meta=(name,value)=>{
    const content=new RegExp('((?:property|name)="'+name+'" content=")[^"]*"')
    if(!content.test(html))throw Error('Missing '+name)
    html=html.replace(content,(_,prefix)=>prefix+escape(value)+'"')
  }
  html=html.replace('<html lang="en" dir="ltr"','<html lang="'+lang+'" dir="'+(rtl?'rtl':'ltr')+'"')
    .replace(/<title>.*?<\/title>/,()=>'<title>'+escape(missing?w.notFound:w.title)+'</title>')
  if(missing){
    return html.replace(/<main.*?<\/main>/,()=>'<main class="missing"><h1>'+escape(w.name)+'</h1><h2>'+escape(w.notFound)+'</h2><a href="'+langUrl+'">'+escape(w.return)+'</a></main>')
  }
  const picture=origin+(lang==='en'?'share.png':'social/'+lang+'.jpg')
  for(const key of ['og:title','twitter:title'])meta(key,w.title)
  for(const key of ['description','og:description','twitter:description'])meta(key,w.social)
  for(const key of ['og:image:alt','twitter:image:alt'])meta(key,w.previewAlt)
  for(const key of ['og:image','twitter:image'])meta(key,picture)
  meta('og:url',urlFor(lang,modern))
  const links=['<link rel="canonical" href="'+langUrl+'">']
  for(const code of [...languages,'x-default']){
    const url=escape(urlFor(code==='x-default'?'en':code,modern))
    links.push('<link rel="alternate" hreflang="'+code+'" href="'+url+'">')
  }
  const markup=pageMarkup(modern,textFor(w,lang,forms))
  return html.replace(/<link rel="canonical"[^>]*>/,()=>links.join('\n  '))
    .replace(/<body>[\s\S]*?<\/noscript>/,()=>'<body>'+markup+'\n<noscript>'+escape(w.noScript)+'</noscript>')
}

export async function pack(site='site'){
  for(const modern of [false,true]){
    const base=modern?'_new':''
    for(const name of ['index.html','404.html']){
      const source=await readFile(join(base,name),'utf8')
      for(const lang of languages){
        const dir=join(site,base,lang==='en'?'':'_localized/'+lang)
        const page=localPage(source,await loadPack(lang),modern,name==='404.html')
        await mkdir(dir,{recursive:true})
        await writeFile(join(dir,name),page)
      }
    }
  }
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)await pack()
