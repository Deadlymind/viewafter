// Static loopback server. The public server applies the same design and language order.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, extname } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const port = 4408;
const languages = new Set('fr ar tr es de it pt nl pl ru uk hi bn id vi ja ko zh ur'.split(' '));
const mime = {
  html:'text/html', mjs:'text/javascript', js:'text/javascript', css:'text/css', svg:'image/svg+xml',
  tsv:'text/tab-separated-values', json:'application/json', webmanifest:'application/manifest+json',
  png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', webp:'image/webp', woff2:'font/woff2',
  txt:'text/plain', xml:'application/xml', ico:'image/x-icon', mp4:'video/mp4', webm:'video/webm',
  mp3:'audio/mpeg', wav:'audio/wav', bin:'application/octet-stream', wasm:'application/wasm'
};
function choices(path, design, language) {
  const prefixes = [...new Set([design+language, design, language, '', '_new/'])];
  return [...new Set(prefixes.flatMap(prefix => {
    const base = prefix+path;
    return !path ? [base+'index.html'] : extname(path) ? [base] : [base+'/index.html',base+'.html'];
  }))];
}
async function lookup(list,rootPath) {
  for(const name of list) {
    try { return {name, data:await readFile(join(rootPath,name))}; }
    catch(e) { if(!['ENOENT','ENOTDIR','EISDIR','ENAMETOOLONG'].includes(e.code)) throw e; }
  }
}
export function serve(number=port,{localOnly=false, rootPath=root}={}) {
  return createServer(async (req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cache-Control','no-cache');
    res.setHeader('Vary','Cookie');
    if(localOnly || process.env.SAMEMOON_TEST==='1') res.setHeader('Content-Security-Policy',"connect-src 'self'");
    if(!['HEAD','GET'].includes(req.method)) return res.writeHead(405,{'Allow':'GET, HEAD'}).end();
    try {
      const {pathname,searchParams:q}=new URL(req.url,'http://localhost');
      const path=decodeURIComponent(pathname).replace(/^\/+|\/+$/g,'');
      if(/^_new(?:\/|$)/.test(path)) return res.writeHead(302,{Location:'/?look=new'}).end();
      const look=q.get('look')||'';
      const cookie=req.headers.cookie?.match(/(?:^|;\s*)loadout-look=([^;]*)/)?.[1]||'';
      const design=(look+cookie).startsWith('new')?'_new/':'';
      const lang=q.get('lang');
      const language=languages.has(lang)?'_localized/'+lang+'/':'';
      // On localhost cookies already span all ports. No production domain or TLS here.
      if(look==='new-kept') res.setHeader('Set-Cookie','loadout-look=new; Path=/; Max-Age=31536000; SameSite=Lax');
      if(look==='classic') res.setHeader('Set-Cookie','loadout-look=; Path=/; Max-Age=0; SameSite=Lax');
      if(look==='new' && !path.includes('.') && cookie!=='new') res.setHeader('Set-Cookie','loadout-look=new-visit; Path=/; SameSite=Lax');
      const visible=/^(?:[\w-][\w.-]*\/)*[\w-][\w.-]*$/.test(path)
        && !/^(?:tools|test|tests|node_modules|site|out)(?:\/|$)|^package(?:-lock)?\.json$/i.test(path);
      const hit=(!path || visible) && await lookup(choices(path,design,language),rootPath);
      const file=hit || await lookup([...new Set([design+language,design,language,''])].map(x=>x+'404.html'),rootPath);
      if(!file) return res.writeHead(404).end();
      const type=mime[extname(file.name).slice(1)]||'application/octet-stream';
      res.writeHead(hit?200:404,{'Content-Type':type+(type.startsWith('text/')?'; charset=utf-8':''),'Content-Length':file.data.length});
      res.end(req.method==='HEAD'?undefined:file.data);
    } catch { res.writeHead(400).end(); }
  }).listen(number,'127.0.0.1');
}
const direct = process.argv[1]===fileURLToPath(import.meta.url);
export const server = direct ? serve(Number(process.argv[2] ?? port)) : null;
if(direct) server.on('listening',()=>console.log('http://127.0.0.1:'+server.address().port+'/'));
