import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/framework-anchor-fixture.html')
 await p.locator('#anchor').waitFor({timeout:60000});await p.waitForTimeout(350);await p.locator('#scroll').click();await p.waitForFunction(()=>document.querySelector('#anchorName').textContent==='anchor')
 const position=()=>p.locator('#anchor').evaluate(e=>{const viewport=e.closest('.win-scroll-presenter');return {top:e.getBoundingClientRect().top-viewport.getBoundingClientRect().top,offset:viewport.scrollTop}})
 const before=await position();await p.locator('#expand').click();await p.waitForTimeout(400);const after=await position()
 assert.ok(Math.abs(before.top-after.top)<1,JSON.stringify({before,after}));assert.ok(Math.abs(after.offset-before.offset-100)<1)
 await p.locator('#disable').click();await p.waitForFunction(()=>document.querySelector('#anchorName').textContent==='none');assert.deepEqual(errors,[]);console.log('ScrollView anchor candidate auto-registration, real offset compensation and unregister passed')
}finally{await b?.close();await server.close()}
