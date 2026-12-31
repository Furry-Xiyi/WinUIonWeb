import assert from 'node:assert/strict'
import { createServer } from 'vite'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const server = await createServer({ configFile:false, base:'/', server:{host:'127.0.0.1', port:0, watch:{ignored:['**/.vs/**']}}, optimizeDeps:{include:['vue']} })
await server.listen()
const url = 'http://127.0.0.1:'+server.httpServer.address().port+'/scripts/pixel-rounding-fixture.html'
const browser = await chromium.launch({channel:'msedge'})
const close = (x,y,epsilon=.05) => Math.abs(x-y)<epsilon
const assertInteger = (value) => assert.ok(close(value, Math.round(value)), 'Unaligned physical pixel coordinate: '+value)
try {
  const page=await browser.newPage({viewport:{width:900,height:660},deviceScaleFactor:1})
  const session=await page.context().newCDPSession(page)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(url)
  await page.waitForFunction(() => !!document.querySelector('.appbar-separator-rectangle')?.style.getPropertyValue('--win-pixel-size'), undefined, { timeout: 7000 })
  const separator=page.locator('.appbar-separator-rectangle')
  const indicator=page.locator('.win-list-view-selection-indicator.active')
  const cell=page.getByRole('columnheader').first()
  const body=page.locator('.data-row').first().getByRole('gridcell').first()
  async function settled() {
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  }
  async function assertThin(part,ratio) {
    const info=await part.evaluate(e=>{const r=e.getBoundingClientRect(), s=getComputedStyle(e.querySelector('rect'));return {start:r.left,offset:parseFloat(s.x),width:parseFloat(s.width),layout:r.width,css:e.style.cssText}})
    assertInteger((info.start+info.offset)*ratio)
    assertInteger((info.start+info.offset+info.width)*ratio)
    assert.ok(close(info.width*ratio, Math.max(1, Math.round(info.layout*ratio))))
  }
  async function assertCell(part,ratio) {
    const info=await part.evaluate(e=>{const r=e.getBoundingClientRect(), s=getComputedStyle(e);return {
      startX:r.left,startY:r.top, x:parseFloat(s.getPropertyValue('--win-pixel-inline-offset')),
      y:parseFloat(s.getPropertyValue('--win-pixel-block-offset')), stroke:parseFloat(s.getPropertyValue('--win-pixel-stroke')),
      inlineColor:s.borderInlineEndColor, image:s.backgroundImage}})
    assertInteger((info.startX+info.x)*ratio)
    assertInteger((info.startY+info.y)*ratio)
    assert.equal(Math.round(info.stroke*ratio), Math.round(ratio))
    assert.equal(info.inlineColor,'rgba(0, 0, 0, 0)', 'Layout border stays, gradient supplies color')
    assert.match(info.image,/linear-gradient/)
  }
  async function assertRaster(part, ratio, rasterPage) {
    const expected = await part.evaluate((e,dpr) => {
      const rect = e.getBoundingClientRect()
      const paint = getComputedStyle(e.querySelector('rect'))
      return {
        start: Math.round((rect.left + parseFloat(paint.x)) * dpr),
        size: Math.round(parseFloat(paint.width) * dpr),
        row: Math.floor((rect.top + rect.height / 2) * dpr),
      }
    }, ratio)
    const png = (await rasterPage.screenshot({scale:'device'})).toString('base64')
    const totals = await rasterPage.evaluate(async ({expected,png}) => {
      const image=new Image()
      image.src='data:image/png;base64,'+png
      await image.decode()
      const canvas=document.createElement('canvas')
      canvas.width=image.naturalWidth; canvas.height=image.naturalHeight
      const ctx=canvas.getContext('2d')
      ctx.drawImage(image,0,0)
      const pixels=ctx.getImageData(expected.start-1,expected.row,expected.size+2,1).data
      return [...pixels].filter((_,index)=>index%4===0)
    }, {expected,png})
    assert.ok(totals[0] >= 250 && totals.at(-1) >= 250 && totals.slice(1,-1).every(v=>v<=5),
      'Expected two crisp black pixels with no bleed: '+ totals.join(','))
  }

  for (const ratio of [1, 1.25, 1.5, 1.75, 2]) {
    await session.send('Emulation.setDeviceMetricsOverride', {width:900+Math.round(ratio*100),height:660,deviceScaleFactor:ratio,mobile:false})
    await page.waitForFunction(value => {
      const element = document.querySelector('.appbar-separator-rectangle')
      if (!element || devicePixelRatio !== value) return false
      const size = parseFloat(element.style.getPropertyValue('--win-pixel-size'))
      return Math.abs(size * value - Math.round(value)) < 0.001
    }, ratio, {timeout:7000})
    await settled()
    await assertThin(separator,ratio)
    await assertThin(indicator,ratio)
    await assertCell(cell,ratio)
    await assertCell(body,ratio)
    console.log(ratio+': aligned separator, selection indicator and table edges')
  }
  await page.evaluate(()=>window.setDirection(true))
  await settled()
  await assertCell(cell,2)
  await assertCell(body,2)
  const before=await Promise.all([separator.boundingBox(),indicator.boundingBox(),cell.boundingBox(),body.boundingBox()])
  await page.evaluate(()=>window.setRounding(false))
  await settled()
  const after=await Promise.all([separator.boundingBox(),indicator.boundingBox(),cell.boundingBox(),body.boundingBox()])
  assert.deepEqual(before,after,'Opting out must not move layout or hit targets')
  const noProps=await Promise.all([separator,indicator,cell,body].map(node=>node.evaluate(e=>!e.style.cssText.includes('--win-pixel-'))))
  assert.deepEqual(noProps,[true,true,true,true])
  await page.evaluate(()=>{window.setDirection(false);window.setRounding(true)})
  await settled()
  await page.getByRole('option',{name:'Two'}).click()
  await page.waitForFunction(()=>{const e=document.querySelector('.win-list-view-selection-indicator.active');const r=e?.getBoundingClientRect(),stroke=e?.querySelector('rect');if(!r||!stroke)return false;const v=(r.left+parseFloat(getComputedStyle(stroke).x))*devicePixelRatio;return Math.abs(v-Math.round(v))<.05},undefined,{timeout:2000})
  await settled()
  await assertThin(indicator,2)
  await page.locator('.tv-frame .win-scroll-viewer-viewport').evaluate(e=>{e.scrollTop=301})
  await settled()
  await assertCell(page.locator('.data-row:visible').filter({visible:true}).nth(8).getByRole('gridcell').first(),2)
  const rasterPage = await browser.newPage({viewport:{width:900,height:660},deviceScaleFactor:1.5})
  await rasterPage.goto(url)
  await rasterPage.waitForFunction(() => !!document.querySelector('.appbar-separator-rectangle')?.style.getPropertyValue('--win-pixel-size'))
  await assertRaster(rasterPage.locator('.appbar-separator-rectangle'), 1.5, rasterPage)
  await rasterPage.close()
  assert.deepEqual(errors,[])
  console.log('RTL, opting out, selection changes and virtual scroll passed')
} finally {await browser.close();await server.close()}
