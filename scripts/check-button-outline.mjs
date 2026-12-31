import assert from 'node:assert/strict'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const {PNG}=await import(process.env.REVEAL_PNG_MODULE??'pngjs')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge',headless:true})
 const errors=[]
 for(const dpr of [1,1.25,1.5,1.75,2]){
  const p=await b.newPage({viewport:{width:800,height:600},deviceScaleFactor:dpr})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/button-outline-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
  await p.waitForSelector('#repeat[data-win-pixel-outline]',{timeout:90000})
  const get=id=>p.locator('#'+id)
  const count=Math.max(1,Math.round(dpr))
  const topPixels=async(id)=>{
   const el=get(id);await el.hover();await p.waitForTimeout(220)
   const info=await el.evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e,'::after');return {x:r.x,y:r.y,w:r.width,h:r.height,clip:s.clipPath,padding:s.padding,path:e.style.getPropertyValue('--win-pixel-outline'),state:e.dataset.revealState}})
   assert.match(info.clip,/path\(evenodd/);assert.equal(info.padding,'0px');assert.equal(await el.locator('svg.win-button-reveal-outline').isVisible(),true);assert.equal(await el.getAttribute('data-win-pixel-svg-outline'),'')
   assert.equal(info.w,146);assert.equal(info.h,33)
   const png=PNG.sync.read(await p.screenshot({scale:'device'})),x=Math.round((info.x+info.w/2)*dpr),y=Math.round(info.y*dpr)
   const val=(row)=>png.data[4*(row*png.width+x)]
   console.log('sample',dpr,id,'image',png.width,png.height,'top',Array.from({length:8},(_,j)=>val(y+j-3)));const inside=val(y+count+2),rows=Array.from({length:count+3},(_,i)=>val(y+i-1));const strong=rows.map((v,i)=>({v,i})).filter(r=>r.v<inside-90);assert.equal(strong.length,count,JSON.stringify({dpr,id,inside,rows}));assert.equal(strong[0].i,1,JSON.stringify({dpr,id,expectedTop:y,rows}));assert.ok(strong.every((r,i)=>!i||r.i===strong[i-1].i+1),JSON.stringify({dpr,id,rows}));return {pixels:strong.map(r=>r.v),inside,next:rows.at(-1),outside:val(y-2),info}
  }
  const a=await topPixels('first');assert.ok(a.pixels.every(v=>v<a.inside-90)&&a.next>=a.inside-20&&a.outside>=a.inside-20,JSON.stringify(a))
  for(const id of ['repeat','toggle','drop']){
    const n=await topPixels(id)
    assert.equal(n.info.state,'PointerOver')
    assert.ok(n.pixels.every((v,i)=>Math.abs(v-a.pixels[i])<=20), JSON.stringify({dpr,id,expected:a.pixels,actual:n.pixels}))
    assert.ok(n.pixels.every(v=>v<n.inside-90)&&n.next>=n.inside-20&&n.outside>=n.inside-20,JSON.stringify({dpr,id,pixels:n.pixels,inside:n.inside,next:n.next,outside:n.outside}))
  }
  await p.mouse.move(500,500);await p.waitForTimeout(220)
  for(const id of ['normal','asym']){assert.equal(await get(id).getAttribute('data-win-pixel-outline'),null);const style=await get(id).evaluate(e=>{const c=getComputedStyle(e,'::after');return {clip:c.clipPath,mask:c.maskImage,inset:c.inset,padding:c.padding}});assert.equal(style.clip,'none');assert.equal(style.mask,'none');assert.equal(style.inset,'0px');console.log('ordinary GitHub border',dpr,id,style)}
  await p.evaluate(()=>window.setRounding(false));await p.waitForFunction(()=>!document.querySelector('#rounding').hasAttribute('data-win-pixel-outline'));await p.evaluate(()=>window.setRounding(true));await p.waitForFunction(()=>document.querySelector('#rounding').hasAttribute('data-win-pixel-outline'));assert.equal(await get('normal').getAttribute('data-win-pixel-outline'),null)
 await p.close(); }
 assert.deepEqual(errors,[])
 console.log('PASS Reveal-only device pixel outlines and ordinary GitHub border')
}finally{await b?.close();await s.close()}


