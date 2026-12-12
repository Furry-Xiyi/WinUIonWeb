// Convert the Gallery CopyButton XAML Storyboard to standalone Lottie.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = new URL('../', import.meta.url)
if (!process.argv[2]) throw new Error("Pass the official WinUI Gallery CopyButton.xaml path.")
const xaml = fs.readFileSync(process.argv[2], 'utf8')
const outlines = JSON.parse(fs.readFileSync(new URL('src/gallery/samples/Iconography/FluentOutlines.json', root), 'utf8'))
const storyboard = /<Storyboard\s+x:Name="CopyToClipboardSuccessAnimation"[^>]*>([\s\S]*?)<\/Storyboard>/.exec(xaml)?.[1]
if (!storyboard) throw new Error('CopyToClipboardSuccessAnimation was not found')
const fps = 60
const end = 86
const frame = value => {
  const [hours, minutes, seconds] = value.split(':').map(Number)
  return Number(((hours * 3600 + minutes * 60 + seconds) * fps).toFixed(5))
}
function timeline(target, property, multiplier, scale = false) {
  const block = [...storyboard.matchAll(/<DoubleAnimationUsingKeyFrames([^>]+)>([\s\S]*?)<\/DoubleAnimationUsingKeyFrames>/g)]
    .find(([, attrs]) => attrs.includes('TargetName="' + target + '"') && (attrs.includes('.' + property + ')"') || attrs.includes('(' + property + ')"')))
  if (!block) throw new Error('Missing track: ' + target + '.' + property)
  const keys = [...block[2].matchAll(/<(Discrete|Spline|Linear)DoubleKeyFrame\b([^>]*?)\/>/g)].map(([, style, attrs]) => {
    const time = frame(/KeyTime="([^"]+)"/.exec(attrs)[1])
    const n = Number(/Value="([^"]+)"/.exec(attrs)[1]) * multiplier
    const easing = /KeySpline="([^"]+)"/.exec(attrs)?.[1].trim().split(/[ ,]+/).map(Number)
    return { time, value: scale ? [n, n, 100] : [n], style, easing }
  })
  if (keys[0].time) keys.unshift({ ...keys[0], time: 0, style: 'Discrete' })
  return { a: 1, k: keys.map((key, index) => {
    const next = keys[index + 1]
    const out = { t: key.time, s: key.value }
    if (!next) return out
    if (next.style === 'Discrete') return { ...out, h: 1 }
    const [x1, y1, x2, y2] = next.easing ?? [0, 0, 1, 1]
    return { ...out, e: next.value, o: { x: [x1], y: [y1] }, i: { x: [x2], y: [y2] } }
  }) }
}
function paths(glyph) {
  const { viewBox, d } = outlines['ic_fluent_' + glyph + '_24_regular']
  const [x, y, w, h] = viewBox.split(' ').map(Number)
  const factor = 20 / Math.max(w, h)
  const point = (a, b) => [Number(((a - x - w / 2) * factor).toFixed(5)), Number(((b - y - h / 2) * factor).toFixed(5))]
  const tokens = d.match(/[A-Z]|-?\d+(?:\.\d+)?/g)
  const output = []
  let v, i, o, position = 0, last
  const num = () => Number(tokens[position++])
  const add = (p, incoming = [0, 0]) => { v.push(p); i.push(incoming); o.push([0, 0]) }
  const subtract = (a, b) => [a[0] - b[0], a[1] - b[1]]
  const between = (a, b) => [a[0] + (b[0] - a[0]) * 2/3, a[1] + (b[1] - a[1]) * 2/3]
  while (position < tokens.length) {
    const command = tokens[position++]
    if (command === 'M') { v = []; i = []; o = []; last = [num(), num()]; add(point(...last)); continue }
    if (command === 'Z') { output.push({ ty: 'sh', ks: { a: 0, k: { v, i, o, c: true } }, nm: glyph }); continue }
    if (command === 'Q') {
      const c = [num(), num()], end = [num(), num()]
      o[o.length - 1] = subtract(point(...between(last,c)), point(...last))
      add(point(...end), subtract(point(...between(end,c)), point(...end)))
      last = end
    } else if (command === 'L') { last = [num(), num()]; add(point(...last)) }
    else if (command === 'H') { last = [num(), last[1]]; add(point(...last)) }
    else if (command === 'V') { last = [last[0], num()]; add(point(...last)) }
    else throw new Error('Unsupported glyph path command: ' + command)
  }
  return output
}
function layer(id, glyph, opacityTarget, scaleTarget) {
  return {
    ddd: 0, ind: id, ty: 4, nm: glyph, sr: 1,
    ks: { o: timeline(opacityTarget, 'Opacity', 100), r: { a: 0, k: 0 },
      p: { a: 0, k: [12, 12, 0] }, a: { a: 0, k: [0, 0, 0] }, s: timeline(scaleTarget, 'ScaleX', 100, true) },
    shapes: [...paths(glyph), { ty: 'fl', c: { a: 0, k: [0, 0, 0, 1] }, o: { a: 0, k: 100 }, r: 1, nm: 'Foreground' }],
    ip: 0, op: end, st: 0, bm: 0
  }
}
const data = { v: '5.7.4', fr: fps, ip: 0, op: end, w: 24, h: 24, nm: 'WinUI Gallery Copy Feedback', ddd: 0, assets: [],
  layers: [
    layer(1, 'checkmark', 'CopySuccessGlyph', 'CopyToClipboardSuccessTextScaleTransform'),
    layer(2, 'copy', 'ContentPresenter', 'CopyToClipboardTextScaleTransform')
  ],
  markers: [{ tm: 0, cm: 'Normal', dr: 0 }, { tm: 16.02, cm: 'Copied', dr: 0 }]
}
fs.writeFileSync(fileURLToPath(new URL('src/components/copyFeedback.lottie.json', root)), JSON.stringify(data))
