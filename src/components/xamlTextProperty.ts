import { Comment, defineComponent, Fragment, Text, type VNode } from 'vue'
import { originalXamlProps, createXamlObjectBinding } from './xamlRuntime'

// Object-element spelling of the existing XAML binding markup extension.
export const Binding = defineComponent({ name: 'Binding', __xamlBinding: true, setup: () => () => null })
export const textProperty = (owner: string, property: string) => defineComponent({
  name: owner + '.' + property, __xamlTextProperty: property, setup: () => () => null
})
export const isTextProperty = (node: VNode) => Boolean((node.type as {__xamlTextProperty?:string})?.__xamlTextProperty)
const children = (node: VNode): VNode[] => Array.isArray(node.children) ? node.children as VNode[]
  : (node.children as {default?:()=>VNode[]} | null)?.default?.() ?? []
const nodeText = (node: VNode): string => node.type === Text || typeof node.children === 'string'
  ? String(node.children ?? '') : children(node).map(nodeText).join('')
const findProperty = (nodes: VNode[], property: string): VNode|undefined => {
  for(const node of nodes){
    if((node.type as {__xamlTextProperty?:string})?.__xamlTextProperty===property)return node
    if(node.type===Fragment){const found=findProperty(children(node),property);if(found)return found}
  }
}
export function readTextProperty(nodes: VNode[], property: string, fallback: unknown): unknown {
  const element=findProperty(nodes,property)
  if(!element)return fallback
  const entries=children(element).filter(n=>n.type!==Comment&&(n.type!==Text||String(n.children??'').trim()))
  const first=entries[0]
  if(first && (first.type as {__xamlBinding?:boolean})?.__xamlBinding){
    const props=originalXamlProps(first)
    const keys=['Path','Mode','ElementName','RelativeSource','Source','Converter','ConverterParameter','FallbackValue','TargetNullValue','UpdateSourceTrigger','BindBack']
    return createXamlObjectBinding(Object.fromEntries(keys.filter(key=>Object.prototype.hasOwnProperty.call(props,key)).map(key=>[key,props[key]])))
  }
  return entries.map(nodeText).join('')
}
