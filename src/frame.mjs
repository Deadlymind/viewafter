// Both pages share this module. The server can return either page at /.
export const modern = document.documentElement.dataset.look==='new';
const look=modern?'new':'classic';
const here=new URL(location.href);
const requested=here.searchParams.get('look');
let owned=false;
try { owned=/(^|\s*;\s*)loadout-look=new(?:;|$)/.test(document.cookie); } catch {}
const secure=location.protocol==='https:'?'; Secure':'';
const onSite=location.hostname.endsWith('.deadlymind.com');
const parent=onSite?'; Domain=deadlymind.com':'';
function settle(value){
  try {
  const cookie='; Path=/; SameSite=Lax'+secure;
  if(value==='classic'||value==='new-kept'){
    document.cookie='loadout-look=; Max-Age=0'+cookie;
    document.cookie='loadout-look='+(value==='classic'?'; Max-Age=0':'new; Max-Age=31536000')+parent+cookie;
  } else if(value==='new'&&!owned)document.cookie='loadout-look=new-visit'+cookie;
  } catch { /* explicit links also work without cookies */ }
}
if(requested){
  settle(requested);
  here.searchParams.delete('look');
  history.replaceState(history.state,'',here);
}
if(modern) addEventListener('appinstalled',()=>settle('new-kept'));

export function shareURL(hash=location.hash) {
  const url=new URL(location.pathname,location.origin);
  if(modern) url.searchParams.set('look','new');
  url.hash=hash;
  return url.href;
}
export function mountFrame(w,{onLanguage,languages={"en":"English","fr":"Français","ar":"العربية","tr":"Türkçe","es":"Español","de":"Deutsch","it":"Italiano","pt":"Português","nl":"Nederlands","pl":"Polski","ru":"Русский","uk":"Українська","hi":"हिन्दी","bn":"বাংলা","id":"Bahasa Indonesia","vi":"Tiếng Việt","ja":"日本語","ko":"한국어","zh":"简体中文","ur":"اردو"},pending=()=>false}={}) {
  const switcher=document.querySelector('[data-switch]');
  const language=document.querySelector('[data-language]');
  const theme=document.querySelector('[data-theme-toggle]');
  if(switcher){
    const prepare=()=>{
      const url=new URL(location.href);
      url.searchParams.set('look',modern?'classic':'new-kept');
      switcher.href=url.href;
      switcher.target=pending()?'_blank':'_self';
    };
    prepare();
    switcher.title=switcher.ariaLabel=modern?w.classicDesign:w.newDesign;
    switcher.addEventListener('focus',prepare);
    switcher.addEventListener('pointerdown',prepare);
    switcher.addEventListener('click',prepare);
  }
  if(language){
    language.replaceChildren();
    language.ariaLabel=w.language;
    language.title=w.language;
    for(const [id,name] of Object.entries(languages)){
      const option=new Option(name,id);
      option.lang=id; option.dir='auto'; language.add(option);
    }
    language.value=document.documentElement.lang;
    language.onchange=()=>{
      if(onLanguage)return onLanguage(language.value);
      const url=new URL(location.href);
      url.searchParams.set('lang',language.value);
      try{localStorage.setItem('loadout.language',language.value);}catch{}
      if(pending()) window.open(url.href,'_blank','noopener');
      else location.replace(url.href);
    };
  }
  if(theme){
    const system=matchMedia('(prefers-color-scheme:dark)');
    const read=()=>{try{return localStorage.getItem('loadout.theme');}catch{return null;}};
    const set=mode=>{
      const dark=mode==='dark';
      document.documentElement.dataset.theme=dark?'dark':'light';
      theme.title=theme.ariaLabel=dark?w.dayMode:w.nightMode;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content',getComputedStyle(document.documentElement).backgroundColor);
      window.dispatchEvent(new Event('loadout-theme'));
    };
    const apply=()=>set(read()||(system.matches?'dark':'light'));
    apply();
    theme.onclick=()=>{
      const next=document.documentElement.dataset.theme==='dark'?'light':'dark';
      try{localStorage.setItem('loadout.theme',next);}catch{}
      set(next);
    };
    system.addEventListener('change',apply);
  }
  try { if('serviceWorker' in navigator) {
    const sw=navigator.serviceWorker;
    const tell=()=>sw.controller?.postMessage({type:'page',look,lang:document.documentElement.lang});
    let controlled=!!sw.controller;
    sw.addEventListener('controllerchange',()=>{
      if(controlled && !pending())location.reload();
      else {controlled=true;tell();}
    });
    sw.register('/sw.js',{updateViaCache:'none'}).then(()=>sw.ready).then(tell).catch(()=>{});
    addEventListener('pageshow',tell);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)tell();});
  } } catch { /* storage can be disabled */ }
}
