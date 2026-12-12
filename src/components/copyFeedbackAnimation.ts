import data from './copyFeedback.lottie.json'

export const copyFeedbackLottie = data
export const copyFeedbackDuration = 1433
type Frame = { t: number; s: number[]; e?: number[]; h?: number; o?: { x: number[]; y: number[] }; i?: { x: number[]; y: number[] } }
type Point = [number, number]
type Shape = { v: number[][]; i: number[][]; o: number[][]; c: boolean }
const curve = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3
const interpolate = (keys: Frame[], frame: number) => {
  const index = keys.findIndex(key => key.t > frame)
  const start = keys[index < 0 ? keys.length - 1 : Math.max(0, index - 1)]!
  const next = keys[index]
  if (!next || frame <= start.t || start.h === 1) return start.s[0]!
  const fraction = (frame - start.t) / (next.t - start.t)
  let lo = 0, hi = 1
  for (let i = 0; i < 14; i++) {
    const middle = (lo + hi) / 2
    if (curve(middle, start.o?.x[0] ?? 0, start.i?.x[0] ?? 1) < fraction) lo = middle
    else hi = middle
  }
  const f = curve((lo + hi) / 2, start.o?.y[0] ?? 0, start.i?.y[0] ?? 1)
  return start.s[0]! + (next.s[0]! - start.s[0]!) * f
}
const coord = (p: number[]) => p.map(n => Number(n.toFixed(5))).join(' ')
const add = (a: number[], b: number[]): Point => [a[0]! + b[0]!, a[1]! + b[1]!]
const glyphPath = (shape: Shape) => {
  let path = 'M ' + coord(shape.v[0]!)
  for (let a = 0; a < shape.v.length; a++) {
    const b = (a + 1) % shape.v.length
    path += ' C ' + [add(shape.v[a]!, shape.o[a]!), add(shape.v[b]!, shape.i[b]!), shape.v[b]!].map(coord).join(' ')
  }
  return path + ' Z'
}
const layers = data.layers.map(layer => ({
  path: layer.shapes.filter(shape => shape.ty === 'sh').map(shape => glyphPath(shape.ks!.k as Shape)).join(' '),
  opacity: layer.ks.o.k as Frame[],
  scale: layer.ks.s.k as Frame[]
}))
export function sampleCopyFeedback(milliseconds: number) {
  const frame = Math.max(0, Math.min(copyFeedbackDuration, milliseconds)) * data.fr / 1000
  return layers.map(layer => ({
    path: layer.path,
    opacity: interpolate(layer.opacity, frame) / 100,
    scale: interpolate(layer.scale, frame) / 100
  }))
}
export function createAnimatedCopyVisualSource() {
  return {
    name: 'AnimatedCopyVisualSource' as const,
    duration: copyFeedbackDuration / 1000,
    size: { width: data.w * 2, height: data.h * 2 },
    markers: Object.freeze({ Normal: 0, PointerOver: 0, Pressed: 0, NormalToCopied_Start: 0, NormalToCopied_End: 1,
      PointerOverToCopied_Start: 0, PointerOverToCopied_End: 1, PressedToCopied_Start: 0, PressedToCopied_End: 1,
      CopiedToCopied_Start: 0, CopiedToCopied_End: 1 }),
    FrameCount: () => data.op,
    Framerate: () => data.fr,
    FrameToProgress: (frame: number) => frame / data.op,
    Foreground: undefined as string | undefined,
    render(progress: number, foreground?: string) {
      const color = (foreground ?? this.Foreground ?? 'currentColor').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
      return '<g transform="scale(2)">' + sampleCopyFeedback(progress * copyFeedbackDuration).reverse().map(layer =>
        '<path d="' + layer.path + '" fill="' + color + '" opacity="' + layer.opacity +
        '" transform="translate(12 12) scale(' + layer.scale + ')"/>').join('') + '</g>'
    },
    SetColorProperty(property: string, value: string) { if (property === 'Foreground') this.Foreground = value }
  }
}
