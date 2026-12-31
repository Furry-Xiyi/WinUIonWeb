import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:850}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/frame-cache-fixture.html')
 const active=p.locator('#frame .active-demo:visible'),text=()=>active.innerText().then(s=>s.split('|'))
 const press=async id=>{await p.locator('#'+id).click();await p.waitForFunction(()=>[...document.querySelectorAll('#frame .win-frame-navigation-page')].filter(e=>e.getClientRects().length).length===1&&!document.querySelector('#frame .is-leaving'));await p.waitForTimeout(450);assert.equal(await active.count(),1)}
 const increment=()=>p.locator('#frame .increment:visible').click()
 const count=()=>p.locator('#navcount').innerText().then(Number)
 await press('a');let a=await text();assert.equal(a[0],'A');await increment();assert.equal((await text())[2],'1')
 await press('b');let b0=await text();assert.equal(b0[0],'B');assert.equal(await p.locator('#frame .active-demo').count(),1);assert.match(await p.locator('#events').innerText(),/A\d+:deactivate/);assert.ok(!(await p.locator('#events').innerText()).includes('A'+a[1]+':unmount'))
 await increment();await press('back');assert.deepEqual((await text()).slice(0,4),['A',a[1],'1','a'])
 await press('forward');assert.deepEqual((await text()).slice(0,4),['B',b0[1],'1','b'])
 await press('c');let c=await text();assert.equal(c[0],'C');assert.ok((await p.locator('#events').innerText()).includes('A'+a[1]+':unmount'))
 await press('a');let a2=await text();assert.notEqual(a2[1],a[1]);assert.equal(a2[2],'0');assert.ok((await p.locator('#events').innerText()).includes('C'+c[1]+':unmount'))
 const before=await count();await press('cancel');assert.equal(await count(),before);assert.equal((await text())[1],a2[1]);await press('broken');assert.equal(await p.locator('#failcount').innerText(),'1');assert.equal(await count(),before);assert.equal((await text())[1],a2[1])
 await press('zero');assert.equal(await p.locator('#cache-size').innerText(),'0')
 await press('r');let r=await text();await increment();await press('c');await press('back');assert.deepEqual((await text()).slice(0,4),['R',r[1],'1','r'])
 await press('r2');let r2=await text();assert.deepEqual(r2.slice(0,4),['R',r[1],'1','r2']);assert.notEqual(r2[4],r[4])
 await p.locator('#frame .disable-cache:visible').click();await press('c');assert.ok((await p.locator('#events').innerText()).includes('R'+r[1]+':unmount'));await press('r');assert.notEqual((await text())[1],r[1]);await press('c');let c2=await text();await increment();await press('c');assert.notEqual((await text())[1],c2[1]);assert.equal((await text())[2],'0')
 assert.deepEqual(errors,[]);console.log('Actual Frame page instance and DOM cache: Enabled eviction, Required beyond CacheSize, parameter update, disabled remount, canceled navigation, back/forward, activation/deactivation PASS')
}finally{await b?.close();await s.close()}
