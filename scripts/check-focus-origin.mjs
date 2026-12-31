import assert from 'node:assert/strict'
import {createServer} from 'vite'; import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:null},optimizeDeps:{include:['vue']}});await server.listen()
let browser
try{
 browser=await chromium.launch({channel:'msedge'})
 const page=await browser.newPage({viewport:{width:1000,height:800},hasTouch:true,reducedMotion:'reduce'});let errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/focus-origin-fixture.html')
 const dialog=page.locator('.content-dialog-container'),check=page.locator('#check'),close=dialog.locator('[data-template-part=CloseButton]'),action=page.locator('#dialog-action')
 const snapshot=()=>page.evaluate(()=>{const e=document.activeElement,css=getComputedStyle(e);return {id:e.id,tag:e.tagName,ring:e.matches(':focus-visible'),key:e.hasAttribute('data-winui-keyboard-focus'),sup:e.hasAttribute('data-winui-focus-suppressed'),outline:css.outlineStyle,outlineWidth:css.outlineWidth,overlay:!!document.querySelector('.win-system-reveal-focus:not([hidden])')}})
 const expectNoRing=async(label,id)=>{await page.waitForTimeout(100);const a=await snapshot();if(id)assert.equal(a.id,id,label);assert.equal(a.key,false,label);assert.equal(a.sup,true,label);assert.equal(a.ring,false,label);assert.equal(a.overlay,false,label);assert.ok(a.outline==='none'||a.outlineWidth==='0px',label+JSON.stringify(a));console.log(label,a)}
 const expectKeyboard=async(label,id)=>{await page.waitForTimeout(100);const a=await snapshot();if(id)assert.equal(a.id,id,label);assert.equal(a.key,true,label);assert.equal(a.sup,false,label);assert.equal(a.ring,true,label);console.log(label,a)}
 await dialog.waitFor();await check.waitFor()
 await expectNoRing('first startup checkbox','check')
 await page.keyboard.press('Tab');await expectKeyboard('real Tab after startup','dialog-action')
 await page.keyboard.press('Shift+Tab');await expectKeyboard('shift tab checkbox','check')
 // The same rule governs Reveal opt-in, not a separate focus modality.
 await page.evaluate(()=>{const {Application,FocusVisualKind}=window.focusOriginFixture;Application.Current.FocusVisualKind=FocusVisualKind.Reveal})
 await page.waitForFunction(()=>!!document.querySelector('.win-system-reveal-focus:not([hidden])'))
 await close.tap();await dialog.waitFor({state:'detached'});await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>document.activeElement.tagName),'BODY')
 // Last keyboard activity must not be inherited by a timer/programmatic open.
 await page.keyboard.press('Tab');await expectKeyboard('real Tab to page','before')
 await page.evaluate(()=>{void window.focusOriginFixture.show()});await dialog.waitFor();await expectNoRing('programmatic reopen after keyboard','check')
 await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'})
 await page.locator('#dialog-open').click();await dialog.waitFor();await expectNoRing('mouse opens dialog','check')
 await close.click();await dialog.waitFor({state:'detached'})
 await page.locator('#dialog-open').tap();await dialog.waitFor();await expectNoRing('touch opens dialog','check')
 await close.tap();await dialog.waitFor({state:'detached'})
 const field=page.locator('#auto-dialog');await field.click();await field.press('a');await dialog.waitFor();await expectNoRing('ordinary letter opens programmatic dialog','check');await close.click();await dialog.waitFor({state:'detached'});
 const suggest=page.locator('#suggest input');await suggest.click();await suggest.press('a');await page.locator('.win-asb-popup[role=listbox]').waitFor({timeout:5000});assert.equal(await page.locator('.win-asb-popup [data-suggestion-index]').count(),2);assert.ok(await suggest.evaluate(e=>e===document.activeElement),'typing retains editor focus');assert.equal(await page.locator('.win-asb-popup [data-suggestion-index][aria-selected=true]').count(),0,'automatic suggestions must start with no selected item');assert.equal(await page.locator('.win-asb-popup [data-suggestion-index][data-winui-keyboard-focus]').count(),0,'automatic suggestions must not keyboard-focus first item');console.log('real AutoSuggestBox text entry: two visible options, no selected item or keyboard ring, editor stays focused');await page.keyboard.press('Escape');
 await page.locator('#dialog-open').evaluate(e=>e.dispatchEvent(new PointerEvent('click',{bubbles:true,cancelable:true,detail:1,pointerType:'touch',isPrimary:true})));await dialog.waitFor();await expectNoRing('synthetic retained touch click opens dialog','check');await close.click();await dialog.waitFor({state:'detached'});
 await page.locator('#dialog-open').focus();await page.keyboard.press('Enter');await dialog.waitFor();await expectKeyboard('keyboard opens dialog','check')
 await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'})
 const menu=page.locator('.win-menu-flyout-presenter')
 await page.evaluate(()=>{void window.focusOriginFixture.showMenu()});await menu.waitFor();await expectNoRing('programmatic menu after keyboard')
 await page.keyboard.press('ArrowDown');await expectKeyboard('keyboard menu navigation')
 await page.keyboard.press('Escape');await menu.waitFor({state:'detached'})
 assert.deepEqual(errors,[]);console.log('Global focus origin, startup, modal logical focus, Reveal, popup and restore PASS')
}finally{await browser?.close();await server.close()}


