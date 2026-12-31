import {computed,shallowReactive,shallowRef,unref,type ComponentInternalInstance,type VNode,type ComputedRef,type ShallowRef} from 'vue'
import {xamlResourceDictionaryKey} from './xamlResourceScope'
import {xamlPrimitiveResourceKey,primitiveResourceScope} from './xamlPrimitives'
import {xamlBrushResourceKey} from './brushCore'
import {collectXamlResources,xamlResourceNodesEqual,useXamlBrushResources} from './xamlBrushResources'
import {getVNodeChildren} from './CollectionProperties'
import {resolveXamlValue} from './xamlRuntime'
type State={nodes:ShallowRef<VNode[]>,entries:Record<string,VNode>,direct:Record<string,unknown>,dictionary:boolean,primitive:boolean,primitiveSignature:string,brushSignature:Record<string,VNode>,brushSync?:ReturnType<typeof useXamlBrushResources>['sync']}
const states=new WeakMap<ComponentInternalInstance,State>()
const hasOwn=(i:ComponentInternalInstance,key:symbol)=>i.provides!==i.parent?.provides&&Object.prototype.hasOwnProperty.call(i.provides,key)
export function provideFrameworkResources(i:ComponentInternalInstance):Record<PropertyKey,unknown>{
 if(!i.slots.default&&!Object.keys(i.vnode.props??{}).some(k=>k.toLowerCase()==='resources'))return {}
 if(states.has(i))return {}
 const inherited=i.parent?.provides?.[xamlResourceDictionaryKey] as Record<string,unknown>|undefined
 const nodes=shallowRef<VNode[]>([]),entries=shallowReactive<Record<string,VNode>>({}),direct=shallowReactive<Record<string,unknown>>({})
 const resources:Record<PropertyKey,unknown>={}
 const dictionary=!hasOwn(i,xamlResourceDictionaryKey),primitive=!hasOwn(i,xamlPrimitiveResourceKey)
 if(dictionary)resources[xamlResourceDictionaryKey]=new Proxy({},{
  get:(_,key)=>typeof key==='string'?(key in direct?direct[key]:key in entries?entries[key]:inherited?.[key]):undefined,
  has:(_,key)=>key in direct||key in entries||!!inherited&&key in inherited,
  ownKeys:()=>[...new Set([...Object.keys(inherited??{}),...Object.keys(entries),...Object.keys(direct)])],
  getOwnPropertyDescriptor:(_,key)=>({configurable:true,enumerable:true,value:typeof key==='string'?(direct[key]??entries[key]??inherited?.[key]):undefined})
 })
 if(primitive){
  const inheritedPrimitive=i.parent?.provides?.[xamlPrimitiveResourceKey] as ComputedRef<Record<string,unknown>>|undefined
  const primitive=primitiveResourceScope(()=>nodes.value,inheritedPrimitive)
  resources[xamlPrimitiveResourceKey]=computed(()=>({...unref(primitive),...direct}))
 }
 const brushSync=!hasOwn(i,xamlBrushResourceKey)?useXamlBrushResources(i).sync:undefined
 states.set(i,{nodes,entries,direct,brushSync,dictionary,primitive,primitiveSignature:'',brushSignature:{}})
 return resources
}
export function syncFrameworkResources(i:ComponentInternalInstance,nodes?:VNode[]){
 const state=states.get(i);if(!state)return
 const rawKey=Object.keys(i.vnode.props??{}).find(k=>k.toLowerCase()==='resources')
 const raw=rawKey?resolveXamlValue(i.vnode.props?.[rawKey],i):undefined
 const values=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw as Record<string,unknown>:{}
 for(const key of Object.keys(state.direct))if(!(key in values))delete state.direct[key]
 for(const [key,value] of Object.entries(values))if(state.direct[key]!==value)state.direct[key]=value
 if(!nodes)return
 // Keep only the relevant generic layers. Existing Grid/Border/ListView resource
 // hosts already manage their own VNode collections, including live commands.
 if(state.primitive){
  const signature=JSON.stringify(primitiveResourceScope(()=>nodes).value)
  if(signature!==state.primitiveSignature){state.primitiveSignature=signature;state.nodes.value=nodes}
 }
 if(!state.dictionary&&!state.brushSync)return
 const result:Record<string,VNode>={}
 for(const node of nodes)collectXamlResources(getVNodeChildren(node),result)
 if(state.dictionary){
  // Existing panel scopes expose their implicit/named styles here. Do not
  // duplicate live control collections from their dedicated resource hosts.
  const ownGeneric=nodes.some(node=>(node.type as {__frameworkVisualProperty?:string})?.__frameworkVisualProperty==='Resources')
  const dictionary=ownGeneric?result:Object.fromEntries(Object.entries(result).filter(([,node])=>['Style','DataTemplate','ControlTemplate'].includes((node.type as {name?:string})?.name??'')))
  for(const key of Object.keys(state.entries))if(!(key in dictionary))delete state.entries[key]
  for(const [key,node] of Object.entries(dictionary))if(!xamlResourceNodesEqual(state.entries[key],node))state.entries[key]=node
 }
 if(state.brushSync){
  const brushes=Object.fromEntries(Object.entries(result).filter(([,node])=>!!(node.type as {__xamlBrush?:boolean;__xamlDependencyObject?:boolean}).__xamlBrush||!!(node.type as {__xamlDependencyObject?:boolean}).__xamlDependencyObject))
  if(Object.keys(brushes).length!==Object.keys(state.brushSignature).length||Object.entries(brushes).some(([key,node])=>!xamlResourceNodesEqual(state.brushSignature[key],node))){
   state.brushSignature=brushes;state.brushSync(brushes)
  }
 }
}
