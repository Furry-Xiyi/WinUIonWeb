import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}}); await s.listen();let b
try{b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1000,height:850},hasTouch:true}),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/list-interaction-fixture.html');await p.waitForFunction(()=>window.listInteraction?.list.value?.ReorderMode==='Enabled'&&window.listInteraction?.grid.value?.ReorderMode==='Enabled');await p.waitForTimeout(250)
 const cdp=await p.context().newCDPSession(p);const touch=async(from,to)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:from.x,y:from.y,id:1}]});for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+(to.x-from.x)*i/8,y:from.y+(to.y-from.y)*i/8,id:1}]});await p.waitForTimeout(15)}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(330)}
 const mouse=async(from,to)=>{await p.mouse.move(from.x,from.y);await p.mouse.down();await p.mouse.move(to.x,to.y,{steps:15});await p.waitForTimeout(180);await p.mouse.up();await p.waitForTimeout(350)}
 const center=box=>({x:box.x+box.width/2,y:box.y+box.height/2})
 for(const [name,cls] of [['list','list'],['grid','grid']]){
  const items=p.locator('.reorder-'+cls+' .win-'+cls+'-item');const order=()=>items.evaluateAll(els=>els.map(e=>e.textContent.trim()))
  const first=()=>items.first().boundingBox(),last=()=>items.last().boundingBox()
  const dest=box=>cls==='list'?{x:box.x+box.width/2,y:box.y+box.height-2}:{x:box.x+box.width-3,y:box.y+box.height/2}
  const before=await order();await mouse(center(await first()),dest(await last()));assert.notDeepEqual(await order(),before,name+' mouse reorder')
  await p.evaluate(n=>window.listInteraction[n].value.IsSwipeEnabled=false,name)
  const disabled=await order();await touch(center(await first()),dest(await last()));assert.deepEqual(await order(),disabled,name+' disabled touch reorder')
  await mouse(center(await first()),dest(await last()));assert.notDeepEqual(await order(),disabled,name+' mouse remains enabled')
  await p.evaluate(n=>window.listInteraction[n].value.IsSwipeEnabled=true,name);const touchBefore=await order();await touch(center(await first()),dest(await last()));assert.notDeepEqual(await order(),touchBefore,name+' enabled touch reorder')
  await p.evaluate(n=>window.listInteraction[n].value.ReorderMode='Disabled',name);const off=await order();await mouse(center(await first()),dest(await last()));assert.deepEqual(await order(),off,name+' disabled legacy reorder')
  console.log(name,'ReorderMode actual mouse/touch moves and IsSwipeEnabled touch-only gate PASS')
 }
 for(const [name,cls] of [['swipeList','list'],['swipeGrid','grid']]){
  const item=p.locator('.swipe-'+cls+' .win-'+cls+'-item').first();const selected=()=>p.evaluate(n=>window.listInteraction[n].value.SelectedItem,name);assert.equal(await selected(),'A')
  await p.evaluate(n=>window.listInteraction[n].value.IsSwipeEnabled=false,name);let b=await item.boundingBox();await touch({x:b.x+10,y:b.y+b.height/2},{x:b.x+60,y:b.y+b.height/2});assert.equal(await selected(),'A',name+' no swipe when disabled')
  await p.evaluate(n=>window.listInteraction[n].value.IsSwipeEnabled=true,name);b=await item.boundingBox();await touch({x:b.x+10,y:b.y+b.height/2},{x:b.x+60,y:b.y+b.height/2});assert.equal(await selected(),null,name+' touch cross-axis deselect')
  console.log(name,'actual cross-axis selected-item touch deselection and off PASS')
 }
 assert.deepEqual(errors,[])
}finally{await b?.close();await s.close()}