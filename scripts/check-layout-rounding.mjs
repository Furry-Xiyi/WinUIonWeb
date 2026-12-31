import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:700,height:600},deviceScaleFactor:2})
 await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/rounding-fixture.html')
 const a=p.locator('#a'),bb=p.locator('#b');await a.waitFor()
 const read=async el=>el.evaluate(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,margin:getComputedStyle(e).marginLeft}))
 const av=await read(a),bv=await read(bb);console.log(av,bv)
 assert.equal(av.width,100.5);assert.equal(av.height,40.5);assert.equal(av.margin,'10.5px');assert.ok(Math.abs(bv.width-100.3)<.02)
 await p.locator('#toggle').click();await p.waitForTimeout(80);assert.ok(Math.abs((await read(a)).width-100.3)<.02)
 await p.locator('#toggle').click();await p.waitForTimeout(80);assert.equal((await read(a)).width,100.5)
 console.log('Actual DPR2 layout rounding inherited, local opt-out and toggled round/unround PASS')
}finally{await b?.close();await server.close()}
