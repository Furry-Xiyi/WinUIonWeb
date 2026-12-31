import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}}); await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR',e.message)});p.on('console',m=>console.log('CONSOLE',m.text()));p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/media-thumbnail-fixture.html')
 await p.waitForFunction(()=>window.mediaFixture,null,{timeout:10000}).catch(async e=>{console.log(await p.locator('body').innerText());throw e})
 await p.evaluate(async()=>{const canvas=document.createElement('canvas');canvas.width=160;canvas.height=90;const c=canvas.getContext('2d');c.fillRect(0,0,160,90);const stream=canvas.captureStream(20);const mime=['video/mp4;codecs=avc1.42001E','video/mp4','video/webm;codecs=vp8'].find(MediaRecorder.isTypeSupported);const chunks=[];const r=new MediaRecorder(stream,{mimeType:mime});const finished=new Promise(resolve=>r.onstop=resolve);r.ondataavailable=e=>chunks.push(e.data);r.start();for(let i=0;i<20;i++){c.fillStyle=i%2?'blue':'red';c.fillRect(0,0,160,90);await new Promise(x=>setTimeout(x,80))}r.stop();await finished;stream.getTracks().forEach(t=>t.stop());window.mediaFixture.source.value=URL.createObjectURL(new Blob(chunks,{type:mime}))})
 await p.waitForFunction(()=>{const v=document.querySelector('video');return v?.readyState>=2&&Number.isFinite(v.duration)&&v.duration>0},null,{timeout:20000})
 const slider=p.locator('.win-media-progress-slider .win-slider');await slider.waitFor();const box=await slider.boundingBox()
 await p.mouse.move(box.x+box.width*.25,box.y+box.height/2);await p.mouse.down();await p.mouse.move(box.x+box.width*.7,box.y+box.height/2,{steps:4});await p.waitForFunction(()=>window.mediaFixture.requests.length>=2)
 const img=p.locator('.win-media-seek-thumbnail');await p.evaluate(()=>window.mediaFixture.requests[0].complete());assert.equal(await img.count(),0)
 await p.evaluate(()=>window.mediaFixture.requests.at(-1).complete());await img.waitFor();await p.waitForFunction(()=>document.querySelector('.win-media-seek-thumbnail')?.naturalWidth===160);await p.mouse.up();await img.waitFor({state:'detached'});assert.deepEqual(errors,[]);console.log('MediaTransportControls real scrub, thumbnail deferrals, stale response rejected, visible image, release cleanup PASS')
}finally{await b?.close();await s.close()}