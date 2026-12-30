import { project, calibrate } from './camera.mjs'

export function emptyCorner() {
  return {place:null, tap:null, roof:true, height:null, grade:0, source:null}
}

export function study(demo) {
  const data = {
    finish:'model', active:0, others:[], latitude:demo?-60:null,
    demo, floor:5, eye:16.5, window:null, height:34, grade:0,
    corners:Array.from({length:4},emptyCorner), outline:[], done:false,
    map:null, strokes:[], split:35, brush:3, index:0, step:demo ? 0 : 1
  }
  if (demo) {
    data.window = [0,0]
    data.outline = [[-9,87],[14,78],[23,101],[0,110]]
    data.done = true
    data.map = samplePlan()
    data.corners = data.map.blocks.slice(0,4).map(({points:[place], height}) => ({
      ...emptyCorner(), place, tap:project(exampleCamera,[...place,height-data.eye]).slice(0,2),
      source:height, height
    }))
  }
  return data
}

export const exampleCamera = [0,-0.055,0,0.91]

export function samplePlan() {
  const blocks = [], roads = [], greens = []
  function block(e,n,w,d,height) {
    blocks.push({points:[[e,n],[e+w,n],[e+w,n+d],[e,n+d]], height})
  }
  block(-35,77,14,19,22)
  block(-25,134,14,18,17)
  block(18,133,17,18,23)
  block(27,67,16,14,14)
  // The flat-roofed houses in the generated view.
  block(-29,39,15,17,12)
  block(12,36,16,17,9)
  block(-12,-17,24,17,21)
  for(let i=-6; i<=6; i++) for(let j=-2; j<=5; j++) {
    if (Math.abs(i) <= 1 && j >= 0 && j <= 3) continue
    const e = 40*i - 16, n = 48*j - 14
    block(e,n,13,14,12)
    block(e+15,n,14,14,16)
    block(e,n+16,29,18,8)
  }
  for(let i=-6; i<=6; i++) {
    roads.push({points:[[i*40-21,-180],[i*40-21,310]], width:5})
    roads.push({points:[[-270,i*48-21],[270,i*48-21]], width:8})
  }
  greens.push({points:[[-16,35],[11,35],[11,60],[-16,60]]})
  return {blocks, roads, greens, water:[], demo:true}
}

// Changing a proposed height, material or wipe does not move the four
// reference pairs. Reuse their independent camera solutions until an edit.
const checks=new WeakMap()
function withoutEach(data,matches){
  const key=JSON.stringify(matches)
  const saved=checks.get(data)
  if(saved?.key===key)return saved.triples
  const triples=matches.map((_,i)=>calibrate(matches.filter((_,j)=>i!==j)))
  checks.set(data,{key,triples})
  return triples
}

export function assess(data) {
  if (!data.window) return {issue:'needWindow'}
  if (data.corners.some(c => !c.place || !c.tap || (c.roof && !c.height))) return {issue:'needCorners'}
  const [x,y] = data.window
  const matches = data.corners.map(c => ({
    point:[c.place[0]-x, c.place[1]-y, c.grade + (c.roof ? c.height : 0) - data.eye],
    tap:c.tap
  }))
  const xs = matches.map(m => m.tap[0])
  if (Math.max(...xs) - Math.min(...xs) < .2) return {issue:'spread'}
  const fit = calibrate(matches)
  if (!fit || fit.rms > 5 || !fit.camera.every(Number.isFinite)) return {issue:'badFit'}
  // With four residual degrees of freedom, RMS 1.2 means a weighted
  // sum of squares of 11.52 (roughly the 98th percentile). Height noise
  // can downweight a nearby roof enough to hide a large visible miss.
  const miss=fit.rms>1 && matches.some(({point,tap})=>gap(project(fit.camera,point),tap)>.035)
  // The proof covers up to five degrees of camera roll.
  const tilted=Math.abs(fit.camera[2])>5*Math.PI/180
  let warning=fit.rms>1.2||miss?'mismatch':
    Math.max(...xs)-Math.min(...xs)<.55||tilted?'weakFit':null
  const triples=withoutEach(data,matches)
  if(warning==='mismatch'){
    const scores=triples.map(triple=>triple?.rms??Infinity)
    fit.suspect=scores.indexOf(Math.min(...scores))
  }
  if (!data.done) return {issue:'needOutline', ...fit, warning}
  const result=projectSite(data,data,fit)
  if(result.issue)return {...fit,...result,warning}
  result.parts=[{site:data,fit:{...result,...fit}}]
  for(const site of data.others??[]){
    const part=projectSite(site,data,fit)
    if(part.issue)return {...fit,...part,warning}
    result.parts.push({site,fit:{...part,...fit}})
    result.distance=Math.min(result.distance,part.distance)
  }
  if(!warning && result.parts.some(({site})=>unstable(site,data,triples)))warning='weakFit'
  return {...result,warning,...fit}
}

// Estimate sensitivity to a single mark at the actual building corners.
// The leave-one-out jackknife variance is (n−1)/n times the sum of squares
// about the mean. Warn if the projected spread exceeds 2% of photo width.
function unstable(site,{window:[x,y],eye},triples){
  if(triples.some(t=>!t))return true
  for(const [east,north] of site.outline){
    for(const height of [0,site.height]){
      const point=[east-x,north-y,site.grade+height-eye]
      const samples=triples.map(t=>project(t.camera,point))
      if(samples.some(p=>p[2]<.2))return true
      const u=samples.reduce((sum,p)=>sum+p[0],0)/4
      const v=samples.reduce((sum,p)=>sum+p[1],0)/4
      const sum=samples.reduce((s,[a,b])=>s+(a-u)**2+(b-v)**2,0)
      if(.75*sum>.02**2)return true
    }
  }
  return false
}

function projectSite(data,{window:[x,y],eye},fit){
  const base = data.grade - eye
  const footprint = data.outline.map(([a,b]) => [a-x,b-y])
  const level = h => footprint.map(p => project(fit.camera,[...p,base+h]))
  const low = level(0), high = level(data.height)
  if ([...low,...high].some(p => p[2] < .2)) return {issue:'behind', ...fit}
  const distance = Math.min(...footprint.map(([a,b],i) => {
    const [c,d] = footprint[(i+1)%footprint.length]
    const dx = c-a, dy = d-b
    const t = Math.min(1,Math.max(0,-(a*dx+b*dy)/(dx*dx+dy*dy||1)))
    return Math.hypot(a+t*dx,b+t*dy)
  }))
  return {low, high, distance}
}

export const gap = ([x,y],[u,v]) => Math.hypot(x-u,y-v)

export function simple(points) {
  const end = i => points[(i+1)%points.length]
  const cross = ([x,y],[u,v],[a,b]) => (u-x)*(b-y)-(v-y)*(a-x)
  let area = 0
  for (let i=0; i<points.length; i++) {
    const a = points[i], b = end(i)
    area += cross([0,0],a,b)
    if (gap(a,b)<.1) return false
    for (let j=i+2; j<points.length; j++) {
      if (i===0 && j===points.length-1) continue
      const c=points[j], d=end(j)
      if (cross(a,b,c)*cross(a,b,d)<=0 && cross(c,d,a)*cross(c,d,b)<=0) {
        if ([0,1].every(k => Math.max(a[k],b[k]) >= Math.min(c[k],d[k]) &&
          Math.max(c[k],d[k]) >= Math.min(a[k],b[k]))) return false
      }
    }
  }
  return Math.abs(area) >= 1
}

export function snap(map, point, radius) {
  let closest = {place:point, source:null}
  for (const {points,height} of map?.blocks ?? []) {
    for (const p of points) {
      const d=gap(point,p)
      if (d < radius) {
        radius=d
        closest = {place:p,source:height}
      }
    }
  }
  return closest
}
