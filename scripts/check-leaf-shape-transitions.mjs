import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:600}})
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/leaf-transition-fixture.html')
 await p.locator('#rect').waitFor();await p.waitForTimeout(180)
 await p.locator('#move').click();await p.waitForFunction(()=>['rect','ellipse','line'].every(id=>document.getElementById(id)?.getAnimations().length>0))
 for(const id of ['rect','ellipse','line']){const frames=await p.locator('#'+id).evaluate(e=>e.getAnimations()[0].effect.getKeyframes());assert.match(frames[0].transform,/75px/)}
 console.log('Leaf Rectangle/Ellipse/Line direct property-element Transitions produce actual reposition animation PASS')
}finally{await b?.close();await s.close()}
