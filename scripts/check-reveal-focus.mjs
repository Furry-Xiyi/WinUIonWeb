import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/reveal-focus-fixture.html',{waitUntil:'domcontentloaded',timeout:90000});await p.locator('#focus-default').waitFor({timeout:60000});await p.bringToFront()
 const indicator=p.locator('.win-system-reveal-focus:visible')
 await p.keyboard.press('Tab');await p.waitForTimeout(100);assert.equal(await p.evaluate(()=>document.activeElement.id),'focus-default');assert.equal(await indicator.count(),0)
 await p.evaluate(()=>{const f=window.focusFixture;f.Application.Current.FocusVisualKind=f.FocusVisualKind.Reveal})
 await indicator.waitFor();assert.equal(await indicator.getAttribute('data-kind'),'Reveal');assert.ok(await indicator.locator('.win-system-reveal-focus-glow').isVisible())
 await p.keyboard.press('Tab');await p.waitForTimeout(100);assert.equal(await p.evaluate(()=>document.activeElement.id),'focus-custom')
 const geometry=()=>indicator.evaluate(e=>{let s=getComputedStyle(e),r=e.getBoundingClientRect(),o=document.activeElement.getBoundingClientRect(),inner=getComputedStyle(e.querySelector('.win-system-reveal-focus-secondary'));return {primary:s.borderTopWidth,secondary:inner.borderTopWidth,primaryColor:s.borderTopColor,secondaryColor:inner.borderTopColor,offset:Math.round(r.left-o.left),glow:s.getPropertyValue('--win-focus-glow-width'),hit:document.elementFromPoint(r.left+1,r.top+1)?.className}})
 let g=await geometry();console.log('custom reveal',g);assert.equal(g.primary,'4px');assert.equal(g.secondary,'2px');assert.equal(g.primaryColor,'rgb(255, 0, 0)');assert.equal(g.secondaryColor,'rgb(0, 255, 0)');assert.equal(g.offset,-5);assert.equal(g.glow,'12px');assert.ok(!String(g.hit).includes('win-system-reveal-focus'))
 await p.evaluate(()=>{window.focusFixture.width.value=6;window.focusFixture.margin.value=-8});await p.waitForFunction(()=>{const e=document.querySelector('.win-system-reveal-focus[data-kind=Reveal]');return e&&getComputedStyle(e).borderTopWidth==='6px'&&Math.round(e.getBoundingClientRect().left-document.activeElement.getBoundingClientRect().left)===-8},{},{timeout:2000});g=await geometry();assert.equal(g.primary,'6px');assert.equal(g.offset,-8);assert.equal(g.glow,'18px')
 await p.keyboard.press('Tab');await p.waitForTimeout(100);assert.equal(await p.evaluate(()=>document.activeElement.id),'focus-off');assert.equal(await indicator.count(),0)
 await p.keyboard.press('Tab');await indicator.waitFor();assert.ok(await p.locator('#focus-combo').evaluate(e=>e.contains(document.activeElement)));assert.equal(await indicator.evaluate(e=>getComputedStyle(e).borderTopWidth),'5px')
 await p.keyboard.press('Tab');await indicator.waitFor();assert.ok(await p.locator('#focus-slider').evaluate(e=>e.contains(document.activeElement)||e===document.activeElement))
 await p.locator('#focus-custom').click();await p.waitForTimeout(100);assert.equal(await indicator.count(),0)
 await p.evaluate(()=>window.focusFixture.second.value.Focus('Keyboard'));await indicator.waitFor()
 await p.evaluate(()=>{const f=window.focusFixture;f.Application.Current.FocusVisualKind=f.FocusVisualKind.HighVisibility});await p.waitForTimeout(100)
 assert.equal(await indicator.getAttribute('data-kind'),'HighVisibility');assert.equal(await indicator.locator('.win-system-reveal-focus-glow').isVisible(),false);assert.equal((await geometry()).primary,'6px')
 await p.evaluate(()=>window.focusFixture.first.value.Focus('Keyboard'));await p.waitForTimeout(100);assert.equal(await indicator.count(),0)
 await p.evaluate(()=>{const f=window.focusFixture;f.localKind.value='Reveal';f.second.value.Focus('Keyboard')});await indicator.waitFor();assert.equal(await indicator.getAttribute('data-kind'),'Reveal')
 await p.evaluate(()=>window.focusFixture.first.value.Focus('Keyboard'));await p.waitForTimeout(130);assert.equal(await indicator.count(),0,'unmarked control must keep ordinary focus')
 await p.evaluate(()=>{const f=window.focusFixture;f.Application.Current.FocusVisualKind='Reveal'});await indicator.waitFor()
 // Use a distant second target to exercise WinUI's 70 DIP directional-light threshold.
 await p.locator('#focus-custom').evaluate(e=>{e.style.transform='translateX(180px)'})
 await p.evaluate(()=>window.focusFixture.second.value.Focus('Keyboard'))
 await p.waitForFunction(()=>document.querySelector('.win-system-reveal-focus-travel')?.getAnimations().length===2)
 const travel=await p.locator('.win-system-reveal-focus-travel').evaluate(e=>{
   const animations=e.getAnimations();animations.forEach(a=>a.pause());const duration=animations[0].effect.getTiming().duration
   const sample=t=>{animations.forEach(a=>a.currentTime=t);const s=getComputedStyle(e);return {x:parseFloat(s.getPropertyValue('--win-focus-travel-x')),y:parseFloat(s.getPropertyValue('--win-focus-travel-y')),opacity:Number(s.opacity)}}
   const start=sample(0),middle=sample(duration/2),end=sample(duration)
   animations.forEach(a=>a.play());return {start,middle,end,duration,width:e.parentElement.clientWidth}
 })
 console.log('one-shot directional travel',travel)
 assert.ok(travel.start.x<0&&travel.middle.x>travel.start.x&&travel.end.x>travel.middle.x)
 assert.equal(travel.end.opacity,0)
 await p.waitForFunction(()=>document.querySelector('.win-system-reveal-focus-travel').hidden)
 const breathe=await indicator.locator('.win-system-reveal-focus-glow').evaluate(e=>{
   const a=e.getAnimations()[0];a.pause()
   const sample=t=>{a.currentTime=t;return Number(getComputedStyle(e).opacity)}
   const result={duration:a.effect.getTiming().duration,delay:a.effect.getTiming().delay,first:sample(2000),last:sample(7999),repeat:sample(8000),peak:sample(5000),paint:getComputedStyle(e,'::before').backgroundImage}
   a.play();return result
 })
 console.log('stationary continuous ambient breathing',breathe)
 assert.equal(breathe.duration,6000);assert.equal(breathe.delay,2000)
 assert.equal(breathe.first,breathe.repeat);assert.ok(Math.abs(breathe.last-breathe.repeat)<.001);assert.ok(breathe.peak>breathe.first);assert.ok(!breathe.paint.includes('conic'))
 assert.equal(await p.locator('.win-system-reveal-focus-travel').evaluate(e=>e.getAnimations().length),0)
 await p.emulateMedia({reducedMotion:'reduce'});await p.waitForFunction(()=>document.querySelector('.win-system-reveal-focus-glow').getAnimations().length===0)
 await p.evaluate(()=>window.focusFixture.first.value.Focus('Keyboard'));await indicator.waitFor()
 assert.equal(await p.locator('.win-system-reveal-focus-travel').evaluate(e=>e.hidden),true)
 await p.emulateMedia({forcedColors:'active'});await p.waitForTimeout(100);assert.equal(await indicator.count(),0)
 assert.deepEqual(errors,[]);console.log('Application Reveal Focus, Tab, live geometry/color, nested control, opt-out, mouse and programmatic keyboard focus, forced colors PASS')
}finally{await b?.close();await s.close()}