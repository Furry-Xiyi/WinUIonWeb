import { isVNode, watch, type ComponentInternalInstance, type Ref } from 'vue'
import { getVNodeChildren } from './CollectionProperties'
import { originalXamlProps, resolveXamlValue } from './xamlRuntime'

type Recipe = { x: number; y: number }
const finite = (v:unknown) => Number.isFinite(Number(v)) ? Number(v) : 0
/** Resolve XAML property elements, resources or programmatic descriptors. */
export function contentThemeRecipe(value:unknown, instance:ComponentInternalInstance|null):Recipe|null {
 const v=resolveXamlValue(value,instance)
 if(Array.isArray(v))return v.map(item=>contentThemeRecipe(item,instance)).find(Boolean)??null
 if(isVNode(v)){
  const name=typeof v.type==='string'?v.type:(v.type as {name?:string;__name?:string}).name??(v.type as {__name?:string}).__name
  if(name==='TransitionCollection')return contentThemeRecipe(getVNodeChildren(v),instance)
  if(name!=='ContentThemeTransition')return null
  const p=originalXamlProps(v)
  return {x:finite(resolveXamlValue(p.HorizontalOffset,instance)),y:finite(resolveXamlValue(p.VerticalOffset,instance))}
 }
 if(v&&typeof v==='object'){
  const d=v as {Kind?:string;Type?:string;Children?:unknown;HorizontalOffset?:unknown;VerticalOffset?:unknown}
  if((d.Kind??d.Type)==='TransitionCollection')return contentThemeRecipe(d.Children,instance)
  if((d.Kind??d.Type)==='ContentThemeTransition')return {x:finite(resolveXamlValue(d.HorizontalOffset,instance)),y:finite(resolveXamlValue(d.VerticalOffset,instance))}
 }
 return null
}
/** Animate replacement content, not the control's background or hit area.
 * Observe only actual child/text mutations; hover, focus and style don't replay. */
export function useContentThemeTransitions(root:Ref<HTMLElement|null>, recipe:()=>Recipe|null, animateHost=false, ignoreMutation?:(node:Node)=>boolean){
 watch([root,()=>!!recipe()],([el,enabled],_,cleanup)=>{
  if(!el||!enabled)return
  let active:Animation[]=[]
  const cancel=()=>{for(const animation of active)animation.cancel();active=[]}
  const observer=new MutationObserver(records=>{
   const interesting=(node:Node)=>node.nodeType!==Node.COMMENT_NODE&&!ignoreMutation?.(node)
   if(!records.some(r=>!ignoreMutation?.(r.target)&&(r.type==='characterData'||Array.from(r.addedNodes).some(interesting)||Array.from(r.removedNodes).some(interesting))))return
   cancel()
   const selected=recipe();if(!selected)return
   const {x,y}=selected
   if(!el.isConnected||el.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches)return
   const content=el.querySelector(':scope > .win-border-content')??el
   for(const child of animateHost?[el]:Array.from(content.children)){
    if(!(child instanceof HTMLElement||child instanceof SVGElement)||child.matches('.win-theme-shadow-visual,[aria-hidden=true]')||!child.animate||!child.getClientRects().length)continue
    const opacity=Number(getComputedStyle(child).opacity)
    active.push(child.animate([{transform:`translate(${x}px,${y}px)`,composite:'add'},{transform:'translate(0px,0px)',composite:'add'}],{duration:250,easing:'cubic-bezier(.1,.9,.2,1)'}))
    active.push(child.animate(child.hasAttribute('data-winui-fe-opacity')?[{'--winui-fe-theme-transition-alpha':0},{'--winui-fe-theme-transition-alpha':1}]:[{opacity:0},{opacity:Number.isFinite(opacity)?opacity:1}],{duration:250,easing:'cubic-bezier(.1,.9,.2,1)'}))
   }
  })
  observer.observe(el,{childList:true,characterData:true,subtree:true})
  cleanup(()=>{observer.disconnect();cancel()})
 },{flush:'post',immediate:true})
}
