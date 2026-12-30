import {path} from './picture.mjs'
import {words} from './words.mjs'

export class Viewport {
  constructor(canvas, photo) {
    this.canvas=canvas
    this.photo=photo
    this.reset()
  }
  reset() {
    this.span=this.photo ? 1 : 230
    this.center=[0,this.photo?0:61]
    this.cursor=null
  }
  scale() { return this.canvas.clientWidth/this.span }
  screen([x,y]) {
    return [this.canvas.clientWidth/2+(x-this.center[0])*this.scale(),
      this.canvas.clientHeight/2+(y-this.center[1])*this.scale()*(this.photo?1:-1)]
  }
  world([x,y]) {
    return [this.center[0]+(x-this.canvas.clientWidth/2)/this.scale(),
      this.center[1]+(y-this.canvas.clientHeight/2)/this.scale()*(this.photo?1:-1)]
  }
  clamp() {
    if (this.photo) {
      const x=(1-this.span)/2, y=x*this.canvas.clientHeight/this.canvas.clientWidth
      this.center=this.center.map((v,i)=> Math.max(i?-y:-x,Math.min(v,i?y:x)))
    } else this.center=this.center.map(v=>Math.max(-360,Math.min(v,360)))
  }
  zoom(factor,focus=this.center) {
    const before=this.span
    this.span = Math.max(this.photo?.06:6,Math.min(this.photo?1:700,this.span*factor))
    this.center=focus.map((v,i)=>v-(v-this.center[i])*this.span/before)
    this.clamp()
  }
  prepare() {
    const c=this.canvas
    const ratio=Math.min(2,window.devicePixelRatio||1)
    const w=Math.round(c.clientWidth*ratio), h=Math.round(c.clientHeight*ratio)
    if(c.width!==w || c.height!==h){c.width=w;c.height=h}
    const g=c.getContext('2d')
    g.setTransform(ratio,0,0,ratio,0,0)
    g.lineJoin=g.lineCap='round'
    return g
  }
}

function dot(g,[x,y],label,selected=false) {
  g.fillStyle=selected?'#f3551c':'#19201e'
  g.strokeStyle='white'
  g.lineWidth=2
  g.beginPath()
  g.arc(x,y,label ? 11 : 5,0,Math.PI*2)
  g.fill()
  g.stroke()
  g.fillStyle='white'
  g.font='bold 12px sans-serif'
  g.textAlign='center'
  if(label) g.fillText(label,x,y+4)
}

function cursor(g,view,data) {
  if(!view.cursor) return
  const [x,y]=view.screen(view.cursor)
  g.save()
  for (const [width,color] of [[3,'white'],[1,'black']]) {
    g.lineWidth=width
    g.strokeStyle=color
    g.beginPath()
    if(view.photo && data.step===4) g.arc(x,y,data.brush*.005*view.scale(),0,2*Math.PI)
    else {
      g.moveTo(x-15,y);g.lineTo(x+15,y)
      g.moveTo(x,y-15);g.lineTo(x,y+15)
    }
    g.stroke()
  }
  g.restore()
}

export function drawPhoto(view,data,image,layer) {
  const g=view.prepare()
  const [x,y]=view.screen([-.5,-image.height/image.width/2])
  const w=view.scale(), h=w*image.height/image.width
  const args=[x,y,w,h]
  g.fillStyle='#fff'
  g.fillRect(0,0,view.canvas.clientWidth,view.canvas.clientHeight)
  g.drawImage(image,...args)
  if(data.step!==2) {
    g.save()
    if(!data.step) {
      g.beginPath()
      g.rect(view.canvas.clientWidth*data.split/100,0,w,h)
      g.clip()
    }
    g.drawImage(layer,...args)
    g.restore()
  } else {
    data.corners.forEach((c,i)=>{
      if(c.tap) dot(g,view.screen(c.tap),words.numeric(i+1),i===data.index)
    })
  }
  cursor(g,view,data)
}

export function drawMap(view,data,fit) {
  const g=view.prepare(), W=view.canvas.clientWidth,H=view.canvas.clientHeight
  const S=view.scale(), to=p=>view.screen(p)
  const grid=[.25,.5,1,2,5,10,20,50,100].find(n=>S*n>16)||100
  g.fillStyle='#efece2'
  g.fillRect(0,0,W,H)
  const [x0,y0]=to([0,0])
  const step=S*grid
  for(let x=x0%step;x<W;x+=step) path(g,[[x,0],[x,H]],null,'#ddd9ce',.6,false)
  for(let y=y0%step;y<H;y+=step) path(g,[[0,y],[W,y]],null,'#ddd9ce',.6,false)
  if(data.map) {
    const {roads,water,greens,blocks}=data.map
    for(const {points} of water) path(g,points.map(to),'#a9cbd6')
    for(const {points} of greens) path(g,points.map(to),'#cbdabc')
    for(const {points,width} of roads) path(g,points.map(to),null,'#fffef8',width*S,false)
    for(const {points} of blocks) path(g,points.map(to),'#d0cdbf','#aaa796',.7)
    const labels=new Set()
    for(const {points,name} of roads) {
      if(!name || labels.has(name)) continue
      const [x,y]=to(points[Math.floor(points.length/2)])
      if(x<0||y<0||x>W||y>H) continue
      if([...labels].length>8) break
      g.font='11px sans-serif'
      g.fillStyle='#66675d'
      g.fillText(name,x,y)
      labels.add(name)
    }
  }
  if (data.window && fit.camera) {
    const [theta,,,f]=fit.camera
    const arc=Math.atan(.5/f)
    const rays=[-1,1].map(i=>to([data.window[0]+Math.sin(theta+i*arc)*160,data.window[1]+Math.cos(theta+i*arc)*160]))
    const origin=to(data.window)
    const grad=g.createLinearGradient(origin[0],origin[1],(rays[0][0]+rays[1][0])/2,(rays[0][1]+rays[1][1])/2)
    grad.addColorStop(0,'#6888a382')
    grad.addColorStop(1,'#6888a30e')
    g.setLineDash([5,4])
    path(g,[rays[0],origin,rays[1]],grad,'#49647b',1.4,false)
    g.setLineDash([])
  }
  if(data.step===2) {
    for(const {points} of data.map?.blocks??[]) for(const p of points) {
      const [x,y]=to(p)
      g.fillStyle='#555851'
      g.fillRect(x-1.5,y-1.5,3,3)
    }
    data.corners.forEach((c,i)=>{
      if(c.place) dot(g,to(c.place),words.numeric(i+1),i===data.index)
    })
  }
  for(const other of data.others)path(g,other.outline.map(to),'#566680aa','#30445f',2)
  const outline=data.outline.map(to)
  path(g,outline,data.done?'#ff662eaf':null,'#cb4011',2,data.done)
  if(data.step===3 || !data.step) for (const p of outline) dot(g,p,null,true)
  if(data.window) {
    const [x,y]=to(data.window)
    dot(g,[x,y],words.eyeMark)
  }
  const distance=grid*2
  g.font='bold 10px sans-serif'
  const bar=Math.max(distance*S,g.measureText(words.metres(distance)).width)
  g.fillStyle='#fffef5ed'
  g.fillRect(10,H-36,bar+16,30)
  path(g,[[18,H-16],[18,H-12],[18+distance*S,H-12],[18+distance*S,H-16]],null,'#262b2d',1.4,false)
  g.fillStyle='#262b2d'
  g.textAlign='center'
  g.fillText(words.metres(distance),18+bar/2,H-19)
  g.font='bold 11px monospace'
  g.fillText(words.north,23,22)
  path(g,[[23,24],[17,41],[23,37],[29,41]],'#222f31')
  cursor(g,view,data)
}

export function interact(view,{act,move,render,finish,mode}) {
  const c=view.canvas
  const pos=e=>{
    const b=c.getBoundingClientRect()
    return [e.clientX-b.left,e.clientY-b.top]
  }
  let down
  c.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || mode()==='none') return
    if(e.isTrusted)c.setPointerCapture(e.pointerId)
    view.cursor=null
    const p=pos(e)
    down={p, origin:view.center, mode:mode(), dragged:false}
    if (['brush','compare'].includes(down.mode)) act(view.world(p))
  })
  c.addEventListener('pointermove',e=>{
    const p=pos(e)
    if(!e.isPrimary) return
    if(!down) {
      if (mode()==='brush' && e.pointerType==='mouse') {view.cursor=view.world(p);render()}
      return
    }
    const dx=p[0]-down.p[0],dy=p[1]-down.p[1]
    if (['brush','compare'].includes(down.mode)) move(view.world(p))
    else if(Math.hypot(dx,dy)>4 || down.dragged) {
      down.dragged=true
      view.center=[down.origin[0]-dx/view.scale(),down.origin[1]+(view.photo?-dy:dy)/view.scale()]
      view.clamp()
      render()
    }
  })
  function end(e) {
    if(!down || !e.isPrimary) return
    if(!down.dragged && e.type==='pointerup' && down.mode==='tap') act(view.world(pos(e)))
    down=null
    finish()
  }
  c.addEventListener('pointerup',end)
  c.addEventListener('pointercancel',end)
  c.addEventListener('pointerleave',()=>{if(view.cursor){view.cursor=null;render()}})
  c.addEventListener('wheel',e=>{
    if(e.ctrlKey || !['tap','pan'].includes(mode())) return
    e.preventDefault()
    view.zoom(e.deltaY>0?1.3:1/1.3,view.world(pos(e)))
    render()
  },{passive:false})
  c.addEventListener('blur',()=>{view.cursor=null;render()})
  c.addEventListener('keydown',e=>{
    const type=mode()
    if(type==='none') return
    const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}
    const delta=arrows[e.key]
    if(delta && type==='compare') move([Math.sign(delta[0]||-delta[1]),null])
    else if(delta) {
      const old=view.screen(view.cursor||view.center)
      const p=old.map((v,i)=>v+delta[i]*(e.shiftKey?15:1))
      view.cursor=view.world(p)
      if(type==='pan' || p[0]<0||p[1]<0||p[0]>c.clientWidth||p[1]>c.clientHeight) {
        view.center=view.cursor
        view.clamp()
        view.cursor=null
      }
    } else if((e.key==='+'||e.key==='-') && type!=='compare') view.zoom(e.key==='+'?.6:1/.6,view.cursor||view.center)
    else if((e.key==='Enter'||e.key===' ') && (type==='tap'||type==='brush')) act(view.cursor||view.center)
    else return
    e.preventDefault()
    render()
    finish()
  })
}
