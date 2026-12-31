import assert from 'node:assert/strict'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:null},optimizeDeps:{include:['vue']}})
await s.listen();let b
const near=(a,b,t=.04)=>assert.ok(Math.abs(a-b)<t, JSON.stringify({actual:a,expected:b,tolerance:t}))
try{
 b=await chromium.launch({channel:'msedge'})
 for(const dpr of [1,1.25,1.375,1.5,1.75,2]){
  const p=await b.newPage({viewport:{width:1250,height:800},deviceScaleFactor:dpr,colorScheme:dpr===1||dpr===1.5?'light':'dark',reducedMotion:dpr===1.25?'no-preference':'reduce'})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/scrollbar-geometry-fixture.html')
  const get=el=>el.evaluate(e=>{const vertical=e.classList.contains('scrollbar-vertical'),r=e.getBoundingClientRect(),v=e.querySelector('.scrollbar-thumb-visual'),vr=v.getBoundingClientRect(),t=e.querySelector('.scrollbar-track').getBoundingClientRect(),pa=e.querySelector('.scrollbar-panning-thumb').getBoundingClientRect(),before=getComputedStyle(v,'::before');return {vertical,r:r.toJSON(),v:vr.toJSON(),t:t.toJSON(),pa:pa.toJSON(),fill:(vertical?vr.width:vr.height)-parseFloat(before[vertical?'left':'top'])-parseFloat(before[vertical?'right':'bottom']),state:e.dataset.consciousState,indicator:e.dataset.indicatorState}})
  const expandedWidth=Math.round(12*dpr)/dpr, collapsedWidth=Math.round(8*dpr)/dpr
  for(const id of ['#horizontal','#vertical']){
   const el=p.locator(id);await el.waitFor()
   await p.mouse.move(5,5);await p.waitForTimeout(720)
   let g=await get(el),cross=g.vertical?'width':'height',long=g.vertical?'height':'width'
   near(g.r[cross],expandedWidth);near(g.t[cross],expandedWidth); near(g.r[long],320)
   near(g.v[cross],collapsedWidth);near(g.fill,collapsedWidth-6);assert.equal(g.state,'Collapsed')
   await el.hover();await p.waitForTimeout(650)
   g=await get(el);near(g.v[cross],expandedWidth);near(g.fill,expandedWidth-6);assert.equal(g.state,'Expanded')
   await p.mouse.move(5,5);await p.waitForTimeout(720)
   g=await get(el);near(g.v[cross],collapsedWidth);near(g.fill,collapsedWidth-6);assert.equal(g.state,'Collapsed')
  }
  await p.evaluate(()=>window.scrollGeometry.mode.value='TouchIndicator');await p.waitForTimeout(300)
  for(const id of ['#horizontal','#vertical']){
   const g=await get(p.locator(id)),cross=g.vertical?'width':'height',long=g.vertical?'height':'width',start=g.vertical?'top':'left',end=g.vertical?'right':'bottom'
   assert.equal(g.indicator,'TouchIndicator');near(g.pa[cross],2);near(g.pa[long],64);near(g.pa[start]-g.r[start],128);near(g.r[end]-g.pa[end],2)
  }
  await p.evaluate(()=>window.scrollGeometry.mode.value='MouseIndicator')
  for(const id of ['#viewer','#view']) for(const axis of ['horizontal','vertical']){
   const el=p.locator(id+' .scrollbar-'+axis).first();await el.waitFor();await el.hover();await p.waitForTimeout(650)
   const g=await get(el),cross=axis==='vertical'?'width':'height'; near(g.r[cross],expandedWidth);near(g.v[cross],expandedWidth);near(g.fill,expandedWidth-6);assert.equal(g.state,'Expanded')
  }
  assert.deepEqual(errors,[]);console.log('PASS DPR',dpr,'track',expandedWidth,'expanded fill',expandedWidth-6,'collapsed fill',collapsedWidth-6,'independent panning and hosts');await p.close()
 }
}finally{await b?.close();await s.close()}

