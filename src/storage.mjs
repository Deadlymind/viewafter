const database = new Promise(resolve => {
  try {
    const request = indexedDB.open('viewafter', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('local')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => resolve(null)
    request.onblocked = () => resolve(null)
  } catch { resolve(null) }
})

async function transaction(run, write=false) {
  const db = await database
  return new Promise((resolve, reject) => {
    const tx = db.transaction('local', write ? 'readwrite' : 'readonly')
    let req
    tx.oncomplete = () => resolve(req?.result)
    tx.onabort = () => reject(tx.error || new Error('Draft changed'))
    try { req = run(tx.objectStore('local')) }
    catch(error){ tx.abort(); reject(error) }
  })
}
export const read = key => transaction(store => store.get(key)).catch(() => undefined)

// Convert before opening the transaction. Some browsers cannot persist
// Blob objects in a private IndexedDB, and awaiting bytes inside a write
// would let the transaction finish before the image and study are paired.
export const encodePhoto = async blob => ({id:crypto.randomUUID(),bytes:await blob.arrayBuffer(),type:blob.type})

let generation
// Do not allow a write from another tab between reading the plan and JPEG.
export async function readDraft() {
  let draft, image, reset
  try {
    await transaction(store=>{
      draft=store.get('study')
      image=store.get('photo')
      reset=store.get('cleared')
    })
  } catch { return {} }
  generation=reset.result
  return {study:draft.result,photo:image.result}
}
export async function photoBytes(record,photoId) {
  if(photoId && record?.id!==photoId)throw new Error('Wrong photo')
  if(record instanceof Blob)return encodePhoto(record)
  if(!(record?.bytes instanceof ArrayBuffer))throw new Error('Missing photo')
  return record.id?record:{...record,id:crypto.randomUUID()}
}

// One shared draft. Last edit wins, always with the editing tab's photo.
// Checking the small ID in this transaction avoids copying a multi-megabyte
// image on every slider movement when the photo has not changed.
export function save(data, photo) {
  const id=data.demo?null:photo?.id??data.photoId
  if(!data.demo && !id)throw new Error('Missing photo ID')
  const epoch=generation
  return transaction(store=>{
    const reset=store.get('cleared')
    const current=store.get('photoId')
    store.put({...data,photoId:id},'study')
    current.onsuccess=()=>{
      if(reset.result!==epoch)return store.transaction.abort()
      if(current.result===id)return
      if(id && !photo?.bytes)return store.transaction.abort()
      try {
        if(id)store.put(photo,'photo')
        else store.delete('photo')
        store.put(id,'photoId')
      }catch{store.transaction.abort()}
    }
  },true)
}
export function forget(){
  // A stale tab must not resurrect a photo just cleared by another tab.
  generation=crypto.randomUUID()
  const epoch=generation
  return transaction(store=>{
    store.clear()
    store.put(epoch,'cleared')
  },true)
}

export async function cached(key, load, age, signal) {
  const epoch=await read('cleared')
  signal?.throwIfAborted()
  const entry = await read(key)
  if (entry && Date.now()-entry.time < age) return entry.result
  try {
    const result = await load()
    signal?.throwIfAborted()
    await transaction(store=>{
      const check=store.get('cleared')
      check.onsuccess=()=>{
        if(!signal?.aborted && check.result===epoch) store.put({result,time:Date.now()},key)
      }
    },true).catch(()=>{})
    return result
  } catch (error) {
    signal?.throwIfAborted()
    if (entry) return entry.result
    throw error
  }
}
