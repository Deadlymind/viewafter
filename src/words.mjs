import english from './en.mjs'
import {render} from './screen.mjs'

export const locale='en'
export const pseudo=typeof location!=='undefined' && new URL(location.href).searchParams.get('lang')==='zz'

const wrap=text=>pseudo?'⟦'+text+'⟧':text
function visit(obj,convert){
  if(Array.isArray(obj))return obj.map(s=>visit(s,convert))
  if(typeof obj==='object')return Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,visit(v,convert)]))
  return typeof obj==='string'?convert(obj):obj
}
export function escape(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
export function textFor(table,language){
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:2,useGrouping:false})
  const fixed=new Intl.NumberFormat(language,{minimumFractionDigits:1,maximumFractionDigits:1})
  const percent=new Intl.NumberFormat(language,{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1})
  const rules=new Intl.PluralRules(language)
  const fill=(key,params)=>{
    const msg=table[key]
    const pattern=typeof msg==='object'?(msg[rules.select(params.count)]??msg.other):msg
    return pattern.replace(/\{(\w+)\}/g,(_,name)=>{
      const value=params[name]
      if(value===undefined)throw Error(key+'/'+name)
      return typeof value==='number'?number.format(value):value
    })
  }
  return {...table, numeric:value=>number.format(value),
    metres:value=>fill('metres',{value}),
    mismatch:i=>fill('mismatch',{corner:i+1}),
    building:number=>fill('building',{number}),
    sampleDate:(month,hour)=>fill('sampleDate',{month,hour}),
    cameraLine:(eye,floor)=>fill('cameraLine',{eye,floor}),
    siteLine:(number,height,grade,finish)=>fill('siteLine',{number,height,grade,finish}),
    sunAssumption:latitude=>fill('sunAssumption',{latitude}),
    height:height=>fill('height',{height}),
    camera:f=>fill('camera',{angle:Math.round(2*Math.atan(.5/f)*180/Math.PI)}),
    fraction:v=>v>0 && v<.05?fill('tiny',{percent:percent.format(.001)}):percent.format(v/100),
    marker:i=>fill('marker',{number:i+1}),
    matched:count=>fill('matched',{count,total:4}),
    location:(corner,place)=>fill('location',{corner,place}),
    results:(d,percent)=>fill('results',{distance:fixed.format(d),percent}),
    meterTip:(x,y)=>fill('meterTip',{east:fixed.format(x),north:fixed.format(y)}),
    next:i=>[null,table.nextCorners,table.nextBuilding,table.nextEstimate,table.nextEstimate][i]
  }
}
export const words=textFor(visit(english,wrap),locale)
export const pageMarkup=modern=>render(visit(words,escape),modern)
export const markup=pageMarkup(typeof document!=='undefined'&&document.documentElement.dataset.look==='new')
