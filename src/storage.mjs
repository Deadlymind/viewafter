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
export const save = (data, photo) => transaction(store => {
  if (photo !== undefined) store.put(photo, 'photo')
  store.put(data, 'study')
}, true)
export const forget = () => transaction(store => store.clear(), true)

export async function cached(key, load, age) {
  const entry = await read(key)
  if (entry && Date.now()-entry.time < age) return entry.result
  try {
    const result = await load()
    await transaction(store => store.put({result, time:Date.now()},key),true).catch(()=>{})
    return result
  } catch (error) {
    if (entry) return entry.result
    throw error
  }
}
