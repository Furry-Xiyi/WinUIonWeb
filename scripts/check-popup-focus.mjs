import assert from 'node:assert/strict'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0},optimizeDeps:{include:['vue']}})
await server.listen()
let browser
try {
  browser=await chromium.launch({channel:'msedge',headless:true})
  for(const width of [1280,390]) {
    const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce',locale:'en-US'})
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/popup-focus-fixture.html')
    const errors=[];page.on('pageerror',e=>errors.push(e.message))
    const shown='.win-commandbar-flyout:visible, .win-menu-flyout-presenter:visible, .flyout-presenter:visible, .win-popup-root:visible, .date-time-picker-presenter:visible, .calendar-picker-flyout:visible, .content-dialog-container:visible'
    const inspect=()=>page.evaluate(()=>({active:document.activeElement?.className,tag:document.activeElement?.tagName,ring:!document.activeElement?.hasAttribute('data-winui-focus-suppressed') && (document.activeElement?.hasAttribute('data-winui-keyboard-focus') || document.activeElement?.matches(':focus-visible')),outline:getComputedStyle(document.activeElement).outlineStyle}))
    const check=async (target,mode,label,keyboardKey='ArrowDown')=>{
      await target.scrollIntoViewIfNeeded(); if(mode==='pointer') await target.click({button:'right'}); else await target.click()
      const popup=page.locator(shown).last(); await popup.waitFor({timeout:10000}); await page.waitForTimeout(400)
      const initial=await inspect(); assert.equal(initial.ring,false,`${label} ${width} ${JSON.stringify(initial)}`)
      assert(await popup.evaluate(el=>el.contains(document.activeElement)),`${label}: popup must own logical focus`)
      await page.keyboard.press(keyboardKey); await page.waitForTimeout(150)
      const next=await inspect(); assert.equal(next.ring,true,`${label} keyboard ${JSON.stringify(next)}`)
      await page.keyboard.press('Escape'); await page.waitForTimeout(350)
      console.log(width,label,initial,next)
    }
    for (const [id,locator] of [['text','input'],['password','input'],['number','input'],['suggest','input'],['rich','[contenteditable=true]']]) {
      const input=page.locator('#'+id+' '+locator).first(); await input.waitFor({timeout:60000});
      if(id==='rich') await input.fill('sample text');
      await input.focus(); await input.evaluate(e=>e.select?.());
      await check(input,'pointer',id)
    }
    for (const [id,key] of [['menu-open','ArrowDown'],['command-open','ArrowDown'],['fly-open','Tab'],['popup-open','Tab']]) {
      await check(page.locator('#'+id),'button',id,key)
    }
    for (const [selector,key] of [['#date .picker-button','ArrowDown'],['#time .picker-button','ArrowDown'],['#calendar .picker-hit-target','ArrowRight'],['#dialog-open','Tab']]) {
      await check(page.locator(selector).first(),'button',selector,key)
    }
    // Keyboard opening must still show focus on the first command.
    const button=page.locator('#menu-open'); await button.focus(); await page.keyboard.press('Enter');
    await page.locator('.win-menu-flyout-presenter:visible').waitFor(); await page.waitForTimeout(250)
    assert.equal((await inspect()).ring,true); await page.keyboard.press('Escape');
    assert.deepEqual(errors,[]); await page.close()
  }
} finally { await browser?.close(); await server.close() }

