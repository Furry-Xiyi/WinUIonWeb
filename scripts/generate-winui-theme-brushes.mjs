/**
 * Export official non-material WinUI theme brushes to CSS. 
 * Source: microsoft/microsoft-ui-xaml (MIT), revision below.
 * Usage: node scripts/generate-winui-theme-brushes.mjs <WinUI source root>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { baseParse, NodeTypes } from '@vue/compiler-dom';

const revision = '0f90b61a0d0fb40f2ec60c4a4d12abe3f7c0fd01';
const root = process.argv[2];
if (!root) throw Error('Usage: node scripts/generate-winui-theme-brushes.mjs <WinUI source root>');
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const canonical = 'dxaml/xcp/dxaml/themes/generic.xaml';
const controls = fs.readdirSync(path.join(root, 'controls/dev'), { recursive: true })
  .map(file => 'controls/dev/' + file.replaceAll('\\', '/'))
  .filter(file => /_themeresources(?:_any)?\.xaml$/i.test(file) && !/\/(?:TestUI|Materials)\//i.test(file)).sort();
const files = [canonical, ...controls];
const title = n => n.tag?.split(':').pop();
const children = n => n.children.filter(x => x.type === NodeTypes.ELEMENT);
const attr = (n, name) => n.props.find(x => x.type === NodeTypes.ATTRIBUTE && x.name === name)?.value?.content;
const text = n => n.children.filter(x => x.type === NodeTypes.TEXT).map(x => x.content).join('').trim();
const keyOf = n => attr(n, 'x:Key');
const valueOf = value => value?.match(/^\{(?:StaticResource|ThemeResource)\s+([^}]+)\}$/)?.[1];
const isMaterialType = type => /Acrylic|Mica|Reveal|CompositionBrush|Backdrop|LiquidGlass/i.test(type);
const unmergedMaterial = key => /^(?:Acrylic|Reveal|Mica|DesktopAcrylic|SystemControlAcrylic|SystemControlReveal)/i.test(key ?? '');
const themeNames = ['Light', 'Default', 'HighContrast'];
const maps = Object.fromEntries(['shared', ...themeNames].map(theme => [theme, new Map()]));
const excluded = new Set();
const unresolved = new Set();
const recognizedType = type => ['SolidColorBrush', 'LinearGradientBrush', 'RadialGradientBrush', 'StaticResource', 'ThemeResource', 'Color'].includes(type);
const types = new Set();
function collect(dict, theme, file) {
  for (const node of children(dict)) {
    const type = title(node);
    const key = keyOf(node);
    if (type === 'ResourceDictionary.ThemeDictionaries') {
      for (const child of children(node)) {
        const target = keyOf(child) === 'Dark' ? 'Default' : keyOf(child);
        if (themeNames.includes(target)) collect(child, target, file);
      }
    } else if (type === 'ResourceDictionary.MergedDictionaries') {
      for (const child of children(node)) if (children(child).length) collect(child, theme, file);
    } else if (key && (/Brush$/.test(type) || recognizedType(type))) {
      if (isMaterialType(type)) { excluded.add(key); continue; }
      types.add(type);
      maps[theme].set(key, { type, node, file });
    }
  }
}
for (const file of files) {
  const ast = baseParse(fs.readFileSync(path.join(root, file), 'utf8'));
  for (const dict of children(ast).filter(n=>title(n)==='ResourceDictionary')) collect(dict, 'shared', file);
}

const platformColors = {
  SystemColorActiveCaptionColor: 'ActiveText',
  SystemColorBackgroundColor: 'Canvas',
  SystemColorButtonFaceColor: 'ButtonFace',
  SystemColorButtonTextColor: 'ButtonText',
  SystemColorCaptionTextColor: 'CanvasText',
  SystemColorDisabledColor: 'GrayText',
  SystemColorGrayTextColor: 'GrayText',
  SystemColorHighlightColor: 'Highlight',
  SystemColorHighlightTextColor: 'HighlightText',
  SystemColorHotlightColor: 'LinkText',
  SystemColorInactiveCaptionColor: 'GrayText',
  SystemColorInactiveCaptionTextColor: 'GrayText',
  SystemColorWindowColor: 'Canvas',
  SystemColorWindowTextColor: 'CanvasText',
};
const platforms = new Set(Object.keys(platformColors));
const baseAccents = {
  SystemAccentColor: '#0078d4', SystemAccentColorLight1: '#429ce3', SystemAccentColorLight2: '#76b9ed', SystemAccentColorLight3: '#a6d8ff',
  SystemAccentColorDark1: '#005ba1', SystemAccentColorDark2: '#004578', SystemAccentColorDark3: '#003966',
};
const xamlColor = value => {
  const alphaHex = value.match(/^#([\da-f]{2})([\da-f]{6})$/i);
  if (alphaHex) return '#' + alphaHex[2] + alphaHex[1];
  const alphaShort = value.match(/^#([\da-f])([\da-f]{3})$/i);
  if (alphaShort) return '#' + alphaShort[2] + alphaShort[1];
  if (value.startsWith('sc#')) {
    const [a, r, g, b] = value.slice(3).split(',').map(Number);
    const srgb = n => Math.round(Math.max(0, Math.min(1, n <= 0.0031308 ? 12.92*n : 1.055*n**(1/2.4)-.055))*255);
    return 'rgb(' + [srgb(r), srgb(g), srgb(b)].join(' ') + ' / ' + a + ')';
  }
  return value;
};
const percent = n => Number((n * 100).toFixed(6)) + '%';
function emitter(theme) {
  const table = new Map([...maps.shared, ...(theme === 'HighContrast' ? maps.Default : []), ...maps[theme]]);
  const definitions = new Map();
  const memo = new Map();
  const resolving = new Set();
  function lookup(key) {
    if (memo.has(key)) return memo.get(key);
    if (resolving.has(key)) return null;
    if (platforms.has(key)) return { kind: 'color', value: 'var(--' + key + ', ' + platformColors[key] + ')' };
    if (Object.hasOwn(baseAccents, key)) return { kind: 'color', value: 'var(--' + key + ', ' + baseAccents[key] + ')' };
    const resource = table.get(key);
    if (!resource || isMaterialType(resource.type)) return null;
    resolving.add(key);
    const result = resolve(resource, key);
    resolving.delete(key);
    memo.set(key, result);
    return result;
  }
  function color(value) {
    if (!value) return null;
    const ref = valueOf(value);
    if (!ref) return value.startsWith('{') ? null : xamlColor(value);
    const entry = lookup(ref);
    return entry?.kind === 'color' ? (table.has(ref) && !platforms.has(ref) && !Object.hasOwn(baseAccents, ref) ? 'var(--' + ref + ', ' + entry.value + ')' : entry.value) : null;
  }
  function gradient(node, kind) {
    const stops = children(node).find(x => title(x).endsWith('.GradientStops'));
    const list = (stops ? children(stops) : children(node).filter(x => title(x) === 'GradientStop'))
      .sort((a,b)=>Number(attr(a,'Offset'))-Number(attr(b,'Offset')));
    if (!list.length) return null;
    const coords = (value, fallback) => (value || fallback).split(',').map(Number);
    const absolute = attr(node, 'MappingMode') === 'Absolute';
    let stopsCss;
    if (kind === 'LinearGradientBrush') {
      const [x, y] = coords(attr(node, 'StartPoint'), '0,0');
      const [endX, endY] = coords(attr(node, 'EndPoint'), '1,1');
      const relativeFlips = children(node).filter(x=>title(x).endsWith('.RelativeTransform')).flatMap(children);
      const dx = (endX - x) * (relativeFlips.some(x => Number(attr(x,'ScaleX')) === -1) ? -1 : 1);
      const dy = (endY - y) * (relativeFlips.some(x => Number(attr(x,'ScaleY')) === -1) ? -1 : 1);
      if (!Number.isFinite(dx+dy)) return null;
      const angle = Number((((Math.atan2(dx, -dy)*180/Math.PI)+360)%360).toFixed(6));
      const length = Math.hypot(dx, dy);
      stopsCss = list.map(stop => [color(attr(stop, 'Color')), absolute ? (Number(attr(stop, 'Offset')) * length) + 'px' : percent(Number(attr(stop, 'Offset')))]);
      if (stopsCss.some(([stop]) => !stop)) return null;
      return 'linear-gradient(' + angle + 'deg, ' + stopsCss.map(x=>x.join(' ')).join(', ') + ')';
    }
    const [cx,cy] = coords(attr(node, 'Center'), '0.5,0.5');
    const unit = value => absolute ? value + 'px' : percent(value);
    const rx = unit(Number(attr(node, 'RadiusX') ?? 0.5));
    const ry = unit(Number(attr(node, 'RadiusY') ?? 0.5));
    stopsCss = list.map(stop => [color(attr(stop, 'Color')), percent(Number(attr(stop, 'Offset')))]);
    if (stopsCss.some(([stop]) => !stop)) return null;
    return 'radial-gradient(ellipse ' + rx + ' ' + ry + ' at ' + unit(cx) + ' ' + unit(cy) + ', ' + stopsCss.map(x=>x.join(' ')).join(', ') + ')';
  }
  function resolve({type,node},key) {
    if (type === 'Color') {
      const value = color(text(node));
      return value && {kind:'color',value};
    }
    if (type === 'SolidColorBrush') {
      const expression = attr(node, 'Color') ?? 'Transparent';
      let value = color(expression);
      // generic.xaml has one high-contrast brush whose Color refers to a solid brush.
      // Resolve the alias as that paint rather than treating it as a native color token.
      const ref = valueOf(expression);
      if (!value && ref && lookup(ref)?.kind === 'brush') value = 'var(--' + ref + ')';
      if (!value) return null;
      const opacity = Number(attr(node,'Opacity') ?? 1);
      if (opacity !== 1) value='color-mix(in srgb, ' + value + ' ' + percent(opacity) + ', transparent)';
      return {kind:'brush',value};
    }
    if (type === 'LinearGradientBrush' || type === 'RadialGradientBrush') {
      const value = gradient(node,type);
      return value && {kind:'brush',value};
    }
    if (type === 'StaticResource' || type === 'ThemeResource') {
      const target = attr(node, 'ResourceKey');
      if (excluded.has(target) || (!table.has(target) && unmergedMaterial(target))) { excluded.add(key); return null; }
      const entry = lookup(target);
      if (excluded.has(target)) {excluded.add(key); return null;}
      return entry && {kind: entry.kind, value:'var(--' + target + ')' };
    }
    return null;
  }
  const counts = {brushes:0, colors:0, solids:0, aliases:0, gradients:0, unsupported:0, themeFallback:0};
  for (const [key, resource] of [...table].sort(([a],[b]) => a < b ? -1 : a>b?1:0)) {
    const result = lookup(key);
    if (excluded.has(key)) continue;
    if (!result) {
      if (resource.type.endsWith('Brush') || (/Brush$/.test(key) && resource.type.endsWith('Resource'))) {
        counts.unsupported++;
        unresolved.add(theme + ':' + key + ' [' + resource.type + ' ' + (attr(resource.node,'ResourceKey') || attr(resource.node,'Color') || '') + '] (' + resource.file + ')');
      }
      continue;
    }
    if (result.kind === 'color') counts.colors++;
    else {
      counts.brushes++;
      if (resource.type === 'SolidColorBrush') counts.solids++;
      else if (resource.type.endsWith('GradientBrush')) counts.gradients++;
      else counts.aliases++;
      if (!maps[theme].has(key) && !maps.shared.has(key)) counts.themeFallback++;
    }
    let value = result.value;
    // A host may explicitly supply a light/dark accent or foreground. Let the
    // official dictionary stay the default rather than injecting synthetic colors.
    if (theme !== "HighContrast") {
      const mode = theme === "Light" ? "light" : "dark";
      const accent = "--winui-host-theme-accent-" + mode;
      // Match the light system accent for text selection even in dark previews.
      if (key === "AccentFillColorSelectedTextBackgroundBrush") value = "var(--winui-system-accent-color-light, var(--winui-system-accent-color, #0078d4))";
      if (key === "AccentFillColorDefaultBrush") value = "var(" + accent + ", " + value + ")";
      if (key === "AccentFillColorSecondaryBrush" || key === "AccentFillColorTertiaryBrush") {
        const opacity = key === "AccentFillColorSecondaryBrush" ? "90%" : "80%";
        value = "color-mix(in srgb, var(" + accent + ", " + (mode === "light" ? "var(--SystemAccentColorDark1, #005ba1)" : "var(--SystemAccentColorLight2, #76b9ed)") + ") " + opacity + ", transparent)";
      }
      if (/^TextOnAccent(?:AA)?FillColorPrimaryBrush$/.test(key)) value = "var(--winui-host-theme-accent-text-" + mode + ", " + value + ")";
      if (/^TextOnAccent(?:AA)?FillColorSecondaryBrush$/.test(key)) value = "var(--winui-host-theme-accent-text-secondary-" + mode + ", " + value + ")";
    }
    definitions.set(key,value);
  }
  return {counts, definitions, brushKeys: [...table.keys()].filter(key=>!excluded.has(key)&&memo.get(key)?.kind==='brush')};
}

// Material-dependent keys are excluded across every theme, even if HC supplies a solid fallback.
for (const theme of themeNames) emitter(theme);
const output = Object.fromEntries(themeNames.map(theme=>[theme,emitter(theme)]));
const selections = {
  Light: ':root, .theme-light, [data-theme="light"]',
  Default: '.theme-dark, [data-theme="dark"]',
  HighContrast: ':root, .theme-light, .theme-dark, [data-theme="light"], [data-theme="dark"]',
};
const format = (selector, definitions, indent='  ') => indent + selector+' {\n'+[...definitions].map(([k,v])=>indent+'  --'+k+': '+v+';').join('\n')+'\n'+indent+'}\n';
let css = '/* Generated from Microsoft WinUI (MIT): 0f90b61a0d0fb40f2ec60c4a4d12abe3f7c0fd01.\\n   See docs/winui-theme-brushes.md. Do not hand-edit. */\\n@layer winui-native-brushes {\\n'.replaceAll('\\n','\n');
css += format(selections.Light,output.Light.definitions);
css += format(selections.Default,output.Default.definitions);
const automaticDark = new Map([...output.Default.definitions].filter(([key,value])=>output.Light.definitions.get(key)!==value));
css += '  @media (prefers-color-scheme: dark) {\n' + format(':root:not(.theme-light):not([data-theme="light"])',automaticDark,'    ') + '  }\n';
const highContrast = new Map([...output.HighContrast.definitions,...Object.entries(platformColors)]);
css += format('.theme-highcontrast, .theme-high-contrast, [data-theme="high-contrast"]', highContrast);
css += '  @media (forced-colors: active) {\n'+format(selections.HighContrast,highContrast,'    ')+'  }\n}\n';
fs.writeFileSync(path.join(project,'src/styles/winuiThemeBrushes.css'),css);
let stats = {
  revision, sourceDictionaries:files.length, uniqueBrushes:new Set(Object.values(output).flatMap(theme=>theme.brushKeys)).size,
  themes:Object.fromEntries(themeNames.map(theme=>[theme,output[theme].counts])),
  excludedMaterialAndAliases:[...excluded].sort(), unresolved:[...unresolved].sort(), types:[...types].sort(),
};
const report = JSON.stringify(stats,null,2);
if (process.env.WINUI_BRUSH_STATS) fs.writeFileSync(process.env.WINUI_BRUSH_STATS,report+'\n');
console.log(JSON.stringify({...stats,excludedMaterialAndAliases:stats.excludedMaterialAndAliases.length,unresolved:stats.unresolved.length},null,2));
