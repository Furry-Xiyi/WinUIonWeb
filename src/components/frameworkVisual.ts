import { computed, cloneVNode, render, defineComponent, Fragment, getCurrentInstance, h, onBeforeUnmount, shallowReactive, shallowRef, watchEffect, type ComponentInternalInstance, type VNode } from 'vue'
import { syncFrameworkResources } from './frameworkResources'
import { createI18n, i18nKey, resolveScopedI18n, type I18n } from './i18n'
import { getVNodeChildren } from './CollectionProperties'
import { resolveXamlValue, normalizeXamlNodes, xamlNameScopeKey } from './xamlRuntime'
import { isFrameworkElementComponent, setFrameworkPropertyElement, clearFrameworkPropertyElement } from './frameworkElementBase'

const definitions={
 EntranceThemeTransition:{FromHorizontalOffset:40,FromVerticalOffset:0,IsStaggeringEnabled:true},RepositionThemeTransition:{IsStaggeringEnabled:true},ContentThemeTransition:{HorizontalOffset:0,VerticalOffset:0},
 TranslateTransform:{X:0,Y:0},RotateTransform:{Angle:0,CenterX:0,CenterY:0},ScaleTransform:{ScaleX:1,ScaleY:1,CenterX:0,CenterY:0},
 SkewTransform:{AngleX:0,AngleY:0,CenterX:0,CenterY:0},MatrixTransform:{Matrix:'1,0,0,1,0,0'},
 CompositeTransform:{CenterX:0,CenterY:0,ScaleX:1,ScaleY:1,SkewX:0,SkewY:0,Rotation:0,TranslateX:0,TranslateY:0},TransformGroup:{},
 PlaneProjection:{CenterOfRotationX:.5,CenterOfRotationY:.5,CenterOfRotationZ:0,RotationX:0,RotationY:0,RotationZ:0,LocalOffsetX:0,LocalOffsetY:0,LocalOffsetZ:0,GlobalOffsetX:0,GlobalOffsetY:0,GlobalOffsetZ:0},
 Matrix3DProjection:{ProjectionMatrix:'1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1'},
 CompositeTransform3D:{CenterX:0,CenterY:0,CenterZ:0,ScaleX:1,ScaleY:1,ScaleZ:1,RotationX:0,RotationY:0,RotationZ:0,TranslateX:0,TranslateY:0,TranslateZ:0},
 PerspectiveTransform3D:{Depth:1000,OffsetX:0,OffsetY:0},ScalarTransition:{Duration:'0:0:0.2'},Vector3Transition:{Duration:'0:0:0.2',Components:'All'}
} as const
type TransformName=keyof typeof definitions
function transformComponent(name:TransformName){
 const defaults=definitions[name] as Record<string,unknown>
 return defineComponent({
  name,__frameworkTransformKind:name,inheritAttrs:false,
  props:Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,{type:[String,Number,Object,Array],default:v}])),
  setup(props,{slots,expose}){
    const i=getCurrentInstance(),overrides=shallowRef<Record<string,unknown>>({})
    const api=Object.fromEntries(Object.keys(defaults).map(key=>[key,computed({get:()=>key in overrides.value?overrides.value[key]:resolveXamlValue(props[key],i),set:value=>{overrides.value={...overrides.value,[key]:value}}})]))
    expose(api);return ()=>h(Fragment,slots.default?.()??[])
  }
 })
}
export const PlaneProjection=transformComponent('PlaneProjection')
export const Matrix3DProjection=transformComponent('Matrix3DProjection')
export const CompositeTransform3D=transformComponent('CompositeTransform3D')
export const PerspectiveTransform3D=transformComponent('PerspectiveTransform3D')
export const ScalarTransition=transformComponent('ScalarTransition')
export const Vector3Transition=transformComponent('Vector3Transition')
export const TranslateTransform=transformComponent('TranslateTransform')
export const RotateTransform=transformComponent('RotateTransform')
export const ScaleTransform=transformComponent('ScaleTransform')
export const SkewTransform=transformComponent('SkewTransform')
export const MatrixTransform=transformComponent('MatrixTransform')
export const CompositeTransform=transformComponent('CompositeTransform')
const TransformChildren=defineComponent({name:'TransformGroup.Children',setup:(_, {slots})=>()=>h(Fragment,slots.default?.()??[])})
export const TransformGroup=Object.assign(transformComponent('TransformGroup'),{Children:TransformChildren})
const kind=(node:VNode)=> (node.type as {__frameworkTransformKind?:string;__geometryKind?:string;name?:string})?.__frameworkTransformKind ??
 (node.type as {__geometryKind?:string})?.__geometryKind ?? (node.type as {name?:string})?.name
type Declaration={kind?:string;props:Record<string,unknown>;children:Declaration[]}
const capture=(nodes:VNode[]):Declaration[]=>nodes.filter(n=>n&&typeof n==='object').map(n=>({kind:kind(n),props:{...n.props},children:capture(getVNodeChildren(n))}))
function descriptor(declaration:Declaration,i:ComponentInternalInstance):Record<string,unknown>|undefined{
 const name=declaration.kind
 if(name==='ThemeShadow')return {Kind:name}
 if(name==='TransitionCollection')return {Kind:name,Children:declaration.children.map(n=>descriptor(n,i)).filter(Boolean)}
 if(name==='TransformGroup')return {Kind:name,Children:declaration.children.flatMap(n=>n.kind==='TransformGroup.Children'?n.children:[n]).map(n=>descriptor(n,i)).filter(Boolean)}
 if(!name||(!(name in definitions)&&name!=='RectangleGeometry'))return declaration.children.map(n=>descriptor(n,i)).find(Boolean)
 const named=String(declaration.props['x:Name']??declaration.props['data-xaml-ref']??'')
 const scope=i.provides?.[xamlNameScopeKey] as Record<string,Record<string,unknown>>|undefined
 const fields=name==='RectangleGeometry'?{Rect:'0,0,0,0'}:definitions[name as TransformName]
 return {Kind:name,...Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,named&&scope?.[named]?.[k]!==undefined?scope[named][k]:resolveXamlValue(declaration.props[k]??v,i)]))}
}
export function createVisualProperty(ownerName:string,property:VisualProperty){
 return defineComponent({
  name:ownerName+'.'+property,__frameworkVisualProperty:property,
  setup(_,{slots}){
   const i=getCurrentInstance()!, token={}
   let owner=i.parent, nearest:ComponentInternalInstance|null=null
   while(owner){
    if(isFrameworkElementComponent(owner.type)){
      nearest??=owner
      const type=owner.type as {name?:string;__name?:string}
      if(ownerName==='UIElement'||(type.name??type.__name)===ownerName)break
    }
    owner=owner.parent
   }
   owner??=nearest
   const target=owner, declarations=shallowRef<Declaration[]>([])
   let previous=''
   watchEffect(()=>{
    if(!target)return
    const value=property.endsWith('Transitions')?{Kind:'TransitionCollection',Children:declarations.value.map(n=>descriptor(n,i)).filter(Boolean)}:declarations.value.map(n=>descriptor(n,i)).find(Boolean)??null
    const signature=JSON.stringify(value)
    if(signature!==previous){previous=signature;setFrameworkPropertyElement(target,property,token,value)}
   },{flush:'post'})
   onBeforeUnmount(()=>{if(target)clearFrameworkPropertyElement(target,property,token)})
   return ()=>{const nodes=slots.default?.()??[];declarations.value=capture(nodes);return h(Fragment,nodes)}
  }
 })
}
// A structural property must never take up the content slot. This handles
// single-child Border, shapes, panels and templates using the same slot path.
export const visualPropertyNames=['Clip','RenderTransform','Projection','Transform3D','Shadow','ContextFlyout','Resources','OpacityTransition','RotationTransition','TranslationTransition','ScaleTransition','Transitions','ChildrenTransitions','ChildTransitions'] as const
type VisualProperty=typeof visualPropertyNames[number]
type SlotState={slot:Function,wrapper:Function,active:Map<VisualProperty,object>,names:Map<string,{value:Record<string,unknown>;last:Record<string,unknown>}>,disposed:boolean,queued:boolean,declarations:Map<VisualProperty,Declaration[]>,contextNode?:VNode,contextHost?:HTMLElement,contextController?:unknown,stop?:()=>void}
const slotStates=new WeakMap<ComponentInternalInstance,SlotState>()
function syncNamedDeclarations(i:ComponentInternalInstance,state:SlotState,declarations:Declaration[]){
 const names=i.provides?.[xamlNameScopeKey] as Record<string,unknown>|undefined
 for(const node of declarations){
  const name=String(node.props['x:Name']??node.props['data-xaml-ref']??'')
  if(name&&names&&node.kind&&(node.kind==='RectangleGeometry'||node.kind in definitions)){
   const defaults=node.kind==='RectangleGeometry'?{Rect:'0,0,0,0'}:definitions[node.kind as TransformName]
   let entry=state.names.get(name)
   if(!entry){entry={value:shallowReactive<Record<string,unknown>>({}),last:{}};state.names.set(name,entry);names[name]=entry.value}
   for(const [key,initial] of Object.entries(defaults)){
    const raw=resolveXamlValue(node.props[key]??initial,i)
    if(!Object.is(entry.last[key],raw)||!(key in entry.value)){entry.last[key]=raw;entry.value[key]=raw}
   }
  }
  syncNamedDeclarations(i,state,node.children)
 }
}
function reconcileContext(i:ComponentInternalInstance,state:SlotState){
 const node=state.contextNode
 const token=state.active.get('ContextFlyout')??{}
 if(!node){
  if(state.contextHost){(state.contextController as {Hide?:()=>void}|undefined)?.Hide?.();render(null,state.contextHost);state.contextHost.remove();state.contextHost=undefined;state.contextController=undefined}
  if(state.active.has('ContextFlyout')){clearFrameworkPropertyElement(i,'ContextFlyout',token);state.active.delete('ContextFlyout')}
  return
 }
 if(!state.contextHost){
  const host=document.createElement('div');host.className='win-framework-context-host'
  host.style.cssText='position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;'
  document.body.append(host);state.contextHost=host
 }
 const normalized=normalizeXamlNodes([node],i)[0]
 if(!normalized)return
 const mounted=cloneVNode(normalized)
 const scoped=resolveScopedI18n(i,(i.provides[i18nKey] as I18n|undefined)??createI18n())
 mounted.appContext={...i.appContext,provides:Object.assign(Object.create(i.provides),{[i18nKey]:scoped})}
 render(mounted,state.contextHost)
 const controller=mounted.component?.exposed??mounted.component?.proxy
 state.contextController=controller
 if(controller){state.active.set('ContextFlyout',token);setFrameworkPropertyElement(i,'ContextFlyout',token,controller)}
}
function reconcileVisualSlots(i:ComponentInternalInstance,state:SlotState){
 if(state.disposed)return
 reconcileContext(i,state)
 state.stop?.()
 state.stop=watchEffect(()=>{
  if(state.disposed)return
  for(const [key,list] of state.declarations){
   syncNamedDeclarations(i,state,list)
   const token=state.active.get(key)??{}
   state.active.set(key,token)
   setFrameworkPropertyElement(i,key,token,key.endsWith('Transitions')?{Kind:'TransitionCollection',Children:list.map(n=>descriptor(n,i)).filter(Boolean)}:list.map(n=>descriptor(n,i)).find(Boolean)??null)
  }
  for(const [key,token] of state.active)if(key!=='ContextFlyout'&&!state.declarations.has(key)){clearFrameworkPropertyElement(i,key,token);state.active.delete(key)}
 },{flush:'post'})
}
export function installVisualPropertySlot(i:ComponentInternalInstance){
 const slot=i.slots.default
 if(!slot)return
 const previous=slotStates.get(i)
 if(previous?.wrapper===slot)return
 const state:SlotState=previous??{slot,wrapper:slot,active:new Map(),names:new Map(),disposed:false,queued:false,declarations:new Map()}
 state.slot=slot
 const wrapped=(...args:unknown[])=>{
  const nodes=slot(...args)
  const declarations=new Map<VisualProperty,Declaration[]>()
  const resources:VNode[]=[]
  let contextNode:VNode|undefined
  const filter=(list:VNode[]):VNode[]=>list.filter(node=>{
   const key=(node?.type as {__frameworkVisualProperty?:VisualProperty})?.__frameworkVisualProperty
   const type=node?.type as {name?:string;__name?:string;__xamlResourceProperty?:string;__gridResourcesProperty?:boolean}
   if(key==='Resources'||type?.__xamlResourceProperty==='resources'||type?.__gridResourcesProperty||(type?.name??type?.__name??'').endsWith('.Resources')){
     resources.push(node);return key!=='Resources'
   }
   if(!key)return true
   if(key==='ContextFlyout'){contextNode=getVNodeChildren(node).find(child=>typeof child.type==='object');return false}
   declarations.set(key,capture(getVNodeChildren(node)));return false
  })
  const visible=filter(nodes)
  syncFrameworkResources(i,resources)
  const hasContextChanged=state.contextNode!==contextNode
  state.contextNode=contextNode
  if(declarations.size||state.active.size||hasContextChanged){
   state.declarations=declarations
   if(!state.queued){state.queued=true;queueMicrotask(()=>{state.queued=false;reconcileVisualSlots(i,state)})}
  }
  return visible
 }
 Object.assign(wrapped,slot)
 state.wrapper=wrapped;slotStates.set(i,state);i.slots.default=wrapped
}
export function disposeVisualPropertySlot(i:ComponentInternalInstance){
 const state=slotStates.get(i);if(!state)return
 state.disposed=true;state.stop?.()
 if(state.contextHost){(state.contextController as {Hide?:()=>void}|undefined)?.Hide?.();render(null,state.contextHost);state.contextHost.remove()}
 const names=i.provides?.[xamlNameScopeKey] as Record<string,unknown>|undefined
 if(names)for(const [name,entry] of state.names)if(names[name]===entry.value)delete names[name]
 for(const [key,token] of state.active)clearFrameworkPropertyElement(i,key,token)
 slotStates.delete(i)
}
const nums=(value:unknown,keys?:string[])=>{
 const parts=Array.isArray(value)?value:typeof value==='string'?value.trim().split(/[,\s]+/):value&&typeof value==='object'&&keys?keys.map(k=>(value as Record<string,unknown>)[k]):[]
 const values=parts.map(Number)
 return values.every(Number.isFinite)?values:undefined
}
const field=(o:Record<string,unknown>,key:string,fallback=0)=>Number.isFinite(Number(o[key]))?Number(o[key]):fallback
export function rectangleClip(value:unknown):string|undefined{
 const o=value as Record<string,unknown>|null
 const data=o&&typeof o==='object'&&!Array.isArray(o)&&'Rect'in o?o.Rect:value
 const n=nums(data,['X','Y','Width','Height'])
 if(!n||n.length!==4||n[2]!<0||n[3]!<0)return
 const [x,y,w,h]=n as [number,number,number,number]
 return `polygon(${x}px ${y}px, ${x+w}px ${y}px, ${x+w}px ${y+h}px, ${x}px ${y+h}px)`
}
export function matrixTransform(value:unknown):string|undefined{
 const keys=Array.from({length:16},(_,i)=>'M'+(Math.floor(i/4)+1)+(i%4+1))
 const n=nums(value,keys)
 if(n?.length===16)return 'matrix3d('+n.join(',')+')'
}
export function renderTransform(value:unknown):string|undefined{
 if(!value||typeof value!=='object')return
 const o=value as Record<string,unknown>
 const kind=String(o.Kind??o.Type??('Matrix'in o?'MatrixTransform':'ScaleX'in o?'ScaleTransform':'Angle'in o?'RotateTransform':'X'in o?'TranslateTransform':''))
 const f=(k:string,initial=0)=>field(o,k,initial)
 const cx=f('CenterX'),cy=f('CenterY')
 const at=(transform:string)=>cx||cy?`translate(${cx}px,${cy}px) ${transform} translate(${-cx}px,${-cy}px)`:transform
 switch(kind){
  case 'TranslateTransform':return `translate(${f('X')}px,${f('Y')}px)`
  case 'RotateTransform':return at(`rotate(${f('Angle')}deg)`)
  case 'ScaleTransform':return at(`scale(${f('ScaleX',1)},${f('ScaleY',1)})`)
  case 'SkewTransform':return at(`skew(${f('AngleX')}deg,${f('AngleY')}deg)`)
  case 'CompositeTransform':return `translate(${f('TranslateX')}px,${f('TranslateY')}px) `+at(`rotate(${f('Rotation')}deg) skew(${f('SkewX')}deg,${f('SkewY')}deg) scale(${f('ScaleX',1)},${f('ScaleY',1)})`)
  case 'MatrixTransform':{const n=nums(o.Matrix,['M11','M12','M21','M22','OffsetX','OffsetY']);return n?.length===6?'matrix('+n.join(',')+')':undefined}
  case 'TransformGroup':return Array.isArray(o.Children)?[...o.Children].reverse().map(renderTransform).filter(Boolean).join(' '):undefined
 }
}
/** XAML 3-D geometry is rendered by browser transforms, not native composition. */
export function projectionTransform(value:unknown):string|undefined{
 if(!value||typeof value!=='object')return
 const o=value as Record<string,unknown>,f=(k:string,d=0)=>field(o,k,d)
 if(o.Kind==='Matrix3DProjection'||'ProjectionMatrix'in o){
  const raw=o.ProjectionMatrix
  if(raw&&typeof raw==='object'&&!Array.isArray(raw)){
   const m=raw as Record<string,unknown>
   return matrixTransform({...m,M41:m.M41??m.OffsetX,M42:m.M42??m.OffsetY,M43:m.M43??m.OffsetZ})
  }
  return matrixTransform(raw)
 }
 if(o.Kind!=='PlaneProjection'&&o.Type!=='PlaneProjection')return
 const x=f('CenterOfRotationX',.5)*100,y=f('CenterOfRotationY',.5)*100,z=f('CenterOfRotationZ')
 return `translate(50%,50%) perspective(1000px) translate(-50%,-50%) translate3d(${f('GlobalOffsetX')}px,${f('GlobalOffsetY')}px,${f('GlobalOffsetZ')}px) translate3d(${x}%,${y}%,${z}px) rotateZ(${f('RotationZ')}deg) rotateY(${f('RotationY')}deg) rotateX(${f('RotationX')}deg) translate3d(${-x}%,${-y}%,${-z}px) translate3d(${f('LocalOffsetX')}px,${f('LocalOffsetY')}px,${f('LocalOffsetZ')}px)`
}
export function spatialTransform(value:unknown):{transform?:string;perspective?:string;origin?:string}|undefined{
 if(!value||typeof value!=='object')return
 const o=value as Record<string,unknown>,f=(k:string,d=0)=>field(o,k,d)
 const kind=o.Kind??o.Type
 if(kind==='PerspectiveTransform3D'){
  const depth=f('Depth',1000)
  if(depth<=0)return
  return {perspective:depth+'px',origin:`calc(50% + ${f('OffsetX')}px) calc(50% + ${f('OffsetY')}px)`}
 }
 if(kind!=='CompositeTransform3D')return
 const x=f('CenterX'),y=f('CenterY'),z=f('CenterZ')
 return {transform:`translate3d(${f('TranslateX')}px,${f('TranslateY')}px,${f('TranslateZ')}px) translate3d(${x}px,${y}px,${z}px) rotateZ(${f('RotationZ')}deg) rotateY(${f('RotationY')}deg) rotateX(${f('RotationX')}deg) scale3d(${f('ScaleX',1)},${f('ScaleY',1)},${f('ScaleZ',1)}) translate3d(${-x}px,${-y}px,${-z}px)`}
}
const effects=new WeakMap<Element,{value:string,animation:Animation}>()
export function applyVisualTransform(root:Element,transform:string|undefined){
 const old=effects.get(root)
 if(old?.value===transform)return
 old?.animation.cancel();effects.delete(root)
 if(!transform)return
 // A paused additive effect composes with actual underlying template transforms.
 const effect=root.animate([{transform,composite:'add'},{transform,composite:'add'}],{duration:1,fill:'both'})
 effect.pause();effect.currentTime=0;effects.set(root,{value:transform,animation:effect})
}

