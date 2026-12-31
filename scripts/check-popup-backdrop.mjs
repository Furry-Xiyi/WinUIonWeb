import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/popup-backdrop-fixture.html')
 await p.locator('#open').click()
 const popup=p.locator('.win-popup-root'),backdrop=popup.locator('.win-popup-backdrop'),child=popup.locator('.popup-test-child')
 await backdrop.waitFor();await p.waitForFunction(()=>document.querySelector('.win-popup-root')?.getAnimations({subtree:true}).some(a=>a.effect.getKeyframes().some(k=>String(k.transform).includes('25px'))))
 await p.waitForFunction(()=>document.querySelector('.win-popup-backdrop')?.dataset.systemBackdropState==='Fallback')
 await p.waitForTimeout(400);const br=await backdrop.boundingBox(),cr=await child.boundingBox()
 assert.equal(br.width,cr.width);assert.equal(br.height,cr.height)
 assert.equal(await backdrop.evaluate(e=>getComputedStyle(e).pointerEvents),'none')
 await popup.locator('.popup-change').click();assert.equal(await p.locator('#count').innerText(),'1');assert.equal(await popup.locator('.popup-value').innerText(),'Changed')
 assert.ok(await popup.evaluate(e=>e.getAnimations({subtree:true}).some(a=>a.effect.getKeyframes().some(k=>String(k.transform).includes('35px')))))
 await popup.locator('.popup-replace').click()
 await p.waitForFunction(()=>getComputedStyle(document.querySelector('.win-popup-backdrop')).backgroundColor==='rgb(32, 32, 32)')
 await popup.locator('.popup-clear').click();assert.equal(await backdrop.count(),0);assert.equal(await child.count(),1)
 assert.deepEqual(errors,[]);console.log('Popup SystemBackdrop inline declaration and runtime replacement/removal, accurate fallback surface geometry, real child transition and interaction PASS')
}finally{await b?.close();await s.close()}
