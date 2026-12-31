import { isVNode, type ComponentInternalInstance } from 'vue'
import { originalXamlProps, resolveXamlValue } from './xamlRuntime'

/** Evaluate the application's selector; never guess a template from item fields.
 * JS equivalents may be functions or objects implementing SelectTemplate/Core.
 * A structurally declared DataTemplateSelector can carry the same bound callback.
 */
export function selectContentTemplate(selector:unknown,item:unknown,owner:ComponentInternalInstance|null,resolve:(value:unknown)=>unknown= v=>resolveXamlValue(v,owner)){
 if(!selector)return undefined
 const container=owner?.exposeProxy??owner?.proxy??null
 let chosen:unknown
 if(typeof selector==='function')chosen=selector(item,container)
 else if(typeof selector==='object'){
  const candidate=isVNode(selector)?originalXamlProps(selector):selector as Record<string,unknown>
  const select=resolve(candidate.SelectTemplate??candidate.SelectTemplateCore)
  if(typeof select==='function')chosen=select.call(candidate,item,container)
 }
 return chosen==null?undefined:resolve(chosen)
}
