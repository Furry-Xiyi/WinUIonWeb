import assert from 'node:assert/strict'
import {createServer} from 'vite'; import vue from '@vitejs/plugin-vue'; import fs from 'node:fs';import os from 'node:os';import path from 'node:path'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:700,height:1000},deviceScaleFactor:1});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/rounded-stroke-fixture.html');await p.locator('#pill').waitFor({timeout:60000})
 const ring=id=>p.locator('#'+id).locator('.win-textbox-focus-border')
 const outline=id=>p.locator('#'+id).locator('.win-textbox-border')
 for(const id of ['pill','asymmetric','custom','disabled','suggest','password','number','rich']){
  const radius=await outline(id).evaluate(e=>[getComputedStyle(e).borderTopLeftRadius,getComputedStyle(e).borderTopRightRadius,getComputedStyle(e).borderBottomRightRadius,getComputedStyle(e).borderBottomLeftRadius])
  const expected=id==='asymmetric'?['8px','12px','20px','16px']:Array(4).fill(['pill','custom','disabled'].includes(id)?'22px':'16px')
  assert.deepEqual(radius,expected,id+' radii')
  assert.equal(await ring(id).evaluate(e=>getComputedStyle(e).maskComposite),'exclude, exclude')
 }
 const expected=await outline('asymmetric').evaluate(e=>{const s=getComputedStyle(e);return [s.borderLeftWidth,s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth]})
 assert.deepEqual(expected,['1px','2px','3px','1px'])
 const screenshot=path.join(os.tmpdir(),'winuionweb-rounded-stroke-test')
 fs.mkdirSync(screenshot,{recursive:true})
 await p.locator('#pill').evaluate(e=>{e.style.setProperty('--TextControlBorderBrush','linear-gradient(0deg, rgb(255,0,0) 1px, rgb(0,0,255) 2px)');e.style.setProperty('--TextControlBorderBrushFocused','linear-gradient(0deg, rgb(255,0,0) 2px, rgb(0,0,255) 2px)');e.style.setProperty('--TextControlBackground','white');e.style.setProperty('--TextControlBackgroundFocused','white')})
 await p.locator('#pill').evaluate(e=>document.activeElement?.blur())
 await p.mouse.move(650,900)
 await outline('pill').screenshot({path:path.join(screenshot,'normal.png')})
 await p.locator('#pill input').focus()
 await outline('pill').screenshot({path:path.join(screenshot,'focused.png')})
 assert.equal(await ring('pill').evaluate(e=>getComputedStyle(e).paddingBottom),'2px')
 // Actual rendered pixels must never put the strong red stripe on the arc
 // above the native 1px idle / 2px focused band.
 for(const [name,band] of [['normal',1],['focused',2]]){
  const data=fs.readFileSync(path.join(screenshot,name+'.png')).toString('base64')
  const result=await p.evaluate(async ({data,band})=>{
   const img=new Image();img.src='data:image/png;base64,'+data;await img.decode()
   const c=document.createElement('canvas');c.width=img.width;c.height=img.height
   const ctx=c.getContext('2d');ctx.drawImage(img,0,0);const bytes=ctx.getImageData(0,0,c.width,c.height).data
   let outside=0,inside=0
   for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(bytes[i]>bytes[i+1]+60&&bytes[i]>bytes[i+2]+60){if(y<c.height-band)outside++;else inside++}}
   return {outside,inside}
  },{data,band})
  assert.equal(result.outside,0,name+' red arc leak');assert.ok(result.inside>300,name+' missing underline')
 }
 await p.locator('#pill input').blur()
 assert.equal(await ring('custom').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 179, 74)')
 for(const id of ['combo','editable','round-button','asymmetric-button','split']){
  const target=id==='combo'?p.locator('#'+id+' .win-combo-btn'):id==='editable'?p.locator('#'+id+' .win-combo-editable'):p.locator('#'+id)
  const info=await target.evaluate(e=>({mask:getComputedStyle(e,'::after').maskImage,style:getComputedStyle(e,'::after').borderStyle,radius:getComputedStyle(e,'::after').borderTopLeftRadius}))
  assert.equal(info.mask,'none',id);assert.equal(info.style,'solid',id);assert.notEqual(info.radius,'0px')
 }
 assert.deepEqual(await p.locator('#asymmetric-button').evaluate(e=>[getComputedStyle(e).borderTopLeftRadius,getComputedStyle(e).borderTopRightRadius,getComputedStyle(e).borderBottomRightRadius,getComputedStyle(e).borderBottomLeftRadius]),['8px','12px','16px','20px'])
 await p.emulateMedia({forcedColors:'active'});assert.equal(await ring('pill').evaluate(e=>getComputedStyle(e).forcedColorAdjust),'none')
 assert.deepEqual(errors,[])
 console.log('Rounded input stroke masks and solid Button-style outlines, clockwise radii, wrapper propagation, custom brush, focus and forced-colors passed',screenshot)
}finally{await b?.close();await server.close()}

