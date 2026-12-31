import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/linear-brush-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
 const gradient=id=>p.locator('#'+id+' linearGradient').first()
 await p.locator('#background').waitFor({timeout:60000}); for(const id of ['background','rect','ellipse','stroke','property']){console.log(id,await p.locator('#'+id).count(),await gradient(id).count());await gradient(id).waitFor({state:'attached',timeout:5000})}
 const hosts=['relative','appbar','input'];
 const painted=async (id,match)=>p.waitForFunction(({id,match})=>{const root=document.getElementById(id);return root&&[root,...root.querySelectorAll('*')].some(el=>decodeURIComponent(getComputedStyle(el).backgroundImage).includes(match))},{id,match});
 for(const id of hosts){console.log('CSS host',id);await painted(id,'linearGradient')}
 await p.waitForFunction(()=>decodeURIComponent(document.querySelector('#text').style.backgroundImage).includes('linearGradient'));
 assert.equal(await gradient('background').getAttribute('x1'),'0.2');assert.equal(await gradient('background').getAttribute('x2'),'0.8');assert.equal(await gradient('background').getAttribute('spreadMethod'),'reflect');assert.equal(await gradient('property').getAttribute('gradientUnits'),'userSpaceOnUse');assert.equal(await gradient('property').getAttribute('x2'),'100');assert.equal(await gradient('property').getAttribute('color-interpolation'),'linearRGB');assert.equal(await gradient('property').getAttribute('spreadMethod'),'repeat')
 await p.locator('#mutate').click();for(const id of ['background','rect','ellipse','stroke'])await p.waitForFunction(id=>document.querySelector('#'+id+' linearGradient stop:last-child')?.getAttribute('stop-color')?.includes('0, 0, 255'),id)
 for(const id of hosts)await painted(id,'0, 0, 255')
 await p.waitForFunction(()=>decodeURIComponent(document.querySelector('#text').style.backgroundImage).includes('0, 0, 255'));
 assert.equal(await p.locator('#background').innerText(),'Content');
 await p.locator('#relative').screenshot({path:process.env.TEMP+'/winui-linear-css-host.png'});
 await p.locator('#background').screenshot({path:process.env.TEMP+'/winui-linear-svg-host.png'});
 for (const id of ['transformed','transformed-rect','nested-transform']){
  await p.waitForFunction(id=>document.querySelector('#'+id+' linearGradient')?.getAttribute('gradientTransform')?.startsWith('matrix('),id)
  console.log('transform',id,await gradient(id).getAttribute('gradientTransform'));await p.locator('#'+id).screenshot({path:process.env.TEMP+'/'+id+'.png'})
 }
 const old=await gradient('transformed').getAttribute('gradientTransform');await p.locator('#change-transform').click();await p.waitForFunction(old=>document.querySelector('#transformed linearGradient')?.getAttribute('gradientTransform')!==old,old);await p.locator('#transformed').screenshot({path:process.env.TEMP+'/transformed-mutation.png'})
 assert.deepEqual(errors,[]);console.log('Shared actual linear gradient fills, foreground and stroke, property element, relative/absolute mapping, reflection/repeat, linearRGB and live shared stop mutation passed')
}finally{await b?.close();await server.close()}

