import { defineComponent, cloneVNode, h, render, shallowRef, useId, watchEffect, onMounted,onBeforeUnmount,ref, type Directive, type PropType } from 'vue'
import {brushPaintTransform} from './brushTransform'
import { cssColor } from './brushCore'
import type { RadialGradientBrushValue } from './RadialGradientBrush.vue'
import type { LinearGradientBrushValue } from './LinearGradientBrush'

export const isRadialGradientBrush = (value: unknown): value is RadialGradientBrushValue =>
  Boolean(value && typeof value === 'object' && (value as RadialGradientBrushValue).__radialGradient)

export type GradientBrushValue=RadialGradientBrushValue|LinearGradientBrushValue
export const isLinearGradientBrush=(value:unknown):value is LinearGradientBrushValue=>Boolean(value&&typeof value==='object'&&(value as LinearGradientBrushValue).__linearGradient)
export const isGradientBrush=(value:unknown):value is GradientBrushValue=>isRadialGradientBrush(value)||isLinearGradientBrush(value)
export interface RadialGradientPaintBounds { X: number; Y: number; Width: number; Height: number }

export const radialGradientPaint = (brush: RadialGradientBrushValue, id: string, bounds?: RadialGradientPaintBounds) => {
  const { X: cx, Y: cy } = brush.Center
  const { X: fx, Y: fy } = brush.GradientOrigin
  const rx = Math.max(0, brush.RadiusX), ry = Math.max(0, brush.RadiusY)
  const stops = Array.from(brush.GradientStops).sort((a, b) => a.Offset - b.Offset)
  const paint = stops.length === 0 ? 'transparent'
    : stops.length === 1 || rx === 0 || ry === 0 ? cssColor(stops.at(-1)!.Color) : `url(#${id})`
  // The composition origin is bounds-relative in both mapping modes.
  // SVG's transform maps its unit circle to the same focal ellipse.
  const definition = h('radialGradient', {
    // SVG's objectBoundingBox uses the un-stroked geometry and becomes empty for
    // horizontal/vertical lines. Shape hosts supply the official paint bounds.
    id, gradientUnits: bounds || brush.MappingMode === 'Absolute' ? 'userSpaceOnUse' : 'objectBoundingBox', r: 1,
    cx: cx / (rx || 1), cy: cy / (ry || 1), fx: fx / (rx || 1), fy: fy / (ry || 1),
    gradientTransform: (brushPaintTransform(brush,bounds,brush.MappingMode==='Absolute'?'absolute':'relative')??'')+' '+(bounds
      ? `translate(${bounds.X} ${bounds.Y}) scale(${rx * (brush.MappingMode === 'Absolute' ? 1 : bounds.Width)} ${ry * (brush.MappingMode === 'Absolute' ? 1 : bounds.Height)})`
      : `scale(${rx} ${ry})`), spreadMethod: brush.SpreadMethod.toLowerCase(),
    'color-interpolation': brush.InterpolationSpace === 'RgbLinear' ? 'linearRGB' : 'sRGB'
  }, stops.map(stop => h('stop', { offset: Math.max(0, Math.min(1, stop.Offset)), 'stop-color': cssColor(stop.Color) })))
  return { definition, paint, opacity: brush.Opacity }
}

export const gradientPaint=(brush:GradientBrushValue,id:string,bounds?:RadialGradientPaintBounds)=>{
  if(isRadialGradientBrush(brush))return radialGradientPaint(brush,id,bounds)
  const absolute=brush.MappingMode==='Absolute'
  const point=(p:{X:number;Y:number})=>({x:bounds?bounds.X+p.X*(absolute?1:bounds.Width):p.X,y:bounds?bounds.Y+p.Y*(absolute?1:bounds.Height):p.Y})
  const a=point(brush.StartPoint),b=point(brush.EndPoint)
  const stops=Array.from(brush.GradientStops).sort((x,y)=>x.Offset-y.Offset)
  const paint=stops.length===0?'transparent':stops.length===1||a.x===b.x&&a.y===b.y?cssColor(stops.at(-1)!.Color):`url(#${id})`
  const definition=h('linearGradient',{id,gradientUnits:bounds||absolute?'userSpaceOnUse':'objectBoundingBox',x1:a.x,y1:a.y,x2:b.x,y2:b.y,gradientTransform:brushPaintTransform(brush,bounds,absolute?'absolute':'relative'),spreadMethod:brush.SpreadMethod.toLowerCase(),'color-interpolation':brush.ColorInterpolationMode==='ScRgbLinearInterpolation'?'linearRGB':'sRGB'},stops.map(stop=>h('stop',{offset:Math.max(0,Math.min(1,stop.Offset)),'stop-color':cssColor(stop.Color)})))
  return {definition,paint,opacity:brush.Opacity}
}
/** Render the same gradient definition as a scalable CSS image for native HTML
 * surfaces that do not own a separate SVG paint layer.  No host opacity or
 * extra content layer is used. */
export const gradientBackground = (brush: GradientBrushValue): string => {
  const { definition, paint, opacity } = gradientPaint(brush, 'g')
  const attr = (value: unknown) => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  const props = (node: import('vue').VNode) => Object.entries(node.props ?? {})
    .filter(([key,value]) => key !== 'key' && value !== undefined && value !== null)
    .map(([key,value]) => ` ${key}="${attr(value)}"`).join('')
  const stops = (Array.isArray(definition.children) ? definition.children as import('vue').VNode[] : [])
    .map(stop => `<stop${props(stop)}/>`).join('')
  const tag = isLinearGradientBrush(brush) ? 'linearGradient' : 'radialGradient'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><defs><${tag}${props(definition)}>${stops}</${tag}></defs><rect width="100%" height="100%" fill="${attr(paint)}" opacity="${opacity}"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / 100% 100% no-repeat`
}
const radialVisual = (brush: GradientBrushValue, id: string, bounds?:RadialGradientPaintBounds) => {
  if(!brush.Transform&&!brush.RelativeTransform)bounds=undefined
  const { definition, paint, opacity } = gradientPaint(brush, id,bounds)
  return h('svg', {
    class: 'win-radial-gradient-visual', width: '100%', height: '100%',
    viewBox: bounds?`0 0 ${bounds.Width} ${bounds.Height}` : brush.MappingMode === 'Absolute' ? undefined : '0 0 1 1', preserveAspectRatio: 'none',
    'aria-hidden': 'true', focusable: 'false',
    style: { position: 'absolute', inset: '0', display: 'block', pointerEvents: 'none', overflow: 'hidden', opacity }
  }, [
    h('defs', [definition]),
    h('rect', { width: '100%', height: '100%', fill: paint })
  ])
}

export default defineComponent({
  name: 'RadialGradientVisual',
  props: { Brush: { type: Object as PropType<GradientBrushValue>, required: true } },
  setup(props) {
    const id = `radial-${useId().replace(/[^\w-]/g, '')}`
    const size=shallowRef<RadialGradientPaintBounds>(),root=ref<SVGElement>(), measure=()=>{const el=root.value;if(el){const width=el.clientWidth,height=el.clientHeight;if(width>0&&height>0)size.value={X:0,Y:0,Width:width,Height:height}}}
    let observer:ResizeObserver|undefined
    onMounted(()=>{measure();if(root.value&&typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(measure);observer.observe(root.value)}})
    onBeforeUnmount(()=>observer?.disconnect())
    return () => cloneVNode(radialVisual(props.Brush,id,size.value),{ref:root})
  }
})

type BackgroundState = { brush: ReturnType<typeof shallowRef<unknown>>; dispose: () => void }
const backgrounds = new WeakMap<HTMLElement, BackgroundState>()
let backgroundId = 0
const updateBackground = (element: HTMLElement, value: unknown) => {
  const current = backgrounds.get(element)
  if (current) {
    if (isGradientBrush(value)) current.brush.value = value
    else { current.dispose(); backgrounds.delete(element) }
    return
  }
  if (!isGradientBrush(value)) return
  const layer = document.createElement('span')
  layer.className = 'win-radial-gradient-background'
  const previousPosition = element.style.position, previousIsolation = element.style.isolation
  const appliedPosition = getComputedStyle(element).position === 'static'
  if (appliedPosition) element.style.position = 'relative'
  element.style.isolation = 'isolate'
  layer.setAttribute('aria-hidden', 'true')
  Object.assign(layer.style, { position: 'absolute', inset: '0', pointerEvents: 'none', overflow: 'hidden', borderRadius: 'inherit', zIndex: '-1' })
  element.insertBefore(layer, element.firstChild)
  const brush = shallowRef<unknown>(value), id = `radial-background-${++backgroundId}`
  const size=shallowRef<RadialGradientPaintBounds>(),measure=()=>{const width=layer.clientWidth,height=layer.clientHeight;if(width>0&&height>0&&(size.value?.Width!==width||size.value?.Height!==height))size.value={X:0,Y:0,Width:width,Height:height}}
  measure()
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):undefined;observer?.observe(layer)
  const stop = watchEffect(() => { if (isGradientBrush(brush.value)) render(radialVisual(brush.value, id,size.value), layer) })
  backgrounds.set(element, { brush, dispose: () => {
    observer?.disconnect();stop(); render(null, layer); layer.remove()
    if (appliedPosition && element.style.position === 'relative') element.style.position = previousPosition
    if (element.style.isolation === 'isolate') element.style.isolation = previousIsolation
  } })
}

export const vRadialGradientBrush: Directive<HTMLElement, unknown> = {
  mounted: (element, binding) => updateBackground(element, binding.value),
  updated: (element, binding) => updateBackground(element, binding.value),
  beforeUnmount: element => { backgrounds.get(element)?.dispose(); backgrounds.delete(element) }
}
