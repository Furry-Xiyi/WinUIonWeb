import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}})
 const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/framework-content-fixture.html');await p.locator('#before').waitFor({timeout:60000})
 await p.locator('#before').focus()
 for(const id of ['disabledButton','disabledCheck','disabledToggle','after']){
  await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.closest('[id]')?.id),id)
  if(id!=='after'){await p.keyboard.press('Enter');await p.keyboard.press('Space');assert.equal(await p.locator('#count').innerText(),'0')}
 }
 const measure=id=>p.locator('#'+id).evaluate(e=>{const r=e.getBoundingClientRect(),t=e.querySelector('span[id]').getBoundingClientRect(),g=e.querySelector('.checkbox-box').getBoundingClientRect();return {x:t.x-r.x,y:t.y-r.y,glyphX:g.x-r.x}})
 const right=await measure('aligned'),normal=await measure('ordinary');assert.ok(right.x>normal.x+100,JSON.stringify({right,normal}));assert.ok(right.y>normal.y+40);assert.equal(right.glyphX,normal.glyphX)
 assert.deepEqual(errors,[]);console.log('Disabled button, checkbox and switch are keyboard-focusable but cannot activate; explicit content alignment changes real content geometry without moving glyph')
}finally{await b?.close();await server.close()}
