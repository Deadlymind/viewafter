import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'

const root=new URL('../',import.meta.url)
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript',
  '.js':'text/javascript','.svg':'image/svg+xml','.json':'application/json'}
const site='http://127.0.0.1:4408'
createServer(async (req,res)=>{
  try {
    const url=new URL(req.url,site)
    const path=url.pathname==='/'?'/index.html':url.pathname
    if (!/^\/(?:index\.html|404\.html|sw\.js|search\.json|icon\.svg|style\.css|src\/[a-z]+\.mjs)$/.test(path)) throw new Error()
    const bytes=await readFile(new URL(path.slice(1),root))
    res.writeHead(200,{'Content-Type':types[extname(path)],'Cache-Control':'no-cache'})
    res.end(bytes)
  } catch {
    res.writeHead(404,{'Content-Type':types['.html']})
    res.end(await readFile(new URL('404.html',root)))
  }
}).listen(4408,'127.0.0.1',()=>console.log(site))
