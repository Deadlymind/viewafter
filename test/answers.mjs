// Saved synthetic responses for a small neighbourhood with four known roofs.
// Tile (14/8192/8192), centred at approximately -0.010986328, 0.010986328.
export const roofs=[[-35,77,22],[-16,89,14],[15,91,16],[31,76,20]]
export const tile=[26,138,1,120,2,10,8,98,117,105,108,100,105,110,103,18,21,18,2,0,0,24,3,34,13,9,138,31,254,29,26,26,0,0,29,25,0,15,18,21,18,2,0,1,24,3,34,13,9,202,31,214,29,26,26,0,0,29,25,0,15,18,21,18,2,0,2,24,3,34,13,9,178,32,208,29,26,26,0,0,29,25,0,15,18,21,18,2,0,3,24,3,34,13,9,232,32,130,30,26,26,0,0,29,25,0,15,26,13,114,101,110,100,101,114,95,104,101,105,103,104,116,34,2,40,22,34,2,40,14,34,2,40,16,34,2,40,20,40,128,32]
export function intercept(tile) {
  const original=window.fetch.bind(window)
  window.queries=[]
  window.fetch=async (url,options)=>{
    const u=new URL(url.url||url,location.href)
    if(u.origin===location.origin)return original(url,options)
    window.queries.push(u.href)
    if(u.hostname==='nominatim.openstreetmap.org') return Response.json([
      {display_name:'Sample site',lat:'-0.010986328',lon:'0.010986328'}
    ])
    if(u.hostname==='tiles.openfreemap.org' && u.pathname==='/planet') {
      return Response.json({tiles:['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf']})
    }
    if(u.pathname==='/test/14/8192/8192.pbf')return new Response(Uint8Array.from(tile))
    throw new Error('Unexpected request '+u)
  }
}
