// WinUI AcrylicBrush.cpp: Gaussian blur, luminosity, then color.
// Keep these operations in one filter: Chromium's compositor can flatten a
// dark CSS mix-blend-mode layer differently from the native effect graph.
const ns = 'http://www.w3.org/2000/svg'
let nextFilterId = 0

export interface AcrylicEffectGraph {
  css: string
  update(style: Record<string, string>, transition: string): void
  dispose(): void
}

export const createAcrylicEffectGraph = (parent: HTMLElement): AcrylicEffectGraph | undefined => {
  // Accepting url() in CSS does not mean the accelerated compositor applies it.
  // Use the CSS blur + tint/luminosity layers on WebKit and mobile GPUs.
  const view = parent.ownerDocument.defaultView
  if (!view?.CSS.supports('backdrop-filter', 'url(#win-acrylic-effect-test)')) return
  const userAgent = view.navigator.userAgent
  if (!/\b(?:Chrome|Chromium|HeadlessChrome)\//.test(userAgent) || /\b(?:Android|iPhone|iPad|iPod|Mobile)\b/.test(userAgent)) return
  const document = parent.ownerDocument
  const make = <K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string> = {}) => {
    const element = document.createElementNS(ns, name)
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value)
    return element
  }
  let id: string
  do { id = `win-acrylic-effect-${++nextFilterId}` } while (document.getElementById(id))
  const svg = make('svg', { width: '0', height: '0', 'aria-hidden': 'true', focusable: 'false' })
  Object.assign(svg.style, { position: 'absolute', pointerEvents: 'none', inset: '0 auto auto 0' })
  const defs = make('defs')
  // A user-space sampler covers the paint box; Gaussian blur extends the
  // edge pixels rather than mixing transparent black around a popup.
  const filter = make('filter', { id, x: '0%', y: '0%', width: '100%', height: '100%', 'color-interpolation-filters': 'sRGB' })
  const blur = make('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: '30', edgeMode: 'duplicate', result: 'blurredBackdrop' })
  const luminosity = make('feFlood', { result: 'luminosityTint' })
  const mixLuminosity = make('feBlend', { in: 'luminosityTint', in2: 'blurredBackdrop', mode: 'luminosity', result: 'litBackdrop' })
  const tint = make('feFlood', { result: 'colorTint' })
  const mixTint = make('feBlend', { in: 'colorTint', in2: 'litBackdrop', mode: 'color' })
  filter.append(blur, luminosity, mixLuminosity, tint, mixTint)
  defs.append(filter)
  svg.append(defs)
  parent.append(svg)
  const setFlood = (element: SVGFEFloodElement, value: string) => {
    // Chromium handles alpha in flood-opacity at the filter stage. Feeding
    // rgba() directly can round the dark tint twice during premultiplication.
    const rgba = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(value)
    element.style.floodColor = rgba ? "rgb(" + rgba.slice(1, 4).join(', ') + ")" : value
    element.style.setProperty('flood-opacity', rgba?.[4] ?? '1')
  }
  return {
    css: `url(#${id})`,
    update(style, transition) {
      luminosity.style.transition = transition === 'none' ? transition : transition + ', ' + transition.replace('flood-color', 'flood-opacity')
      tint.style.transition = luminosity.style.transition
      setFlood(luminosity, style['--acrylic-luminosity'] ?? 'transparent')
      setFlood(tint, style['--acrylic-tint'] ?? 'transparent')
    },
    dispose() { svg.remove() }
  }
}
