import assert from 'node:assert/strict'
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {deflateSync} from 'node:zlib';import {createServer as httpServer} from 'node:http'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright')
const crc=b=>{let c=0xffffffff;for(const x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
const chunk=(name,data)=>{const tag=Buffer.from(name),length=Buffer.alloc(4),check=Buffer.alloc(4);length.writeUInt32BE(data.length);check.writeUInt32BE(crc(Buffer.concat([tag,data])));return Buffer.concat([length,tag,data,check])}
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(128);ihdr.writeUInt32BE(128,4);ihdr[8]=8;ihdr[9]=2
let seed=1234;const raw=Buffer.alloc(128*(1+128*3));for(let y=0;y<128;y++)for(let x=0;x<384;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;raw[y*385+x+1]=seed>>>24}
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
const requests=[]
const stream={name:'bitmap-stream',configureServer(server){server.middlewares.use((req,res,next)=>{if(!req.url.startsWith('/test-bitmap.png'))return next();requests.push({url:req.url,cache:req.headers['cache-control']??'',dest:req.headers['sec-fetch-dest']??''});res.writeHead(200,{'Content-Type':'image/png',...(req.url.includes('unknown')?{}:{'Content-Length':png.length}),'Cache-Control':'max-age=3600'});let offset=0;const send=()=>{if(res.destroyed)return;if(offset>=png.length){res.end();return}res.write(png.subarray(offset,offset+=4096));setTimeout(send,35)};send()})}}
const remote=httpServer((_req,res)=>{res.writeHead(200,{'Content-Type':'image/png','Content-Length':png.length});res.end(png)});await new Promise(resolve=>remote.listen(0,'127.0.0.1',resolve))
const s=await createServer({configFile:false,plugins:[stream,vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}});await s.listen();let b
try{
 b=await chromium.launch({channel:'msedge'});const p=await b.newPage({viewport:{width:1100,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/scripts/bitmap-download-fixture.html?remote='+encodeURIComponent('http://127.0.0.1:'+remote.address().port+'/opaque.png'))
 await p.waitForFunction(()=>document.querySelector('#opened')?.textContent==='1')
 const values=()=>p.locator('#progress').innerText().then(v=>v.split(',').map(Number))
 let points=await values();assert.ok(points.some(x=>x>0&&x<100));assert.equal(points.at(-1),100);assert.ok(points.every((x,i)=>i===0||x>points[i-1]))
 assert.match(await p.locator('#bitmap img').getAttribute('src'),/^blob:/);assert.equal(await p.locator('#bitmap img').evaluate(el=>el.naturalWidth),128);assert.equal(requests.filter(x=>x.url==='/test-bitmap.png').length,1)
 await p.locator('#reload').click();await p.waitForFunction(()=>document.querySelector('#opened')?.textContent==='2');assert.equal(await p.locator('#option').innerText(),'IgnoreImageCache');assert.equal((await values()).at(-1),100)
 const loads=requests.filter(x=>x.url==='/test-bitmap.png');assert.equal(loads.length,2);assert.match(loads[1].cache,/no-cache|max-age=0/)
 await p.locator('#replace').click();await p.waitForFunction(()=>document.querySelector('#opened')?.textContent==='3');assert.equal((await values()).at(-1),100);assert.equal(await p.locator('#failed').innerText(),'0')
 await p.locator('#unknown').click();await p.waitForFunction(()=>document.querySelector('#opened')?.textContent==='4');assert.deepEqual(await values(),[100])
 await p.locator('#remote').click();await p.waitForFunction(()=>document.querySelector('#opened')?.textContent==='5');assert.equal(await p.locator('#progress').innerText(),'');assert.match(await p.locator('#bitmap img').getAttribute('src'),/opaque.png/)
 await p.locator('#abort').click();await p.waitForFunction(()=>document.querySelector('#opened')?.textContent==='6');assert.equal((await values()).at(-1),100);assert.equal(await p.locator('#failed').innerText(),'0');assert.ok(requests.some(x=>x.url.includes('abort=1'))&&requests.some(x=>x.url.includes('final=1')))
 await p.waitForFunction(()=>document.querySelector('#plain')?.dataset.imageLoadState==='ready');assert.match(await p.locator('#plain img').getAttribute('src'),/test-bitmap.png/)
 assert.equal(requests.filter(x=>x.url.includes('plain')).length,1);assert.deepEqual(errors,[]);console.log('BitmapImage real streamed progress, 100 before decoded ImageOpened, cache reload request, new URI, unknown length, opaque fallback, aborted stale stream, normal plain image PASS',points,requests)
}finally{await b?.close();await s.close();await new Promise(resolve=>remote.close(resolve))}
