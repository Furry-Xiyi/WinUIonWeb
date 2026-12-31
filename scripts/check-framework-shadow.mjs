import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/framework-shadow-fixture.html')
 const caster=p.locator('#caster > .win-theme-shadow-visual'),direct=p.locator('#direct > .win-theme-shadow-visual');await caster.waitFor({state:'attached',timeout:60000});await direct.waitFor({state:'attached'})
 assert.equal(await caster.getAttribute('data-translation-z'),'32');assert.equal(await direct.getAttribute('data-translation-z'),'16')
 const paint=await caster.evaluate(e=>getComputedStyle(e).borderImageSource);assert.notEqual(paint,'none');await p.locator('#change').click();await p.waitForFunction(()=>document.querySelector('#caster > .win-theme-shadow-visual')?.dataset.translationZ==='64');assert.notEqual(await caster.evaluate(e=>getComputedStyle(e).borderImageSource),paint)
 await p.locator('#remove').click();await caster.waitFor({state:'detached'});await direct.waitFor({state:'detached'});assert.deepEqual(errors,[]);console.log('Shared ThemeShadow actual paint, structural and object input, depth update, cleanup passed')
}finally{await b?.close();await server.close()}

