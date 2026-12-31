import assert from 'node:assert/strict'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createRequire } from 'node:module'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const { PNG } = createRequire(process.env.PLAYWRIGHT_MODULE ?? import.meta.url)('pngjs')
const server = await createServer({ configFile:false, plugins:[vue()], server:{host:'127.0.0.1',port:0,watch:null}, optimizeDeps:{include:['vue']} })
await server.listen()
let browser
try {
  browser = await chromium.launch({channel:'msedge', headless:true})
  for (const theme of ['light','dark']) for (const dpr of [1,1.25,1.5,2]) {
    const page = await browser.newPage({ viewport:{width:800,height:1100}, colorScheme:theme, deviceScaleFactor:dpr })
    const errors=[]
    page.on('pageerror', error=>errors.push(error.message))
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/expander-seam-fixture.html')
    await page.locator('#multi .win-settings-card').first().waitFor({timeout:60000})
    await page.evaluate(theme=>{document.documentElement.dataset.theme=theme},theme)
    const geometry = async id => page.locator('#'+id).evaluate(el => {
      const header=el.querySelector(':scope > .win-expander-header')
      const clip=el.querySelector(':scope > .win-expander-grid > .win-expander-inner')
      const content=clip.querySelector(':scope > .win-expander-content')
      const presenter=content.querySelector(':scope > .win-settings-expander-items')
      const cards=[...presenter.querySelectorAll(':scope > .win-settings-expander-item > .win-settings-card')]
      const rect=e=>e.getBoundingClientRect(), css=e=>getComputedStyle(e)
      return {
        clipStart:rect(clip).top, headerBottom:rect(header).bottom, contentTop:rect(content).top,
        presenterTop:rect(presenter).top, presenterMargin:parseFloat(css(presenter).marginTop),
        headerBottomStroke:parseFloat(css(header).borderBottomWidth),
        contentTopStroke:parseFloat(css(content).borderTopWidth),
        clip:css(clip).overflow,
        cardTop:cards.map(c=>rect(c).top), cardBottom:cards.map(c=>rect(c).bottom),
        cardStrokes:cards.map(c=>[css(c).borderTopWidth,css(c).borderRightWidth,css(c).borderBottomWidth,css(c).borderLeftWidth]),
        cardRadii:cards.map(c=>css(c).borderRadius), x:rect(header).left+530
      }
    })
    const near=(a,b)=>assert.ok(Math.abs(a-b)<.03,`${a} != ${b}`)
    for (const id of ['single','multi','legacy']) {
      const g=await geometry(id)
      near(g.headerBottom,g.clipStart)
      near(g.contentTop,g.clipStart)
      near(g.presenterTop,g.clipStart-2)
      near(g.cardTop[0],g.presenterTop)
      assert.equal(g.presenterMargin,-2)
      assert.equal(g.contentTopStroke,0)
      assert.ok(g.headerBottomStroke>0 && g.headerBottomStroke<=1)
      assert.equal(g.clip,'hidden')
      g.cardStrokes.forEach(s=>assert.ok(parseFloat(s[0])>0 && s.slice(1).every(w=>w==='0px')))
      g.cardRadii.forEach(r=>assert.equal(r,'0px'))
      for(let i=1;i<g.cardTop.length;i++)near(g.cardTop[i],g.cardBottom[i-1])
    }
    const plain=await page.locator('#plain').evaluate(el=>{
      const content=el.querySelector('.win-expander-content'), clip=el.querySelector('.win-expander-inner')
      return {inset:el.querySelector('#plain-content').getBoundingClientRect().top-content.getBoundingClientRect().top,padding:parseFloat(getComputedStyle(content).paddingTop),clip:getComputedStyle(clip).overflow}
    })
    near(plain.inset,plain.padding);assert.equal(plain.padding,16)
    const standalone=await page.locator('#outside').evaluate(e=>({border:getComputedStyle(e).borderWidth,radius:getComputedStyle(e).borderRadius,margin:getComputedStyle(e).marginBottom}))
    assert.equal(standalone.radius,'4px');assert.equal(standalone.margin,'4px');assert.ok(parseFloat(standalone.border)>0)
    const extra=await geometry('withHeader')
    near(extra.cardTop[0],extra.presenterTop+20)
    const header=page.locator('#single > .win-expander-header')
    await header.click();await page.waitForTimeout(400)
    assert.equal(await header.getAttribute('aria-expanded'),'false')
    assert.equal(await header.evaluate(e=>getComputedStyle(e).borderBottomLeftRadius),'4px')
    assert.equal(await page.locator('#single .win-expander-grid').evaluate(e=>getComputedStyle(e).display),'none')
    await header.click();await page.waitForTimeout(420)
    assert.equal(await header.getAttribute('aria-expanded'),'true')
    assert.equal(await header.evaluate(e=>getComputedStyle(e).borderBottomLeftRadius),'0px')
    near((await geometry('single')).presenterTop,(await geometry('single')).clipStart-2)

    // Paint only diagnostic brushes to distinguish a surviving header seam
    // from the otherwise identical 1px card separator. Test the actual raster.
    await page.mouse.move(5,5)
    await page.locator('#multi').evaluate(e=>{
      e.style.setProperty('--ExpanderHeaderBorderBrush','rgb(255, 0, 0)')
      e.style.setProperty('--CardStrokeColorDefaultBrush','rgb(0, 255, 0)')
      e.style.setProperty('--ExpanderContentBorderBrush','rgb(0, 0, 255)')
    })
    await page.waitForTimeout(100)
    const g=await geometry('multi'), png=PNG.sync.read(await page.screenshot({scale:'device'}))
    const x=Math.round(g.x*dpr)
    const rgb=y=>{const i=(y*png.width+x)*4;return [png.data[i],png.data[i+1],png.data[i+2]]}
    const region=center=>Array.from({length:11},(_,i)=>[Math.round(center*dpr)-5+i,rgb(Math.round(center*dpr)-5+i)])
    const red=([r,g,b])=>r-g>45&&r-b>45
    const green=([r,g,b])=>g-r>45&&g-b>45
    const seam=region(g.clipStart)
    const divider=region(g.cardTop[1])
    assert.ok(seam.some(([,c])=>red(c)),JSON.stringify(seam))
    assert.ok(seam.every(([,c])=>!green(c)),JSON.stringify(seam))
    assert.ok(divider.some(([,c])=>green(c)),JSON.stringify(divider))
    assert.deepEqual(errors,[])
    console.log(theme,dpr,'header stroke survives, first divider clipped, later divider preserved, 2 DIP offset; single/multi/legacy/plain/collapse passed')
    await page.close()
  }
} finally {await browser?.close();await server.close()}
