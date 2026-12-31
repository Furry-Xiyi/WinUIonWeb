import { Comment, Fragment, defineComponent, getCurrentInstance, h, type VNode } from 'vue'
import ContentPresenter from './ContentPresenter.vue'
import { getCollectionProperty, getVNodeChildren } from './CollectionProperties'
import { resolveXamlValue, normalizeXamlNodes } from './xamlRuntime'
// Collection controls render selection chrome themselves. An explicit item
// supplies its own XAML content, without a second interactive container.
const makeItem = (name: string) => Object.assign(defineComponent({
  name, inheritAttrs: false,
  props: { Content: null, IsSelected: { type: [Boolean, String], default: false } },
  setup(props, { attrs, slots }) {
    const instance = getCurrentInstance()
    return () => h(ContentPresenter, { ...attrs, Content: resolveXamlValue(props.Content, instance) }, slots.default ? { default: () => normalizeXamlNodes(slots.default?.() ?? [], instance) } : undefined)
  }
}), { Content: ContentPresenter.Content, ContentTemplate: ContentPresenter.ContentTemplate })
export const ListBoxItem = makeItem('ListBoxItem')
export const ListViewItem = makeItem('ListViewItem')
export const GridViewItem = makeItem('GridViewItem')
export const FlipViewItem = makeItem('FlipViewItem')
export function collectionInlineNodes(nodes: VNode[], extraProperty: (node: VNode) => boolean = () => false): VNode[] {
  return nodes.flatMap(node => {
    if (node.type === Comment) return []
    if (node.type === Fragment || getCollectionProperty(node) === 'items') return collectionInlineNodes(getVNodeChildren(node), extraProperty)
    return getCollectionProperty(node) || extraProperty(node) ? [] : [node]
  })
}
