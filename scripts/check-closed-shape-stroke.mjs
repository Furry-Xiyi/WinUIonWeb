import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:800,height:700}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/closed-stroke-fixture.html')
 for(const [id,tag] of [['rect','rect'],['ellipse','ellipse']]){
  const line=p.locator('#'+id+' svg '+tag),caps=p.locator('#'+id+' .win-shape-triangle-dash-caps')
  await line.waitFor();await caps.waitFor();assert.equal(await line.getAttribute('stroke-dasharray'),'16 16');assert.equal(await line.getAttribute('stroke-miterlimit'),'3')
  const d=await caps.getAttribute('d');assert.ok(d?.split('M ').length>5);console.log(id,'triangles:',d.split('M ').length-1)
 }
 const original=await p.locator('#rect .win-shape-triangle-dash-caps').getAttribute('d')
 await p.locator('#offset').click();await p.waitForFunction(()=>document.querySelector('#rect rect')?.getAttribute('stroke-dashoffset')==='8')
 assert.notEqual(await p.locator('#rect .win-shape-triangle-dash-caps').getAttribute('d'),original)
 await p.locator('#cap').click();for(const [id,tag] of [['rect','rect'],['ellipse','ellipse']]){
  const line=p.locator('#'+id+' svg '+tag);assert.equal(await line.getAttribute('stroke-linecap'),'round');assert.equal(await line.getAttribute('stroke-linejoin'),'round');assert.equal(await p.locator('#'+id+' .win-shape-triangle-dash-caps').count(),0)
 }
 await p.locator('#solid').click();assert.equal(await p.locator('#rect rect').getAttribute('stroke-dasharray'),null);assert.equal(await p.locator('#ellipse svg').count(),0)
 assert.deepEqual(errors,[]);console.log('Rectangle and Ellipse actual SVG dashes, triangular geometry, offset, Round/Bevel and solid restoration PASS')
}finally{await b?.close();await s.close()}
