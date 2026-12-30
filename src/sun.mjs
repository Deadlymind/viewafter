// East, north and up in local apparent solar time. The hourly samples are
// for a typical non-leap year, the fifteenth of each month. Use a circular
// orbit with the June solstice at day 172 and a tilt of 23.44 degrees.
// cos(π/2) is a tiny positive value. A ray along the horizon is not daylight.
const horizon=1e-12
export function sunlight(latitude,month,hour){
  const day=[15,46,74,105,135,166,196,227,258,288,319,349][month]
  const k=Math.PI/180
  const s=Math.sin(23.44*k)*Math.cos(2*Math.PI*(day-172)/365.25)
  const c=Math.sqrt(1-s*s),phi=latitude*k,t=(hour-12)*15*k
  return [-c*Math.sin(t),s*Math.cos(phi)-c*Math.sin(phi)*Math.cos(t),
    s*Math.sin(phi)+c*Math.cos(phi)*Math.cos(t)]
}

function inside([x,y],points){
  let inSite=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [a,b]=points[i],[c,d]=points[j]
    if((b>y)!==(d>y) && x<a+(y-b)*(c-a)/(d-b))inSite=!inSite
  }
  return inSite
}

// Intersect the sun ray with the finite prism. Testing the bottom cap
// matters when the proposed site starts above the camera.
export function blocks([x,y],eye,{outline,grade,height},[east,north,up]){
  if(up<=horizon || grade+height<=eye)return false
  const enter=Math.max(0,(grade-eye)/up)
  const leave=(grade+height-eye)/up
  if(inside([x+east*enter,y+north*enter],outline))return true
  for(let i=0;i<outline.length;i++){
    const [a,b]=outline[i],[c,d]=outline[(i+1)%outline.length]
    const u=c-a,v=d-b
    const det=east*v-north*u
    if(Math.abs(det)<1e-12)continue
    const distance=((a-x)*v-(b-y)*u)/det
    const t=((a-x)*north-(b-y)*east)/det
    if(t>=0&&t<=1&&distance>=enter&&distance<=leave)return true
  }
  return false
}

export function year(data){
  const sites=[data,...data.others]
  return Array.from({length:12},(_,m)=>Array.from({length:24},(_,h)=>{
    const ray=sunlight(data.latitude,m,h)
    if(ray[2]<=horizon)return 'night'
    return sites.some(s=>blocks(data.window,data.eye,s,ray))?'blocked':'clear'
  }))
}
