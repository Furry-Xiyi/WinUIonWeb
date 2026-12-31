import { existsSync, readFileSync } from 'node:fs'
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const typesRoot = fileURLToPath(new URL('../dist-lib/types/', import.meta.url))
const entry = path.join(typesRoot, 'index.d.ts')
const original = await readFile(entry, 'utf8')

// vue-tsc cannot emit declarations for a few JavaScript SFCs, and some
// generated Vue internals are not portable across consumer TS configurations.
// Preserve the detailed declarations that work and use Vue's Component type
// for the remaining named exports.
const sourceRoot = new URL('../src/', import.meta.url)
const genericTypes = new Set(['MenuBar', 'MenuBarItem', 'ThemeShadow'])
let replacements = 0
const declaration = original.replace(
  /^export \{ ((?:default as \w+(?:, )?)+) \} from '(\.\/components\/[^']+\.vue)';$/gm,
  (line, exports, modulePath) => {
    const emitted = path.join(typesRoot, `${modulePath}.d.ts`)
    const names = [...exports.matchAll(/default as (\w+)/g)].map(([, name]) => name)
    if (existsSync(emitted) && names.every(name => !genericTypes.has(name))) return line
    replacements++
    // Preserve explicit XAML property elements on JS controls whose Vue type was not emitted.
    const source = readFileSync(new URL(modulePath, sourceRoot), 'utf8')
    const object = source.match(/export default\s*\{([^}\r\n]*)\}/)?.[1] ??
      source.match(/export default \{([\s\S]*?)^\}/m)?.[1] ??
      source.match(/export default Object\.assign\([^,]+, \{([^}]*)\}/)?.[1] ?? ''
    const fields = [...new Set([...object.matchAll(/(?:^|,)\s*([A-Z][\w]*)\s*:/gm)].map(([, key]) => key))]
    const properties = fields.length ? ' & { ' + fields.map(key => key + ": import('vue').Component").join('; ') + ' }' : ''
    return names.map(name => 'export declare const ' + name + ": import('vue').Component" + properties + ';').join('\n')
  }
)
if (replacements === 0) throw new Error('No library component declarations were finalized')
await writeFile(entry, declaration, 'utf8')
// vue-tsc resolves hand-written declarations but does not emit them.
await mkdir(path.join(typesRoot, 'utils'), { recursive: true })
await copyFile(new URL('utils/navigationTransitionInfo.d.ts', sourceRoot), path.join(typesRoot, 'utils/navigationTransitionInfo.d.ts'))

// CSS is shipped as the separate style.css export. Declaration-only output
// does not include the source CSS paths, so strict consumers must not resolve
// these side-effect imports from .d.ts files.
async function* declarationFiles(directory) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, item.name)
    if (item.isDirectory()) yield* declarationFiles(file)
    else if (item.name.endsWith('.d.ts')) yield file
  }
}

let cssImportsRemoved = 0
let globalComponentRefsNormalized = 0
for await (const file of declarationFiles(typesRoot)) {
  const content = await readFile(file, 'utf8')
  const cleaned = content.replace(/^import[ \t]+['"][^'"\r\n]+\.css['"];?\r?\n?/gm, () => {
    cssImportsRemoved++
    return ''
  })
  // Vue's inferred globals interface has no string index signature in a strict consumer.
  const normalized = cleaned.replace(/import\("vue"\)\.(GlobalComponents|GlobalDirectives)\b/g, (match, kind) => {
    globalComponentRefsNormalized++
    return '(' + match + ' & Record<string, import("vue").' + (kind === 'GlobalComponents' ? 'Component' : 'Directive') + '>)'
  })
  if (normalized !== content) await writeFile(file, normalized, 'utf8')
}
if (cssImportsRemoved === 0) throw new Error('No CSS-only declaration imports were removed')
console.log(`Finalized ${replacements} component declarations and removed ${cssImportsRemoved} CSS imports for npm consumers; normalized ${globalComponentRefsNormalized} generated global-component references.`)
