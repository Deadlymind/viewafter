import {assess} from '../src/plan.mjs'
import assert from 'node:assert/strict'
const out=[],W=1600,H=1000
let seed=55521
const u=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32)
const normal=()=>Math.cos(u()*2*Math.PI)*Math.sqrt(-2*Math.log(u()))
const buildings=Array.from({length:135},(_,i)=>({x:18*(i%15-7)+u()*2,y:24+Math.floor(i/15)*17,width:9+u()*4,tall:6+u()*21}))
const outline=[[-7,83],[11,83],[11,102],[-7,102]]
for(let i=0;i<30;i++){
 const wx=-38+2.6*i,wy=u()*17,eye=4.5+3*(i%10)
 const yaw=Math.atan2(-wx,92-wy)+(u()-.5)*.32,tilt=u()*.18-.13,roll=(u()-.5)*.12,zoom=.5/Math.tan((50+30*u())*Math.PI/360)
 const dot=(a,b)=>a.reduce((s,v,j)=>s+v*b[j],0)
 const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
 const forward=[Math.sin(yaw)*Math.cos(tilt),Math.cos(yaw)*Math.cos(tilt),Math.sin(tilt)]
 const east=[Math.cos(yaw),-Math.sin(yaw),0],up=cross(east,forward)
 const right=east.map((v,j)=>Math.cos(roll)*v+Math.sin(roll)*up[j]),down=cross(forward,right)
 const point=(x,y,z)=>{const a=[x-wx,y-wy,z-eye],f=dot(a,forward);return [zoom*dot(a,right)/f,zoom*dot(a,down)/f,f]}
 const candidates=buildings.map(b=>({...b,p:point(b.x,b.y,b.tall),m:Math.hypot(b.x-wx,b.y-wy)})).filter(b=>b.m>=25&&b.m<=175&&b.p[2]>0&&Math.abs(b.p[0])<.48&&Math.abs(b.p[1])<.29)
 const known=[-.415,-.15,.15,.415].map(t=>candidates.slice().sort((a,b)=>Math.abs(a.p[0]-t)-Math.abs(b.p[0]-t))[0])
 const corners=known.map(b=>({place:[b.x,b.y],roof:true,height:b.tall+normal(),grade:0,tap:b.p.slice(0,2).map(x=>x+.005*normal())}))
 const data={window:[wx,wy],eye,done:true,grade:0,height:32,outline,corners}
 const truth=[0,32].flatMap(z=>outline.map(([x,y])=>point(x,y,z)))
 const compare=res=>!res.high?null:Math.max(...[...res.low,...res.high].map(([x,y],j)=>Math.abs(truth[j][0])<=.5&&Math.abs(truth[j][1])<=H/W/2?W*Math.hypot(x-truth[j][0],y-truth[j][1]):0))
 const result=assess(data),error=compare(result)
 const moved=structuredClone(data);moved.corners[i%4].tap[0]+=.06
 const slip=assess(moved)
 out.push({i,data,truth,error,warning:result.warning,rms:result.rms,distanceDelta:result.distance-Math.hypot(Math.max(0,-7-wx,wx-11),83-wy),suspect:slip.suspect,slip:compare(slip),issue:slip.issue||slip.warning||null})
}
const misses=out.filter(item=>!item.issue).map(item=>item.i)
console.log('Bad taps missed',misses,'False warnings',out.filter(item=>item.warning).length)
assert.ok(out.every(item=>item.error!==null && item.error<32 && !item.warning && item.distanceDelta===0))
assert.deepEqual(misses,[])
const ranked=out.filter(item=>item.suspect===item.i%4).length
console.log('Deliberate slips ranked first',ranked,'of',out.length)
assert.ok(ranked>=29)