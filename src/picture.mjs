import {gap} from './plan.mjs'
import {project} from './camera.mjs'
import {words} from './words.mjs'

export function surface(width,height) {
  const c=document.createElement('canvas')
  c.width=width
  c.height=height
  return c
}

export async function photo(file) {
  if (!file.size || file.size>24*1024*1024) throw new Error('size')
  const bytes = new DataView(await file.slice(0,1024*1024).arrayBuffer())
  let width=0,height=0
  try {
    if (bytes.getUint32(0)===0x89504e47) {
      width=bytes.getUint32(16)
      height=bytes.getUint32(20)
    } else if (bytes.getUint16(0)===0xffd8) {
      let at=2
      while (at<bytes.byteLength-9 && bytes.getUint8(at)===255) {
        const code=bytes.getUint8(at+1)
        if ([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(code)) {
          height=bytes.getUint16(at+5)
          width=bytes.getUint16(at+7)
          break
        }
        at+=2+bytes.getUint16(at+2)
      }
    } else if(bytes.getUint32(8)===0x57454250) {
      const type=bytes.getUint32(12)
      if(type===0x56503858) {
        width=1+(bytes.getUint32(24,true)&0xffffff)
        height=1+(bytes.getUint32(27,true)&0xffffff)
      } else if(type===0x5650384c) {
        const bits=bytes.getUint32(21,true)
        width=(bits&16383)+1
        height=((bits>>14)&16383)+1
      } else if(type===0x56503820) {
        width=bytes.getUint16(26,true)&16383
        height=bytes.getUint16(28,true)&16383
      }
    }
  } catch {}
  if (!width || !height || width<48 || height<48) throw new Error('invalid')
  if (width*height>50e6 || Math.max(width/height,height/width)>5) throw new Error('size')
  const uri=URL.createObjectURL(file)
  try {
    const img=new Image()
    img.src=uri
    await img.decode()
    const scale=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight))
    const canvas=surface(Math.round(img.naturalWidth*scale),Math.round(img.naturalHeight*scale))
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
    return canvas
  } finally { URL.revokeObjectURL(uri) }
}

export function path(ctx,points,fill,line,thickness=1,closed=true) {
  if(!points.length) return
  ctx.beginPath()
  ctx.moveTo(points[0][0],points[0][1])
  for(let i=1;i<points.length;i++) ctx.lineTo(points[i][0],points[i][1])
  if(closed) ctx.closePath()
  if(fill) {ctx.fillStyle=fill;ctx.fill()}
  if(line) {ctx.lineWidth=thickness;ctx.strokeStyle=line;ctx.stroke()}
}
export const local = (canvas,[u,v])=> [canvas.width*(u+.5),canvas.height/2 + canvas.width*v]

export function applyBrush(ctx,{points,radius}) {
  const scale=ctx.canvas.width
  ctx.save()
  ctx.globalCompositeOperation='destination-out'
  ctx.lineWidth=2*radius*scale
  ctx.lineCap=ctx.lineJoin='round'
  ctx.beginPath()
  const [x,y]=local(ctx.canvas,points[0])
  ctx.moveTo(x,y)
  ctx.lineTo(x+.01,y)
  for (const p of points) ctx.lineTo(...local(ctx.canvas,p))
  ctx.stroke()
  ctx.restore()
}

function shell(ctx,data,fit) {
  const {width}=ctx.canvas
  const draw=p=>local(ctx.canvas,p)
  const bottom=fit.low.map(draw), top=fit.high.map(draw)
  const faces=bottom.map((_,i)=>i).sort((a,b)=>{
    const depth=i=>fit.low[i][2]+fit.low[(i+1)%bottom.length][2]
    return depth(b)-depth(a)
  })
  const fine=width/1250
  ctx.lineJoin='round'
  const floors=Math.min(80,Math.round(data.height/3))
  const [x,y]=data.window
  const at=(i,h)=>draw(project(fit.camera,[data.outline[i][0]-x,data.outline[i][1]-y,data.grade-data.eye+h]))
  const horizontal=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
  for(const i of faces) {
    const j=(i+1)%bottom.length
    const contour=[top[i],top[j],bottom[j],bottom[i]]
    const side=Math.abs(top[j][1]-top[i][1])>Math.abs(top[j][0]-top[i][0])*.19
    const gradient=ctx.createLinearGradient(...top[i],...bottom[i])
    const faces={
      brick: ['#bb6749','#86432f','#844531','#502922'],
      plaster:['#fff7da','#cdbda7','#b4a99c','#877b75'],
      glass:['#d3f5ff','#367392','#57849a','#203e59'],
      model:['#ff874a','#f45121','#d84f25','#a7311b']
    }
    const colours=faces[data.finish||'model']
    gradient.addColorStop(0,colours[side?2:0])
    gradient.addColorStop(1,colours[side?3:1])
    path(ctx,contour,gradient,'#fff4df',fine*1.6)
    ctx.save()
    ctx.clip()
    for(let k=1;k<floors;k++){
      const h=data.height*k/floors
      path(ctx,[at(i,h),at(j,h)],null,'#ffe5c4bb',fine,false)
    }
    const bays=Math.min(50,Math.round(gap(data.outline[i],data.outline[j])/3))
    for(let k=1;k<bays;k++) {
      path(ctx,[horizontal(top[i],top[j],k/bays),horizontal(bottom[i],bottom[j],k/bays)],null,'#ffe8cd77',fine*.8,false)
    }
    if(data.finish==='glass'){
      for(let k=0;k<bays;k++){
        const a=(k+.03)/bays,b=(k+.96)/bays
        path(ctx,[horizontal(top[i],top[j],a),horizontal(top[i],top[j],b),
          horizontal(bottom[i],bottom[j],b),horizontal(bottom[i],bottom[j],a)],
          ['#1641562b','#d5faff20','#ffffff35'][k%3])
      }
    }else if(data.finish==='plaster'||data.finish==='brick'){
      // Interpolate along the wall at each storey, keeping the perspective
      // of the projected horizontal edges.
      const p=(t,h)=>horizontal(at(i,h),at(j,h),t)
      const baysShown=Math.max(1,bays)
      const n=Math.max(1,floors)
      for(let k=0;k<n;k++){
        const z=h=>data.height*(k+h)/n
        if(data.finish==='brick'){
          for(let row=1;row<=10;row++){
            const h=z(row/10)
            path(ctx,[at(i,h),at(j,h)],null,'#e4b39473',fine*.65,false)
          }
        }
        for(let l=0;l<baysShown;l++){
          const a=(l+.23)/baysShown,b=(l+.77)/baysShown
          const low=z(.22),high=z(.82)
          path(ctx,[p(a,low),p(b,low),p(b,high),p(a,high)],side?'#202e37':'#425967','#f7f0df',fine*1.15)
          path(ctx,[p((a+b)/2,low),p((a+b)/2,high)],null,'#fff9df',fine,false)
        }
      }
    }else if(side) {
      for(let t=-ctx.canvas.height;t<width;t+=fine*7) {
        path(ctx,[[t,ctx.canvas.height],[t+ctx.canvas.height,0]],null,'#ffdeba4a',fine*.7,false)
      }
    }
    ctx.restore()
  }
  if(data.grade + data.height < data.eye) path(ctx,top,data.finish==='model'?'#ffab73':'#858780','#fff4df',fine*2)
  if(data.grade>data.eye) path(ctx,bottom,'#a7311b','#fff4df',fine*2)
}

// Measure occupancy after restoring foreground, independent of wipe position.
// Supersampling is already done by the canvas renderer at photo resolution.
export function building(image,data,fit) {
  const layer=surface(image.width,image.height)
  if (!fit.low) return {layer}
  const ctx=layer.getContext('2d')
  for(const part of fit.parts.slice().sort((a,b)=>b.fit.distance-a.fit.distance))
    shell(ctx,{...data,...part.site},part.fit)
  if (image.foreground) {
    ctx.globalCompositeOperation='destination-out'
    ctx.drawImage(image.foreground,0,0)
    ctx.globalCompositeOperation='source-over'
  }
  for(const stroke of data.strokes) applyBrush(ctx,stroke)
  ctx.globalAlpha=.89
  ctx.globalCompositeOperation='destination-in'
  ctx.fillRect(0,0,layer.width,layer.height)
  const sample=surface(400,Math.round(400*layer.height/layer.width))
  const s=sample.getContext('2d',{willReadFrequently:true})
  s.drawImage(layer,0,0,sample.width,sample.height)
  const pixels=s.getImageData(0,0,sample.width,sample.height).data
  let area=0
  for(let i=3;i<pixels.length;i+=4) if(pixels[i]>110) area++
  return {layer,percent:100*area/(pixels.length/4)}
}

export function estimate(image,layer) {
  const c=surface(image.width,image.height), g=c.getContext('2d')
  g.drawImage(image,0,0)
  if(layer)g.drawImage(layer,0,0)
  const size=Math.min(c.width/33,c.height/16)
  g.font='bold '+size+'px sans-serif'
  g.direction=document.documentElement.dir==='rtl'?'rtl':'ltr'
  g.textAlign='left'
  const w=g.measureText(words.estimate).width
  g.fillStyle='#19201ef0'
  g.fillRect(size*.6,c.height-size*2.4,Math.min(w+size*1.1,c.width-size*1.2),size*1.8)
  g.fillStyle='white'
  g.font='bold '+size+'px sans-serif'
  g.fillText(words.estimate,size*1.13,c.height-size*1.14,c.width-size*2.3)
  return c
}
export function download(image,layer){
  const c=estimate(image,layer)
  const a=document.createElement('a')
  a.href=c.toDataURL('image/png')
  a.download=words.saveName
  a.click()
}
