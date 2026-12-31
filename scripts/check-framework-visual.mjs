import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/framework-visual-fixture.html');await p.locator('#clip').waitFor({timeout:60000})
await p.waitForFunction(()=>getComputedStyle(document.querySelector('#clip')).clipPath!=='none')
const clip=()=>p.locator('#clip').evaluate(e=>getComputedStyle(e).clipPath)
assert.equal(await clip(),'polygon(10px 5px, 65px 5px, 65px 35px, 10px 35px)')
assert.deepEqual(await p.locator('#clip').evaluate(e=>{const r=e.getBoundingClientRect();return [r.width,r.height,document.elementFromPoint(r.left+15,r.top+15)?.closest('#clip')===e,document.elementFromPoint(r.left+90,r.top+45)?.closest('#clip')===e]}),[100,60,true,false])
const matrix=id=>p.locator('#'+id).evaluate(e=>{const m=new DOMMatrix(getComputedStyle(e).transform);return [m.a,m.b,m.c,m.d,m.e,m.f].map(n=>Math.round(n*1000)/1000)})
await p.waitForFunction(()=>getComputedStyle(document.querySelector('#rotate')).transform!=='none')
assert.deepEqual(await matrix('rotate'),[.966,.259,-.259,.966,0,0])
await p.locator('#group').evaluate(e=>e.style.transform='translateX(3px)');assert.deepEqual(await matrix('group'),[2,0,0,1,23,5])
assert.deepEqual(await matrix('matrix'),[1,0,0,1,12,7])
assert.deepEqual(await matrix('attribute'),[1.5,0,0,1,4,0])
await p.locator('#update').click();await p.waitForFunction(()=>getComputedStyle(document.querySelector('#clip')).clipPath==='polygon(0px 0px, 30px 0px, 30px 20px, 0px 20px)')
assert.deepEqual(await matrix('rotate'),[.707,.707,-.707,.707,0,0])
await p.locator('#clear').click();await p.waitForFunction(()=>getComputedStyle(document.querySelector('#clip')).clipPath==='none')
assert.deepEqual(errors,[]);console.log('Property-element and object clipping, hit-test, named transform update, transform order, matrix and additive underlying transform passed')
}finally{await b?.close();await server.close()}
