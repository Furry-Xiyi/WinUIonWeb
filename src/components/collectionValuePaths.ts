import { computed, shallowRef, toRaw, watch, type ComponentInternalInstance } from 'vue'
import { resolveXamlValue, updateXamlBinding } from './xamlRuntime'
/** Resolve dot-delimited data member paths while preserving the original item. */
export function collectionPathValue(item:unknown,path:unknown):unknown {
 const name=String(path??'').trim()
 if(!name)return item
 return name.split('.').reduce<unknown>((v,key)=>v!=null?(v as Record<string,unknown>)[key]:undefined,item)
}
export function collectionDisplayValue(item:unknown,path:unknown):string {
 return String(collectionPathValue(item,path)??'')
}
export function collectionValueMatches(a:unknown,b:unknown){return Object.is(toRaw(a),toRaw(b))}
export function useCollectionPaths(props:Record<string,unknown>,instance:ComponentInternalInstance|null){
 const property=(key:string)=>{
  const source=computed(()=>resolveXamlValue(props[key],instance))
  const unset=Symbol(key),local=shallowRef<unknown>(unset)
  watch(source,()=>{local.value=unset})
  return computed({get:()=>local.value===unset?source.value:local.value,set:v=>{local.value=v;updateXamlBinding(props[key],v,instance)}})
 }
 const displayPath=property('DisplayMemberPath'),valuePath=property('SelectedValuePath'),requestedValue=property('SelectedValue')
 const valueOf=(item:unknown)=>collectionPathValue(item,valuePath.value)
 const displayOf=(item:unknown)=>collectionDisplayValue(item,displayPath.value)
 const findValue=(items:unknown[],value:unknown)=>items.findIndex(item=>collectionValueMatches(valueOf(item),value))
 return {displayPath,valuePath,requestedValue,valueOf,displayOf,findValue}
}
