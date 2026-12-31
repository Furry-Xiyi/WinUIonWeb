import assert from 'node:assert/strict'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const server = await createServer({ configFile: false, plugins: [vue()], server: { host: '127.0.0.1', port: 0 }, optimizeDeps: { include: ['vue'] } })
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: 'msedge', headless: true })
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/acrylic-visual-performance-fixture.html`)
  await page.waitForFunction(() => window.acrylicFixture && document.querySelector('#scroll')?.style.position === 'relative')
  const snapshot = () => page.evaluate(() => {
    const result = {}
    for (const id of ['plain','scroll','absolute','host-backdrop','native']) {
      const host = document.getElementById(id), root = host.querySelector(':scope > .win-acrylic-visual')
      const css = getComputedStyle(host)
      result[id] = { count: host.querySelectorAll(':scope > .win-acrylic-visual').length,
        position: css.position, isolation: css.isolation, radius: root ? getComputedStyle(root).borderRadius : null,
        zIndex: root?.style.zIndex, transform: root?.style.transform, opacity: root?.style.opacity,
        backdrop: host.style.backdropFilter, rootBackdrop: root?.style.backdropFilter,
        tint: root?.querySelector('.win-acrylic-tint').style.backgroundColor,
        fallback: root?.querySelector('.win-acrylic-fallback').style.opacity, graph: root?.querySelector('filter')?.id }
    }
    return result
  })
  const first = await snapshot()
  assert.equal(first.plain.count, 0)
  for (const id of ['scroll','absolute','host-backdrop','native']) {
    assert.equal(first[id].count, 1)
    assert.equal(first[id].radius, '17px')
    assert.equal(first[id].zIndex, '-1')
    assert.equal(first[id].opacity, '1')
  }
  assert.equal(first.absolute.position, 'absolute')
  assert.equal(first.scroll.position, 'relative')
  assert.notEqual(first['host-backdrop'].backdrop, '')
  await page.evaluate(() => { const host = document.getElementById('scroll'); host.scrollLeft = 73; host.scrollTop = 55 })
  await page.waitForFunction(() => document.querySelector('#scroll > .win-acrylic-visual')?.style.transform === 'translate(73px, 55px)')
  const unchanged = await page.evaluate(async () => {
    const root = document.querySelector('#scroll > .win-acrylic-visual')
    let mutations = 0
    const observer = new MutationObserver(records => { mutations += records.length })
    observer.observe(root, { attributes: true, subtree: true, attributeFilter: ['style'] })
    window.acrylicFixture.bump()
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    observer.disconnect()
    return { mutations, same: root === document.querySelector('#scroll > .win-acrylic-visual') }
  })
  assert.deepEqual(unchanged, { mutations: 0, same: true })
  // External host patch must not lose the Acrylic filter when the paint is equal.
  await page.evaluate(() => { const h = document.getElementById('host-backdrop'); h.style.backdropFilter = ''; h.style.removeProperty('-webkit-backdrop-filter'); window.acrylicFixture.bump() })
  await page.waitForFunction(() => document.getElementById('host-backdrop').style.backdropFilter !== '')
  await page.evaluate(() => window.acrylicFixture.change('--acrylic-tint', 'rgba(25, 150, 60, 0.4)'))
  await page.waitForFunction(() => document.querySelector('#scroll .win-acrylic-tint').style.backgroundColor === 'rgba(25, 150, 60, 0.4)')
  await page.evaluate(() => window.acrylicFixture.change('--acrylic-brush-opacity', '0.5'))
  await page.waitForFunction(() => document.querySelector('#scroll > .win-acrylic-visual').style.opacity === '0.5')
  await page.evaluate(() => window.acrylicFixture.change('--acrylic-fallback-opacity', '1'))
  await page.waitForFunction(() => document.querySelector('#scroll > .win-acrylic-visual').style.backdropFilter === 'none' && document.querySelector('#scroll .win-acrylic-fallback').style.opacity === '1')
  await page.evaluate(() => window.acrylicFixture.change('--acrylic-fallback-opacity', '0'))
  await page.waitForFunction(() => document.querySelector('#scroll > .win-acrylic-visual').style.backdropFilter !== 'none' && document.querySelector('#scroll .win-acrylic-fallback').style.opacity === '0')
  assert.equal((await snapshot()).scroll.graph, first.scroll.graph)
  await page.evaluate(() => window.acrylicFixture.remove())
  await page.waitForFunction(() => !document.querySelector('#scroll > .win-acrylic-visual'))
  let restored = await snapshot()
  assert.equal(restored.scroll.position, 'static'); assert.equal(restored.scroll.isolation, 'auto')
  await page.evaluate(() => window.acrylicFixture.restore())
  await page.waitForFunction(() => document.querySelector('#scroll > .win-acrylic-visual') && document.getElementById('scroll').style.position === 'relative')
  assert.equal((await snapshot()).scroll.count, 1)
  await page.evaluate(() => { window.acrylicFixture.unmount(); window.acrylicFixture.disposeNative() })
  await page.waitForFunction(() => !document.getElementById('scroll') && !document.querySelector('#native > .win-acrylic-visual'))
  assert.deepEqual(errors, [])
  console.log('Acrylic same-paint no-op, live tint/opacity/fallback, host backdrop restoration, positioning/radius, scrolling, removal/remount and synchronous imperative disposal PASS')
} finally { await browser?.close(); await server.close() }
