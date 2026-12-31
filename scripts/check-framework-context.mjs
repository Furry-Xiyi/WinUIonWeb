import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/framework-context-fixture.html')
 await p.locator('#structural').waitFor({timeout:60000});assert.equal(await p.locator('#structural').innerText(),'Content remains')
 await p.locator('#structural').click({button:'right'});await p.getByText('Structural item',{exact:true}).filter({visible:true}).waitFor();await p.waitForFunction(()=>!!document.activeElement?.closest('.win-menu-flyout-presenter'));assert.equal(await p.evaluate(()=>document.activeElement?.matches(':focus-visible')),false);await p.keyboard.press('ArrowDown');assert.equal(await p.evaluate(()=>document.activeElement?.matches(':focus-visible')),true);await p.getByText('Structural item',{exact:true}).filter({visible:true}).click();assert.equal(await p.locator('#count').innerText(),'1')
 await p.locator('#object').click({button:'right'});await p.getByText('Object item',{exact:true}).filter({visible:true}).click();assert.equal(await p.locator('#count').innerText(),'2')
 await p.locator('#structural').focus();await p.keyboard.press('Shift+F10');await p.getByText('Structural item',{exact:true}).filter({visible:true}).waitFor({timeout:5000});await p.keyboard.press('Escape')
 await p.locator('#remove').click();await p.waitForFunction(()=>document.querySelectorAll('.win-framework-context-host').length===0);await p.locator('#structural').click({button:'right'});assert.equal(await p.getByText('Structural item',{exact:true}).filter({visible:true}).count(),0)
 assert.deepEqual(errors,[]);console.log('Shared ContextFlyout with structural and object modes, native menu actions, keyboard context and teardown passed')
}finally{await b?.close();await server.close()}
