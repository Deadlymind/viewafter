import {validate} from './validate.mjs'

export function proposals(data){
  const {outline,height,grade,done,finish}=data
  const all=[...data.others]
  all.splice(data.active,0,{outline,height,grade,done,finish})
  return all
}
export function activate(data,all,index){
  const [target]=all.splice(index,1)
  Object.assign(data,target,{others:all,active:index})
}
const max=48*1024*1024
export function archive(data,record){
  if(!data.demo && !record?.bytes)throw Error('missing')
  const header=new TextEncoder().encode(JSON.stringify(data))
  const size=new DataView(new ArrayBuffer(4))
  size.setUint32(0,header.length)
  const blob=new Blob(['ViewAfter/1\n',size,header,...data.demo?[]:[record.bytes]],{type:'application/octet-stream'})
  if(blob.size>max)throw Error('large')
  return blob
}
export async function unpack(file){
  if(file.size>max || file.size<16 || await file.slice(0,12).text()!=='ViewAfter/1\n')throw Error('format')
  const end=16+new DataView(await file.slice(12,16).arrayBuffer()).getUint32(0)
  if(end>file.size)throw Error('truncated')
  const {data,repaired}=validate(JSON.parse(await file.slice(16,end).text()))
  if(repaired || data.demo!==(end===file.size))throw Error('invalid')
  return {data,blob:data.demo?null:file.slice(end,file.size,'image/jpeg')}
}