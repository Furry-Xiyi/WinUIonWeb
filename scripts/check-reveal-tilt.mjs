import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/reveal-tilt-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
 const target=p.locator('#reveal-tilt');await target.waitFor({timeout:60000});await p.evaluate(()=>document.fonts.ready);await p.waitForFunction(()=>!!document.querySelector('#reveal-tilt')?.getAttribute('data-reveal-state'));await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const matrix=el=>el.evaluate(n=>{const s=getComputedStyle(n).transform;const m=new DOMMatrix(s==='none'?undefined:s);return {s,m11:m.m11,m13:m.m13,m23:m.m23,m22:m.m22}})
 const press=async(el,nx,ny)=>{const r=await el.boundingBox();await p.mouse.move(r.x+r.width*nx,r.y+r.height*ny);await p.mouse.down();await p.waitForTimeout(40);return await matrix(el)}
 const up=async()=>{await p.mouse.up();await p.waitForTimeout(380)}
 const center=await press(target,.5,.5);console.log('center',center);assert.ok(Math.abs(center.m11-.97)<.01);assert.ok(Math.abs(center.m13)<.01&&Math.abs(center.m23)<.01);await up()
 const right=await press(target,.95,.5);console.log('right',right);assert.ok(right.m13<-.025);assert.ok(Math.abs(right.m23)<.02);await p.mouse.up();await p.waitForTimeout(90);const held=await matrix(target);assert.ok(Math.abs(held.m13-right.m13)<.02);await p.waitForTimeout(300);assert.equal((await matrix(target)).s,'none')
 const top=await press(target,.5,.08);console.log('top',top);assert.ok(top.m23>.05);await up()
 const left=await press(target,.05,.5);assert.ok(left.m13>.025);await up()
 assert.equal(await p.locator('#count').innerText(),'4')
 // Light extends beyond the physical button. Clicking there must not press.
 const outsideRect=await target.boundingBox()
 for(const [x,y] of [[outsideRect.x-2,outsideRect.y+outsideRect.height/2],[outsideRect.x+outsideRect.width+2,outsideRect.y+outsideRect.height/2],[outsideRect.x+outsideRect.width/2,outsideRect.y-2],[outsideRect.x+outsideRect.width/2,outsideRect.y+outsideRect.height+2]]){
   await p.mouse.move(x,y);await p.mouse.down();await p.waitForTimeout(60);assert.notEqual(await target.getAttribute('data-reveal-state'),'Pressed');assert.equal((await matrix(target)).s,'none');await p.mouse.up()
 }
 assert.equal(await p.locator('#count').innerText(),'4')
 // Extreme corner: after transform the physical pointer can lie outside the
 // transformed silhouette, yet remains within the original hit rectangle.
 const original=await target.boundingBox(),x=original.x+2,y=original.y+2
 await p.mouse.move(x,y);await p.mouse.down();await p.waitForTimeout(60)
 const corner=await matrix(target);assert.ok(Math.abs(corner.m13)>.025&&Math.abs(corner.m23)>.025)
 const heldInside=await target.evaluate((el,[x,y])=>({actual:el.contains(document.elementFromPoint(x,y)),captured:el.hasPointerCapture(1),state:el.dataset.revealState}),[x,y])
 await p.waitForTimeout(450);await p.mouse.move(x+.5,y+.5);await p.waitForTimeout(120)
 const cornerAfter=await matrix(target);console.log('corner stable geometry',heldInside,corner,cornerAfter)
 assert.ok(Math.abs(cornerAfter.m13-corner.m13)<.005&&Math.abs(cornerAfter.m23-corner.m23)<.005)
 assert.equal(await target.getAttribute('data-reveal-state'),'Pressed')
 await p.mouse.up();await p.waitForTimeout(380);assert.equal(await p.locator('#count').innerText(),'5');assert.equal((await matrix(target)).s,'none')

 // Deliberately start on each extreme corner where projection changes hit-testing.
 // Verify all four quadrants for each shared Button / AppBar / Ellipsis path.
 const cornerControls=[target,p.locator('#checked'),p.locator('#appbar'),p.locator('.commandbar-more-button:not([aria-haspopup])')]
 let geometricMisses=0
 for(const el of cornerControls){
   await el.scrollIntoViewIfNeeded();await p.waitForTimeout(400)
   for(const [nx,ny] of [[0,0],[1,0],[0,1],[1,1]]){
     const r=await el.boundingBox();const x=r.x+(nx?r.width-3:3),y=r.y+(ny?r.height-3:3)
     await p.mouse.move(x,y);await p.mouse.down();await p.waitForTimeout(80)
     const a=await matrix(el);assert.equal(await el.getAttribute('data-reveal-state'),'Pressed')
     assert.ok(nx?a.m13<-.025:a.m13>.025);assert.ok(ny?a.m23<-.025:a.m23>.025)
     const hit=await el.evaluate((e,[x,y])=>({visual:e.contains(document.elementFromPoint(x,y)),capture:e.hasPointerCapture(1),hx:e.style.getPropertyValue('--rv-hx'),hy:e.style.getPropertyValue('--rv-hy')}),[x,y]);assert.ok(hit.capture)
     if(!hit.visual)geometricMisses++
     assert.notEqual(hit.hx,'50%');assert.notEqual(hit.hy,'50%')
     await p.mouse.move(x+(nx?-.4:.4),y+(ny?-.4:.4));await p.waitForTimeout(450)
     const z=await matrix(el);assert.equal(await el.getAttribute('data-reveal-state'),'Pressed');assert.ok(Math.abs(a.m13-z.m13)<.005&&Math.abs(a.m23-z.m23)<.005)
     await p.mouse.move(r.x+r.width+25,r.y+r.height/2);await p.waitForTimeout(400);assert.equal((await matrix(el)).s,'none');await p.mouse.up();await p.waitForTimeout(380)
     // Click inside the logical hit rectangle without a subsequent pointer move.
     const q=await el.boundingBox();await p.mouse.move(q.x+(nx?q.width-3:3),q.y+(ny?q.height-3:3));await p.mouse.down();await p.waitForTimeout(60);assert.notEqual((await matrix(el)).s,'none');await p.mouse.up();const timeline=await el.evaluate(e=>e.getAnimations().map(a=>({duration:a.effect?.getTiming().duration,start:a.startTime,time:a.currentTime})).find(a=>a.duration===350));assert.ok(timeline&&typeof timeline.start==='number','release must use an immediately anchored 350ms timeline');await p.waitForTimeout(460);assert.equal((await matrix(el)).s,'none');
     if(await el.getAttribute('aria-expanded')==='true'){await el.click();await p.waitForTimeout(460)}
   }
 }
 console.log('16 corner presses: geometric misses captured without false release',geometricMisses);assert.ok(geometricMisses>0)
 const custom=p.locator('#custom');assert.ok((await press(custom,.95,.5)).m13<-.025);await up()
 assert.equal((await press(p.locator('#normal'),.95,.5)).s,'none');await up()
 const appbar=p.locator('#appbar');assert.ok((await press(appbar,.95,.5)).m13<-.025);await up()
 assert.equal(await p.locator('#appbar-count').innerText(),'5');assert.equal((await matrix(appbar)).s,'none')
 await target.focus();await p.keyboard.down('Space');await p.waitForTimeout(50);const key=await matrix(target);assert.ok(Math.abs(key.m11-.97)<.01&&Math.abs(key.m13)<.01);await p.keyboard.up('Space');await p.waitForTimeout(380)
 const more=p.locator('.commandbar-more-button[aria-haspopup=menu]');await more.waitFor();await more.evaluate(el=>{window.moreTrace=[];for(const type of ['pointerdown','pointerup','lostpointercapture','pointercancel','click','pointerleave'])document.addEventListener(type,e=>{if(e.target===el||el.contains(e.target)){const r=el.getBoundingClientRect();window.moreTrace.push({type,x:e.clientX,y:e.clientY,detail:e.detail,state:el.dataset.revealState,rect:[r.left,r.top,r.right,r.bottom],target:e.target.className})}},true)});assert.ok((await press(more,.9,.5)).m13<-.025);await up();console.log('more trace',await p.evaluate(()=>window.moreTrace));assert.equal(await more.getAttribute('aria-expanded'),'true');await p.locator('.commandbar-overflow-content-root:visible').waitFor();assert.ok(await p.locator('.commandbar-overflow-content-root:visible').getByRole('menuitem',{name:'More item'}).isVisible());await more.click();await p.waitForTimeout(400);assert.equal(await more.getAttribute('aria-expanded'),'false')
 const noOverflow=p.locator('.commandbar-more-button:not([aria-haspopup])');await noOverflow.waitFor()
 await noOverflow.hover();await p.waitForTimeout(100)
 const geometry=await noOverflow.evaluate(el=>{const a=el.getBoundingClientRect(),icon=el.querySelector('.commandbar-ellipsis-icon'),b=icon.getBoundingClientRect(),s=getComputedStyle(el.querySelector('.commandbar-ellipsis-content'));return {dx:(a.left+1+a.right-b.left-b.right)/2,dy:(a.top+a.bottom-b.top-b.bottom)/2,background:s.backgroundColor,state:el.dataset.revealState}})
 console.log('more Reveal geometry',geometry);assert.ok(Math.abs(geometry.dx)<.5&&Math.abs(geometry.dy)<.5);assert.equal(geometry.background,'rgba(0, 0, 0, 0)');assert.equal(geometry.state,'PointerOver')
 const closedBg=await noOverflow.evaluate(e=>getComputedStyle(e.closest('.commandbar-content-root')).backgroundColor);await noOverflow.click();await p.waitForTimeout(520);const expanded=await noOverflow.evaluate(el=>{const root=el.closest('.commandbar-content-root');return {bg:getComputedStyle(root).backgroundColor,stroke:getComputedStyle(root.querySelector('.commandbar-open-border')).borderTopColor,inner:getComputedStyle(el.querySelector('.commandbar-ellipsis-content')).backgroundColor}});console.log('Reveal opened surface',closedBg,expanded);assert.equal(expanded.bg,closedBg);assert.equal(expanded.stroke,'rgba(0, 0, 0, 0)');assert.equal(expanded.inner,'rgba(0, 0, 0, 0)');assert.equal(await noOverflow.getAttribute('aria-expanded'),'true');assert.equal(await p.locator('.commandbar-overflow-content-root:visible').count(),0);await noOverflow.click();await p.waitForTimeout(400)
 const mr=await noOverflow.boundingBox();await p.mouse.move(mr.x+mr.width/2,mr.y+mr.height/2);await p.mouse.down();await p.mouse.move(mr.x+mr.width+20,mr.y+mr.height/2);await p.mouse.up();await p.waitForTimeout(400);assert.equal(await noOverflow.getAttribute('aria-expanded'),'false')
 const face=await appbar.evaluate(el=>{const border=el.querySelector('.appbar-button-inner-border'),a=el.getBoundingClientRect(),b=border.getBoundingClientRect();return [b.left-a.left,b.top-a.top,a.right-b.right,a.bottom-b.bottom]})
 console.log('Reveal visual insets',face);assert.equal(Math.round(face[0]),2);assert.equal(Math.round(face[1]),6)
 const first=await target.boundingBox();await p.mouse.move(first.x+first.width*.95,first.y+first.height*.5);await p.mouse.down();await p.waitForTimeout(50);assert.ok((await matrix(target)).m13<-.025);await p.mouse.move(first.x-20,first.y+first.height*.5);await p.waitForTimeout(220);const released=await matrix(target);console.log('drag-exit remaining',released);assert.ok(released.m13<0&&Math.abs(released.m13)<.1237);await p.mouse.move(first.x+first.width*.05,first.y+first.height*.5);await p.waitForTimeout(50);const reentered=await matrix(target);console.log('drag-reenter new coordinate',reentered);assert.ok(reentered.m13>.025);assert.equal(await target.getAttribute('data-reveal-state'),'Pressed');await p.mouse.move(first.x-20,first.y+first.height*.5);await p.waitForTimeout(420);assert.equal((await matrix(target)).s,'none');await p.mouse.move(first.x+first.width*.5,first.y+first.height*.1);await p.waitForTimeout(50);assert.ok((await matrix(target)).m23>.05);await up()
 const r=await target.boundingBox();await p.mouse.move(r.x+r.width*.95,r.y+r.height*.5);await p.mouse.down();await p.waitForTimeout(35);await p.mouse.up();await p.waitForTimeout(50);await p.mouse.move(r.x+r.width*.05,r.y+r.height*.5);await p.mouse.down();await p.waitForTimeout(35);assert.ok((await matrix(target)).m13>.025);await up();assert.equal((await matrix(target)).s,'none')
 const touch=await b.newPage({viewport:{width:900,height:900},hasTouch:true,isMobile:true});await touch.goto(p.url(),{waitUntil:'domcontentloaded',timeout:90000});const touchTarget=touch.locator('#reveal-tilt');await touchTarget.waitFor();const tr=await touchTarget.boundingBox();const cdp=await touch.context().newCDPSession(touch);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tr.x+tr.width*.9,y:tr.y+tr.height*.5}]});await touch.waitForTimeout(60);assert.ok((await matrix(touchTarget)).m13<-.025);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.waitForTimeout(400);assert.equal((await matrix(touchTarget)).s,'none');assert.equal(await touch.locator('#count').innerText(),'1');await touch.close()
 await p.emulateMedia({reducedMotion:'reduce'});assert.equal((await press(target,.95,.5)).s,'none');await up()
 await p.mouse.move(20,20)
 const toggle=p.locator('#checked');const light=await toggle.evaluate(el=>{document.documentElement.className='theme-light';return getComputedStyle(el).backgroundColor});const dark=await toggle.evaluate(el=>{document.documentElement.className='theme-dark';return getComputedStyle(el).backgroundColor});console.log('accent',light,dark);assert.notEqual(light,dark)
 assert.deepEqual(errors,[]);console.log('Reveal native angle/scale, hold/release, left/right/top, custom, normal opt-out, AppBar, keyboard, reduced motion, theme accent passed')
}finally{await b?.close();await server.close()}
