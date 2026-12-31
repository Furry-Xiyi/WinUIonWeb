import assert from 'node:assert/strict'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const server = await createServer({configFile:false,plugins:[vue()],server:{host:'127.0.0.1',port:0,watch:{ignored:['**/.vs/**']}},optimizeDeps:{include:['vue']}})
await server.listen()
let browser
try {
  browser=await chromium.launch({channel:'msedge',headless:true})
  const page=await browser.newPage({viewport:{width:1024,height:768}})
  const errors=[]
  page.on('pageerror', error=>errors.push(error.message))
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/scripts/settings-card-fixture.html')
  await page.locator('#header').waitFor({timeout:60000})
  assert.equal(await page.locator('#desc').textContent(),'Description')
  assert.equal(await page.locator('#icon').textContent(),'I')
  assert.equal(await page.locator('#action').textContent(),'A')
  assert.equal(await page.locator('#marker button').count(),1)
  assert.equal(await page.locator('#marker .win-settings-card-action-icon').getAttribute('title'),'Go')
  await page.locator('#inner').click()
  assert.equal(await page.locator('#counts').textContent(),'0,1,0')
  await page.locator('#header').click()
  assert.equal(await page.locator('#counts').textContent(),'1,1,1')
  await page.locator('#marker').focus()
  await page.keyboard.press('Space')
  assert.equal(await page.locator('#counts').textContent(),'2,1,2')
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('#counts').textContent(),'3,1,3')
  await page.locator('#toggle').click()
  await page.locator('#header').dispatchEvent('click')
  assert.equal(await page.locator('#counts').textContent(),'3,1,3')
  assert.equal(await page.locator('#marker').getAttribute('aria-disabled'),'true')
  assert.equal(await page.locator('#left .win-settings-card-header').count(),0)
  assert.equal(await page.locator('#left .win-settings-card-content').textContent(),'Shown')
  assert.equal(await page.locator('#hidden .win-settings-card-action-icon').count(),0)
  const shortCard = page.locator('#hidden')
  for (const width of [600, 300]) {
    const geometry = await shortCard.evaluate((card, width) => {
      card.style.width = width + 'px'
      const surface = card.querySelector('.win-settings-card-surface')
      return [card.offsetHeight, card.clientHeight - surface.offsetHeight, getComputedStyle(card).marginBottom]
    }, width)
    assert.deepEqual(geometry, [68, 0, '4px'])
  }
  assert.equal(await page.locator('#named button').textContent(),'Slot')
  assert.equal(await page.locator('#narrow .win-settings-card-icon').isVisible(),false)
  assert.equal(await page.locator('#templated .win-settings-card-content').textContent(),'Template')
  assert.equal(await page.locator('#auto-input').getAttribute('aria-label'),'Header name')
  assert.equal(await page.locator('#explicit-input').getAttribute('aria-label'),'Explicit name')
  assert.equal(await page.locator('#label-input').getAttribute('aria-label'),null)
  assert.equal(await page.locator('#multiple input[aria-label]').count(),0)
  await page.locator('#change').click()
  assert.equal(await page.locator('#auto-input').getAttribute('aria-label'),'Updated')
  assert.deepEqual(errors,[])
  console.log('SettingsCard nested property/slot/command/disabled/keyboard/responsive/content-template fixture passed.')
} finally { await browser?.close(); await server.close() }


