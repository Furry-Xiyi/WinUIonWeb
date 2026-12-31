import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{window.testPad={connected:true,mapping:'standard',axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]})})
 await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/gamepad-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
 await p.locator('#before').waitFor({timeout:60000});await p.bringToFront();await p.locator('#before').focus();await p.evaluate(()=>window.dispatchEvent(new Event('gamepadconnected')))
 const press=async index=>{await p.evaluate(i=>window.testPad.buttons[i].pressed=true,index);await p.waitForTimeout(80);await p.evaluate(i=>window.testPad.buttons[i].pressed=false,index);await p.waitForTimeout(80)}
 await press(15);assert.equal(await p.evaluate(()=>document.activeElement.id),'inside');assert.equal(await p.locator('#inside').getAttribute('data-winui-keyboard-focus'),'')
 await press(0);await p.locator('#engage[data-winui-gamepad-engaged]').waitFor({timeout:5000});await p.locator('.win-gamepad-cursor').waitFor();console.log('cursor target',await p.locator('.win-gamepad-cursor').evaluate(e=>{const r=e.getBoundingClientRect();const h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [r.x,r.y,h?.outerHTML.slice(0,400),document.querySelector('#inside').getBoundingClientRect().toJSON()]}));await press(0);assert.equal(await p.locator('#count').innerText(),'1');assert.equal(await p.locator('#inside').getAttribute('data-winui-focus-suppressed'),'');const before=await p.locator('.win-gamepad-cursor').boundingBox()
 await p.evaluate(()=>window.testPad.axes[0]=.7);await p.waitForTimeout(180);await p.evaluate(()=>window.testPad.axes[0]=0);const after=await p.locator('.win-gamepad-cursor').boundingBox();assert.ok(after.x>before.x+10)
 await press(1);assert.equal(await p.locator('.win-gamepad-cursor').count(),0);assert.equal(await p.locator('#engage[data-winui-gamepad-engaged]').count(),0)
 await press(15);assert.equal(await p.evaluate(()=>document.activeElement.id),'after')
 await p.locator('#inside').focus();await p.keyboard.press('Space');assert.equal(await p.locator('#count').innerText(),'2')
 assert.equal(await p.locator('#engage[data-winui-gamepad-engaged]').count(),0)
 await p.locator('#key-first').focus();await press(0);await p.locator('#keys-engage[data-winui-gamepad-engaged]').waitFor();await press(13);assert.equal(await p.evaluate(()=>document.activeElement.id),'key-second');assert.equal(await p.locator('#key-second').getAttribute('data-winui-keyboard-focus'),'');await press(1)
 await p.locator('#pad-dialog').focus();await press(0);await p.locator('#pad-check').waitFor();assert.equal(await p.evaluate(()=>document.activeElement.id),'pad-check');assert.equal(await p.locator('#pad-check').getAttribute('data-winui-keyboard-focus'),'');await p.keyboard.press('Escape')
 console.log('Gamepad synthetic directional navigation and button activation preserve keyboard focus origin; virtual pointer suppresses keyboard ring')
 assert.deepEqual(errors,[]);console.log('Standard Gamepad API mock: directional movement, focus engagement, virtual cursor, disengage, keyboard unchanged passed (no physical controller)')
}finally{await b?.close();await server.close()}

