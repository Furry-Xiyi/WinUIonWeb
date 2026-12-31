import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/animated-press-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
 const btn=p.locator('#press'), ico=btn.locator('.win-animated-icon')
 await ico.waitFor({timeout:60000})
 const state=async s=>{await p.waitForFunction(v=>document.querySelector('#press .win-animated-icon')?.dataset.animatedIconState===v,s,{timeout:5000})}
 const point=async()=>{const r=await btn.boundingBox();return [r.x+r.width/2,r.y+r.height/2]}
 const [x,y]=await point()
 await p.mouse.move(x,y);await state('PointerOver')
 await p.mouse.down();await state('Pressed')
 await p.mouse.move(x+150,y);await state('Normal')
 await p.waitForFunction(()=>{const v=Number(document.querySelector('#press .win-animated-icon')?.dataset.animatedIconProgress);return v>.500625&&v<.738125})
 await p.mouse.move(x,y);await state('Pressed')
 await p.mouse.move(x+150,y);await state('Normal')
 await p.waitForTimeout(700);await p.mouse.move(x,y);await state('Pressed')
 await p.mouse.move(x+150,y);await p.mouse.up();await state('Normal')
 assert.equal(await p.locator('#count').innerText(),'0')
 await p.mouse.move(x,y);await state('PointerOver');await p.mouse.click(x,y);await state('PointerOver')
 assert.equal(await p.locator('#count').innerText(),'1')
 await btn.focus();await p.keyboard.down('Space');await state('Pressed');await p.keyboard.up('Space');await state('PointerOver')
 assert.equal(await p.locator('#count').innerText(),'2');assert.deepEqual(errors,[])
 console.log('AnimatedIcon press, exit release progress, re-enter, long hold, release outside, click and keyboard PASS')
}finally{await b?.close();await server.close()}
