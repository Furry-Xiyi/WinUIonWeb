import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/presenter-typography-fixture.html')
 const generated=p.locator('#presenter .win-content-presenter-text')
 await generated.waitFor()
 const css=(el,keys)=>el.evaluate((el,keys)=>Object.fromEntries(keys.map(k=>[k,getComputedStyle(el)[k]])),keys)
 const info=await css(generated,['fontSize','fontFamily','fontStyle','fontWeight','letterSpacing','fontStretch','lineHeight','webkitLineClamp','whiteSpace'])
 console.log(info)
 assert.equal(info.fontSize,'20px');assert.match(info.fontFamily,/Arial/);assert.equal(info.fontStyle,'italic');assert.equal(info.fontWeight,'700');assert.equal(info.letterSpacing,'2px');assert.equal(info.fontStretch,'112.5%');assert.equal(info.lineHeight,'32px');assert.equal(info.webkitLineClamp,'2');assert.equal(info.whiteSpace,'normal')
 assert.equal((await css(p.locator('#direct .win-text-block'),['fontSize'])).fontSize,'16px')
 await p.locator('#update').click();await p.waitForFunction(()=>getComputedStyle(document.querySelector('#presenter .win-text-block')).fontSize==='24px')
 assert.match(await generated.innerText(),/Updated words/)
 await p.locator('#api').click();await p.waitForFunction(()=>getComputedStyle(document.querySelector('#presenter .win-text-block')).fontSize==='28px')
 assert.match(await generated.innerText(),/API value/)
 const optical=p.locator('#optical .win-text-block > span').first(),normal=p.locator('#normal .win-text-block > span').first()
 await p.waitForFunction(()=>parseFloat(getComputedStyle(document.querySelector('#optical .win-text-block > span')).marginLeft)<0)
 const trim=await css(optical,['marginLeft','marginRight']);const untrimmed=await css(normal,['marginLeft','marginRight'])
 assert.ok(parseFloat(trim.marginLeft)<0&&parseFloat(trim.marginRight)<=0);assert.equal(untrimmed.marginLeft,'0px')
 const baseline=await css(p.locator('#baseline .win-text-block'),['textBoxTrim','textBoxEdge']);const tight=await css(p.locator('#tight .win-text-block'),['textBoxTrim','textBoxEdge'])
 console.log('optical',trim,'baseline',baseline,'tight',tight)
 assert.equal(baseline.textBoxTrim,'trim-end');assert.equal(tight.textBoxTrim,'trim-both')
 assert.deepEqual(errors,[]);console.log('ContentPresenter generated text real typography, clamp, reactive/public API, explicit child precedence, simple optical side bearings and line trim PASS')
}finally{await b?.close();await s.close()}
