import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/framework-projection-fixture.html')
 await p.waitForFunction(()=>getComputedStyle(document.querySelector('#projected')).transform.startsWith('matrix3d'),{},{timeout:60000})
 const geometry=id=>p.locator('#'+id).evaluate(e=>({width:e.getBoundingClientRect().width,layout:e.offsetWidth,matrix:[...new DOMMatrix(getComputedStyle(e).transform).toFloat64Array()]}))
 const projected=await geometry('projected');assert.equal(projected.layout,120);assert.ok(projected.width<100&&projected.width>70,JSON.stringify(projected))
 const mat=await geometry('matrix');assert.equal(mat.matrix[12],20);assert.equal(mat.matrix[13],10)
 await p.waitForFunction(()=>getComputedStyle(document.querySelector('#scene')).perspective==='500px')
 const spatial=await geometry('spatial');assert.ok(Math.abs(spatial.width-150)<1,JSON.stringify(spatial));assert.equal(spatial.matrix[14],100)
 await p.locator('#change').click();await p.waitForFunction(()=>document.querySelector('#projected').getBoundingClientRect().width<70)
 await p.locator('#clear').click();await p.waitForFunction(()=>getComputedStyle(document.querySelector('#projected')).transform==='none')
 assert.equal((await geometry('projected')).width,120);assert.equal(Math.round((await geometry('spatial')).width),120)
 assert.deepEqual(errors,[]);console.log('Plane projection, matrix3d projection, perspective scene depth, dynamic rotation and removal passed')
}finally{await b?.close();await server.close()}
