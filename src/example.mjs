import {exampleCamera,samplePlan} from './plan.mjs'
import {project} from './camera.mjs'
import {surface,path,local} from './picture.mjs'

// Original, seeded illustration. Only the nearest four reference roofs act
// as landmarks. Their image and plan share the same metric geometry.
export function example() {
  const W=1800,H=1200
  const canvas=surface(W,H)
  let g=canvas.getContext('2d',{willReadFrequently:true})
  let seed=620
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const pick=items=>items[Math.floor(rand()*items.length)]
  const shape=(p,c)=>path(g,p,c)
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const oval=(x,y,w,h,color)=>{
    g.beginPath()
    g.ellipse(x,y,w,h,0,0,Math.PI*2)
    g.fillStyle=color
    g.fill()
  }
  const wash=(y1,y2,a,b)=>{
    const grad=g.createLinearGradient(0,y1,0,y2)
    grad.addColorStop(0,a)
    grad.addColorStop(1,b)
    return grad
  }
  box(0,0,W,H,wash(0,490,'#83b2c0','#ffdda0'))
  oval(409,207,74,74,'#fff5ca')
  for(const [x,y,w] of [[53,138,248],[615,103,199],[1335,195,402],[1654,76,273],[209,298,380]]) {
    for(let j=0;j<50;j++) {
      const t=rand()
      oval(x+w*t,y+5*rand(),w*rand()*.23,1+Math.sin(t*Math.PI)*(13+7*Math.cos(23*t))*rand(),'#fff4d6a9')
    }
  }
  for(let i=0;i<8;i++) {
    const x=487+rand()*145, y=165+rand()*79, h=3+rand()*6
    path(g,[[x-h,y-h*.55],[x,y],[x+h*1.2,y-h*.8]],null,'#36423f',2,false)
  }
  const hills=['#b8b69d','#98a69e','#7a9591','#587c7d']
  for(let i=0;i<4;i++) {
    const pts=[[0,700]]
    for(let x=0;x<=W;x+=4) {
      const y=350+i*50+Math.sin(x*.007+i*5)*42+Math.cos(.02*x+i*3)*11+rand()*7
      pts.push([x,y])
    }
    shape([...pts,[W,700]],hills[i])
  }
  box(0,510,W,700,wash(510,1200,'#729075','#bda679'))
  for(let row=0;row<5;row++){
    for(let x=-60;x<1900;) {
      const w=(18+rand()*65)*(1+row*.2)
      const y=500+row*32-90*rand()+Math.sin(x*.009)*23
      const wall=pick(['#eed7ad','#f6d799','#e1b887','#ddad7b','#aa9d83','#f4e1b9'])
      box(x,y,w,130,wall)
      shape([[x+w*.7,y],[x+w,y-10],[x+w,y+130],[x+w*.7,y+130]],'#806c5f')
      shape([[x-4,y],[x+w*.3,y-14],[x+w+4,y-12],[x+w*.7,y+2]],pick(['#bd6749','#b88366','#825a49']))
      for(let r=0;r<6;r++) for(let a=x+5;a<x+w*.61;a+=w*.23) box(a,y+6+r*18,w*.082,10,'#455053bb')
      if(rand()>.45) oval(x,y+87,31,53,pick(['#436455','#687751','#5c745b']))
      x+=w
    }
  }
  // A bell tower across the valley.
  const tx=390,ty=314
  box(tx,ty,62,230,'#f4d09e')
  box(tx+43,ty,19,230,'#aa7555')
  for (let i=0;i<2;i++){
    oval(tx+12+i*18,ty+27,6,9,'#604638')
    box(tx+6+i*18,ty+27,12,25,'#604638')
  }
  box(tx-4,ty+55,70,7,'#f9ddb5')
  box(tx-6,ty-5,74,10,'#ffe5ae')
  oval(tx+22,ty+86,16,16,'#996546')
  oval(tx+22,ty+86,13,13,'#fbe6ae')
  path(g,[[tx+22,ty+78],[tx+22,ty+86],[tx+29,ty+89]],null,'#302b28',2,false)
  shape([[tx-4,ty-5],[tx+30,ty-85],[tx+68,ty-5]],'#965639')
  shape([[tx+30,ty-85],[tx+68,ty-5],[tx+45,ty-5]],'#703c2f')
  box(tx+29,ty-98,2,22,'#523425')

  function cypress(x,y,h,shade=0) {
    box(x-3,y-h*.6,6,h*.65,'#443c2c')
    const colors=shade?['#1c3d3a','#315446','#546838']:['#22483c','#436548','#75803d']
    for(let i=0;i<220;i++) {
      const t=rand(), r=Math.pow(Math.sin(t*Math.PI),.5)*h*.073
      const d=rand()-.5
      oval(x+r*d*1.7,y-h*(1-t*.88),r*(.4+rand()*.52)+1,h*.05,colors[d<-.35?2:d<0?1:0])
    }
  }
  function tree(x,y,r,dark=false) {
    box(x-r*.06,y,r*.12,r*1.65,'#423b31')
    const palette=dark ? ['#132f30','#1d443c','#32614b','#618043','#96a04d'] :
      ['#304a3c','#4b643e','#71803e','#94a649','#c0bd5d']
    oval(x,y,r*.92,r*.85,palette[0])
    for(let i=0;i<105;i++) {
      const angle=rand()*Math.PI*2, len=Math.sqrt(rand())*.92
      const dx=Math.cos(angle)*len,dy=Math.sin(angle)*len
      const px=x+r*dx, py=y+r*dy*.82
      const tone=Math.max(0,Math.min(2,Math.floor(1.3-dx-dy+rand()*.75)))
      oval(px,py,r*.19,r*.17,palette[tone])
      for(let j=0;j<24;j++) {
        const b=rand()*6.28,l=Math.sqrt(rand())*r*.21
        const u=Math.cos(b)*l,v=Math.sin(b)*l
        oval(px+u,py+v,r*(.014+rand()*.05),r*.035,palette[Math.min(4,tone+(u+v<-.13*r?2:rand()>.5?1:0))])
      }
    }
  }
  for(let i=0;i<40;i++) tree(1800*rand(),625+rand()*55,32+rand()*44)
  for(let i=0;i<38;i++) cypress(1850*rand(),706,83+rand()*136)
  shape([[0,780],[1800,628],[1800,805],[0,1040]],'#c1ad88')
  shape([[0,810],[1800,648],[1800,671],[0,840]],'#f3d197')
  shape([[740,681],[854,680],[1280,1200],[670,1200]],'#e2c293')
  const houses=samplePlan().blocks
  const palettes=[
    ['#edb773','#a56245','#ec8c50'],['#f7d79b','#a37b5c','#c9673f'],
    ['#f8e1b7','#a28871','#c3734a'],['#df8e59','#874b39','#ba563c'],
    ['#f1c996','#9a6749','#ce6e49'],['#e4a270','#915844','#a94f32']
  ]
  function house(i) {
    const {points,height:h}=houses[i]
    const [wall,shade,roof]=palettes[i]
    const point=(k,z)=>local(canvas,project(exampleCamera,[...points[k],z-16.5]))
    const top=points.map((_,k)=>point(k,h))
    const base=points.map((_,k)=>point(k,0))
    const side=i===0||i===1||i===4?1:0, rear=side===1?2:3
    const x=top[0][0],y=top[0][1],w=top[1][0]-x
    const bottom=base[0][1], stride=(bottom-y)/Math.round(h/3.3)
    shape([top[side],top[rear],base[rear],base[side]],shade)
    for(let z=1;z<h-1;z+=3.4) {
      const pair=(z,t)=>point(side,z).map((v,j)=>v*(1-t)+point(rear,z)[j]*t)
      for(let t=.06;t<.9;t+=.22) shape([pair(z,t),pair(z+1.6,t),pair(z+1.6,t+.1),pair(z,t+.1)],'#323e3b')
    }
    box(x,y,w,bottom-y,wall)
    if(h<16.5) {
      shape(top,roof)
      for(let t=0;t<=1;t+=.023){
        const interp=(a,b)=>a.map((v,j)=>v*(1-t)+b[j]*t)
        path(g,[interp(top[0],top[1]),interp(top[3],top[2])],null,'#fda26388',2,false)
      }
      box(x+w*.54,y-w*.088,w*.052,w*.09,wall)
      box(x+w*.53,y-w*.096,w*.07,w*.016,shade)
    }
    box(x,y,w,stride*.16,'#7e432f6b')
    box(x-w*.024,y,w*1.04,stride*.066,roof)
    for(let v=y+stride*.31;v<bottom-stride*.32;v+=stride) {
      for(let k=0;k<5;k++) {
        const u=x+w*(.075+.19*k), a=w*.092,b=stride*.5
        box(u-a*.19,v-a*.11,a*1.38,b+a*.25,'#ffe9bd')
        box(u,v,a,b,pick(['#33494a','#344340','#4f655e','#465156']))
        box(u-a*.25,v,a*.25,b,'#516354')
        box(u+a,v,a*.25,b,'#354a43')
        box(u+a*.43,v,a*.06,b,'#adc1a4')
        box(u,v+b*.36,a,b*.035,'#f7c691')
        if(rand()>.55) {
          box(u-a*.28,v+b*.84,a*1.56,b*.26,'#66412d')
          for(let j=0;j<14;j++) oval(u+rand()*a,v+b*.8+rand()*a*.15,a*.13,a*.07,pick(['#527140','#514d2a','#ce4635']))
        }
      }
      box(x,v+stride*.65,w,stride*.03,'#ffe9bd')
    }
  }
  for(const i of [1,2,0,3]) house(i)
  const before=surface(W,H)
  const town=g
  g=before.getContext('2d')
  for(let i=0;i<20;i++) tree(1800*rand(),773+rand()*65,34+rand()*69)
  g=town
  g.drawImage(before,0,0)
  for(const x of [109,142,260,498,536,1450,1568,1688])cypress(x,877,200+rand()*160)
  for(const i of [4,5]) house(i)
  canvas.foreground=surface(W,H)
  const sky=g
  g=canvas.foreground.getContext('2d')
  for(let i=0;i<14;i++) tree(1800*rand(),1050+rand()*118,70+rand()*131,true)
  for(const x of [346,542,601,1291,1340,1540]) cypress(x,1129,286+rand()*242,1)
  tree(1322,1023,146)
  tree(492,987,134,true)
  tree(57,1055,228)
  tree(1714,1120,240,true)
  tree(807,1270,172,true)
  sky.drawImage(canvas.foreground,0,0)
  g.drawImage(before,0,0)
  const grain=sky.getImageData(0,0,W,H)
  for(let i=0;i<grain.data.length;i+=4) {
    const n=(rand()-.5)*17
    for(let j=0;j<3;j++)grain.data[i+j]+=n
  }
  sky.putImageData(grain,0,0)
  return canvas
}
