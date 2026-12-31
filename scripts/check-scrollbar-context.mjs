import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1200,height:850},locale:'en-US'}),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});p.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/scrollbar-context-fixture.html')
 const bar=p.locator('#standalone')
 await bar.waitFor({timeout:90000})
 const menu=p.locator('.win-menu-flyout-presenter:visible')
 const focusState=()=>p.evaluate(()=>({inside:!!document.activeElement?.closest('.win-menu-flyout-presenter'),ring:document.activeElement?.matches(':focus-visible')}))
 const open=async (el,ratio=.7)=>{const r=await el.boundingBox();assert(r);const vertical=await el.getAttribute('aria-orientation')==='vertical';const point={x:r.x+(vertical?r.width/2:r.width*ratio),y:r.y+(vertical?r.height*ratio:r.height/2)};await p.mouse.move(point.x,point.y);await p.waitForTimeout(540);await p.mouse.click(point.x,point.y,{button:'right'});await menu.last().waitFor({timeout:5000});await p.waitForFunction(()=>!!document.activeElement?.closest('.win-menu-flyout-presenter'));assert.deepEqual(await focusState(),{inside:true,ring:false});assert.equal(await el.getAttribute('data-conscious-state'),'Expanded')}
 const choose=async index=>{await menu.last().locator('[role=menuitem]').nth(index).click();await menu.waitFor({state:'hidden'})}
 const val=()=>bar.evaluate(el=>Number(el.getAttribute('aria-valuenow')))
 await open(bar);assert.deepEqual(await menu.last().locator('[role=menuitem]').allTextContents(),['滚动至此','最左端','最右端','向左翻页','向右翻页','向左滚动','向右滚动']);assert.equal(await menu.last().locator('[role=separator]').count(),3);assert.equal(await val(),50)
 await choose(2);assert.equal(await val(),100)
 await open(bar);await choose(3);assert.equal(await val(),80)
 await open(bar);await choose(5);assert.equal(await val(),77)
 await open(bar,.5);await choose(0);assert.ok(Math.abs(await val()-50)<1)
 assert.deepEqual((await p.evaluate(()=>window.menuFixture.events.value)),['Last','EndScroll','LargeDecrement','EndScroll','SmallDecrement','EndScroll','ThumbPosition','EndScroll'])
 for(const id of ['#viewer','#view']){
  for(const [axis,labels] of [['vertical',['Scroll Here','Top','Bottom','Page Up','Page Down','Scroll Up','Scroll Down']],['horizontal',['Scroll Here','Left Edge','Right Edge','Page Left','Page Right','Scroll Left','Scroll Right']]]){
    const el=p.locator(id+' .win-scrollbar.scrollbar-'+axis).first();console.log(id,axis,await el.evaluate(e=>({r:e.getBoundingClientRect().toJSON(),max:e.getAttribute('aria-valuemax'),state:e.dataset.indicatorState,display:getComputedStyle(e).display})));await open(el);assert.deepEqual(await menu.last().locator('[role=menuitem]').allTextContents(),labels)
    // Leaving the bar for the teleported menu must keep the thumb, arrows and
    // track expanded beyond the normal owner auto-hide timeout.
    await menu.last().locator('[role=menuitem]').nth(3).hover();await p.waitForTimeout(2300)
    assert.equal(await el.getAttribute('data-conscious-state'),'Expanded')
    assert.equal(await el.locator('.scrollbar-track').evaluate(e=>getComputedStyle(e).opacity),'1')
    assert.equal(await el.locator('.scrollbar-thumb-visual').evaluate((e,axis)=>axis==='vertical'?getComputedStyle(e).width:getComputedStyle(e).height,axis),'12px')
    await choose(2);assert.ok(Number(await el.getAttribute('aria-valuenow'))>200);await p.waitForFunction(el=>!el.classList.contains('context-open'),await el.elementHandle());await open(el);await choose(1);assert.equal(Number(await el.getAttribute('aria-valuenow')),0)
  }
 }
 await open(bar);await p.keyboard.press('Escape');await menu.waitFor({state:'hidden'})
 const keyboardTarget=bar.locator('button[tabindex="0"]').first();await keyboardTarget.focus();assert.ok(await bar.evaluate(e=>e.contains(document.activeElement)));await p.keyboard.press('Shift+F10');await menu.last().waitFor({timeout:5000});await p.waitForFunction(()=>document.activeElement?.closest('.win-menu-flyout-presenter'))
 assert.deepEqual(await focusState(),{inside:true,ring:true});await p.keyboard.press('ArrowDown');assert.equal((await focusState()).ring,true);await p.keyboard.press('Escape');await menu.waitFor({state:'hidden'})
 await p.evaluate(()=>window.menuFixture.enabled.value=false)
 const rr=await bar.boundingBox();await p.mouse.click(rr.x+rr.width/2,rr.y+rr.height/2,{button:'right'});await p.waitForTimeout(100);assert.equal(await menu.count(),0)
 assert.deepEqual(errors,[]);console.log('ScrollBar menu labels/localization, separators, right click, exact coordinate, events, horizontal/vertical ScrollViewer/ScrollView, disabled, Escape PASS')
}finally{await b?.close();await s.close()}
