// Reports references/defaults, not pixel parity.
// Usage: node scripts/audit-control-appearance.mjs <official WinUI source or extracted resource tree>
import { readdir, readFile, stat } from 'node:fs/promises';
import { basename, resolve, join, relative } from 'node:path';
const root = process.argv[2];
if (!root || !(await stat(root).catch(() => null))?.isDirectory()) {
  console.error('Pass the directory containing the pinned microsoft-ui-xaml dictionaries.');
  process.exit(2);
}

async function files(dir, pattern) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.flatMap(entry => {
    const p = join(dir, entry.name);
    if (entry.isDirectory() && !entry.name.startsWith('.')) return [files(p, pattern)];
    return entry.isFile() && pattern.test(entry.name) ? [p] : [];
  }))).flat();
}

const project = process.cwd();
const components = await files(join(project, 'src', 'components'), /\.vue$/);
const native = await files(resolve(root), /_themeresources\.xaml$/i);
if (!native.length) {
  console.error('No _themeresources.xaml files found in the supplied directory.');
  process.exit(2);
}
const css = await readFile(join(project, 'src', 'styles', 'winuiThemeBrushes.css'), 'utf8');
const cssKeys = new Set([...css.matchAll(/--([\w-]+)\s*:/g)].map(m => m[1]));
const mapping = {
  ExpanderBase: 'Expander', Flyout: 'FlyoutPresenter', Rating: 'RatingControl',
  ToggleSplitButton: 'SplitButton', TabViewItem: 'TabView', TreeViewItem: 'TreeView',
  BreadcrumbBarItem: 'BreadcrumbBar', SelectorBarItem: 'SelectorBar'
};
const lookup = new Map(native.map(file => [basename(file).replace(/_themeresources\.xaml$/i, ''), file]));
const looksLikePaint = key => /(?:Fill|Background|Foreground|BorderBrush|Stroke|Color|Brush)/.test(key)
  && !/(?:Thickness|Opacity|Size|Radius|Margin|Offset|Transition|Sizing|FocusedDuration)$/.test(key);
const attrs = tag => Object.fromEntries([...tag.matchAll(/([\w.:-]+)\s*=\s*"([^"]*)"/g)].map(m => m.slice(1)));
const refs = source => new Set([
  ...[...source.matchAll(/\{(?:Theme|Static)Resource\s+([\w-]+)\}/g)].map(m => m[1]),
  ...[...source.matchAll(/var\(--([\w-]+)/g)].map(m => m[1])
]);
const rows = [];
for (const file of components.sort()) {
  const name = basename(file, '.vue');
  const nativeFile = lookup.get(mapping[name] ?? name);
  if (!nativeFile) {
    rows.push({ control: name, source: null, status: 'not in supplied dictionaries' });
    continue;
  }
  const text = await readFile(nativeFile, 'utf8');
  const own = await readFile(file, 'utf8');
  const officialPaint = [...new Set([...text.matchAll(/x:Key\s*=\s*"([\w-]+)"/g)]
    .map(m => m[1]).filter(k => looksLikePaint(k) && cssKeys.has(k)))];
  const implementedKeys = refs(own);
  // Match state/resource references even when independently themed Vue code
  // shares a parent native dictionary, but don't call unused variants bugs.
  const directPaint = officialPaint.filter(key => implementedKeys.has(key));
  const defaultLayout = [];
  for (const match of text.matchAll(/<Style\b([^>]*?)(?:\/>|>([\s\S]*?)<\/Style>)/g)) {
    const a = attrs(match[1]);
    if (!a.TargetType || a.TargetType.split(':').at(-1) !== name || (a['x:Key'] && a['x:Key'] !== 'Default' + name + 'Style')) continue;
    for (const item of (match[2] ?? '').matchAll(/<Setter\b[^>]*\/>/g)) {
      const s = attrs(item[0]);
      if (/^(?:Min|Max)?(?:Width|Height)$|^(?:Padding|Margin|BorderThickness|CornerRadius|HorizontalContentAlignment|VerticalContentAlignment)$/.test(s.Property ?? '') && s.Value) {
        defaultLayout.push([s.Property, s.Value]);
      }
    }
  }
  const nativeStates = [...new Set([...text.matchAll(/<VisualState\s[^>]*x:Name="([^"]+)"/g)].map(m => m[1].trim()).filter(Boolean))];
  rows.push({
    control: name,
    source: relative(resolve(root), nativeFile).replaceAll('\\', '/'),
    status: 'reference indexed',
    defaultLayout,
    nativeStates,
    directPaint: directPaint.sort(),
    nativePaintKeys: officialPaint.length
  });
}
console.log(JSON.stringify({
  disclaimer: 'Unmatched/indirect/shared keys are not visual defects. Use the fields to guide control-by-control browser checks.',
  summary: { components: rows.length, matchedDictionary: rows.filter(r => r.source).length, withDirectNativePaint: rows.filter(r => r.directPaint?.length).length },
  controls: rows
}, null, 2));

