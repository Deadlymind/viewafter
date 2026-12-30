// Run against the release directory and real local Caddy rules in CI.
import {chromium} from 'playwright'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {languages,loadPack} from '../tools/packs.mjs'
import {origin, urlFor} from '../tools/pages.mjs'
import {intercept,tile,roofs} from './answers.mjs'
import {checkStudy,checkRestored} from './study.mjs'

async function ready(page,lang){
  await page.waitForFunction(lang=>document.documentElement.lang===lang &&
    document.querySelector('[data-language]')?.value===lang && document.body.dataset.step!==undefined &&
    !document.documentElement.hasAttribute('data-arriving') && !!navigator.serviceWorker.controller,lang)
}

async function picture(page,lang,look,stage,dialog=false){
  const problems=await page.evaluate(async()=>{
    await document.fonts.ready
    const root=document.documentElement
    const boxes=[...document.querySelectorAll('button,a,h1,h2,h3,label,summary,dialog[open],p,li,strong')].filter(el=>el.offsetWidth)
    const cut=boxes.filter(el=>el.clientWidth>0 && el.scrollWidth>el.clientWidth+3 &&
      ['hidden','clip'].includes(getComputedStyle(el).overflowX)).map(el=>el.id||el.localName)
    if(root.scrollWidth>innerWidth)cut.push('page '+root.scrollWidth+'px')
    for(const dialog of document.querySelectorAll('dialog[open]'))if(dialog.scrollWidth>dialog.clientWidth+1)cut.push(dialog.id)
    for(const row of document.querySelectorAll('nav,header,.actions,.row,#wipe,footer')){
      const controls=[...row.children].filter(el=>el.offsetWidth).map(el=>el.getBoundingClientRect())
      if(controls.some((a,i)=>controls.slice(i+1).some(b=>a.right>b.left+1&&a.left<b.right-1&&a.bottom>b.top+1&&a.top<b.bottom-1)))cut.push(row.id||row.className||row.tagName)
    }
    return cut
  })
  const name='checks/'+look+'/'+lang+'-'+page.viewportSize().width+'-'+stage+'.png'
  await page.screenshot({path:name,fullPage:!dialog})
  assert.deepEqual(problems,[],name+' clipping or overlap: '+problems)
}

async function change(page,lang,selector='[data-language]'){
  await page.locator(selector).selectOption(lang)
  await page.waitForURL(url=>url.searchParams.get('lang')===lang)
  await ready(page,lang)
  assert.equal(await page.evaluate(()=>localStorage.getItem('loadout.language')),lang)
}

async function journey(page,lang,words){
  const ctx=page.context()
  const expected=await page.evaluate(checkStudy,{roofs,words})
  const check=async()=>assert.equal(await page.evaluate(checkRestored,{expected,yours:words.yours}),expected)
  await check()
  const saved=async (id,name)=>{
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#'+id).click()])
    assert.equal(download.suggestedFilename(),name)
    return readFile(await download.path())
  }
  await page.evaluate(()=>{
    const draw=CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText=function(...args){
      if(this.canvas.width===1200&&!this.canvas.isConnected)window.tag=args[0]
      return draw.apply(this,args)
    }
  })
  const image=await saved('save',words.saveName)
  assert.equal(await page.evaluate(()=>window.tag),words.estimate)
  await page.evaluate(async bytes=>{
    const image=new Image()
    image.src='data:image/png;base64,'+bytes
    await image.decode()
    if(image.width!==1200||image.height!==800)throw Error('Wrong PNG size')
    const canvas=document.createElement('canvas')
    canvas.width=image.width
    canvas.height=image.height
    const ctx=canvas.getContext('2d')
    ctx.drawImage(image,0,0)
    const sample=(x,y)=>ctx.getImageData(x,y,1,1).data
    const [r,g,b]=sample(600,400)
    if(r<=g||r<=b||sample(960,160)[0]<210||sample(30,750)[1]>65)throw Error('Missing building, photo or estimate label')
  },image.toString('base64'))
  const report=await page.pdf({printBackground:true,format:'Letter'})
  assert.equal(report.toString('latin1').match(/\/Type \/Page\b/g)?.length,1)
  const buffer=await saved('export',words.studyName)
  assert.equal(buffer.subarray(0,12).toString(),'ViewAfter/1\n')
  assert.equal(buffer.readUInt16BE(16+buffer.readUInt32BE(12)),0xffd8)
  await reset(page)
  await page.locator('#project').setInputFiles({name:words.studyName,mimeType:'application/octet-stream',buffer})
  await page.waitForFunction(opened=>document.getElementById('status').textContent===opened,words.issue.opened)
  await check()
  await page.locator('#sun').click()
  await change(page,'en','#sunlight [data-choose]')
  assert(await page.locator('#sunlight').isVisible())
  await ctx.setOffline(true)
  await change(page,lang,'#sunlight [data-choose]')
  assert.equal(await page.locator('#sunlight h2').textContent(),words.sunTitle)
  await page.keyboard.press('Escape')
  await check()
  await page.reload()
  await ready(page,lang)
  await check()
  await ctx.setOffline(false)
  await reset(page)
}

async function reset(page){
  await page.locator('#erase').click()
  await page.waitForFunction(async()=>!(await (await import('/src/storage.mjs')).read('study')))
}

const browser=await chromium.launch({args:['--host-resolver-rules=MAP *.deadlymind.com 127.0.0.1:443','--ignore-certificate-errors']})
try{
  for(const modern of [false,true]){
    const look=modern?'new':'classic'
    const ctx=await browser.newContext({ignoreHTTPSErrors:true,reducedMotion:'reduce',colorScheme:'light'})
    try{
      const page=await ctx.newPage()
      page.setDefaultTimeout(15000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('request',req=>{if(/^https?:/.test(req.url())&&!req.url().startsWith(origin))errors.push(req.url())})
      await page.addInitScript(intercept,tile)
      await page.addInitScript(()=>window.confirm=()=>true)
      for(const lang of languages){
        const query='?look='+(modern?'new-kept':'classic')+'&lang='+lang
        const {words}=await loadPack(lang)
        const response=await ctx.request.get(origin+query)
        assert.equal(response.status(),200)
        const source=await response.text()
        assert(source.includes('lang="'+lang+'"'))
        assert.equal(source.match(/hreflang=/g)?.length,21)
        assert(source.includes(lang==='en'?'/share.png':'/social/'+lang+'.jpg'))
        await page.goto(origin+query)
        await ready(page,lang)
        const preview=await page.evaluate(async url=>{
          const img=new Image()
          img.src=url
          await img.decode()
          return [img.naturalWidth,img.naturalHeight]
        },origin+(lang==='en'?'share.png':'social/'+lang+'.jpg'))
        assert.deepEqual(preview,[1200,630])
        assert.equal(await page.title(),words.title)
        assert.equal(await page.locator('[data-language] option').count(),20)
        assert.equal(await page.locator('html').getAttribute('data-look')==='new',modern)
        assert.equal(await page.locator('html').getAttribute('dir'),['ar','ur'].includes(lang)?'rtl':'ltr')
        assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),urlFor(lang,modern))
        assert.equal(await page.locator('#photo').getAttribute('aria-label'),words.photoLabel)
        for(const [width,height] of [[320,568],[390,844],[1440,900]]){
          await page.setViewportSize({width,height})
          await page.evaluate(()=>scrollTo(0,0))
          if(width===390 && lang==='de'){
            const height=page.locator('#height')
            await height.fill('26.5')
            const expected=await page.locator('#metrics').textContent()
            await height.selectText()
            await page.keyboard.insertText('26,5')
            await page.keyboard.press('Tab')
            assert.equal(await height.inputValue(),'26.5')
            assert.equal(await page.locator('#metrics').textContent(),expected)
            await height.fill('34')
            await height.blur()
            await page.evaluate(()=>scrollTo(0,0))
          }
          const shot=(stage,dialog)=>picture(page,lang,look,stage,dialog)
          await shot('start')
          for(const i of [1,2,3,4]){
            await page.locator('button[data-step="'+i+'"]').click()
            await shot('step-'+i)
          }
          await page.locator('button[data-step="0"]').click()
          await page.locator('#finishType').selectOption('glass')
          await page.locator('#after').click()
          await shot('result')
          for(const [id,dialog] of [['sun','sunlight'],['help','guide']]){
            await page.locator('#'+id).click()
            await shot(dialog,true)
            await page.keyboard.press('Escape')
            assert(!await page.locator('#'+dialog).isVisible())
          }
          await page.locator('#finishType').selectOption('model')
          await page.locator('#compare').evaluate(input=>{
            input.value=35
            input.dispatchEvent(new Event('input'))
            input.dispatchEvent(new Event('change'))
          })
        }
        if(['ar','ja','ru','de','hi'].includes(lang))await journey(page,lang,words)
        const missing=await page.goto(origin+'missing'+query)
        assert.equal(missing.status(),404)
        assert.equal(await page.locator('h2').textContent(),words.notFound)
        assert.equal(await page.locator('html').getAttribute('data-look')==='new',modern)
        assert.deepEqual(errors,[])
        console.log(look,lang,'all widths, dialogs, study panels, result, preview and 404 passed')
      }
    }finally{await ctx.close()}
  }
}finally{await browser.close()}
