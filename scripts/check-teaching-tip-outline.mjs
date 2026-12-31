import assert from 'node:assert/strict'
import { createServer } from 'vite'
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const fixture='virtual:teaching-tip-outline'
const script=`import {createApp,h,ref} from 'vue'; import WinUIOnWeb,{TeachingTip} from '/src/index.ts';
const tip=ref(null), anchor=ref(null), open=ref(false), options=ref({});
const app=createApp({setup(){window.fixture={show(o){open.value=false;options.value=o;setTimeout(()=>{open.value=true},50)},close(){open.value=false}};return()=>[h('button',{ref:anchor,id:'anchor',style:{position:'absolute',left:'600px',top:'400px',width:'80px',height:'32px'}},'Anchor'),h(TeachingTip,{ref:tip,Target:anchor.value,IsOpen:open.value,Title:'Teaching tip',Subtitle:'Continuous outline',Width:280,CloseButtonContent:'Close',...options.value})]}});app.use(WinUIOnWeb);app.mount('#root');`
const server=await createServer({configFile:'vite.lib.config.ts',server:{host:'127.0.0.1',port:0,watch:null},plugins:[{name:'tip-outline-fixture',resolveId(id){if(id===fixture)return '\0'+id},load(id){if(id==='\0'+fixture)return script},configureServer(dev){dev.middlewares.use('/tip-outline',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><html class="theme-light"><body style="background:#d5e5f5"><div id="root"></div><script type="module" src="/@id/'+fixture+'"></script></body></html>')})}}]})
await server.listen()
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
for(const dpr of [1,1.25,1.5,2]) {
 const page=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:dpr,reducedMotion:'reduce'}); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/tip-outline'); await page.waitForFunction(()=>window.fixture)
 const tip=page.locator('.teaching-tip-root.teaching-tip-container');
 for(const [placement,side] of [['Top','bottom'],['Bottom','top'],['Left','right'],['Right','left']]){
  await page.evaluate(o=>window.fixture.show(o),{PreferredPlacement:placement,Background:'#f9f9f9',BorderBrush:'#ff0000',BorderThickness:2});
  await tip.waitFor(); await page.waitForTimeout(120)
  const data=await tip.evaluate(el=>{const body=el.querySelector('.teaching-tip-content-root-grid'), p=el.querySelector('.teaching-tip-tail-polygon'), outline=el.querySelector('.teaching-tip-outline-stroke'); const root=el.getBoundingClientRect(), r=body.getBoundingClientRect(), pts=[...p.points].map(pt=>[pt.x+root.x,pt.y+root.y]);return {side:el.className,body:r.toJSON(),pts,stroke:getComputedStyle(outline).stroke,width:parseFloat(getComputedStyle(outline).strokeWidth),border:getComputedStyle(body).borderTopColor,clip:el.querySelector('.teaching-tip-shadow-layer').style.clipPath,path:outline.getAttribute('d')}})
  assert.match(data.side,new RegExp('tail-'+side)); assert.equal(data.stroke,'rgb(255, 0, 0)');assert.equal(data.width,4); assert.match(data.border,/rgba\(0, 0, 0, 0\)/); assert.match(data.clip,/win-teaching-tip-shadow/)
  const png=await page.screenshot()
  const pixels=await page.evaluate(async({encoded,d,side,dpr})=>{const img=new Image();img.src='data:image/png;base64,'+encoded;await img.decode();const cv=new OffscreenCanvas(img.width,img.height),ctx=cv.getContext('2d');ctx.drawImage(img,0,0);const v=(x,y)=>Array.from(ctx.getImageData(Math.round(x*dpr),Math.round(y*dpr),1,1).data).slice(0,3);const [a,peak,b]=d.pts;const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];const base=side==='bottom'?[mid[0],d.body.bottom]:side==='top'?[mid[0],d.body.top]:side==='left'?[d.body.left,mid[1]]:[d.body.right,mid[1]];const dv=side==='bottom'?[0,1]:side==='top'?[0,-1]:side==='left'?[-1,0]:[1,0];const strip=Array.from({length:7},(_,i)=>v(base[0]+dv[0]*(i-3),base[1]+dv[1]*(i-3)));const reference=v(base[0]-dv[0]*6,base[1]-dv[1]*6);const edge=side==='bottom'||side==='top'?[d.body.left+30,base[1]-dv[1]]:[base[0]-dv[0],d.body.top+15];const border=v(...edge);const diag=[(a[0]+peak[0])/2,(a[1]+peak[1])/2];const region=[];for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)region.push(v(diag[0]+dx,diag[1]+dy));return {strip,reference,border,redTail:region.some(x=>x[0]>200&&x[1]<100)}} ,{encoded:png.toString('base64'),d:data,side,dpr})
  assert.ok(pixels.strip.every(rgb=>rgb.every((x,i)=>Math.abs(x-pixels.reference[i])<=5)),JSON.stringify({dpr,side,pixels}));assert.ok(pixels.border[0]>200&&pixels.border[1]<100,JSON.stringify({dpr,side,pixels}));assert.ok(pixels.redTail,JSON.stringify({dpr,side,pixels}));
  console.log(dpr,side,'continuous seam pixels',JSON.stringify(pixels.strip),'matching border'); await page.evaluate(()=>window.fixture.close());await tip.waitFor({state:'hidden'})
 }
 await page.evaluate(()=>window.fixture.show({PreferredPlacement:'Top',TailVisibility:'Collapsed',BorderThickness:0}));await tip.waitFor();assert.equal(await tip.locator('.teaching-tip-tail-polygon').count(),0);assert.equal(await tip.locator('.teaching-tip-outline-stroke').evaluate(x=>getComputedStyle(x).strokeWidth),'0px');await page.evaluate(()=>window.fixture.close());await tip.waitFor({state:'hidden'});
 assert.deepEqual(errors,[]);await page.close()
}
}finally{await browser.close();await server.close()}
