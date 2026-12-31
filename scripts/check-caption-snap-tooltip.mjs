import assert from 'node:assert/strict'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:null},optimizeDeps:{include:['vue']}})
await server.listen()
const browser=await chromium.launch({channel:'msedge'})
try {
 for(const mode of ['accepted','rejected','unsupported']){
  const page=await browser.newPage({viewport:{width:650,height:300},locale:'en-US',reducedMotion:'reduce'})
  await page.addInitScript(mode=>{let maximized=false;const host={Minimize(){},Close(){},ToggleMaximize(){maximized=!maximized},IsMaximized(){return maximized},SubscribeStateChanged(){return()=>{}}};if(mode!=='unsupported'){host.SetCaptionButtonHitTestMode=()=>mode==='accepted';host.SubscribeCaptionButtonAction=()=>()=>{};host.SubscribeCaptionButtonState=()=>()=>{}}window.electronAPI={windowControls:host}},mode)
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/caption-glyph-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
  const title=page.locator('.win-titlebar').first();await title.waitFor();await page.waitForTimeout(500);
  assert.equal(await title.getAttribute('data-titlebar-caption-hit-test'),mode==='accepted'?'NativeSnap':'Web')
  const max=title.locator('[data-titlebar-caption-button=maximize]');const tip=page.locator('.win-tooltip:visible');
  for(let i=0;i<2;i++){
   await max.hover();await page.waitForTimeout(900);
   assert.equal(await tip.count(),mode==='accepted'?0:1,mode+' max/restore tooltip');
   await max.click();await page.mouse.move(620,250);await page.waitForTimeout(250);
  }
  for(const name of ['minimize','close']){await title.locator('[data-titlebar-caption-button='+name+']').hover();await page.waitForTimeout(900);assert.equal(await tip.count(),1,mode+' '+name);await page.mouse.move(620,250);await page.waitForTimeout(250)}
  console.log(mode,'maximize/restore and other caption tooltip policy PASS');await page.close();
 }
}finally{await browser.close();await server.close()}