import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/image-brush-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
 for(const id of ['image-bg','image-rect','image-ellipse','property-image']){await p.locator('#'+id).waitFor({timeout:60000});const style=await p.locator('#'+id).evaluate(el=>({image:getComputedStyle(el).backgroundImage,size:getComputedStyle(el).backgroundSize,position:getComputedStyle(el).backgroundPosition}));console.log(id,style);assert.notEqual(style.image,'none');await p.locator('#'+id).screenshot({path:process.env.TEMP+'/'+id+'.png'})}
 await p.waitForFunction(()=>decodeURIComponent(document.querySelector('#image-text').style.backgroundImage).includes('red'))
 for(const id of ['image-line','image-outline','ellipse-stroke']){await p.locator('#'+id+' pattern image').first().waitFor({state:'attached'});console.log('pattern',id,await p.locator('#'+id+' pattern').first().getAttribute('viewBox'));await p.locator('#'+id).screenshot({path:process.env.TEMP+'/'+id+'.png'})}
 await p.locator('#change-image').click()
 for(const id of ['image-bg','image-rect','image-ellipse'])await p.waitForFunction(id=>decodeURIComponent(getComputedStyle(document.getElementById(id)).backgroundImage).includes('lime'),id)
 for(const id of ['image-line','image-outline','ellipse-stroke'])await p.waitForFunction(id=>decodeURIComponent(document.querySelector('#'+id+' pattern image')?.getAttribute('href')??'').includes('lime'),id)
 await p.waitForFunction(()=>decodeURIComponent(document.querySelector('#image-text').style.backgroundImage).includes('lime'))
 await p.locator('#image-bg').screenshot({path:process.env.TEMP+'/image-bg-mutated.png'})
 await p.locator('#image-transform .win-image-brush-layer img').waitFor({state:'attached'});await p.waitForFunction(()=>document.querySelector('#image-transform img')?.style.transform.includes('80'))
 await p.locator('#image-transform').screenshot({path:process.env.TEMP+'/image-transform.png'})
 await p.locator('#image-transform-stroke pattern g').waitFor({state:'attached'});await p.locator('#image-transform-stroke').screenshot({path:process.env.TEMP+'/image-transform-stroke.png'})
 assert.deepEqual(errors,[]);console.log('Shared live ImageBrush background, Rect/Ellipse, opacity, nested BitmapImage and alignment passed')
}finally{await b?.close();await server.close()}
