import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const server=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:900,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>console.log(m.text().slice(0,300)));await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/access-key-fixture.html',{waitUntil:'domcontentloaded',timeout:90000})
 await p.locator('#outside').waitFor({timeout:60000})
 const tips=()=>p.locator('.win-keytip').allTextContents()
 await p.keyboard.press('Alt');console.log('outer',await tips());assert.deepEqual((await tips()).sort(),['A','F','G','MX','S'])
 const a=await p.locator('.win-keytip').filter({hasText:/^A$/}).boundingBox(),target=await p.locator('#target').boundingBox();console.log(a,target);assert.ok(Math.abs(a.x-(target.x+target.width+16))<2)
 await p.keyboard.press('a');assert.equal(await p.locator('#count').innerText(),'1');assert.ok((await tips()).includes('A'))
 await p.keyboard.press('s');console.log('scope',await tips());assert.deepEqual((await tips()).sort(),['N','P']);await p.keyboard.press('p');assert.equal(await p.locator('#count').innerText(),'101');assert.equal((await tips()).length,0)
 await p.keyboard.press('Alt');await p.keyboard.press('m');assert.deepEqual(await tips(),['MX']);await p.keyboard.press('x');assert.equal(await p.locator('#count').innerText(),'1101')
 await p.keyboard.press('Alt');await p.keyboard.press('h');assert.equal(await p.locator('#count').innerText(),'11101')
 await p.locator('#remove').click();await p.keyboard.press('Alt');assert.ok(!(await tips()).includes('G'));await p.keyboard.press('Escape');assert.equal((await tips()).length,0)
 await p.keyboard.press('Alt');await p.keyboard.press('f');await p.waitForTimeout(500);console.log('MenuBar keytips',await tips(),await p.locator('.win-menu-bar-button').evaluate(el=>el.outerHTML),await p.locator('.win-menu-flyout-presenter').count(),await p.locator('.win-menu-flyout-presenter [role=menuitem]').evaluateAll(nodes=>nodes.map(el=>el.outerHTML.slice(0,500))));assert.ok((await tips()).includes('S'));await p.keyboard.press('s');assert.equal(await p.locator('#count').innerText(),'111101');assert.equal((await tips()).length,0)
 const tip=p.locator('.win-tooltip:visible')
 console.log('accelerator root',await p.locator('#accelerator').evaluate(el=>el.outerHTML.slice(0,700)));await p.mouse.move(890,890);await p.waitForTimeout(250);await p.locator('#accelerator').hover();await p.waitForTimeout(1300);console.log('tip nodes',await p.locator('.win-tooltip').count(),await p.locator('.win-tooltip').allTextContents());console.log('accelerator tip',await tip.innerText({timeout:3000}));assert.equal(await tip.innerText(),'Ctrl+S');const tipbox=await tip.boundingBox();console.log('tooltip bounds',tipbox,'target',target);assert.ok(tipbox.x<target.x+target.width+20&&tipbox.y<target.y+target.height+100)
 await p.mouse.move(890,890);await p.waitForTimeout(400);await p.locator('#accelerator-hidden').hover();await p.waitForTimeout(1100);assert.equal(await tip.count(),0)
 await p.locator('#accelerator-explicit').hover();await p.waitForTimeout(1100);assert.equal(await tip.innerText(),'Custom tip')
 assert.deepEqual(errors,[]);console.log('AccessKey scopes, remote owner, target and offsets, multiple characters, persistence, hidden and disposal passed')
}finally{await b?.close();await server.close()}
