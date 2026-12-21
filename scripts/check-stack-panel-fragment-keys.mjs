import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createRenderer, Fragment, h, nextTick, ref } from 'vue'

const NoopObserver = class { observe() {} disconnect() {} }
globalThis.MutationObserver ??= NoopObserver
globalThis.ResizeObserver ??= NoopObserver

const makeNode = (kind, extra = {}) => ({
  kind,
  text: '',
  parent: null,
  children: [],
  style: {},
  attrs: {},
  classList: { contains: () => false },
  setAttribute(name, value) { this.attrs[name] = String(value) },
  getAttribute(name) { return this.attrs[name] },
  removeAttribute(name) { delete this.attrs[name] },
  getAttributeNames() { return Object.keys(this.attrs) },
  ...extra,
})

const renderer = createRenderer({
  createElement: (tag) => makeNode('el', { tag }),
  createText: (text) => makeNode('text', { text }),
  createComment: (text) => makeNode('comment', { text }),
  setText: (node, text) => { node.text = text },
  setElementText: (node, text) => { node.children = [makeNode('text', { text, parent: node })] },
  parentNode: (node) => node.parent,
  nextSibling: (node) => {
    if (!node.parent) return null
    const i = node.parent.children.indexOf(node)
    return i >= 0 ? (node.parent.children[i + 1] ?? null) : null
  },
  insert: (el, parent, anchor = null) => {
    if (el.parent) {
      const oldIndex = el.parent.children.indexOf(el)
      if (oldIndex >= 0) el.parent.children.splice(oldIndex, 1)
    }
    el.parent = parent
    const anchorIndex = anchor ? parent.children.indexOf(anchor) : -1
    if (anchorIndex >= 0) parent.children.splice(anchorIndex, 0, el)
    else parent.children.push(el)
  },
  remove: (el) => {
    if (!el.parent) return
    const i = el.parent.children.indexOf(el)
    if (i >= 0) el.parent.children.splice(i, 1)
    el.parent = null
  },
  patchProp: (el, key, _prev, next) => {
    if (key === 'style') el.style = typeof next === 'object' && next ? { ...next } : {}
    else if (next == null || next === false) delete el.attrs[key]
    else el.attrs[key] = String(next)
  },
})

const textOf = (node) => node.kind === 'text' ? node.text : node.children.map(textOf).join('')
const elementsOf = (node) => node.children.filter((c) => c.kind === 'el')

const bundle = await build({
  configFile: false,
  logLevel: 'silent',
  plugins: [vue()],
  build: {
    write: false,
    lib: { entry: 'src/components/StackPanel.vue', formats: ['es'], fileName: () => 'stack-panel.mjs' },
    rolldownOptions: { external: ['vue'] },
    rollupOptions: { external: ['vue'] },
  },
})
const outputs = Array.isArray(bundle) ? bundle.flatMap((b) => b.output) : bundle.output
const chunk = outputs.find((item) => item.type === 'chunk')
assert.ok(chunk, 'failed to build StackPanel.vue test bundle')
const tempDir = mkdtempSync(join(process.cwd(), '.stack-panel-check-'))
const tempFile = join(tempDir, 'stack-panel.mjs')
let StackPanel
try {
  writeFileSync(tempFile, chunk.code)
  ;({ default: StackPanel } = await import(pathToFileURL(tempFile).href))
} finally {
  rmSync(tempDir, { recursive: true, force: true })
}

const warnings = []
const panel = ref([1, 2, 3, 4, 5, '…', 12])
const listA = ref([1, 2, 3])
const listB = ref([1, 2, 3])
const root = makeNode('root')

const app = renderer.createApp({
  render() {
    return h('div', [
      h(StackPanel, { Orientation: 'Horizontal', Spacing: '5' }, {
        // Mirrors compiled <template v-for :key=...><Button v-if /><FontIcon v-else /></template>
        // where v-if/v-else emit colliding inner keys (0 / 1) inside keyed Fragments.
        default: () => [
          h(Fragment, null, panel.value.map((page, position) =>
            h(Fragment, { key: typeof page === 'number' ? page : `gap${position}` }, [
              typeof page === 'number'
                ? h('button', { key: 0 }, String(page))
                : h('span', { key: 1 }, '…'),
            ]),
          )),
        ],
      }),
      h(StackPanel, { Orientation: 'Horizontal' }, {
        default: () => [
          h(Fragment, null, listA.value.map((n) => h('button', { key: n }, `A${n}`))),
          h(Fragment, null, listB.value.map((n) => h('button', { key: n }, `B${n}`))),
        ],
      }),
    ])
  },
})
app.config.warnHandler = (msg) => { warnings.push(msg) }
app.mount(root)
await nextTick()

const [pagerHost, overlapHost] = elementsOf(elementsOf(root)[0])
const readPager = () => elementsOf(pagerHost).map(textOf)
const btn1 = elementsOf(pagerHost)[0]
const btn12 = elementsOf(pagerHost).at(-1)

assert.deepEqual(readPager(), ['1', '2', '3', '4', '5', '…', '12'])

const transitions = [
  [1, '…', 8, 9, 10, 11, 12],
  [1, 2, 3, 4, 5, '…', 12],
  [1, '…', 4, 5, 6, '…', 12],
  [1, '…', 8, 9, 10, 11, 12],
  [1, 2, 3, 4, 5, '…', 12],
]
for (const next of transitions) {
  panel.value = next
  await nextTick()
  assert.deepEqual(readPager(), next.map(String))
}
assert.strictEqual(elementsOf(pagerHost)[0], btn1, 'page 1 element should be reused by Fragment key')
assert.strictEqual(elementsOf(pagerHost).at(-1), btn12, 'page 12 element should be reused by Fragment key')

listA.value = [3, 1, 2]
listB.value = [2, 4, 1]
await nextTick()
assert.deepEqual(elementsOf(overlapHost).map(textOf), ['A3', 'A1', 'A2', 'B2', 'B4', 'B1'])
assert.deepEqual(warnings, [], `unexpected Vue warnings: ${warnings.join('; ')}`)

app.unmount()
console.log('StackPanel keyed Fragment preservation and sibling v-for isolation passed')
