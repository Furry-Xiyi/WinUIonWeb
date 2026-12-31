import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await server.listen();let b
try {
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:800}})
 await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/animated-stall-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
 const btn=p.locator('#press'),ico=btn.locator('.win-animated-icon');await ico.waitFor({timeout:60000})
 await btn.hover();await p.waitForFunction(()=>document.querySelector('#press .win-animated-icon')?.dataset.animatedIconPlaying==='false')
 await p.mouse.down();await p.waitForFunction(()=>{const e=document.querySelector('#press .win-animated-icon');return e.dataset.animatedIconState==='Pressed'&&e.dataset.animatedIconPlaying==='false'})
 await p.mouse.up()
 await p.waitForFunction(()=>{const e=document.querySelector('#press .win-animated-icon'),v=Number(e.dataset.animatedIconProgress);return e.dataset.animatedIconState==='PointerOver'&&v>.68&&v<.82})
 const result=await ico.evaluate(el=>new Promise(resolve=>{
   requestAnimationFrame(()=>{
     const before=Number(el.dataset.animatedIconProgress),svg=el.querySelector('svg.win-animated-icon-visual').innerHTML
     const start=performance.now();while(performance.now()-start<380){}
     const frames=[]
     function frame(t){
       const progress=Number(el.dataset.animatedIconProgress);frames.push({progress,svgChanged:el.querySelector('svg.win-animated-icon-visual').innerHTML!==svg,playing:el.dataset.animatedIconPlaying})
       if(frames.length===6)resolve({before,frames});else requestAnimationFrame(frame)
     }
     requestAnimationFrame(frame)
   })
 }))
 console.log(JSON.stringify(result))
 assert.ok(result.frames[1].progress-result.before<.04,'resume near the last presented frame, rather than skipping')
 assert.ok(result.frames.some(f=>f.playing==='true'),'animation still has remaining motion')
 assert.ok(result.frames.at(-1).progress>result.before,'remaining segment progresses')
 assert.ok(result.frames.some(f=>f.svgChanged),'real SVG changes')
 await p.waitForFunction(()=>document.querySelector('#press .win-animated-icon')?.dataset.animatedIconPlaying==='false',null,{timeout:3000})
 assert.ok(Math.abs(Number(await ico.getAttribute('data-animated-icon-progress'))-.992083333333333)<1e-6)
 console.log('Settings gear release after 380ms main-thread stall: resumed remaining frames and exact endpoint PASS')
}finally{await b?.close();await server.close()}
