import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:700,height:600}})
 await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/control-template-fixture.html')
 const direct=p.locator('#direct .custom-visual');await direct.waitFor({timeout:10000});assert.equal(await direct.innerText(),'Hello')
 assert.equal(await direct.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 0, 0)')
 await p.locator('#direct').click();await p.locator('#direct').focus();await p.keyboard.press('Space');assert.equal(await p.locator('#count').innerText(),'2')
 await p.locator('#update').click();await p.waitForFunction(()=>document.querySelector('#direct .custom-visual')?.textContent.includes('Updated'),null,{timeout:5000});assert.equal(await direct.innerText(),'Updated');assert.equal(await direct.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 128, 0)')
 const keyed=p.locator('#keyed .keyed-custom');await keyed.waitFor({timeout:10000});assert.equal(await keyed.innerText(),'Keyed');await p.locator('#keyed').click();assert.equal(await p.locator('#count').innerText(),'3')
 const toggle=p.locator('#toggle');await toggle.locator('.toggle-custom').waitFor();assert.match(await toggle.innerText(),/Toggle/)
 assert.equal(await toggle.getAttribute('aria-pressed'),'false');await toggle.click();assert.equal(await toggle.getAttribute('aria-pressed'),'true')
 const repeat=p.locator('#repeat');await repeat.locator('.repeat-custom').waitFor();assert.equal(await repeat.innerText(),'Repeat')
 await repeat.hover();await p.mouse.down();await p.waitForTimeout(310);await p.mouse.up();assert.ok(Number(await p.locator('#count').innerText())>4)

 console.log('Actual ControlTemplate visual tree, TemplateBinding dynamic properties, named style and native click/keyboard PASS')
}finally{await b?.close();await server.close()}
