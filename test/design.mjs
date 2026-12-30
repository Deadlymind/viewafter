import assert from 'node:assert/strict';
import {chromium,firefox,webkit} from 'playwright';
import {controls} from './controls.mjs';
import {checkStudy,checkRestored} from './study.mjs';
import {intercept,tile,roofs} from './answers.mjs';

const home='https://viewafter.deadlymind.com/';
const other='https://another-app.deadlymind.com/';
for(const engine of [chromium,firefox,webkit]){
  // The short-lived Caddy container issues a local certificate on the runner.
  const browser=await engine.launch(engine===chromium?{args:['--host-resolver-rules=MAP *.deadlymind.com 127.0.0.1:443','--ignore-certificate-errors']}:{});
  try {
    if(engine===chromium){
      const preview=await browser.newContext({ignoreHTTPSErrors:true,javaScriptEnabled:false,viewport:{width:390,height:844}});
      try{
        const p=await preview.newPage();
        for(const look of ['classic','new']){
          await p.goto(home+'?look='+look);
          assert(await p.locator('#preview').isVisible());
          for(const id of ['wipe','reading'])assert(await p.locator('#'+id).isHidden());
        }
      }finally{await preview.close();}
    }
    for(const [width,height] of [[390,844],[1440,900]]) {
      const ctx=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height},hasTouch:width===390});
      try {
        const page=await ctx.newPage();
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        page.on('requestfailed',r=>console.log(engine.name(),r.url(),r.failure()?.errorText));
        page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250));});
        await page.addInitScript(()=>{
          const original=navigator.serviceWorker.register.bind(navigator.serviceWorker);
          navigator.serviceWorker.register=(...args)=>original(...args).catch(error=>{console.error(String(error));throw error;});
        });
        page.on('request',r=>{if(r.url().startsWith('https:')&&![home,other].some(s=>r.url().startsWith(s)))errors.push(r.url());});
        await page.addInitScript(intercept,tile);
        page.setDefaultTimeout(18000);
        async function ready(mode){
          await page.waitForFunction(mode=>(document.documentElement.dataset.look||'classic')===mode && document.querySelector('#metrics')?.textContent.includes('%') && !!navigator.serviceWorker.controller,mode);
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        }
        await page.goto(home);
        await ready('classic');
        const check=async()=>assert.equal(await page.locator('#height').inputValue(),'36');
        await page.locator('#height').fill('36');
        await page.waitForFunction(async()=> (await (await import('/src/storage.mjs')).read('study'))?.height===36);
        const switchTo=async mode=>{
          await page.locator('[data-switch]').click();
          await ready(mode);
          await check();
        };
        await switchTo('new');
        const chosen=(await ctx.cookies(other)).find(c=>c.name==='loadout-look');
        assert.equal(chosen.value,'new');
        assert(chosen.expires>Date.now()/1000+360*86400);
        assert.equal((await page.request.get(other)).status(),200);
        assert.match(await (await page.request.get(other)).text(),/data-look="new"/);
        const theme=()=>page.locator('html').getAttribute('data-theme');
        const before=await theme();
        await page.locator('[data-theme-toggle]').click();
        assert.notEqual(await theme(),before);
        const caches=await page.evaluate(async()=>{
          const pages=await Promise.all(['/','/?look=new'].map(async path=>(await window.caches.match(path)).text()));
          return pages.map(page=>page.includes('data-look="new"'));
        });
        assert.deepEqual(caches,[false,true]);
        await ctx.setOffline(true);
        await page.reload();await ready('new');await check();
        await switchTo('classic');await switchTo('new');
        await ctx.setOffline(false);
        await switchTo('classic');
        assert(!(await ctx.cookies(other)).some(c=>c.name==='loadout-look'));
        await page.goto(home+'?look=new');await ready('new');await check();
        assert(!(await ctx.cookies(other)).some(c=>c.name==='loadout-look'));
        console.log(await page.evaluate(controls));
        await page.evaluate(()=>{window.confirm=()=>true;document.getElementById('erase').click()});
        await page.waitForFunction(()=>document.querySelector('#site').options.length===1);
        const result=await page.evaluate(checkStudy,roofs);
        await page.reload();
        await ready('new');
        assert.equal(await page.evaluate(checkRestored,result),result);
        await page.locator('[data-switch]').click();
        await ready('classic');
        assert.equal(await page.evaluate(checkRestored,result),result);
        const missing=await page.goto(home+'missing?look=new');
        assert.equal(missing.status(),404);
        assert.equal(await page.locator('html').getAttribute('data-look'),'new');
        assert.deepEqual(errors,[]);
        console.log(engine.name(),width,'classic, theme, study, solar, cookie, offline, switch, photo, 404 passed');
      } catch (error) {
        console.log(engine.name(),width,await ctx.pages()[0]?.evaluate(async()=>({
          url:location.href,body:document.body.innerText.slice(0,260),cookie:document.cookie,
          sw:(await navigator.serviceWorker.getRegistrations()).map(r=>r.active?.state||r.installing?.state),keys:await caches.keys()
        })).catch(()=>null));
        throw error;
      } finally {await ctx.close();}
    }
  } finally {await browser.close();}
}
