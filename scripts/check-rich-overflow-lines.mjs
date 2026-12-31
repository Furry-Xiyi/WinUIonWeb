import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const s=await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:1100}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/rich-overflow-lines-fixture.html')
 await p.waitForFunction(()=>document.querySelector('#flags')?.textContent==='true|false|true|true')
 const lines=id=>p.locator('#'+id).evaluate(el=>{const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),tops=new Set;for(let n=w.nextNode();n;n=w.nextNode()){const r=document.createRange();r.selectNodeContents(n);[...r.getClientRects()].filter(x=>x.width).forEach(x=>tops.add(Math.round(x.top)))}return tops.size})
 assert.equal(await lines('a'),1);assert.equal(await lines('b'),1);assert.match(await p.locator('#status').innerText(),/true$/)
 const before=await p.locator('#b').innerText()
 await p.locator('#change').click();await p.waitForFunction(()=>document.querySelector('#flags')?.textContent==='true|false|false|false')
 assert.ok((await p.locator('#b').innerText()).length>before.length);assert.match(await p.locator('#status').innerText(),/false$/)
 const total=(await p.locator('#source .win-rich-text-flow').textContent())+(await p.locator('#a').textContent())+(await p.locator('#b').textContent())
 assert.equal(total,await p.locator('#expected').textContent())
 await p.locator('#restore').click();await p.waitForFunction(()=>document.querySelector('#flags')?.textContent==='true|false|true|true');assert.equal(await lines('b'),1)
 assert.deepEqual(errors,[]);console.log('Actual RichTextBlockOverflow line counts, chain without duplication, MaxLines live API and trim state events PASS')
}finally{await b?.close();await s.close()}
