import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1200,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/color-spectrum-fixture.html')
 const canvas=p.locator('.cp-spectrum');await canvas.waitFor()
 const prev=p.locator('.cp-preview-previous');assert.equal(await prev.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 51, 102)')
 const asHex=rgb=>'#'+rgb.slice(0,3).map(n=>n.toString(16).padStart(2,'0')).join('')
 for(const ring of [false,true]){
 if(ring){await p.locator('#ring').click();await p.waitForTimeout(80)}
 for(let run=0;run<6;run++){
  const x=178,y=98,pixel=await canvas.evaluate((e,{x,y})=>Array.from(e.getContext('2d').getImageData(x,y,1,1).data),{x,y})
  assert.equal(pixel[3],255)
  const box=await canvas.boundingBox();await p.mouse.click(box.x+x,box.y+y);await p.waitForTimeout(60)
  const actual=await p.locator('#color').innerText();const actualRgb=actual.slice(1,7).match(/../g).map(x=>parseInt(x,16))
  assert.ok(pixel.slice(0,3).every((v,i)=>Math.abs(v-actualRgb[i])<=3),[ring,run,asHex(pixel),actual].join(' '))
  const slider=p.locator('.cp-value-track');await slider.click({position:{x:5,y:6}});await p.waitForTimeout(80);const before=await p.locator('#color').innerText();await slider.click({position:{x:(await slider.boundingBox()).width-5,y:6}});await p.waitForTimeout(80)
  assert.notEqual(await p.locator('#color').innerText(),before)
  await p.locator('#mode').click();await p.waitForTimeout(90)
 }
 }
 await p.locator('#bounds').click();await p.waitForTimeout(80);await p.locator('#visibility').click();assert.equal(await canvas.count(),0);assert.equal(await prev.count(),1)
 await p.locator('#slider').click();assert.equal(await p.locator('.cp-value-track').count(),0);assert.equal(await p.locator('.cp-alpha-track').count(),1)
 await p.locator('#orientation').click();const visuals=await p.locator('.cp-visuals').boundingBox(),details=await p.locator('.cp-details-grid').boundingBox();assert.ok(details.x>=visuals.x+visuals.width+12)
 await p.locator('#visibility').click();await canvas.waitFor();await p.waitForTimeout(90)
 assert.equal((await canvas.evaluate(e=>Array.from(e.getContext('2d').getImageData(128,128,1,1).data)))[3],255)
 assert.deepEqual(errors,[]);console.log('All six numeric spectrum axes in box and ring, canvas color/pointer mapping, third sliders, preview object, visibility and horizontal layout PASS')
}finally{await b?.close();await s.close()}
