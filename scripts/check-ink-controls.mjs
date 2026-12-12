import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { parse } from 'vue/compiler-sfc'

export async function assertComponentTemplate(url, primitives = []) {
  const file = await readFile(url, 'utf8')
  const { descriptor, errors } = parse(file, { filename: url.pathname })
  assert.deepEqual(errors, [], url.pathname)
  assert(descriptor.template?.ast, 'Missing template in ' + url.pathname)
  const allowed = new Set(['template', 'slot', ...primitives])
  function visit(node) {
    if (node.type === 1) {
      assert(/^[A-Z]/.test(node.tag) || allowed.has(node.tag),
        url.pathname + ':' + node.loc.start.line + ' uses <' + node.tag + '> instead of a library component')
      assert(!node.props.some(prop =>
        (prop.type === 6 && (prop.name === 'is' || prop.name === 'v-html')) ||
        (prop.type === 7 && (prop.name === 'html' || prop.name === 'bind' && prop.arg?.content === 'is'))
      ), 'Ink templates cannot substitute raw HTML')
    }
    if (Array.isArray(node.children)) node.children.forEach(visit)
  }
  visit(descriptor.template.ast)
}
await assertComponentTemplate(new URL('../src/components/InkToolbar.vue', import.meta.url))
await assertComponentTemplate(new URL('../src/components/InkToolbarToolButton.vue', import.meta.url))
// InkCanvas draws with SVG primitives. They are not authored form/UI controls.
await assertComponentTemplate(new URL('../src/components/InkCanvas.vue', import.meta.url), ['svg', 'path'])
console.log('Ink library UI uses library controls; only ink drawing geometry uses SVG.')