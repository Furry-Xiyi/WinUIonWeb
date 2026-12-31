import assert from 'node:assert/strict'
import { createServer } from 'vite'; import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:null},optimizeDeps:{include:['vue']}});await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'})
 for(const [fixture,selector] of [['animated-press','#press'],['reveal-tilt','#reveal-tilt']]){
  const p=await b.newPage({viewport:{width:900,height:900},hasTouch:true})
  await p.addInitScript(()=>{window.events=[];document.addEventListener('winui-animated-icon-state-changed',e=>window.events.push(['state',e.detail.State,e.detail.Target.id]),true);for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','pointerleave','pointerenter'])document.addEventListener(type,e=>{if((type==='pointerenter'||type==='pointerleave')&&e.target?.id!=='press'&&e.target?.id!=='reveal-tilt')return;window.events.push([type,e.pointerId,e.pointerType,e.buttons,e.isPrimary,e.target?.id,e.clientX,e.clientY])},true)});let errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/'+fixture+'-fixture.html');const root=p.locator(selector);await root.waitFor();await p.waitForTimeout(300)
  const r=await root.boundingBox(), x=r.x+r.width*.9,y=r.y+r.height*.5, cdp=await p.context().newCDPSession(p)
  const info=()=>root.evaluate(el=>({rv:el.dataset.revealState,icon:el.querySelector('.win-animated-icon')?.dataset.animatedIconState,m13:new DOMMatrix(getComputedStyle(el).transform==='none'?undefined:getComputedStyle(el).transform).m13}))
  const state=async v=>{await p.waitForFunction(([sel,v])=>{let n=document.querySelector(sel);return (n.dataset.revealState??n.querySelector('.win-animated-icon')?.dataset.animatedIconState)===v},[selector,v],{timeout:5000})}
  const t=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:/End|Cancel/.test(type)?[]:[{x,y,id:2}]})
  for (const device of ['touch','mouse','pen']){
   const send=async(type,a,c)=>device==='touch'?t(type,a,c):device==='pen'?cdp.send('Input.dispatchMouseEvent',{type:({touchStart:'mousePressed',touchMove:'mouseMoved',touchEnd:'mouseReleased'})[type],x:a,y:c,button:type==='touchMove'?'none':'left',buttons:type==='touchEnd'?0:1,pointerType:'pen',clickCount:1}):type==='touchStart'?(await p.mouse.move(a,c),p.mouse.down()):type==='touchMove'?p.mouse.move(a,c):p.mouse.up()
   console.log('start',device);if(device==='pen')await cdp.send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,pointerType:'pen',buttons:0});await send('touchStart',x,y);await p.waitForTimeout(150);console.log('pressed',await info());await state('Pressed');await p.waitForTimeout(80);if(fixture==='reveal-tilt')assert.ok((await info()).m13<-.02)
   await send('touchMove',r.x+r.width+35,y);await state('Normal');await p.waitForTimeout(420)
   if(fixture==='reveal-tilt')assert.ok(Math.abs((await info()).m13)<.001)
   await send('touchMove',r.x+r.width*.1,y);try{await state('Pressed')}catch(e){console.log('trace',await p.evaluate(()=>window.events.slice(-18)));throw e}await p.waitForTimeout(60)
   if(fixture==='reveal-tilt')assert.ok((await info()).m13>.02)
   await send('touchMove',r.x+r.width+35,y);await state('Normal');await send('touchEnd',r.x+r.width+35,y);await state('Normal');await p.waitForTimeout(420)
   console.log(fixture,device,'press exit/re-entry/release outside PASS')
  }
  assert.equal(await p.locator('#count').innerText(),'0');assert.deepEqual(errors,[])
  await t('touchStart',x,y);await state('Pressed');await t('touchMove',r.x+r.width+35,y);await state('Normal');await t('touchMove',r.x+r.width*.1,y);await state('Pressed');await t('touchEnd',0,0);await p.waitForTimeout(500);assert.equal(await p.locator('#count').innerText(),'1','return inside activates once');
  // With a scrollable viewport, an immediate vertical gesture remains native.
  await p.evaluate(()=>{document.body.style.height='2500px';document.body.style.overflow='auto'})
  const rr=await root.boundingBox();const a=rr.x+rr.width/2,c=rr.y+rr.height/2
  await t('touchStart',a,c);await t('touchMove',a,c-40);await t('touchMove',a,c-140);await t('touchEnd',0,0)
  await p.waitForTimeout(500);assert.ok(await p.evaluate(()=>scrollY)>0,'native swipe should scroll')
  console.log(fixture,'native scroll preserved')
  await p.close()
 }
}finally{await b?.close();await server.close()}




