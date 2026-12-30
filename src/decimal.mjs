// Number inputs in some browsers drop a comma before any input event.
// Keep the original string until a complete decimal can be validated.
export function decimal(raw,min,max,whole=false){
  let text=raw.trim().replace('−','-').replace(/[٫,]/,'.')
  for(const zero of ['٠','۰','०','০']){
    const start=zero.charCodeAt(0)
    text=Array.from(text,c=>{
      const digit=c.charCodeAt(0)-start
      return digit>=0&&digit<=9?String(digit):c
    }).join('')
  }
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text))return null
  const value=Number(text)
  return value>=min&&value<=max&&(!whole||Number.isInteger(value))?value:null
}

export function measuredValue(field){
  if(field.type==='range')return Number(field.value)
  return decimal(field.value,Number(field.min),Number(field.max),field.step==='1')
}

export function showValue(field,value){
  if(field!==document.activeElement){
    field.value=value??''
    field.setCustomValidity('')
  }
  if(field.type==='range')return
  if(value==null)field.removeAttribute('aria-valuenow')
  else field.setAttribute('aria-valuenow',String(value))
}

export function decimalFields(){
  for(const field of document.querySelectorAll('input[type=number]')){
    field.type='text'
    field.dataset.numeric=''
    field.autocomplete='off'
    field.setAttribute('role','spinbutton')
    field.setAttribute('aria-valuemin',field.min)
    field.setAttribute('aria-valuemax',field.max)
    if(field.step==='1')field.inputMode='numeric'
    field.addEventListener('keydown',event=>{
      if(event.key!=='ArrowUp'&&event.key!=='ArrowDown')return
      event.preventDefault()
      const value=measuredValue(field)??0
      field.value=String(Math.min(+field.max,Math.max(+field.min,value+(event.key==='ArrowUp'?1:-1))))
      field.dispatchEvent(new Event('input',{bubbles:true}))
    })
  }
}
