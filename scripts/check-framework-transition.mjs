import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/framework-transition-fixture.html')
 await p.waitForFunction(()=>document.querySelector('#translation')?.style.transitionProperty.includes('--winui-fe-translation-x'),{},{timeout:60000})
 const visual=()=>p.evaluate(()=>{const g=id=>getComputedStyle(document.querySelector('#'+id));return {opacity:+g('opacity').opacity,rotation:parseFloat(g('rotation').rotate.split(' ').at(-1)),translation:g('translation').translate.split(' ').map(parseFloat),scale:g('scale').scale.split(' ').map(parseFloat)}})
 await p.waitForTimeout(600)
 await p.locator('#change').click();await p.waitForTimeout(80);const early=await visual()
 assert.ok(early.opacity>.2&&early.opacity<1,JSON.stringify(early));assert.ok(early.rotation>0&&early.rotation<90);assert.ok(early.translation[0]>0&&early.translation[0]<80);assert.equal(early.translation[1],60);assert.ok(early.scale[0]>1&&early.scale[0]<2)
 await p.waitForTimeout(650);const end=await visual();assert.equal(end.opacity,.2);assert.equal(end.rotation,90);assert.deepEqual(end.translation.slice(0,2),[80,60]);assert.deepEqual(end.scale.slice(0,2),[2,1.5])
 await p.locator('#remove').click();await p.waitForFunction(()=>!document.querySelector('#opacity').style.transitionProperty.includes('opacity'));await p.locator('#change').click();await p.waitForTimeout(60);assert.equal((await visual()).opacity,1)
 assert.deepEqual(errors,[]);console.log('Four actual implicit transitions, structural XAML, partial vector components and removal passed')
}finally{await b?.close();await server.close()}
