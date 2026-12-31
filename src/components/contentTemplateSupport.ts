import { defineComponent, Fragment, h, isVNode, type ComponentInternalInstance, type VNode } from 'vue'
import { getVNodeChildren } from './CollectionProperties'
import { normalizeXamlNodes, resolveXamlValue, xamlTemplateComponent } from './xamlRuntime'

export const createContentProperty = (owner: string, property: string) => defineComponent({
  name: owner + '.' + property, __xamlContentProperty: property, setup: () => () => null
})

export const contentPropertyNodes = (nodes: VNode[], property: string): VNode[] | undefined => {
  const flattened = nodes.flatMap(node => node?.type === Fragment && Array.isArray(node.children) ? node.children as VNode[] : [node])
  const marker = flattened.find(node => (node.type as { __xamlContentProperty?: string })?.__xamlContentProperty === property)
  return marker ? getVNodeChildren(marker) as VNode[] : undefined
}
export const isContentProperty = (node: VNode) => Boolean((node.type as { __xamlContentProperty?: string })?.__xamlContentProperty)
export const resolveContentTemplate = (value: unknown, resources: Record<string, unknown> | null, instance: ComponentInternalInstance | null): unknown => {
  const key = typeof value === 'string' && value.match(/^\{(?:StaticResource|ThemeResource)\s+([^}]+)\}$/)?.[1]
  return (key && resources?.[key]) || resolveXamlValue(value, instance)
}
export const renderContentTemplate = (template: unknown, content: unknown, instance: ComponentInternalInstance | null): VNode | null => {
  if (Array.isArray(template)) return xamlTemplateComponent(template, content, instance)
  if (isVNode(template)) {
    const type = template.type as { name?: string; __name?: string }
    return xamlTemplateComponent((type?.name ?? type?.__name) === 'DataTemplate' ? getVNodeChildren(template) : [template], content, instance)
  }
  if (typeof template === 'function') return h(Fragment, [template(content)])
  if (isVNode(content)) return h(Fragment, normalizeXamlNodes([content], instance))
  return typeof content === 'string' || typeof content === 'number' ? h(Fragment, [String(content)]) : null
}
