<script lang="ts">
import { CollectionLayout } from './CollectionProperties'

export const LayoutPanelLayoutProperty = CollectionLayout
export default { Layout: LayoutPanelLayoutProperty }
</script>

<script setup lang="ts">
import { Comment, Fragment, cloneVNode, computed, defineComponent, getCurrentInstance, h, ref, shallowRef, useSlots, watch } from 'vue'
import type { CSSProperties, PropType, VNode } from 'vue'
import { mapPanelLeaves } from './panelFragments'
import { getCollectionProperty, getLayoutDescriptor, getVNodeChildren } from './CollectionProperties'
import { cssLength, xamlThickness } from './layout'
import { frameworkLayoutStyle } from './frameworkLayout'
import { resolveBrushStyle } from './AcrylicBrush'
import { vAcrylicBrush } from './acrylicBrushVisual'
import { normalizeXamlNodes, resolveXamlValue, updateXamlBinding } from './xamlRuntime'
import { panelLayoutStyle } from './layoutPanelLayouts'
import type { LayoutPanelLayout } from './layoutPanelLayouts'

const props = defineProps({
  Layout: { type: [Object, String] as PropType<LayoutPanelLayout | string | null>, default: null },
  Padding: { type: [String, Number], default: '' },
  BorderBrush: { type: String, default: '' },
  BorderThickness: { type: [String, Number], default: 0 },
  CornerRadius: { type: [String, Number], default: 0 },
  Background: { type: [String, Object], default: '' },
  Width: { type: [String, Number], default: '' }, Height: { type: [String, Number], default: '' },
  MinWidth: { type: [String, Number], default: '' }, MinHeight: { type: [String, Number], default: '' },
  MaxWidth: { type: [String, Number], default: '' }, MaxHeight: { type: [String, Number], default: '' },
  HorizontalAlignment: { type: String, default: 'Stretch' }, VerticalAlignment: { type: String, default: 'Stretch' },
  Margin: { type: [String, Number], default: '' }, Visibility: { type: String, default: 'Visible' },
  FlowDirection: { type: String, default: '' }, Opacity: { type: [String, Number], default: 1 },
})
const emit = defineEmits<{'update:Layout': [value: LayoutPanelLayout | null]}>()
const instance = getCurrentInstance()
const slots = useSlots()
const element = ref<HTMLElement>()
const assigned = shallowRef<LayoutPanelLayout | null>()
const declaredLayout = computed(() => resolveXamlValue(props.Layout, instance))
watch(declaredLayout, () => { assigned.value = undefined })
const activeProperty = shallowRef<LayoutPanelLayout | null>(null)

function boundLayout(): LayoutPanelLayout | null | undefined {
  if (assigned.value !== undefined) return assigned.value
  const value = declaredLayout.value
  return value != null && typeof value === 'object' ? value as LayoutPanelLayout : undefined
}
const Layout = computed({
  get: () => { const value = boundLayout(); return value === undefined ? activeProperty.value : value },
  set: (value: LayoutPanelLayout | null) => {
    assigned.value = value
    updateXamlBinding(props.Layout, value, instance)
    emit('update:Layout', value)
  },
})
defineExpose({ Element: element, Layout })

const resolve = (value: unknown) => resolveXamlValue(value, instance)
const flowDirection = computed(() => {
  switch (resolve(props.FlowDirection)) {
    case 'RightToLeft': return 'rtl'
    case 'LeftToRight': return 'ltr'
    default: return undefined
  }
})
const rootStyle = computed<CSSProperties>(() => ({
  ...frameworkLayoutStyle(props, instance),
  ...resolveBrushStyle(resolve(props.Background) as string, instance),
  boxSizing: 'border-box',
  minWidth: cssLength(resolve(props.MinWidth)) || 0,
  minHeight: cssLength(resolve(props.MinHeight)) || 0,
  padding: xamlThickness(resolve(props.Padding)),
  borderStyle: 'solid',
  borderWidth: xamlThickness(resolve(props.BorderThickness)),
  borderColor: String(resolve(props.BorderBrush) || 'transparent'),
  borderRadius: String(resolve(props.CornerRadius) ?? 0).split(',').map(x => cssLength(x.trim()) || '0').join(' '),
  direction: flowDirection.value,
}))

const flatten = (nodes: VNode[]): VNode[] => nodes.flatMap(node => {
  if (node.type === Comment) return []
  return node.type === Fragment && Array.isArray(node.children) ? flatten(node.children as VNode[]) : [node]
})
import { useWrapLayout } from './wrapLayoutRuntime'
const namedLayout = useWrapLayout(() => {
  if (boundLayout() !== undefined) return
  const property = flatten(slots.default?.() ?? []).find(node => getCollectionProperty(node) === 'layout')
  return property ? flatten(getVNodeChildren(property))[0] : undefined
},instance)
const descriptor = (node: VNode): LayoutPanelLayout | null => {
  const [child] = flatten(getVNodeChildren(node))
  const raw = child ? getLayoutDescriptor([child]) : undefined
  if (!raw) return null
  const entries = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, resolve(value)]))
  const create = (child?.type as { LayoutPanelDescriptor?: (props: Record<string, unknown>) => LayoutPanelLayout })?.LayoutPanelDescriptor
  return create?.(entries) ?? entries as LayoutPanelLayout
}

const LayoutOutlet = defineComponent({
  setup() {
    return () => {
      const slotNodes = slots.default?.() ?? []
      const nodes = flatten(slotNodes)
      const layoutNodes = nodes.filter(node => getCollectionProperty(node) === 'layout')
      const current = boundLayout()
      const layout: LayoutPanelLayout | null = current === undefined && layoutNodes[0] ? namedLayout.value ?? descriptor(layoutNodes[0]) : current ?? null
      // The exposed Layout value is useful to XAML name scopes; the renderer
      // uses its own freshly resolved value to avoid stale slot snapshots.
      if (current === undefined) activeProperty.value = layout
      const count = nodes.filter(node => !layoutNodes.includes(node)).length
      let index = 0
      const content = mapPanelLeaves(slotNodes, node => {
        if (node.type === Comment || layoutNodes.includes(node)) return null
        const position = index++
        if (typeof node.type === 'symbol') return node
        const style = layout?.ItemStyle?.(position, count)
          ?? (!layout ? { gridArea: '1 / 1' } : {})
        const result = cloneVNode(node, { style, 'data-layout-panel-child': '' })
        result.ref = node.ref
        return result
      })
      const type = layout?.Type ?? ''
      return h('div', {
        class: 'win-layout-panel-content', 'data-layout-type': type,
        style: panelLayoutStyle(layout, count),
      }, normalizeXamlNodes(content, instance))
    }
  }
})
</script>

<template>
  <div ref="element" class="win-layout-panel" :style="rootStyle" v-acrylic-brush="rootStyle">
    <LayoutOutlet />
  </div>
</template>

<style scoped>
.win-layout-panel-content { min-width:0; min-height:0; width:100%; height:100%; align-content:start; }
</style>

