import assert from 'node:assert/strict'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const {PNG}=await import(process.env.REVEAL_PNG_MODULE??'pngjs')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:null},optimizeDeps:{include:['vue']}})
await server.listen();const browser=await chromium.launch({channel:'msedge'})
try{
 for(const dpr of [1,1.1,1.25,1.375,1.5,1.65,1.75,2]){
  const page=await browser.newPage({viewport:{width:900,height:900},deviceScaleFactor:dpr,colorScheme:'dark'}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/combo-border-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
  const combo=id=>page.locator('#'+id+' .win-combo-btn')
  const getPill=async id=>{
   await combo(id).click()
   const popup=page.locator('.win-combo-flyout:not(.is-closing)');await popup.waitFor()
   const pill=popup.locator('.win-combo-item-pill');await pill.waitFor()
   await page.waitForTimeout(350)
   await popup.evaluate(e=>e.style.setProperty('--ComboBoxItemPillFillBrush','rgb(255,0,0)'))
   return pill
  }
  const geometry=pill=>pill.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect(),s=getComputedStyle(e),svg=e.querySelector('svg');return{x:r.x,y:r.y,width:r.width,height:r.height,left:r.left-p.left,right:p.right-r.right,dir:s.direction,offset:s.getPropertyValue('--win-pixel-offset'),size:s.getPropertyValue('--win-pixel-size'),shape:getComputedStyle(e.querySelector('.pill-center')).shapeRendering,overflow:getComputedStyle(svg).overflow}})
  const verifyPixels=async pill=>{
   const g=await geometry(pill)
   assert.deepEqual([g.width,g.height],[3,16])
   assert.equal(g.shape,'crispedges')
   assert.equal(g.overflow,'visible')
   assert.ok(Math.abs(parseFloat(g.size)*dpr-Math.round(3*dpr))<.001)
   const image=PNG.sync.read(await page.screenshot({scale:'device'}))
   const xs=Math.floor(g.x*dpr)-3,xe=Math.ceil((g.x+3)*dpr)+3,y=Math.round((g.y+8)*dpr)
   for(let dy=-1;dy<=1;dy++){
    const row=[]
    for(let x=xs;x<xe;x++){const i=((y+dy)*image.width+x)*4,[r,g,b]=image.data.slice(i,i+3);if(r>g+40&&r>b+40)row.push([x,r,g,b])}
    assert.equal(row.length,Math.round(3*dpr),JSON.stringify(row))
    if(process.env.PILL_DIAG!=='1')assert.ok(row.every((v,i)=>v[1]===255&&v[2]===0&&v[3]===0&&(!i||v[0]===row[i-1][0]+1)),JSON.stringify(row))
   }
   console.log(dpr,'pixel-rounded central width',Math.round(3*dpr),'full-color pixels with no weak edge')
  }
  await page.keyboard.press('Tab');await combo('combo').focus();const focus=combo('combo').locator('.win-combo-focus-pill');await page.waitForFunction(()=>getComputedStyle(document.querySelector('#combo .win-combo-focus-pill')).opacity==='1');await combo('combo').evaluate(e=>e.style.setProperty('--ComboBoxItemPillFillBrush','rgb(255,0,0)'));console.log('focus',dpr,await geometry(focus));await verifyPixels(focus);if(dpr===1.25||dpr===1.375){await combo('combo-rtl').focus();await combo('combo-rtl').evaluate(e=>e.style.setProperty('--ComboBoxItemPillFillBrush','rgb(255,0,0)'));await verifyPixels(combo('combo-rtl').locator('.win-combo-focus-pill'));}let pill=await getPill('combo');await verifyPixels(pill)
  await page.keyboard.press('Escape');await page.locator('.win-combo-flyout').waitFor({state:'detached'})
  if(dpr===1.25){
   pill=await getPill('combo-rtl')
   const rtl=await geometry(pill);assert.equal(rtl.dir,'rtl');assert.equal(rtl.right,1)
   await verifyPixels(pill)
   await page.keyboard.press('Escape');await page.locator('.win-combo-flyout').waitFor({state:'detached'})
   pill=await getPill('combo-unrounded')
   const off=await geometry(pill);assert.equal(off.size,'');assert.equal(off.offset,'');assert.equal(off.shape,'auto');assert.deepEqual([off.width,off.height],[3,16])
   await page.keyboard.press('Escape');await page.locator('.win-combo-flyout').waitFor({state:'detached'})
   console.log('RTL mirrored logical start and UseLayoutRounding=False opt-out PASS')
  }
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close();await server.close()}
