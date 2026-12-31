import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:850}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/rating-iteminfo-fixture.html')
 const fg=id=>p.locator('#'+id+' .win-rating-foreground-item').first(),bg=id=>p.locator('#'+id+' .win-rating-background-item').first()
 await fg('literal').waitFor();assert.equal(await fg('literal').innerText(),'S');assert.equal(await bg('literal').innerText(),'U');assert.equal(await fg('resource').innerText(),'R');assert.equal(await bg('resource').innerText(),'u')
 assert.equal(await fg('literal').locator('.win-rating-glyph').evaluate(el=>getComputedStyle(el).fontFamily),'Arial')
 assert.equal(await p.locator('#literal .win-rating-foreground-item').nth(2).evaluate(el=>getComputedStyle(el).clipPath),'inset(0px 50% 0px 0px)')
 const stack=p.locator('#literal .win-rating-background-stack');await stack.hover();assert.equal(await fg('literal').innerText(),'H');await p.mouse.move(1000,800)
 await p.locator('#reset').click();assert.equal(await fg('literal').innerText(),'P');await stack.hover();assert.equal(await fg('literal').innerText(),'Q');await p.mouse.move(1000,800)
 await p.locator('#disable').click();assert.equal(await fg('literal').innerText(),'D');await p.locator('#enable').click()
 await p.locator('#member').click();assert.equal(await fg('literal').innerText(),'T');assert.equal(await fg('resource').innerText(),'K');assert.equal(await fg('resource2').innerText(),'K');await p.locator('#api').click();assert.equal(await fg('literal').innerText(),'B');assert.equal(await bg('literal').innerText(),'U');await stack.hover();assert.equal(await fg('literal').innerText(),'B')
 const img=fg('image').locator('img');assert.match(await img.getAttribute('src'),/red/);assert.match(await bg('image').locator('img').getAttribute('src'),/blue/);await p.waitForFunction(()=>document.querySelector('#image .win-rating-foreground-item img')?.naturalWidth===20)
 assert.equal(await fg('default').innerText(),'\uE735');assert.equal(await bg('default').innerText(),'\uE734')
 assert.deepEqual(errors,[]);console.log('RatingItemFontInfo six actual states, partial clipping, static resource and writable ItemInfo, native fallback, RatingItemImageInfo nested BitmapImage and default stars PASS')
}finally{await b?.close();await s.close()}
