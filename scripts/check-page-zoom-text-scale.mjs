import assert from 'node:assert/strict'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:null},optimizeDeps:{include:['vue']}})
await server.listen()
let browser
try {
 browser=await chromium.launch({channel:'msedge'})
 const page=await browser.newPage({viewport:{width:1000,height:800},hasTouch:true,deviceScaleFactor:1.25})
 const url='http://127.0.0.1:'+server.httpServer.address().port
 await page.goto(url+'/scripts/page-zoom-text-scale-fixture.html')
 await page.locator('#scaled-button').waitFor()
 const dispatch=()=>page.evaluate(()=>{
  const results={}
  for(const id of ['scroll','editor','optout','outside','popup','custom']) {
   const el=document.getElementById(id)
   results[id]=Object.fromEntries([
    ['zoomWheel',new WheelEvent('wheel',{bubbles:true,cancelable:true,ctrlKey:true,deltaY:100})],
    ['wheel',new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:100})],
    ['zoomKey',new KeyboardEvent('keydown',{key:'+',bubbles:true,cancelable:true,ctrlKey:true})],
    ['copyKey',new KeyboardEvent('keydown',{key:'c',bubbles:true,cancelable:true,ctrlKey:true})],
    ['gesture',new Event('gesturestart',{bubbles:true,cancelable:true})],
   ].map(([name,event])=>[name,!el.dispatchEvent(event)]))
  }
  return results
 })
 const baseline=await dispatch()
 assert.equal(baseline.scroll.zoomKey,false)
 await page.evaluate(()=>window.installPolicy())
 const actual=await dispatch()
 for(const k of ['scroll','editor','popup']) assert.deepEqual(actual[k],{zoomWheel:true,wheel:false,zoomKey:true,copyKey:false,gesture:true},k)
 for(const k of ['optout','outside']) assert.deepEqual(actual[k],baseline[k],k)
 assert.equal(actual.custom.zoomWheel,true)
 assert.equal(await page.evaluate(()=>window.childZoomHandled),2)
 assert.equal(await page.locator('#surface').evaluate(el=>getComputedStyle(el).touchAction),'pan-x pan-y')
 await page.evaluate(()=>{window.trustedZoomEvents=[];window.addEventListener('wheel',e=>{if(e.ctrlKey)window.trustedZoomEvents.push({kind:'wheel',trusted:e.isTrusted,canceled:e.defaultPrevented})});window.addEventListener('keydown',e=>{if(e.ctrlKey&&e.key==='=')window.trustedZoomEvents.push({kind:'key',trusted:e.isTrusted,canceled:e.defaultPrevented})})})
 await page.locator('#editor').focus()
 await page.keyboard.press('Control+=')
 await page.locator('#scroll').hover()
 await page.keyboard.down('Control');await page.mouse.wheel(0,100);await page.keyboard.up('Control')
 await page.waitForFunction(()=>window.trustedZoomEvents.some(e=>e.kind==='wheel'))
 const trusted=await page.evaluate(()=>window.trustedZoomEvents)
 assert.deepEqual(trusted,[{kind:'key',trusted:true,canceled:true},{kind:'wheel',trusted:true,canceled:true}])
 console.log('trusted Edge DOM events',trusted)
 await page.locator('#scroll').hover()
 await page.mouse.wheel(0,100)
 await page.waitForFunction(()=>document.getElementById('scroll').scrollTop>0)
 await page.locator('#editor').fill('ordinary input')
 await page.locator('#editor').press('Control+a')
 await page.locator('#editor').press('Control+c')
 assert.equal(await page.locator('#editor').inputValue(),'ordinary input')
 await page.evaluate(()=>window.disposePolicy())
 assert.deepEqual(await dispatch(),baseline)
 const measure=()=>page.evaluate(()=>({
  dpr:devicePixelRatio,
  root:getComputedStyle(document.documentElement).fontSize,
  values:Object.fromEntries(['scaled-button','normal-text','off-text','on-text','glyph','fixed-box'].map(id=>{
   const el=document.getElementById(id),cs=getComputedStyle(el),r=el.getBoundingClientRect()
   return [id,{font:parseFloat(cs.fontSize),width:r.width,height:r.height}]
  }))
 }))
 const unscaled=await measure()
 await page.evaluate(()=>{document.documentElement.dataset.winuiSystemTextScale='';document.documentElement.style.setProperty('--winui-system-text-scale','1.1')})
 const scaled=await measure()
 assert.equal(scaled.dpr,unscaled.dpr);assert.equal(scaled.root,unscaled.root)
 for(const id of ['scaled-button','fixed-box','off-text','glyph']) {
  assert.equal(scaled.values[id].width,unscaled.values[id].width,id+' width')
  assert.equal(scaled.values[id].height,unscaled.values[id].height,id+' height')
 }
 for(const id of ['scaled-button','normal-text','on-text']) assert.ok(Math.abs(scaled.values[id].font/unscaled.values[id].font-1.1)<0.01,id)
 assert.equal(scaled.values['off-text'].font,unscaled.values['off-text'].font)
 assert.equal(scaled.values.glyph.font,unscaled.values.glyph.font)
 await page.evaluate(()=>{document.querySelector('meta[name=text-scale]').content='scale';document.documentElement.style.fontSize='24px'})
 const both=await measure()
 assert.equal(both.values['normal-text'].font,scaled.values['normal-text'].font,'host ratio not doubled')
 await page.evaluate(()=>{delete document.documentElement.dataset.winuiSystemTextScale})
 const web=await measure()
 assert.equal(web.values['normal-text'].font,21)
 assert.equal(web.values['off-text'].font,14)
 assert.equal(web.values['on-text'].font,21)
 assert.equal(web.values['scaled-button'].width,unscaled.values['scaled-button'].width)
 assert.equal(web.values['fixed-box'].height,unscaled.values['fixed-box'].height)
 console.log(JSON.stringify({baseline,actual,unscaled,scaled,both,web},null,2))
} finally {
 await browser?.close();await server.close()
}
