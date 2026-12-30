import {chromium,firefox,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {twoTabs} from './tabs.mjs'
import {brackets} from './brackets.mjs'
import {controls} from './controls.mjs'
import {repairs,salvaged} from './regression.mjs'
import {intercept,tile,roofs} from './answers.mjs'
import {checkStudy,checkRestored} from './study.mjs'

for(const engine of [chromium,firefox,webkit]) {
  const browser=await engine.launch()
  try {
    await twoTabs(browser)
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',msg=>{
      if(msg.text().startsWith('IndexedDB'))errors.push(msg.text())
    })
    page.on('request',req=>{
      if(!req.url().startsWith('http://127.0.0.1:4408/') && req.url().startsWith('https:'))errors.push(req.url())
    })
    await page.addInitScript(intercept,tile)
    await page.goto('http://127.0.0.1:4408/')
    await page.waitForFunction(()=>document.querySelector('#metrics')?.innerText.includes('%'))
    const result=await page.evaluate(checkStudy,roofs)
    const pending=page.waitForEvent('download')
    await page.locator('#save').click()
    const download=await pending
    assert.match(download.suggestedFilename(),/estimate\.png$/)
    for(const width of [360,1440]) {
      await page.setViewportSize({width,height:900})
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller))
    await page.context().setOffline(true)
    await page.reload({waitUntil:'domcontentloaded'})
    await page.waitForFunction(expected=>document.querySelector('#metrics')?.textContent===expected,result)
    assert.equal(await page.evaluate(checkRestored,result),result)
    await page.context().setOffline(false)
    await page.reload()
    await page.waitForFunction(()=>document.querySelector('#metrics').textContent.includes('%'))
    const checks=await page.evaluate(repairs)
    assert.ok(Object.values(checks).every(Boolean),JSON.stringify(checks))
    await page.reload()
    await page.waitForFunction(salvaged)
    await page.evaluate(()=>{window.confirm=()=>true;document.querySelector('#erase').click()})
    await page.waitForFunction(()=>document.querySelector('#sample').textContent==='Generated example')
    console.log(await page.evaluate(controls))
    await page.goto('http://127.0.0.1:4408/?lang=zz')
    await page.waitForFunction(()=>document.querySelector('#metrics').textContent.includes('⟦'))
    assert.deepEqual((await page.evaluate(brackets)).misses,[])
    assert.deepEqual(errors,[])
    console.log(engine.name(),'passed',result)
  } finally {
    await browser.close()
  }
}
