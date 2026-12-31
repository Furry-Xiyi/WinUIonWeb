import type { ObjectDirective } from 'vue'
import { revealPressBounds } from './revealTilt'

type Axis = 'x' | 'y' | 'cell' | 'outline'
type LiveWindow = NonNullable<Document['defaultView']>
const properties = [
  '--win-pixel-offset', '--win-pixel-size',
  '--win-pixel-inline-offset', '--win-pixel-block-offset', '--win-pixel-stroke', '--win-pixel-outline',
] as const

/** A strip's painted edges, in CSS pixels, without changing its layout box. */
export function snapPixelStrip(start: number, length: number, ratio: number) {
  if (!Number.isFinite(ratio) || ratio <= 0 || !Number.isFinite(start) || !(length > 0) || !Number.isFinite(length)) {
    return { offset: 0, size: length }
  }
  const pixels = Math.max(1, Math.round(length * ratio))
  const center = (start + length / 2) * ratio
  return { offset: Math.round(center - pixels / 2) / ratio - start, size: pixels / ratio }
}

export function pixelRoundingEnabled(value: unknown): boolean {
  return value !== false && String(value).toLowerCase() !== 'false'
}

function clear(element: HTMLElement) {
  for (const property of properties) element.style.removeProperty(property)
  element.removeAttribute('data-win-pixel-outline')
  element.removeAttribute('data-win-pixel-svg-outline')
}

// The outer and inner edges of a masked outline must be rasterized as one
// shape. CSS mask-composite on separate layers snaps the layers independently
// at fractional DPI, creating one dark line and an extra partially covered row.
type Radius = [number, number]
type Box = { left: number; top: number; right: number; bottom: number }
const pixelLength = (text: string) => /^0$|^(?:\d+\.?\d*|\.\d+)px$/i.test(text) ? Number.parseFloat(text) : NaN
function outlinePath(box: Box, radii: Radius[]) {
  const {left:l,top:t,right:r,bottom:b}=box
  const [tl,tr,br,bl]=radii.map(([x,y])=>[Math.max(0,x),Math.max(0,y)] as Radius) as [Radius,Radius,Radius,Radius]
  const factor = Math.min(1, ...[[r-l,tl[0]+tr[0]],[r-l,bl[0]+br[0]],[b-t,tl[1]+bl[1]],[b-t,tr[1]+br[1]]].map(([size,sum])=>sum>0?size/sum:1))
  for(const rad of [tl,tr,br,bl]){rad[0]*=factor;rad[1]*=factor}
  const arc=([rx,ry]:Radius,x:number,y:number)=>rx>0&&ry>0?`A ${rx} ${ry} 0 0 1 ${x} ${y}`:`L ${x} ${y}`
  return `M ${l+tl[0]} ${t} H ${r-tr[0]} ${arc(tr,r,t+tr[1])} V ${b-br[1]} ${arc(br,r-br[0],b)} H ${l+bl[0]} ${arc(bl,l,b-bl[1])} V ${t+tl[1]} ${arc(tl,l+tl[0],t)} Z`
}
function snappedOutline(element: HTMLElement, rect: Box, ratio: number) {
  const style = element.ownerDocument.defaultView!.getComputedStyle(element)
  const cssBorders=[style.borderTopWidth,style.borderRightWidth,style.borderBottomWidth,style.borderLeftWidth].map(pixelLength)
  const [cssTop,cssRight,cssBottom,cssLeft]=cssBorders as [number,number,number,number]
  const contentBox=style.boxSizing==='content-box'
  const layoutWidth=Number.parseFloat(style.width)+(contentBox?cssLeft+cssRight+pixelLength(style.paddingLeft)+pixelLength(style.paddingRight):0)
  const layoutHeight=Number.parseFloat(style.height)+(contentBox?cssTop+cssBottom+pixelLength(style.paddingTop)+pixelLength(style.paddingBottom):0)
  if(Math.abs(rect.right-rect.left-layoutWidth)>.08||Math.abs(rect.bottom-rect.top-layoutHeight)>.08)return ''
  const raw = (style.getPropertyValue('--win-pixel-outline-thickness').trim() || style.getPropertyValue('--ButtonPresenterBorderThickness').trim() || style.getPropertyValue('--ButtonBorderThemeThickness').trim() || '1px').split(/\s+/).map(pixelLength)
  if (!raw.length || raw.length > 4 || raw.some(v=>!Number.isFinite(v))) return ''
  const [t,r=t,b=t,l=r]=raw as [number,number?,number?,number?]
  const radii = [style.borderTopLeftRadius,style.borderTopRightRadius,style.borderBottomRightRadius,style.borderBottomLeftRadius].map(value=>{
    const [x,y=x]=value.trim().split(/\s+/).map(pixelLength) as [number,number?]
    return [x,y] as Radius
  })
  if(radii.flat().some(v=>!Number.isFinite(v)))return ''
  const snap=(x:number)=>Math.round(x*ratio)/ratio
  // The pseudo-element extends a DIP outside the logical box. This allows
  // rounding in either direction without clipping the outer half-pixel.
  const insets=(style.getPropertyValue('--win-pixel-outline-insets').trim()||'0px 0px 0px 0px').split(/\s+/).map(pixelLength)
  if(insets.length!==4||insets.some(v=>!Number.isFinite(v)))return ''
  const [it,ir,ib,il]=insets as [number,number,number,number]
  const outer={left:snap(rect.left+il)-rect.left+1,top:snap(rect.top+it)-rect.top+1,right:snap(rect.right-ir)-rect.left+1,bottom:snap(rect.bottom-ib)-rect.top+1}
  if(outer.right<=outer.left||outer.bottom<=outer.top)return '' 
  const stroke=(x:number)=>x>0?Math.max(1,Math.round(x*ratio))/ratio:0
  const [top,right,bottom,left]=[t,r,b,l].map(stroke) as [number,number,number,number]
  const inner={left:outer.left+left,top:outer.top+top,right:outer.right-right,bottom:outer.bottom-bottom}
  const innerRadii=radii.map(([x,y],i)=>[Math.max(0,x-(i===0||i===3?left:right)),Math.max(0,y-(i===0||i===1?top:bottom))] as Radius)
  const outerPath=outlinePath(outer,radii)
  const hole=inner.right>inner.left&&inner.bottom>inner.top?outlinePath(inner,innerRadii):''
  const clip = `path(evenodd, "${outerPath} ${hole}")`
  const local=(box:Box):Box=>({left:box.left-1,top:box.top-1,right:box.right-1,bottom:box.bottom-1})
  const o=local(outer), n=local(inner)
  const vectorPath=outlinePath(o,radii)+(hole?' '+outlinePath(n,innerRadii):'')
  const w=o.right-o.left,h=o.bottom-o.top
  const corners=radii.map(([x,y],i)=>[Math.min(w/2,Math.max(x,i===0||i===3?left:right)),Math.min(h/2,Math.max(y,i===0||i===1?top:bottom))] as Radius)
  const [tl,tr,br,bl]=corners as [Radius,Radius,Radius,Radius]
  const box=(x:number,y:number,width:number,height:number)=>({x,y,width:Math.max(0,width),height:Math.max(0,height)})
  // Chromium rounds an outer SVG viewport to CSS pixels before painting its
  // children. Move the viewport to that origin explicitly and offset the viewBox
  // by the same amount. Paths and pointer gradients stay in border-box units.
  const dx = Math.round(rect.left) - rect.left
  const dy = Math.round(rect.top) - rect.top
  return {clip, vectorPath, width:rect.right-rect.left,height:rect.bottom-rect.top,cssTop,cssLeft,dx,dy,
    corners:[box(o.left,o.top,tl[0],tl[1]),box(o.right-tr[0],o.top,tr[0],tr[1]),box(o.right-br[0],o.bottom-br[1],br[0],br[1]),box(o.left,o.bottom-bl[1],bl[0],bl[1])],
    edges:[box(o.left+tl[0],o.top,w-tl[0]-tr[0],top),box(o.right-right,o.top+tr[1],right,h-tr[1]-br[1]),box(o.left+bl[0],o.bottom-bottom,w-bl[0]-br[0],bottom),box(o.left,o.top+tl[1],left,h-tl[1]-bl[1])]
  }
}

type VectorOutline = Exclude<ReturnType<typeof snappedOutline>, string>
function paintVectorOutline(element:HTMLElement, value:VectorOutline|undefined) {
  const svg=element.querySelector<SVGSVGElement>(':scope > .win-button-reveal-outline')
  if(!svg||!value){element.removeAttribute('data-win-pixel-svg-outline');return}
  const set=(node:Element|null,name:string,next:string|number)=>{const v=String(next);if(node&&node.getAttribute(name)!==v)node.setAttribute(name,v)}
  set(svg,'viewBox',`${value.dx} ${value.dy} ${value.width} ${value.height}`)
  // Absolute-positioned descendants use the parent's padding box. Explicitly
  // offset the SVG back to the border-box origin for Border and Grid.
  for(const [key,v] of Object.entries({left:`${value.dx-value.cssLeft}px`,top:`${value.dy-value.cssTop}px`,width:`${value.width}px`,height:`${value.height}px`,right:'auto',bottom:'auto'}))if(svg.style.getPropertyValue(key)!==v)svg.style.setProperty(key,v)
  set(svg.querySelector('[data-outline-corners]'),'d',value.vectorPath)
  const rects=(selector:string,values:typeof value.edges)=>svg.querySelectorAll(selector).forEach((node,i)=>{const rect=values[i];if(rect)for(const [k,v] of Object.entries(rect))set(node,k,v)})
  rects('[data-outline-corner-clip]',value.corners);rects('[data-outline-edge]',value.edges)
  element.setAttribute('data-win-pixel-svg-outline','')
}

const coordinators = new WeakMap<LiveWindow, PixelCoordinator>()
type PixelCoordinator = ReturnType<typeof createCoordinator>
function createCoordinator(view: LiveWindow) {
  const targets = new Map<HTMLElement, Axis>()
  const observed = new Map<Element, number>()
  const parents = new WeakMap<HTMLElement, Element>()
  let frame = 0
  let density: MediaQueryList | undefined
  const observe = (element: Element) => {
    const count = observed.get(element) ?? 0
    if (!count) sizes?.observe(element)
    observed.set(element, count + 1)
  }
  const unobserve = (element: Element) => {
    const count = observed.get(element) ?? 0
    if (count > 1) observed.set(element, count - 1)
    else { observed.delete(element); sizes?.unobserve(element) }
  }
  const px = (number: number) => `${number}px`
  function paint() {
    frame = 0
    const ratio = view.devicePixelRatio || 1
    const measures: Array<[HTMLElement, Array<[typeof properties[number], string]>]> = []
    const vectors: Array<[HTMLElement, VectorOutline|undefined]> = []
    for (const [element, axis] of targets) {
      const rect = axis === 'outline' ? revealPressBounds(element) ?? element.getBoundingClientRect() : element.getBoundingClientRect()
      // A selection indicator can start its perpendicular scale at zero.
      // Its inline stroke still has a meaningful width and must be snapped
      // before the animation grows its height; ResizeObserver cannot see WAAPI transforms.
      if ((axis !== 'y' && !rect.width) || (axis !== 'x' && !rect.height) || rect.bottom < 0 || rect.top > view.innerHeight ||
          rect.right < 0 || rect.left > view.innerWidth) continue
      if (axis === 'outline') {
        const outline = snappedOutline(element, rect, ratio)
        measures.push([element, [[properties[5],typeof outline==='string'?'':outline.clip]]])
        vectors.push([element,typeof outline==='string'?undefined:outline])
      } else if (axis === 'cell') {
        const rtl = view.getComputedStyle(element).direction === 'rtl'
        const width = Math.max(1, Math.round(ratio)) / ratio
        const edge = (value: number) => Math.round(value * ratio) / ratio
        const inline = (rtl ? edge(rect.left) : edge(rect.right) - width) - rect.left
        const block = edge(rect.bottom) - width - rect.top
        measures.push([element, [[properties[2], px(inline)], [properties[3], px(block)], [properties[4], px(width)]]])
      } else {
        const { offset, size } = axis === 'x'
          ? snapPixelStrip(rect.left, rect.width, ratio)
          : snapPixelStrip(rect.top, rect.height, ratio)
        measures.push([element, [[properties[0], px(offset)], [properties[1], px(size)]]])
      }
    }
    // Read measured edges before writing any styles; only paint is adjusted.
    for(const [element,vector] of vectors)paintVectorOutline(element,vector)
    for (const [element, values] of measures) {
      for (const [name, value] of values) {
        if (element.style.getPropertyValue(name) !== value) {
          if(value)element.style.setProperty(name,value);else element.style.removeProperty(name)
        }
        if(name===properties[5])element.toggleAttribute('data-win-pixel-outline',!!value)
      }
    }
  }
  function schedule() { if (!frame) frame = view.requestAnimationFrame(paint) }
  function onTransitionEnd(event: Event) {
    if(/^(transform|translate|scale|width|height|margin|padding|inset|top|left)/.test((event as TransitionEvent).propertyName))schedule()
  }
  function watchDensity() {
    density?.removeEventListener('change', watchDensity)
    density = view.matchMedia(`(resolution: ${view.devicePixelRatio || 1}dppx)`)
    density.addEventListener('change', watchDensity)
    schedule()
  }
  const sizes = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(schedule) : undefined
  return {
    set(element: HTMLElement, axis: Axis) {
      if (!targets.size) {
        view.addEventListener('resize', schedule)
        view.addEventListener('transitionend', onTransitionEnd, true)
        view.addEventListener('animationend', schedule, true)
        view.addEventListener('scroll', schedule, { capture: true, passive: true })
        watchDensity()
      }
      if (!targets.has(element)) observe(element)
      const oldParent = parents.get(element)
      const parent = element.parentElement
      if (parent !== oldParent) {
        if (oldParent) unobserve(oldParent)
        if (parent) { parents.set(element, parent); observe(parent) }
        else parents.delete(element)
      }
      if (targets.has(element) && targets.get(element) !== axis) clear(element)
      targets.set(element, axis)
      schedule()
    },
    remove(element: HTMLElement) {
      if (!targets.delete(element)) return
      clear(element)
      unobserve(element)
      const parent = parents.get(element)
      if (parent) { unobserve(parent); parents.delete(element) }
      if (!targets.size) {
        view.removeEventListener('resize', schedule)
        view.removeEventListener('transitionend', onTransitionEnd, true)
        view.removeEventListener('animationend', schedule, true)
        view.removeEventListener('scroll', schedule, true)
        density?.removeEventListener('change', watchDensity)
        density = undefined
        if (frame) view.cancelAnimationFrame(frame)
        frame = 0
      }
    },
  }
}
function bind(element: HTMLElement, axis: Axis | false) {
  const view = element.ownerDocument.defaultView
  if (!view) return
  if(axis==='outline'&&!view.CSS.supports('clip-path','path(evenodd, "M 0 0 H 1 V 1 Z")'))axis=false
  let coordinator = coordinators.get(view)
  if (!axis) { coordinator?.remove(element); return }
  if (!coordinator) {
    coordinator = createCoordinator(view)
    coordinators.set(view, coordinator)
  }
  coordinator.set(element, axis)
}

export const vPixelSnap: ObjectDirective<HTMLElement, Axis | false> = {
  mounted: (element, { value }) => bind(element, value),
  updated: (element, { value }) => bind(element, value),
  beforeUnmount: element => bind(element, false),
}
