import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:null},optimizeDeps:{include:['vue']}});await s.listen()
const b=await chromium.launch({channel:'msedge'})
try{for(const colorScheme of ['light','dark']){
 const p=await b.newPage({viewport:{width:900,height:650},colorScheme}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/selector-token-style-fixture.html')
 const tokens=p.locator('#token .win-selector-bar-item');await tokens.first().waitFor({timeout:90000})
 const normal=p.locator('#ordinary .win-selector-bar-item'),derived=p.locator('#derived .win-selector-bar-item')
 const details=async el=>el.evaluate(e=>{const bg=e.querySelector('.win-selector-bar-item-container-root'),test=document.createElement('i');test.style.background='var(--AccentFillColorDefaultBrush)';e.append(test);const accent=getComputedStyle(test).backgroundColor;test.remove();return {token:e.classList.contains('is-token-style'),selected:e.classList.contains('is-selected'),bg:getComputedStyle(bg).backgroundColor,accent,pill:!!e.querySelector('.win-selector-bar-item-selection-visual'),radius:getComputedStyle(e).borderRadius}})
 await p.mouse.move(800,600);await p.waitForTimeout(150)
 let d=await details(tokens.first());assert.equal(d.token,true);assert.equal(d.selected,true);assert.equal(d.pill,false);assert.equal(d.bg,d.accent)
 d=await details(tokens.last());assert.equal(d.token,true);assert.equal(d.selected,false);assert.equal(d.pill,false);assert.notEqual(d.bg,d.accent)
 d=await details(normal.first());assert.equal(d.token,false);assert.equal(d.pill,true)
 d=await details(derived.first());assert.equal(d.token,true);assert.equal(d.radius,'12px');assert.equal(d.bg,d.accent)
 await tokens.last().click();await p.mouse.move(800,600);await p.waitForTimeout(150)
 d=await details(tokens.last());assert.equal(d.token,true);assert.equal(d.selected,true);assert.equal(d.bg,d.accent);assert.equal(d.pill,false)
 assert.equal((await details(tokens.first())).selected,false)
 assert.deepEqual(errors,[]);console.log(colorScheme,'Gallery token style selected accent and no default underline; BasedOn, normal control and selection PASS');await p.close()
}}finally{await b.close();await s.close()}
