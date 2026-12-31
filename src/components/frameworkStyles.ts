import {Fragment,isVNode,type VNode,type ComponentInternalInstance} from 'vue'
import {resolveXamlValue,originalXamlProps} from './xamlRuntime'
import {xamlResourceDictionaryKey} from './xamlResourceScope'
import {getVNodeChildren} from './CollectionProperties'
type StyleDescriptor={Key?:unknown;TargetType?:unknown;BasedOn?:unknown;Setters?:Record<string,unknown>|{Property?:string;Value?:unknown}[]}
type StyleResult={setters:Record<string,unknown>;base?:string}
const name=(node:VNode)=>typeof node.type==='string'?node.type:(node.type as {name?:string;__name?:string})?.name??(node.type as {__name?:string})?.__name
const typeName=(value:unknown)=>String(value??'').replace(/^\{\s*x:Type\s+|\}$/g,'').split(':').pop()??''
const matching=(target:string,control:string)=>!target||target===control||['Control','FrameworkElement','UIElement','DependencyObject'].includes(target)
function lookup(source:unknown,i:ComponentInternalInstance|null):unknown{
 if(typeof source!=='string')return source
 const key=source.match(/^\{\s*(?:StaticResource|ThemeResource)\s+([^\s}]+)\s*\}$/i)?.[1]??source.match(/^var\(--([^,)]+)\)$/)?.[1]??source
 const dictionary=i?.provides?.[xamlResourceDictionaryKey] as Record<string,unknown>|undefined
 if(dictionary&&key in dictionary)return dictionary[key]
 return resolveXamlValue(source,i)
}
export function resolveFrameworkStyle(source:unknown,i:ComponentInternalInstance|null,control:string,seen=new Set<unknown>()):StyleResult|undefined{
 if(source===undefined){const dict=i?.provides?.[xamlResourceDictionaryKey] as Record<string,unknown>|undefined;source=dict?.['@implicit:'+control]}
 if(source==null||seen.has(source))return
 seen.add(source)
 const value=lookup(source,i)
 if(value!==source&&seen.has(value))return
 if(value!==source)seen.add(value)
 if(typeof value==='string'){
  const base=String(source).match(/^\{\s*(?:StaticResource|ThemeResource)\s+([^\s}]+)\s*\}$/i)?.[1]??value
  return seen.size>2?{setters:{},base}:undefined
 }
 let basedOn:unknown, semanticBase:string|undefined, setters:Record<string,unknown>={}
 if(isVNode(value)&&name(value)==='Style'){
  const props=originalXamlProps(value)
  if(!matching(typeName(props.TargetType),control))return
  basedOn=props.BasedOn
  const visit=(nodes:VNode[])=>{for(const node of nodes){
   if(node.type===Fragment||name(node)==='Style.Setters'){visit(getVNodeChildren(node));continue}
   const props=originalXamlProps(node)
   if(name(node)==='Setter'&&typeof props.Property==='string'){
    if(props.Value!==undefined)setters[props.Property]=props.Value
    else {const child=getVNodeChildren(node).find(n=>name(n)==='Setter.Value');const value=child?getVNodeChildren(child)[0]:getVNodeChildren(node)[0];if(value)setters[props.Property]=value}
   }
  }}
  visit(getVNodeChildren(value))
 }else if(value&&typeof value==='object'&&'Setters'in value){
  const descriptor=value as StyleDescriptor
  if(!matching(typeName(descriptor.TargetType),control))return
  basedOn=descriptor.BasedOn
  // Gallery's token templates have their own combined visual states.
  // Retain their semantic template after expanding resource setters.
  if ((control==='SelectorBar'&&descriptor.Key==='TokenViewSelectorBarStyle')||(control==='SelectorBarItem'&&descriptor.Key==='TokenViewSelectorBarItemStyle'))semanticBase='{StaticResource '+descriptor.Key+'}'
  if(Array.isArray(descriptor.Setters)){for(const setter of descriptor.Setters){if(setter.Property)setters[setter.Property]=setter.Value}}
  else setters={...descriptor.Setters}
 }else return
 const base=basedOn==null?undefined:resolveFrameworkStyle(basedOn,i,control,seen)
 return {setters:{...base?.setters,...setters},base:semanticBase??base?.base}
}
