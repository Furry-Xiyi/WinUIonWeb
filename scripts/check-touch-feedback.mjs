import assert from 'node:assert/strict'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'

const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const server = await createServer({
  configFile: false, plugins: [vue()],
  server: { host: '127.0.0.1', port: 0, watch: null },
  optimizeDeps: { noDiscovery: true, include: ['vue'] }
})
await server.listen()
let browser
try {
  const useWebKit = Boolean(process.env.TOUCH_WEBKIT)
  browser = useWebKit
    ? await webkit.launch({ executablePath: process.env.TOUCH_WEBKIT })
    : await chromium.launch({ channel: 'msedge' })
  const page = await browser.newPage({ viewport: { width: 1240, height: 940 }, hasTouch: true, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message) })
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/scripts/touch-feedback-fixture.html', { timeout: 120000 })
  await page.locator('.win-nav-left-panel .win-nav-item').first().waitFor({ timeout: 30000 })
  await page.waitForTimeout(350)
  // Playwright's tap releases immediately. Use separate contact and release events.
  const session = useWebKit ? page._connection.toImpl(page).delegate._pageProxySession : await page.context().newCDPSession(page)
  let id = 10, point
  const send = async type => {
    const end = type === 'touchEnd' || type === 'touchCancel'
    await session.send('Input.dispatchTouchEvent', { type, touchPoints: end && !useWebKit ? [] : [point] })
    await page.waitForTimeout(50)
  }
  const down = async (locator, fraction = 0.5) => {
    const rect = await locator.boundingBox({ timeout: 4000 })
    assert.ok(rect?.height && rect.width, String(locator))
    point = { x: Math.round(rect.x + rect.width * fraction), y: Math.round(rect.y + rect.height / 2), id: ++id }
    await send('touchStart')
  }
  const left = page.locator('.win-nav-left-panel .win-nav-item')
  const top = page.locator('.win-nav-top-primary-menu .win-nav-item')
  const first = selector => page.locator(selector).first()
  const selection = () => page.evaluate(() => window.feedback.nav.value.SelectedItem.Tag)
  const visual = (locator, pseudo = null) => locator.evaluate((el, pseudo) => {
    const style = getComputedStyle(el, pseudo)
    return [style.backgroundColor, style.color, style.borderColor, style.getPropertyValue('--CheckBoxCheckBackgroundFill')]
  }, pseudo)
  const checkPress = async (host, paint = host, pseudo = null, iconState) => {
    const before = await visual(paint, pseudo)
    await down(host)
    await page.waitForTimeout(140)
    assert.notDeepEqual(await visual(paint, pseudo), before, 'no press feedback on ' + host)
    if (iconState) assert.equal(await host.locator('.win-animated-icon').first().getAttribute('data-animated-icon-state'), iconState)
    await send('touchCancel')
    await page.waitForTimeout(160)
    assert.deepEqual(await visual(paint, pseudo), before, 'feedback stuck on ' + host)
  }

  const second = left.nth(1)
  await second.hover()
  await page.mouse.down()
  assert.equal(await second.getAttribute('data-pressed'), '')
  await page.mouse.move(490, 390)
  assert.equal(await second.getAttribute('data-pressed'), null)
  await page.mouse.up()
  assert.equal(await selection(), 'first')
  await down(second)
  await page.waitForTimeout(600)
  assert.equal(await second.getAttribute('data-pressed'), '')
  assert.equal(await selection(), 'first')
  await send('touchEnd')
  assert.equal(await second.getAttribute('data-pressed'), null)
  await second.tap()
  await page.waitForFunction(() => window.feedback.nav.value.SelectedItem.Tag === 'second', null, { timeout: 3000 })
  assert.equal(await page.locator('.win-nav-item[data-pressed]').count(), 0)
  await left.first().focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => window.feedback.nav.value.SelectedItem.Tag === 'first', null, { timeout: 3000 })
  console.log('Mouse exit and keyboard navigation passed')

  const group = first('.win-nav-group-header')
  const chevron = group.locator('.win-nav-group-chevron')
  await chevron.tap()
  await page.waitForTimeout(400)
  assert.equal(await group.getAttribute('aria-expanded'), 'true')
  assert.equal(await selection(), 'first')
  await chevron.tap()
  await page.waitForTimeout(400)
  assert.equal(await group.getAttribute('aria-expanded'), 'false')
  const more = first('.win-nav-top-bar .win-nav-more-button')
  await more.tap()
  await page.waitForTimeout(350)
  await checkPress(first('.win-nav-more-panel .win-nav-item'))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(350)
  await checkPress(more)
  for (const items of [left, top]) {
    await checkPress(items.nth(0), items.nth(0).locator('.label'))
    await checkPress(items.nth(1))
    const disabled = items.nth(2)
    const before = await visual(disabled)
    await down(disabled)
    assert.deepEqual(await visual(disabled), before)
    assert.equal(await disabled.getAttribute('data-pressed'), null)
    await send('touchCancel')
  }
  await checkPress(first('.win-nav-hamburger'))
  await checkPress(first('.win-nav-settings-item'), undefined, null, 'Pressed')
  await checkPress(left.filter({ hasText: 'Footer' }).first())
  await checkPress(group, group, null, 'PressedOff')
  await group.focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(400)
  await checkPress(group, group, null, 'PressedOn')
  await checkPress(first('.win-nav-group-child'))
  console.log('NavigationView contact, held press, release, tap, selection, group, child, footer, overflow and disabled states passed')

  await checkPress(first('.win-list-box-item.selected'))
  await checkPress(first('.win-list-box-item:not(.selected)'))
  await checkPress(first('.win-list-item'), undefined, '::before')
  await checkPress(first('.win-grid-item'), first('.grid-item-presenter'), '::before')
  await checkPress(first('.win-tree-item'), first('.win-tree-presenter'))
  await checkPress(first('.column > .win-btn'))
  await checkPress(first('.column > .win-checkbox:not(.is-disabled)'))
  await checkPress(first('.win-radio-button'), first('.win-radio-glyph'))
  await checkPress(first('.win-switch-wrap'), first('.win-switch .track'))
  await checkPress(first('.win-expander-header'), first('.win-expander-chevron'))
  await checkPress(first('.win-combo-btn'))
  await checkPress(first('.picker-hit-target'), first('.picker-background'))
  await checkPress(first('.column .win-textbox-border'))
  for (const target of [first('.column > .win-checkbox.is-disabled'), first('#plain')]) {
    await down(target)
    assert.equal(await target.getAttribute('data-winui-touch-pressed'), null)
    await send('touchCancel')
  }
  console.log('List, grid, tree, button, input and picker visuals passed')

  const rating = first('.win-rating-control')
  const stars = rating.locator('.win-rating-background-stack')
  await down(stars, 0.7)
  assert.match(await rating.getAttribute('class'), /state-pointer-over-set/)
  assert.equal(await rating.getAttribute('aria-valuenow'), '1')
  await send('touchCancel')
  assert.doesNotMatch(await rating.getAttribute('class'), /pointer-over/)
  assert.equal(await rating.getAttribute('aria-valuenow'), '1')
  await down(stars, 0.7)
  await send('touchEnd')
  assert.equal(await rating.getAttribute('aria-valuenow'), '4')
  assert.doesNotMatch(await rating.getAttribute('class'), /pointer-over/)
  const readOnly = first('.win-rating-control.is-readonly')
  await down(readOnly.locator('.win-rating-background-stack'))
  assert.doesNotMatch(await readOnly.getAttribute('class'), /pointer-over/)
  await send('touchCancel')
  await first('.win-auto-suggest-box input').fill('O')
  const option = first('.win-asb-item')
  await option.waitFor({ timeout: 4000 })
  await page.waitForTimeout(250)
  await checkPress(option)
  await down(option)
  point.y += 30
  await send('touchMove')
  assert.equal(await option.getAttribute('data-winui-touch-pressed'), null)
  await send('touchCancel')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('[data-winui-touch-pressed]').count(), 0)
  console.log('Rating preview, cancel, commit, read-only, suggestion list and drag cancellation passed')

  await first('.win-number-box input').focus()
  await first('.win-number-popup-button').waitFor({ timeout: 4000 })
  await checkPress(first('.win-number-popup-button'))
  console.log('Compact NumberBox spin button passed')

  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}
