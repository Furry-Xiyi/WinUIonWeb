import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright'),{PNG}=await import(process.env.REVEAL_PNG_MODULE??'pngjs')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await server.listen();let b
try {
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:500,height:500}})
 await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/composite-fixture.html')
 const overlay=p.locator('#overlay');await overlay.waitFor({timeout:40000})
 const pixel=async()=>{const png=PNG.sync.read(await overlay.screenshot());return [...png.data.slice((Math.floor(png.height/2)*png.width+Math.floor(png.width/2))*4,(Math.floor(png.height/2)*png.width+Math.floor(png.width/2))*4+3)]}
 assert.equal(await overlay.evaluate(e=>getComputedStyle(e).mixBlendMode),'darken');assert.deepEqual(await pixel(),[32,64,128])
 await p.locator('#normal').click();assert.equal(await overlay.evaluate(e=>getComputedStyle(e).mixBlendMode),'normal');assert.deepEqual(await pixel(),[192,64,240])
 await p.locator('#inherit').click();assert.equal(await overlay.getAttribute('data-winui-fe-composite'),null);assert.deepEqual(await pixel(),[192,64,240])
 console.log('Real opaque MinBlend pixel [32,64,128], SourceOver [192,64,240], dynamic Inherit cleanup PASS')
}finally{await b?.close();await server.close()}
