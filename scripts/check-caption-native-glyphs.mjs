import assert from 'node:assert/strict'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE)
const {PNG}=await import(process.env.REVEAL_PNG_MODULE)
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:null},optimizeDeps:{include:['vue']}})
await s.listen()
const b=await chromium.launch({channel:'msedge'})
const near=(n,e,t=.03)=>assert.ok(Math.abs(n-e)<=t,JSON.stringify({actual:n,expected:e,tolerance:t}))
try {
 for(const dpr of [1,1.1,1.25,1.375,1.5,1.75,2]){
 const p=await b.newPage({viewport:{width:650,height:240},deviceScaleFactor:dpr,colorScheme:'dark',reducedMotion:'reduce'})
 await p.addInitScript(()=>{let state=false;window.electronAPI={windowControls:{Minimize(){},Close(){},ToggleMaximize(){state=!state},IsMaximized(){return state},SubscribeStateChanged(){return()=>{}}}}})
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/caption-glyph-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
 await p.waitForFunction(()=>document.querySelectorAll('.win-titlebar-caption-glyph[data-caption-glyph]').length===6,undefined,{timeout:90000})
 await p.addStyleTag({content:'.win-titlebar-caption-button{color:#fff!important;background:#202020!important;transition:none!important}'})
 for (const variant of ['maximize','restore']) {
 if(variant==='restore'){await p.locator('[data-titlebar-caption-button=maximize]').first().click();await p.waitForFunction(()=>document.querySelector('[data-titlebar-caption-button=maximize] svg').dataset.captionGlyph==='E923')}
 const items=await p.locator('.win-titlebar-caption-glyph').evaluateAll(es=>es.map(e=>({glyph:e.dataset.captionGlyph,rect:e.getBoundingClientRect().toJSON(),button:e.parentElement.getBoundingClientRect().toJSON(),overflow:getComputedStyle(e).overflow,stroke:e.getAttribute('stroke-width')})))
 const expectedGlyphs=['E921',variant==='restore'?'E923':'E922','E8BB','E921',variant==='restore'?'E922':'E922','E8BB']
 assert.deepEqual(items.map(x=>x.glyph),expectedGlyphs)
 const capture=async()=>PNG.sync.read(await p.screenshot({scale:'device'}))
 const actual=await capture(),forced=await p.addStyleTag({content:'.win-titlebar-caption-glyph{overflow:visible!important}'})
 const reference=await capture();await forced.evaluate(e=>e.remove())
 const metrics=[]
 for(let i=0;i<items.length;i++){
 const n=items[i],r=n.rect,icon=Math.floor(10*dpr+1e-5)/dpr,buttonWidth=Math.round((i<3?46:48)*dpr)/dpr,height=i<3?32:48
 near(r.width,icon);near(r.height,icon);near(n.button.width,buttonWidth);near(n.button.height,height)
 near(r.x-n.button.x,(buttonWidth-icon)/2-1/dpr,.05);near(r.y-n.button.y,(height-icon)/2-1/dpr,.05)
 assert.equal(n.overflow,'visible');assert.equal(n.stroke,'1')
 let diffs=0,area=0,left=Infinity,right=0,top=Infinity,bottom=0
 for(let y=Math.floor((r.y-3)*dpr);y<Math.ceil((r.bottom+3)*dpr);y++)for(let x=Math.floor((r.x-3)*dpr);x<Math.ceil((r.right+3)*dpr);x++){
 const ix=(y*actual.width+x)*4;for(let c=0;c<3;c++)if(actual.data[ix+c]!==reference.data[ix+c])diffs++
 const coverage=Math.max(0,(actual.data[ix]-32)/223);area+=coverage;if(coverage>.08){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}
 }
 assert.equal(diffs,0);assert.ok(area>0);metrics.push({name:n.glyph,w:right-left+1,h:bottom-top+1,area:Math.round(area*100)/100})
 }
 if(dpr===1.25&&variant==='maximize'){
 // Native WinUI Gallery 3.1 dark active at 125% sampled ink area:
 // E921=14.61 E922=51.23 E8BB=38.52 physical px².
 // Reject Chromium's old font hinting (22-74 px²). Fractional phase can
 // vary by a physical pixel so compare both side and normalized coverage.
 for(const [i,e] of [14.61,51.23,38.52].entries()) {
 const n=metrics[i+3];assert.ok(n.w>=11&&n.w<=13,JSON.stringify(n));near(n.area,e,Math.max(3,e*.15))
 }
 }
 console.log('PASS',dpr,variant,JSON.stringify(metrics))
 }
 await p.close()
 }
} finally {await b.close();await s.close()}
