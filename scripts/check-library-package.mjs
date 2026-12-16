import { access, readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const root = fileURLToPath(new URL('../dist-lib/', import.meta.url))
const allowedFont = /^assets\/WinUIOnWeb-FluentIcons(?:-[\w-]+)?\.woff2$/i
const expectedFont = await readFile(new URL('../src/assets/Fonts/WinUIOnWeb-FluentIcons.woff2', import.meta.url))
let hasFluentFont = false
const forbiddenComponent = /(?:^|[/\\])(?:ControlExample(?:Base|Properties)?|HorizontalScrollContainer|PageHeader|SampleCodePresenter|ThemeWrapper|TypographyRow)(?:\.vue)?(?:\.|[/\\]|$)/i

for (const required of ['index', 'api', 'runtime', 'system', 'windowing'].flatMap(entry => [entry + '.js', 'types/' + entry + '.d.ts']).concat('style.css')) {
  await access(path.join(root, required))
}

async function filesIn(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const children = await Promise.all(entries.map(entry => {
    const fullPath = path.join(directory, entry.name)
    return entry.isDirectory() ? filesIn(fullPath) : [fullPath]
  }))
  return children.flat()
}

for (const file of await filesIn(root)) {
  const relative = path.relative(root, file).replaceAll('\\', '/')
  if ((/\.(?:ttf|otf|woff2?)$/i.test(relative) && !allowedFont.test(relative)) || forbiddenComponent.test(relative)) {
    throw new Error(`Non-library file found in npm build: ${relative}`)
  }
  if (allowedFont.test(relative)) {
    if (!(await readFile(file)).equals(expectedFont)) throw new Error('External font is not the licensed Fluent subset')
    hasFluentFont = true
  }
  if (relative.endsWith('.map')) {
    const map = JSON.parse(await readFile(file, 'utf8'))
    for (const source of map.sources ?? []) {
      if (/(?:^|[/\\])gallery[/\\]/i.test(source) || forbiddenComponent.test(source)) {
        throw new Error(`Gallery source found in npm build: ${source}`)
      }
    }
  }
  if (relative.endsWith('.css')) {
    const css = await readFile(file, 'utf8')
    if (/SegoeIcons\.ttf|local\([^)]+Segoe (?:Fluent Icons|MDL2 Assets)/i.test(css)) {
      throw new Error(`Windows font URL found in npm build: ${relative}`)
    }
    const inlineFonts = [...css.matchAll(/data:font\/([\w-]+);base64,([\w+/=]+)/gi)]
    for (const [, format, data] of inlineFonts) {
      if (format !== 'woff2' || Buffer.from(data, 'base64').subarray(0, 4).toString() !== 'wOF2' || !css.includes('WinUIOnWeb Fluent Icons')) {
        throw new Error(`Unexpected inline font found in npm build: ${relative}`)
      }
      if (!Buffer.from(data, 'base64').equals(expectedFont)) throw new Error('Inline font is not the licensed Fluent subset')
      hasFluentFont = true
    }
  }
  if (relative.endsWith('.d.ts')) {
    const declaration = await readFile(file, 'utf8')
    if (/^import[ \t]+['"][^'"\r\n]+\.css['"];?/m.test(declaration)) {
      throw new Error(`Unpublished CSS import found in declaration: ${relative}`)
    }
  }
  if (relative.endsWith('.js') && !relative.endsWith('.worker.js')) {
    const source = await readFile(file, 'utf8')
    if (/\/assets\/mediaDecode\.worker/i.test(source)) {
      throw new Error(`Root-relative Worker URL found in npm build: ${relative}`)
    }
  }
}

if (!hasFluentFont) throw new Error('Missing bundled Fluent System Icons')

console.log('Library artifact has its entry points and contains no Gallery components, Windows font files, unresolved CSS declarations, or root-relative media Worker URL.')

const collection = new URL('../src/assets/FluentSystem/', import.meta.url)
const manifest = JSON.parse(await readFile(new URL('provenance.json', collection), 'utf8'))
const packageInfo = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
const expectedAssets = {
  './fluent-system.css': 'fluent-system.css',
  './fluent-system-catalog': 'catalog.json',
  './fluent-system-vectors': 'vectors.json',
}
if (!packageInfo.files.includes('src/assets/FluentSystem')) throw new Error('Full Fluent catalog is not packaged')
for (const [key, file] of Object.entries(expectedAssets)) {
  if (packageInfo.exports[key] !== './src/assets/FluentSystem/' + file) throw new Error('Missing Fluent export: ' + key)
  await access(new URL(file, collection))
}
for (const [file, expected] of Object.entries(manifest.hashes)) {
  if (!/^FluentSystemIcons-(?:Regular|Filled|Light|Resizable)\.woff2$/.test(file)) throw new Error('Unexpected Fluent font file')
  const bytes = await readFile(new URL(file, collection))
  if (createHash('sha256').update(bytes).digest('hex') !== expected) throw new Error('Fluent font bytes differ from pinned upstream: ' + file)
}
const catalog = JSON.parse(await readFile(new URL('catalog.json', collection), 'utf8'))
const vectors = JSON.parse(await readFile(new URL('vectors.json', collection), 'utf8'))
if (Object.keys(catalog).length !== manifest.names || Object.keys(vectors).length !== manifest.vectorVariants) throw new Error('Incomplete Fluent catalog')
console.log('Full Fluent catalogue matches its pinned manifest; the four local font assets retain their upstream bytes.')
