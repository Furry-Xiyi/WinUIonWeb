import assert from 'node:assert/strict'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const {PNG}=await import(process.env.REVEAL_PNG_MODULE??'pngjs')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:null},optimizeDeps:{include:['vue']}});await s.listen()
let b
try {
 b=await chromium.launch({channel:'msedge',headless:true})
 for(const colorScheme of ['light','dark'])for(const dpr of [1,1.25,1.5,1.75,2]){
  const p=await b.newPage({colorScheme,deviceScaleFactor:dpr,viewport:{width:1000,height:900}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/combo-border-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
  const get=id=>p.locator('#'+id),combo=get('combo').locator('.win-combo-btn'),edit=get('combo-edit').locator('.win-combo-editable')
  await edit.waitFor({timeout:90000})
  const geometry=el=>{const s=getComputedStyle(el,'::after');return {colors:[s.borderTopColor,s.borderRightColor,s.borderBottomColor,s.borderLeftColor],width:[s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth],style:s.borderStyle,mask:s.maskImage,radius:s.borderRadius}}
  const check=async (a,c,name)=>{const aa=await a.evaluate(geometry),cc=await c.evaluate(geometry);assert.deepEqual(cc.colors,aa.colors,name);assert.deepEqual(cc.width,aa.width,name);assert.equal(cc.style,'solid');assert.equal(cc.mask,'none');assert.equal(cc.radius,aa.radius);const raw=PNG.sync.read(await c.screenshot({scale:'device'}));assert.ok(raw.width>100&&raw.height>15)}
  await p.mouse.move(600,700)
  const base=await get('normal').evaluate(geometry); console.log(colorScheme,dpr,'button edges',base.colors)
  assert.notEqual(base.colors[0],base.colors[2])
  assert.ok(base.colors[0].includes(colorScheme==='dark'?'255':'0'))
  await check(get('normal'),get('split'),'normal split')
  await check(get('accent'),get('toggle'),'checked toggle split')
  await check(get('normal'),combo,'normal combo')
  await check(get('normal'),edit,'editable combo display')
  await check(get('disabled'),get('split-disabled'),'disabled split')
  await check(get('disabled'),get('combo-disabled').locator('.win-combo-btn'),'disabled combo')
  const custom=await get('combo-custom').locator('.win-combo-btn').evaluate(geometry)
  assert.deepEqual(custom.colors,Array(4).fill('rgb(192, 0, 0)'));assert.ok(custom.width.every((v,i)=>Math.abs(parseFloat(v)-[2,3,4,1][i])<1/dpr+.01),JSON.stringify(custom.width))
  // Test actual hover/pressed colors by Safari-independent pointer events; compare corresponding Button.
  const state=async (mode,el,ref,name,outline=el)=>{
   async function read(e,paint=e){await e.hover();if(mode==='pressed')await p.mouse.down();const r=await paint.evaluate(geometry);if(mode==='pressed'){await p.mouse.move(650,750);await p.mouse.up()}return r}
   const a=await read(ref),c=await read(el,outline)
   assert.deepEqual(c.colors,a.colors,name+mode);assert.deepEqual(c.width,a.width,name+mode);assert.equal(c.mask,'none')
  }
  for(const mode of ['hover','pressed']){
   await state(mode,get('split').locator('.win-split-main-button'),get('normal'),'split',get('split'))
   await state(mode,get('toggle').locator('.win-split-main-button'),get('accent'),'checked split',get('toggle'))
   await state(mode,combo,get('normal'),'combo')
   if(mode==='pressed')await state(mode,edit.locator('.win-combo-edit-display'),get('normal'),'editable display',edit);else { await edit.locator('.win-combo-edit-display').hover();const hover=await edit.evaluate(el=>{const s=getComputedStyle(el,'::after'),probe=document.createElement('span');probe.style.background='var(--TextControlBorderBrush)';el.append(probe);const expected=getComputedStyle(probe).backgroundImage;probe.remove();return{mask:s.maskImage,actual:s.backgroundImage,expected,padding:s.paddingBottom}});assert.notEqual(hover.mask,'none');assert.equal(hover.actual,hover.expected);assert.equal(hover.padding,'1px'); }
  }
  await get('split').locator('.win-split-main-button').click();assert.equal(await get('clicked').innerText(),'1')
  await get('split').locator('.win-split-secondary-button').click();await p.getByText('First',{exact:true}).click();assert.equal(await get('clicked').innerText(),'11')
  await get('toggle').locator('.win-split-main-button').click();assert.equal(await get('toggle').getAttribute('aria-pressed'),'false')
  await combo.click();await p.locator('.win-combo-flyout').getByText('Beta',{exact:true}).click();await p.waitForFunction(()=>document.querySelector('#selection')?.textContent.trim()==='1');assert.equal(await combo.locator('.win-combo-content').innerText(),'Beta')
  const h=await edit.evaluate(el=>el.getBoundingClientRect().height)
  await edit.locator('.win-combo-edit-display').click();const field=edit.locator('input');await field.waitFor()
  await field.evaluate(e=>e.focus())
  const layout=await edit.evaluate(el=>{const r=el.getBoundingClientRect(),field=el.querySelector('input'),f=field.getBoundingClientRect(),s=getComputedStyle(field);return {left:Math.round(f.left-r.left+parseFloat(s.paddingLeft)),top:Math.round(f.top-r.top+parseFloat(s.paddingTop)),height:Math.round(f.height),line:s.lineHeight,contentHeight:Math.round(f.height-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom))}})
  assert.deepEqual(layout,{left:12,top:6,height:31,line:'20px',contentHeight:20});
  const active=await edit.evaluate(el=>{const edge=getComputedStyle(el,'::after'),background=getComputedStyle(el.querySelector('.win-combo-background')),inner=getComputedStyle(el.querySelector('.win-textbox-border'));return {height:el.getBoundingClientRect().height,bottom:edge.paddingBottom,mask:edge.maskImage,inner:inner.backgroundColor,outer:background.backgroundColor,input:getComputedStyle(el).getPropertyValue('--TextControlBackgroundFocused').trim(),bg:edge.backgroundImage,hidden:getComputedStyle(el.querySelector('.win-textbox-focus-border')).display}})
  console.log(colorScheme,dpr,active)
  assert.equal(h,32);assert.equal(active.height,33);assert.equal(active.bottom,'2px');assert.notEqual(active.mask,'none');assert.equal(active.inner,'rgba(0, 0, 0, 0)');assert.notEqual(active.outer,'rgba(0, 0, 0, 0)');assert.equal(active.hidden,'none')
  await field.fill('Delta');await field.press('Enter');assert.equal(await get('submitted').innerText(),'Delta');await edit.locator('.win-combo-edit-display').waitFor()
  await edit.locator('.win-combo-drop-down-button').click();await p.locator('.win-combo-flyout').getByText('Gamma',{exact:true}).click();assert.match(await edit.innerText(),/Gamma/)
  assert.deepEqual(errors,[]);console.log(colorScheme,dpr,'four-edge and actual editable interactions PASS');await p.close()
 }
}finally{await b?.close();await s.close()}
function nameOf(mode,c){return mode+' '+c}
