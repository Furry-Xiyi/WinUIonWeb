import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/framework-resources-fixture.html')
 await p.locator('#local').waitFor({timeout:60000})
 const measure=id=>p.locator('#'+id).evaluate(e=>{const s=getComputedStyle(e);return [s.fontSize,s.fontWeight,s.color]})
 const local=await measure('local');assert.equal(local[0],'20px');assert.equal(local[1],'700')
 assert.equal((await measure('outer'))[0],'12px');const direct=await measure('direct');assert.equal(direct[0],'18px');assert.equal(direct[2],'rgb(0, 128, 0)')
 assert.equal((await measure('implicit'))[0],'24px');assert.equal((await measure('explicit'))[0],'16px')
 await p.locator('#change').click();await p.waitForFunction(()=>getComputedStyle(document.querySelector('#direct')).fontSize==='26px')
 assert.equal((await measure('outer'))[0],'12px');assert.deepEqual(errors,[]);console.log('Shared resource property element and direct dictionary, scoped named and implicit styles, shadowing, dynamic values passed')
}finally{await b?.close();await server.close()}

