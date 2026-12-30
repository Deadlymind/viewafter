import {project} from './camera.mjs'
import {samplePlan,exampleCamera} from './plan.mjs'
import {local,path,surface} from './picture.mjs'

// A second illustrated neighbourhood. Keep the original camera and all four
// reference roofs so a study can move from one view to the other intact.
export function harbour(){
  const w=1800,h=1200,art=surface(w,h)
  let g=art.getContext('2d')
  let seed=752
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const pick=items=>items[Math.floor(random()*items.length)]
  const rect=(x,y,w,h,colour)=>{g.fillStyle=colour;g.fillRect(x,y,w,h)}
  const fill=(points,c)=>path(g,points,c)
  const stroke=(points,c,size=2)=>path(g,points,null,c,size,false)
  const circle=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill()}
  function fade(y,z,colours){
    const gradient=g.createLinearGradient(0,y,0,z)
    colours.forEach((c,i)=>gradient.addColorStop(i/(colours.length-1),c))
    return gradient
  }
  rect(0,0,w,580,fade(0,476,['#83bbec','#cee3fb','#ffc0a3']))
  circle(353,305,112,'#fff5c9')
  for(const [x,y,length] of [[267,167,290],[1240,88,201],[1430,175,260],[24,241,131],[73,282,220],[786,196,93]]){
    for(let i=0;i<36;i++){
      const a=random(),s=length*random()*.35
      rect(x+a*length,y+Math.sin(4*a)*9+random()*14,s,1+random()*6,'#fffaf580')
    }
  }
  for(let k=0;k<3;k++){
    const points=[[-4,530]]
    for(let x=0;x<=w;x+=5){
      const y=328+k*58+58*Math.sin(x*.009+3*k)+27*Math.sin(x*.017+6*k)+random()*5
      points.push([x,y])
    }
    fill([...points,[w,530]],['#d79c9f','#ae8fa4','#76799b'][k])
  }
  // Clusters of high-rises on the opposite bank.
  for(let layer=0;layer<3;layer++){
    const palette=[['#9488a2','#716d92'],['#65789b','#4a6487'],['#3f5f84','#284865']][layer]
    for(let x=-10;x<w;){
      const width=10+random()*47
      const high=(1-.23*layer)*(85+166*Math.exp(-(((x-1440)/160)**2))+118*Math.exp(-(((x-762)/84)**2)))
      const top=490-(.26+random()*.91)*high
      rect(x,top,width,510-top,palette[0])
      rect(x+width*.62,top,width*.38,510-top,palette[1])
      rect(x,top,2,510-top,'#ffd8b2')
      rect(x+width*.26,top-6,width*.56,6,palette[1])
      if(random()>.7)rect(x+width*.65,top-38,2,33,palette[1])
      for(let y=top+6;y<500;y+=7){
        if(random()>.6)rect(x+3,y,width*.45,2,'#ffdfa480')
        rect(x+width*.73,y,width*.18,2,'#efbc9970')
      }
      x+=width*(.7+random()*.6)
    }
  }
  rect(0,500,w,375,fade(500,875,['#f6b79f','#76abd2','#31789f']))
  for(let i=0;i<3200;i++){
    const x=random()*w,y=500+random()*375
    rect(x,y,random()*42,1+random()*2,Math.abs(x-350)<random()*(y*.28)?'#fff1adac':pick(['#feeee958','#edf8ff70','#2466a552']))
  }
  // Suspension bridge, back-lit deck and a small train.
  for(let x=-90;x<=1250;x+=510){
    for(let i=0;i<510;i+=10){
      const y=167+215*(1-(2*i/510-1)**2)
      const y2=167+215*(1-(2*(i+10)/510-1)**2)
      stroke([[x+i,y],[x+i+10,y2]],'#492f58',4)
      if(i%20===0)rect(x+i,y,1,411-y,'#54385c')
    }
    rect(x-10,154,23,383,'#7c455c')
    rect(x-10,154,6,383,'#ec8154')
    rect(x-18,192,39,10,'#9b4e60')
    rect(x-18,249,39,10,'#9b4e60')
    rect(x-33,523,66,27,'#374365')
  }
  rect(0,408,w,12,'#4c365b')
  rect(0,406,w,3,'#ffdec2')
  for(let k=0;k<4;k++){
    const x=38+80*k
    rect(x,393,78,13,'#efdac9')
    rect(x,403,78,3,'#fa6947')
    for(let q=0;q<7;q++)rect(x+q*11+2,396,8,5,'#435569')
  }
  for(const [x,y,s] of [[592,602,1],[1239,579,.58],[990,635,1.5],[815,571,.48],[721,711,1.7],[87,604,.86]]){
    g.save()
    g.translate(x,y);g.scale(s,s)
    fill([[-30,0],[31,0],[20,9],[-18,9]],'#214269')
    fill([[-3,-61],[-3,-4],[-30,-4]],'#ffedc5')
    fill([[0,-56],[19,-7],[0,-5]],'#fff')
    stroke([[-35,13],[43,13]],'#dfdfec',2)
    g.restore()
  }
  for(let i=0;i<7;i++){
    const x=511+random()*197,y=192+random()*70
    stroke([[x-15,y-8],[x-5,y-6],[x,y],[x+7,y-6],[x+13,y-6]],'#354568',3)
  }
  const houses=samplePlan().blocks
  function house(i){
    const {points,height}=houses[i]
    const p=(k,z)=>local(art,project(exampleCamera,[...points[k],z-16.5]))
    const left=i<2||i===4
    const side=left?1:0,back=left?2:3
    const front=left?'#de7958':'#fff0d5'
    const frontShadow=left?'#ca6248':'#f3b78b'
    const top=p(0,height),right=p(1,height),bottom=p(1,0)
    const x=top[0],y=top[1],width=right[0]-x
    const floor=(bottom[1]-y)/Math.max(1,Math.round(height/3.2))
    fill([p(side,height),p(back,height),p(back,0),p(side,0)],left?'#743d54':'#73627a')
    const middle=(z,t)=>p(side,z).map((v,j)=>v*(1-t)+p(back,z)[j]*t)
    for(let z=1;z<height-1;z+=3.2)for(let u=.08;u<.95;u+=.24){
      fill([middle(z,u),middle(z+1.9,u),middle(z+1.9,u+.15),middle(z,u+.15)],'#303958')
    }
    rect(x,y,width,bottom[1]-y,front)
    if(height<16.5)fill(points.map((_,k)=>p(k,height)),'#ca664e')
    rect(x-3,y,width+6,5,'#fff0d6')
    rect(x,y+5,width,9,frontShadow)
    for(let v=y+floor*.22;v<bottom[1]-floor*.6;v+=floor){
      for(let j=0;j<4;j++){
        const a=x+width*(.045+j*.24),b=width*.18
        rect(a-3,v-2,b+5,floor*.62,frontShadow)
        rect(a,v,b,floor*.56,pick(['#233c5d','#405271','#324575','#3f516e']))
        rect(a+b*.45,v,3,floor*.56,front)
        if(random()>.5)rect(a+b*.6,v+3,b*.35,floor*.44,'#ffbb71')
        if(i===4||i===5){
          rect(a-9,v+floor*.48,b+19,6,'#312c46')
          for(let t=0;t<b+19;t+=8)rect(a-9+t,v+floor*.29,2,floor*.2,'#39334c')
          rect(a-9,v+floor*.29,b+19,2,'#443451')
        }
      }
      rect(x,v+floor*.69,width,4,frontShadow)
    }
  }
  for(const n of [1,2,0,3])house(n)
  fill([[0,735],[w,760],[w,h],[0,h]],'#ab8f95')
  fill([[60,821],[1584,751],[1517,787],[156,874]],'#f7ba8f')
  fill([[660,1200],[820,786],[974,786],[1210,1200]],'#584c69')
  for(let i=0;i<7;i++)rect(900+i*2,819+i*65,6,28,'#f4b490')
  for(const n of [4,5])house(n)
  art.foreground=surface(w,h)
  g=art.foreground.getContext('2d')
  const tree=(x,y,r)=>{
    rect(x-6,y,12,r*1.8,'#23344d')
    for(let k=0;k<145;k++){
      const a=random()*6.28,d=Math.sqrt(random())*.94
      const dx=d*Math.sin(a),dy=d*Math.cos(a)
      const side=dx+dy+random()*.5
      const colours=side<-.8?['#f8a249','#e56434']:side<-.2?['#cc4d34','#ac4041']:['#233e57','#1d3349','#53344c']
      circle(x+dx*r,y+dy*r*.9,r*(.06+random()*.19),pick(colours))
    }
  }
  for(const a of [[690,786,78],[1133,817,112],[1228,898,93],[640,936,118],[461,1049,152],[1415,1170,208],[115,1178,278],[1651,1151,183]])tree(...a)
  g=art.getContext('2d')
  g.drawImage(art.foreground,0,0)
  return art
}
