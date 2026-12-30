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
    const req = run(tx.objectStore('local'))
    tx.oncomplete = () => resolve(req?.result)
    tx.onabort = () => reject(tx.error)
  })
}
export const read = key => transaction(store => store.get(key)).catch(() => undefined)

// Convert before opening the transaction. Some browsers cannot persist
// Blob objects in a private IndexedDB, and awaiting bytes inside a write
// would let the transaction finish before the image and study are paired.
export const encodePhoto = async blob => ({bytes:await blob.arrayBuffer(),type:blob.type})
export async function readPhoto() {
  const record=await read('photo')
  if(record instanceof Blob)return record // Older drafts stored the JPEG directly.
  if(!(record?.bytes instanceof ArrayBuffer))throw new Error('photo')
  return new Blob([record.bytes],{type:record.type})
}
export const save = (data, photo) => transaction(store => {
  if (photo !== undefined) store.put(photo, 'photo')
  store.put(data, 'study')
}, true)
export const forget = () => transaction(store => {
  store.clear()
  // A read/write transaction checks this marker even in another tab.
  store.put(crypto.randomUUID(),'cleared')
}, true)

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
