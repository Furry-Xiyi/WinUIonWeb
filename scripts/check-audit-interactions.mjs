// Behaviour checks for the independent audit fixtures. Verify effects as well as getters.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const server = await createServer({
  configFile: false, plugins: [vue({ features: { prodDevtools: true } })],
  server: { host: '127.0.0.1', port: 0, watch: null },
  optimizeDeps: { entries: ['scripts/audit-*.html'], include: ['vue'] },
})
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: 'msedge' })
  const page = await browser.newPage({ viewport: { width: 1280, height: 1400 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const open = async (name, target) => {
    await page.goto(server.resolvedUrls.local[0] + 'scripts/audit-' + name + '.html', { timeout: 90000 })
    await page.locator(target).waitFor()
  }
  await open('ind', '#s1')
  await page.evaluate(() => { window.pr.label.value = 'B' })
  await page.waitForFunction(() => document.querySelector('#one').textContent === 'B')
  for (const id of ['default','once']) assert.equal(await page.locator('#'+id).innerText(), 'A')
  assert.equal(await page.locator('#s1').innerText(), 'fallback')
  assert.equal(await page.locator('#s2').innerText(), 'last')
  await page.evaluate(() => { window.pr.names.s1.TargetType = 'x:Int32' })
  await page.waitForFunction(() => document.querySelector('#s1').innerText === 'match')
  console.log('Binding defaults, untyped vs typed cases and default precedence passed')

  await open('direct', '#plain')
  await page.evaluate(() => {
    const { plain, group } = window.audit.names
    plain.Header = 'New title'
    plain.IsEnabled = false
    group.Content = 'New group content'
  })
  const header = page.locator('#plain .win-expander-header')
  assert.equal(await header.getAttribute('aria-disabled'), 'true')
  assert.match(await header.innerText(), /New title/)
  await header.click({ force: true })
  assert.equal(await header.getAttribute('aria-expanded'), 'false')
  assert.match(await page.locator('#group').innerText(), /New group content/)
  assert.match(await page.locator('#tpl').innerText(), /Formatted Header/)
  console.log('Expander writable header, disabled interaction, header template and items passed')

  await open('second', '#target')
  const directions = await page.locator('.win-animated-icon-visual').evaluateAll(
    icons => icons.map(icon => Math.sign(icon.getScreenCTM().a)))
  assert.deepEqual(directions, [1, 1, -1])
  await page.waitForFunction(() => document.querySelector('#rep [data-index="1"]')?.offsetLeft === 80)
  assert.equal(await page.evaluate(() => window.test.names.rep.Layout === window.test.names.layout), true)
  await page.evaluate(() => { window.test.names.layout.HorizontalSpacing = 16 })
  await page.waitForFunction(() => document.querySelector('#rep [data-index="1"]').offsetLeft === 86)
  await page.evaluate(() => { window.test.spacing.value = 20 })
  await page.waitForFunction(() => document.querySelector('#rep [data-index="1"]').offsetLeft === 90)
  const eraser = page.locator('.ink-tool-button').last()
  await eraser.click()
  await eraser.click()
  await page.getByRole('button',{ name:'Erase all ink' }).click()
  const events = await page.evaluate(() => window.test.events)
  assert.deepEqual(events.filter(e => e === 'clear' || e[0] === 'erased').map(e => e === 'clear' ? e : e[0]), ['clear','erased'])
  assert.deepEqual(events.find(e => e[0] === 'tool')?.slice(1,3), ['Object','Object'])
  console.log('RTL geometry, x:Name WrapLayout writes, binding refresh and ink events passed')

  const table = page.locator('#table')
  await page.evaluate(() => { const t = window.test.names.tab; t.Select(1); t.IsReadOnly = false })
  assert.deepEqual(await page.evaluate(() => {
    const t = window.test.names.tab
    return [t.SelectedIndex, t.SelectedItem.Name, t.IsSelected(1), t.IsSelected(-1)]
  }), [1,'A',true,false])
  const cell = table.locator('.data-row').nth(1).getByRole('gridcell').first()
  for (const commit of [false,true]) {
    await cell.dblclick()
    await cell.locator('input').fill('Edited')
    assert.equal(await page.evaluate(save => {
      const t = window.test.names.tab
      return save ? t.CommitEdit() : t.CancelEdit()
    }, commit), true)
    await page.waitForFunction(() => !window.test.names.tab.IsEditing)
    assert.equal((await cell.innerText()).trim(), commit ? 'Edited' : 'A')
  }
  await page.evaluate(() => window.test.names.tab.Deselect(1))
  assert.equal(await page.evaluate(() => window.test.names.tab.SelectedIndex), -1)
  await page.evaluate(() => { const t = window.test.names.tab; t.Select(0); t.DeselectAll(); t.HeadersVisibility='None' })
  assert.equal(await page.evaluate(() => window.test.names.tab.SelectedIndex), -1)
  assert.equal(await table.getByRole('columnheader').count(), 0)
  assert.deepEqual(errors, [])
  console.log('TableView selection, cancel, commit, deselection and header visibility passed')
} finally {
  await browser?.close()
  await server.close()
}
