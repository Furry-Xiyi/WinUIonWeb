/** Cross-platform scoped focus navigation. Native WinRT focus engagement and
 * OS-level access key surfaces remain host-specific. */
const focusSelector='button,input:not([type=hidden]),textarea,select,a[href],[tabindex],[contenteditable=true]'
const reserved='input,textarea,select,[contenteditable=true],[role=slider],[role=spinbutton],[role=combobox],[role=listbox],[role=grid],[role=tree],[role=menu],[role=tablist],[role=radiogroup]'
const eligible=(e:HTMLElement)=>e.tabIndex>=0&&!e.matches(':disabled')&&(!e.matches('[aria-disabled=true]')||e.hasAttribute('data-winui-fe-allow-disabled-focus'))&&!e.closest('[inert],[data-winui-fe-collapsed]')&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'
const getCandidates=(root:Element)=>[...root.querySelectorAll<HTMLElement>(focusSelector)].filter(eligible)
const pointerFocusInstalled=new WeakMap<Element,(e:Event)=>void>()
function syncPointerFocus(root:Element){
 const old=pointerFocusInstalled.get(root)
 if(!root.hasAttribute('data-winui-fe-no-pointer-focus')){if(old){root.removeEventListener('mousedown',old,true);pointerFocusInstalled.delete(root)}return}
 if(old)return
 const handler=(e:Event)=>{
  const mouse=e as MouseEvent
  if(mouse.button!==0||!(mouse.target instanceof Element))return
  const target=mouse.target.closest(focusSelector)
  if(!target||!root.contains(target)||mouse.target.closest('input,textarea,select,[contenteditable=true],[role=slider]'))return
  // Prevent only the browser's mouse focus default. Click, keyboard and
  // touch scrolling remain intact; text editing cannot lose its caret.
  e.preventDefault()
 }
 root.addEventListener('mousedown',handler,true);pointerFocusInstalled.set(root,handler)
}
const installed=new WeakMap<Element,(e:Event)=>void>()
export type XYDirection='Left'|'Right'|'Up'|'Down'
type Targets=Partial<Record<XYDirection,()=>unknown>>
const targets=new WeakMap<Element,Targets>()
function explicitTarget(from:HTMLElement,root:Element,direction:XYDirection){
  for(let owner:Element|null=from;owner;owner=owner.parentElement){
    const value=targets.get(owner)?.[direction]?.()
    if(value){
      const obj=value as {Element?:unknown;$el?:unknown}
      const el=value instanceof HTMLElement?value:obj.Element??obj.$el
      if(el instanceof HTMLElement&&el.isConnected&&root.contains(el)){
        const candidate=el.matches(focusSelector)?el:el.querySelector<HTMLElement>(focusSelector)
        if(candidate&&eligible(candidate)&&candidate.closest('[data-winui-fe-xy]')===root)return candidate
      }
      return undefined
    }
    if(owner===root)break
  }
}
function navigationStrategy(from:HTMLElement,direction:XYDirection){
  const key='data-winui-fe-xy-strategy-'+direction.toLowerCase()
  return from.closest('['+key+']')?.getAttribute(key)??'projection'
}
export function syncFrameworkFocus(root:Element,explicit?:Targets){
  syncPointerFocus(root)
  if(explicit)targets.set(root,explicit)
  else targets.delete(root)
  const active=root.hasAttribute('data-winui-fe-xy')||root.hasAttribute('data-winui-fe-tabnav')
  if(!active){const previous=installed.get(root);if(previous){root.removeEventListener('keydown',previous);installed.delete(root)}return}
  if(installed.has(root))return
  const handler=(event:Event)=>{
    const e=event as KeyboardEvent, from=e.target
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||!(from instanceof HTMLElement))return
    if(e.key==='Tab'&&root.getAttribute('data-winui-fe-tabnav')==='cycle'&&from.closest('[data-winui-fe-tabnav]')===root){
      const items=getCandidates(root).sort((a,b)=>(a.tabIndex||Number.MAX_SAFE_INTEGER)-(b.tabIndex||Number.MAX_SAFE_INTEGER))
      if(items.length&&((!e.shiftKey&&from===items.at(-1))||(e.shiftKey&&from===items[0]))){
        e.preventDefault();(e.shiftKey?items.at(-1):items[0])?.focus()
      }
      return
    }
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||e.shiftKey||
       root.getAttribute('data-winui-fe-xy')!=='enabled'||from.closest('[data-winui-fe-xy]')!==root||from.closest(reserved))return
    const target=resolveFrameworkDirectionalTarget(from,root,e.key.slice(5) as XYDirection)
    if(target){e.preventDefault();target.focus()}
  }
  root.addEventListener('keydown',handler);installed.set(root,handler)
}

/** Shared nearest candidate resolver for keyboard and standard controller input. */
export function resolveFrameworkDirectionalTarget(from:HTMLElement,root:Element,direction:XYDirection,respectScope=true){
    const target=explicitTarget(from,root,direction)
    if(target&&target!==from)return target
    const strategy=navigationStrategy(from,direction)
    const a=from.getBoundingClientRect(),cx=(a.left+a.right)/2,cy=(a.top+a.bottom)/2
    const horizontal=direction==='Left'||direction==='Right',sign=direction==='Left'||direction==='Up'?-1:1
    let best:HTMLElement|undefined,score=Infinity
    for(const item of getCandidates(root)){
      if(item===from||item.contains(from)||from.contains(item)||(respectScope&&item.closest('[data-winui-fe-xy]')!==root))continue
      const b=item.getBoundingClientRect(),dx=(b.left+b.right)/2-cx,dy=(b.top+b.bottom)/2-cy
      const primary=(horizontal?dx:dy)*sign,secondary=Math.abs(horizontal?dy:dx)
      if(primary<=0)continue
      const overlap=horizontal?Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top):Math.min(a.right,b.right)-Math.max(a.left,b.left)
      const primaryGap=horizontal?(sign>0?b.left-a.right:a.left-b.right):(sign>0?b.top-a.bottom:a.top-b.bottom)
      const rank=strategy==='rectilineardistance'?primary+secondary:
        strategy==='navigationdirectiondistance'?Math.max(0,primaryGap)+secondary*.001:
        (overlap>0?0:1e9)+Math.max(0,primaryGap)+secondary*.01
      if(rank<score){best=item;score=rank}
    }
    return best
}
