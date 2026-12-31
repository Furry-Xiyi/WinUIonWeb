import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:null},optimizeDeps:{include:['vue']}});await s.listen();const browser=await chromium.launch({channel:'msedge'})
try{
 for(const [touch,dpr] of [[false,1],[false,1.25],[false,1.5],[true,1],[true,1.25],[true,1.5]]){
  const p=await browser.newPage({viewport:{width:900,height:760},hasTouch:touch,deviceScaleFactor:dpr}),errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/combo-popup-anchor-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
  for(const id of ['upper','middle','lower','capped','upper-regular','middle-regular','lower-regular','capped-regular']){
   const regular=id.endsWith('-regular'),face=p.locator('#'+id+(regular?' .win-combo-btn':' .win-combo-editable')),button=regular?face:face.locator('.win-combo-drop-down-button')
   await button.waitFor({state:'visible',timeout:90000})
   if(touch)await button.tap();else await button.click()
   const popup=p.locator('.win-combo-flyout.is-positioned:not(.is-closing)');await popup.waitFor({timeout:90000});await p.waitForTimeout(500)
   const stats=await p.evaluate(id=>{const input=document.querySelector('#'+id+(id.endsWith('-regular')?' .win-combo-btn':' .win-combo-editable')),pop=document.querySelector('.win-combo-flyout.is-positioned:not(.is-closing)'),a=input.getBoundingClientRect(),b=pop.getBoundingClientRect(),side=pop.classList.contains('opens-up')?'up':'down';const sel=pop.querySelector('[aria-selected=true]').getBoundingClientRect();return{centerDelta:(sel.top+sel.bottom-a.top-a.bottom)/2,selectedTop:sel.top,selectedBottom:sel.bottom,side,touch:pop.classList.contains('touch-input'),gap:side==='up'?a.top-b.bottom:b.top-a.bottom,top:b.top,bottom:b.bottom,left:b.left,right:b.right,faceTop:a.top,faceBottom:a.bottom,height:b.height,viewport:innerHeight,width:innerWidth,options:pop.querySelectorAll('[role=option]').length}},id)
   console.log(touch,dpr,id,JSON.stringify(stats))
   if(process.env.CHECK_ANCHOR!=='0'){
    assert.equal(stats.touch,touch);assert.ok(Math.abs(stats.centerDelta)<=1.5,JSON.stringify(stats));assert.ok(stats.top>=-.5&&stats.bottom<=stats.viewport+.5&&stats.left>=-.5&&stats.right<=stats.width+.5,JSON.stringify(stats));assert.ok(stats.height>0);assert.equal(stats.options,14)
    if(id.startsWith('capped'))assert.ok(stats.height<=142.5)
   }
   if(id.startsWith('capped')){
    const last=popup.getByRole('option',{name:'72',exact:true});await last.scrollIntoViewIfNeeded();if(touch)await last.tap();else await last.click();
    const selected=p.locator('#'+id+(regular?' .win-combo-btn':' .win-combo-edit-display'));await selected.waitFor({state:'visible'});assert.ok((await selected.innerText()).includes('72'))
   }else await p.keyboard.press('Escape');
   if(await popup.count())await popup.waitFor({state:'hidden',timeout:10000})
  }
  assert.deepEqual(errors,[]);await p.close()
 }
}finally{await browser.close();await s.close()}
