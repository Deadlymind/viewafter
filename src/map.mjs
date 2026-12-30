import {cached} from './storage.mjs'
import {SOURCE, ZOOM, metresAt, toWorld, tilesAround, readTile} from './tiles.mjs'

const DAY = 86400000
let last = 0
async function request(url, signal) {
  const response = await fetch(url, {
    referrerPolicy:'strict-origin-when-cross-origin',
    signal:signal ? AbortSignal.any([signal,AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000), cache:'no-store', credentials:'omit'
  })
  if (!response.ok) throw new Error('network')
  return response
}

// Prefer exact coordinates. Only a submitted, uncached place name can
// contact a geocoder. The host can disable it by serving an empty endpoint.
export async function places(input,signal) {
  const query = input.trim().replace(/\s+/g,' ')
  if (!query) throw new Error('empty')
  const numbers = query.match(/^([+-]?\d+(?:\.\d+)?)\s*[,; ]\s*([+-]?\d+(?:\.\d+)?)$/)
  if (numbers) {
    const [,lat,lon] = numbers
    if (Math.abs(+lat)>85 || Math.abs(+lon)>180) throw new Error('bounds')
    return [{lat:+lat,lon:+lon,title:query}]
  }
  return cached('q:'+query.toLowerCase(),async ()=>{
    const {endpoint} = await (await request('./search.json',signal)).json()
    if (!endpoint) throw new Error('disabled')
    const lookup = async () => {
      let recent = last
      try { recent = Math.max(recent,Number(localStorage.viewAfterRate || 0)) } catch {}
      const wait = Math.min(1200, recent+1200-Date.now())
      if (wait>0) await new Promise(resolve=>setTimeout(resolve,wait))
      signal?.throwIfAborted()
      last = Date.now()
      try { localStorage.viewAfterRate = last } catch {}
      const url = new URL(endpoint)
      url.search = new URLSearchParams({q:query, format:'jsonv2', limit:4})
      const answer = await (await request(url,signal)).json()
      return answer.map(({lat,lon,display_name})=>({lat:+lat,lon:+lon,title:String(display_name)}))
        .filter(p=>Math.abs(p.lat)<=85 && Math.abs(p.lon)<=180)
    }
    return navigator.locks ? navigator.locks.request('viewAfterSearch',lookup) : lookup()
  },30*DAY,signal)
}

export async function neighbourhood({lat,lon,title},signal) {
  const size = metresAt(lat)
  const [ox,oy] = toWorld(lat,lon)
  const map = {title,lat, blocks:[], roads:[], water:[], greens:[]}
  const template = await cached(SOURCE,async ()=>{
    const json = await (await request(SOURCE,signal)).json()
    const t = json.tiles[0]
    if (new URL(t).origin !== 'https://tiles.openfreemap.org') throw new Error('network')
    return t
  },DAY,signal)
  const n = 2**ZOOM
  const layers = {building:'blocks', transportation:'roads', transportation_name:'roads',
    park:'greens', water:'water'}
  const tiles = await Promise.all(tilesAround(lat,lon,360).map(async tile=>{
    const {x,y,z} = tile
    const url = template.replace('{z}',z).replace('{x}',x).replace('{y}',y)
    const data = await cached(url,async ()=>{
      const answer = await request(url,signal)
      const bytes = new Uint8Array(await answer.arrayBuffer())
      return readTile(bytes,Object.keys(layers))
    },7*DAY,signal)
    return {data,tile}
  }))
  for (const {data,tile} of tiles) {
    for (const [layer,kind] of Object.entries(layers)) {
      if (!data[layer]) continue
      const {extent,features} = data[layer]
      for (const {type,parts,props} of features) {
        if (kind==='roads' ? type!==2 || props.brunnel==='tunnel' : type!==3 || props.hide_3d) continue
        for (const part of parts) {
          const points = []
          let left=Infinity, right=-Infinity, bottom=Infinity, top=-Infinity
          for (let i=0; i<part.length; i+=2) {
            const e = ((tile.left+part[i]/extent)/n - ox)*size
            const north = (oy-(tile.y+part[i+1]/extent)/n)*size
            left=Math.min(e,left)
            right=Math.max(e,right)
            bottom=Math.min(north,bottom)
            top=Math.max(north,top)
            points.push([e,north])
          }
          if (left>360 || right< -360 || top< -360 || bottom>360 || points.length<2) continue
          const item = {points}
          if (kind==='blocks') {
            const h = Number(props.render_height ?? props.height)
            item.height = h>0 && h<=1000 && h!==5 ? h : null
          }
          if (kind==='roads') {
            item.width = ({primary:11, secondary:9, path:2, service:4})[props.class] || 6
            item.name = layer==='transportation_name' ? String(props.name||'') : ''
          }
          map[kind].push(item)
        }
      }
    }
  }
  if (!Object.values(layers).some(k => map[k].length)) throw new Error('noMap')
  return map
}
