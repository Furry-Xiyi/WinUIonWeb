import { computed, defineComponent, Fragment, h, isVNode, shallowRef, watch, type VNode, type ComponentInternalInstance } from 'vue'
import ContentPresenter from './ContentPresenter.vue'
import { getCollectionProperty, getVNodeChildren } from './CollectionProperties'
import { normalizeXamlNodes, resolveXamlValue, updateXamlBinding } from './xamlRuntime'
type Name='Header'|'Footer'|'HeaderTemplate'|'FooterTemplate'|'HeaderTransitions'|'FooterTransitions'
const names=['Header','Footer','HeaderTemplate','FooterTemplate','HeaderTransitions','FooterTransitions'] as const
const unset=Symbol('unset')
/** Header/footer are sibling content presenters, never items or group headers. */
export function useCollectionAdornments(props:Record<string,unknown>,readNodes:()=>VNode[],instance:ComponentInternalInstance|null){
 const declared=computed(()=>{
  const result:Partial<Record<Name,VNode[]>>={}
  const visit=(nodes:VNode[])=>{for(const node of nodes){
    if(node.type===Fragment){visit(getVNodeChildren(node));continue}
    const kind=getCollectionProperty(node)
    const name=names.find(n=>n[0].toLowerCase()+n.slice(1)===kind)
    if(name)result[name]=getVNodeChildren(node)
  }}
  visit(readNodes());return result
 })
 const property=(name:Name)=>{
  const local=shallowRef<unknown>(unset),source=computed(()=>{
   const raw=props[name]
   // Leave object-resource expressions intact for the actual ContentPresenter,
   // whose resource lookup handles DataTemplate and TransitionCollection.
   return typeof raw==='string'&&/^\{(?:StaticResource|ThemeResource)\s+[^}]+\}$/.test(raw)&& (name.endsWith('Template')||name.endsWith('Transitions'))?raw:resolveXamlValue(raw,instance)
  })
  watch(source,()=>{local.value=unset})
  return computed({get:()=>{
   if(local.value!==unset)return local.value
   const nodes=declared.value[name]
   if(nodes?.length)return name.endsWith('Transitions')?nodes:name.endsWith('Template')?nodes[0]:nodes.length===1?nodes[0]:nodes
   return source.value
  },set:value=>{local.value=value;updateXamlBinding(props[name],value,instance)}})
 }
 const Header=property('Header'),Footer=property('Footer'),HeaderTemplate=property('HeaderTemplate'),FooterTemplate=property('FooterTemplate'),HeaderTransitions=property('HeaderTransitions'),FooterTransitions=property('FooterTransitions')
 const isPresent=(v:unknown)=>v!==undefined&&v!==null
 const createOutlet=(position:'Header'|'Footer')=>{
  const content=position==='Header'?Header:Footer,template=position==='Header'?HeaderTemplate:FooterTemplate,transitions=position==='Header'?HeaderTransitions:FooterTransitions
  return defineComponent({name:'Collection'+position+'Outlet',setup:()=>()=>{
   const value=content.value,t=template.value,transition=transitions.value
   if(!isPresent(value)&&!isPresent(t))return null
   if((isVNode(value)||Array.isArray(value)&&value.every(isVNode))&&!t){
    const nodes=Array.isArray(value)?value:[value as VNode]
    if(!transition)return h(Fragment,normalizeXamlNodes(nodes,instance))
    return h(ContentPresenter,{ContentTransitions:transition},{default:()=>normalizeXamlNodes(nodes,instance)})
   }
   return h(ContentPresenter,{Content:value,ContentTemplate:t,ContentTransitions:transition})
  }})
 }
 return {HeaderOutlet:createOutlet('Header'),FooterOutlet:createOutlet('Footer'),hasHeader:computed(()=>isPresent(Header.value)||isPresent(HeaderTemplate.value)),hasFooter:computed(()=>isPresent(Footer.value)||isPresent(FooterTemplate.value)),api:{Header,Footer,HeaderTemplate,FooterTemplate,HeaderTransitions,FooterTransitions}}
}
