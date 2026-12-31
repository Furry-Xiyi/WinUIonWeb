import {computed,isVNode,shallowRef,watch,type ComponentInternalInstance,type VNode} from 'vue'
import {getCollectionProperty,getVNodeChildren} from './CollectionProperties'
import {originalXamlProps,resolveXamlResourceObject,resolveXamlValue,updateXamlBinding} from './xamlRuntime'
import {xamlResourceDictionaryKey} from './xamlResourceScope'
import {selectContentTemplate} from './contentTemplateSelector'
export function useGroupStyles(source:()=>unknown,nodes:()=>VNode[],groups:()=>unknown[],getItems:(g:unknown)=>unknown[],owner:ComponentInternalInstance|null){
 const resolve=(v:unknown):unknown=>{
  const key=typeof v==='string'?v.match(/^\{(?:StaticResource|ThemeResource)\s+([^}]+)\}$/)?.[1]:undefined
  return key?(owner?.provides?.[xamlResourceDictionaryKey] as Record<string,unknown>|undefined)?.[key]??resolveXamlResourceObject(key,owner):resolveXamlValue(v,owner)
 }
 const unset=Symbol('GroupStyleSelectorUnset'),local=shallowRef<unknown>(unset)
 watch(()=>resolve(source()),()=>{local.value=unset})
 const marker=(name:string)=>nodes().find(n=>getCollectionProperty(n)===name)
 const Selector=computed({get:()=>local.value===unset?resolve(source())??(marker('groupStyleSelector')?getVNodeChildren(marker('groupStyleSelector')!)[0]:null):resolve(local.value),set:v=>{local.value=v;updateXamlBinding(source(),v,owner)}})
 const staticStyle=()=>{const m=marker('groupStyle');return m?getVNodeChildren(m)[0]:undefined}
 const styleProps=(style:unknown)=>isVNode(style)?originalXamlProps(style):style&&typeof style==='object'?style as Record<string,unknown>:{}
 const select=(group:unknown)=>{
  const selector=Selector.value
  const o=styleProps(selector),fn=typeof selector==='function'?selector:resolve(o.SelectGroupStyle??o.SelectGroupStyleCore)
  return resolve(typeof fn==='function'?fn.call(o,group,0):undefined)??staticStyle()
 }
 const styles=computed(()=>new Map(groups().map(g=>[g,select(g)])))
 const prop=(style:unknown,name:string,markerName:string)=>{
  const raw=styleProps(style)[name]
  if(raw!==undefined)return resolve(raw)
  const node=isVNode(style)?getVNodeChildren(style).find(n=>getCollectionProperty(n)===markerName):undefined
  // getVNodeChildren unwraps DataTemplate, so use raw VNode children when the
  // explicit wrapper itself is a template property.
  if(!node)return undefined
  const rawChildren=Array.isArray(node.children)?node.children:(node.children as {default?:()=>VNode[]}|null)?.default?.()
  return rawChildren?.[0]
 }
 const template=(g:unknown)=>{
  const style=styles.value.get(g)
  const t=prop(style,'HeaderTemplate','groupStyleHeaderTemplate')
  const selector=prop(style,'HeaderTemplateSelector','groupStyleHeaderTemplateSelector')
  return t??selectContentTemplate(selector,g,owner,resolve)
 }
 const visibleGroups=computed(()=>groups().filter(g=>{
  const style=styles.value.get(g),hide=resolve(styleProps(style).HidesIfEmpty)
  return !(String(hide).toLowerCase()==='true'&&!getItems(g).length)
 }))
 const panel=(g:unknown)=>prop(styles.value.get(g),'Panel','groupStylePanel')
 return{Selector,template,visibleGroups,panel}
}
