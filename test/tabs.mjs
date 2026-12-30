import assert from 'node:assert/strict'

// Both designs edit the same draft. Distinct colours expose a stale image
// even when the floor and the camera height restore successfully.
export async function twoTabs(browser){
  const context=await browser.newContext({viewport:{width:390,height:844}})
  const url='http://127.0.0.1:4408/'
  const ready=page=>page.waitForFunction(()=>!!document.querySelector('#metrics')?.textContent)
  const saved=(page,floor,eye)=>page.waitForFunction(async ([floor,eye])=>{
    const data=await (await import('/src/storage.mjs')).read('study')
    return data?.floor===floor && data.eye===eye
  },[floor,eye])
  const open=async path=>{
    const page=await context.newPage()
    await page.addInitScript(()=>window.confirm=()=>true)
    await page.goto(url+path)
    await ready(page)
    return page
  }
  const replace=async (page,floor,color)=>{
    await page.evaluate(async ([n,paint])=>{
      const image=document.createElement('canvas')
      image.width=900
      image.height=600
      const g=image.getContext('2d')
      g.fillStyle=paint
      g.fillRect(0,0,image.width,image.height)
      g.fillStyle='white'
      g.font='64px sans-serif'
      g.fillText('Window '+n,70,170)
      const blob=await new Promise(resolve=>image.toBlob(resolve))
      const transfer=new DataTransfer()
      transfer.items.add(new File([blob],n+'.png',{type:'image/png'}))
      const file=document.getElementById('file')
      file.files=transfer.files
      file.dispatchEvent(new Event('change'))
    },[floor,color])
    await saved(page,5,16.5)
    await page.locator('#floor').fill(String(floor))
    await saved(page,floor,1.5+floor*3)
  }
  const pixel=page=>page.evaluate(()=>[...document.getElementById('photo').getContext('2d').getImageData(100,100,1,1).data])
  try {
    const a=await open('')
    await replace(a,2,'#195dd2')
    const b=await open('?look=new')
    await replace(b,8,'#d23219')
    assert((await pixel(b))[0]>200)
    await b.close()
    await a.bringToFront()
    await a.locator('#eye').selectText()
    await a.keyboard.insertText('8,3')
    await a.keyboard.press('Tab')
    assert.equal(await a.locator('#eye').inputValue(),'8.3')
    await saved(a,2,8.3)
    await a.reload()
    await ready(a)
    assert.equal(await a.locator('#floor').inputValue(),'2')
    assert.equal(await a.locator('#eye').inputValue(),'8.3')
    assert.equal(await a.locator('#draftWarning').textContent(),'')
    assert((await pixel(a))[2]>200,'Different tab’s photo restored with this floor')
    const c=await open('?look=classic')
    await c.locator('#erase').click()
    await c.waitForFunction(async()=>!(await (await import('/src/storage.mjs')).read('study')))
    await c.close()
    await a.bringToFront()
    await a.locator('#eye').fill('8.6')
    await a.waitForFunction(()=>!!document.getElementById('draftWarning').textContent)
    const empty=await a.evaluate(async()=>{
      const store=await import('/src/storage.mjs')
      return !await store.read('photo')&&!await store.read('study')
    })
    assert(empty,'Editing a stale tab revived a cleared photo')
  } finally { await context.close() }
}
