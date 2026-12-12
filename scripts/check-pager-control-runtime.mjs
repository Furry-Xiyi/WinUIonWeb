import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'
const source = await readFile(new URL('../src/components/pagerControlRuntime.ts', import.meta.url), 'utf8')
const { outputText } = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } })
const { getPagerControlPanelItems: entries, PagerControlSelectedIndexChangedEventArgs } = await import('data:text/javascript,' + encodeURIComponent(outputText))
assert.deepEqual(entries(0, 0), [])
assert.deepEqual(entries(7, 2), [1, 2, 3, 4, 5, 6, 7])
assert.deepEqual(entries(20, 0), [1, 2, 3, 4, 5, '…', 20])
assert.deepEqual(entries(20, 4), [1, '…', 4, 5, 6, '…', 20])
assert.deepEqual(entries(20, 19), [1, '…', 16, 17, 18, 19, 20])
assert.deepEqual(entries(20, 19, false), [16, 17, 18, 19, 20])
assert.deepEqual(entries(20, 7, false), [7, 8, 9])
assert.deepEqual(entries(-1, 0), [1, 2, 3, 4, 5])
assert.deepEqual(entries(-1, 99), [1, '…', 99, 100, 101])
assert.deepEqual(new PagerControlSelectedIndexChangedEventArgs(4, 10).NewPageIndex, 10)
console.log('PagerControl panel patterns: finite, unbounded and without edges passed')
