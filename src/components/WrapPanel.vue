<template>
  <div ref="Element" class="win-wrap-panel" :data-orientation="Orientation" :data-items-stretch="ItemsStretch"
    :style="panelStyle" v-acrylic-brush="panelStyle">
    <ChildOutlet />
  </div>
</template>

<script lang="ts">
export const WrapPanelItemsStretch = Object.freeze({ None: 'None', Last: 'Last' } as const)
export type WrapPanelItemsStretch = typeof WrapPanelItemsStretch[keyof typeof WrapPanelItemsStretch]
</script>

<script setup lang="ts">
import { cloneVNode, Comment, computed, defineComponent, Fragment, getCurrentInstance, h, ref, shallowRef, useSlots, watch, type CSSProperties, type VNode } from 'vue'
import { mapPanelLeaves } from './panelFragments'
import { cssLength, xamlThickness } from './layout'
import { frameworkLayoutStyle } from './frameworkLayout'
import { resolveBrushStyle } from './AcrylicBrush'
import { vAcrylicBrush } from './acrylicBrushVisual'
import { normalizeXamlNodes, resolveXamlValue, updateXamlBinding } from './xamlRuntime'


const props = defineProps({
  Orientation: { type: String, default: 'Horizontal' },
  ItemsStretch: { type: String, default: 'None' },
  StretchChild: { type: String, default: undefined },
  ItemSpacing: { type: [String, Number], default: 0 },
  LineSpacing: { type: [String, Number], default: 0 },
  HorizontalSpacing: { type: [String, Number], default: undefined }, VerticalSpacing: { type: [String, Number], default: undefined },
  Padding: { type: [String, Number], default: '' }, Margin: { type: [String, Number], default: '' },
  Width: { type: [String, Number], default: '' }, MinWidth: { type: [String, Number], default: '' }, MaxWidth: { type: [String, Number], default: '' },
  Height: { type: [String, Number], default: '' }, MinHeight: { type: [String, Number], default: '' }, MaxHeight: { type: [String, Number], default: '' },
  HorizontalAlignment: { type: String, default: 'Stretch' }, VerticalAlignment: { type: String, default: 'Stretch' },
  Background: { type: [String, Object], default: '' }, Visibility: { type: String, default: 'Visible' },
  FlowDirection: { type: String, default: '' }, Opacity: { type: [String, Number], default: 1 },
})
const emit = defineEmits(['update:Orientation','update:ItemsStretch','update:StretchChild','update:ItemSpacing','update:LineSpacing','update:HorizontalSpacing','update:VerticalSpacing','update:Padding'])
const instance = getCurrentInstance()
const slots = useSlots()
const Element = ref<HTMLElement>()
const resolve = (value: unknown) => resolveXamlValue(value, instance)
const spacing = (value: unknown) => Math.max(0, Number(value) || 0)
function property<T>(key: 'Orientation' | 'ItemsStretch' | 'ItemSpacing' | 'LineSpacing' | 'HorizontalSpacing' | 'VerticalSpacing' | 'Padding', normalize: (value: unknown) => T) {
  const assigned = shallowRef<T>()
  const inputProp = () => key === 'ItemsStretch' && props.StretchChild !== undefined ? props.StretchChild : props[key]
  const input = computed(() => resolve(inputProp()))
  watch(input, () => { assigned.value = undefined })
  return computed({
    get: () => assigned.value ?? normalize(input.value),
    set: (value: T) => {
      const v = normalize(value)
      assigned.value = v
      updateXamlBinding(inputProp(), v, instance)
      if (key === 'ItemsStretch') emit('update:StretchChild', v)
      emit('update:' + key as 'update:Orientation', v)
    }
  })
}
const Orientation = property('Orientation', value => value === 'Vertical' ? 'Vertical' : 'Horizontal')
const ItemsStretch = property('ItemsStretch', value => value === 'Last' ? 'Last' : 'None')
const ItemSpacing = property('ItemSpacing', spacing)
const LineSpacing = property('LineSpacing', spacing)
const Padding = property('Padding', value => value as string | number)
const horizontalOverride=property('HorizontalSpacing',value=>value==null?undefined:spacing(value))
const verticalOverride=property('VerticalSpacing',value=>value==null?undefined:spacing(value))
const HorizontalSpacing=computed({get:()=>horizontalOverride.value??(Orientation.value==='Horizontal'?ItemSpacing.value:LineSpacing.value),set:(value:number)=>{horizontalOverride.value=value}})
const VerticalSpacing=computed({get:()=>verticalOverride.value??(Orientation.value==='Horizontal'?LineSpacing.value:ItemSpacing.value),set:(value:number)=>{verticalOverride.value=value}})
defineExpose({ Element, Orientation, ItemsStretch, StretchChild: ItemsStretch, ItemSpacing, LineSpacing, HorizontalSpacing, VerticalSpacing, Padding })

const fixed = (value: unknown) => value != null && value !== '' && String(value).toLowerCase() !== 'auto'
const ChildOutlet = defineComponent({ setup: () => () => {
  const nodes = mapPanelLeaves(slots.default?.() ?? [], n => {
    if (n.type === Comment) return null
    if (typeof n.type === 'symbol') return n
    const p = n.props ?? {}
    const axis = Orientation.value === 'Horizontal' ? 'Width' : 'Height'
    const size = resolve(p[axis] ?? (p.style as CSSProperties | undefined)?.[axis.toLowerCase() as 'width' | 'height'])
    const child = cloneVNode(n, { 'data-wrap-fixed': fixed(size) ? '' : undefined })
    child.ref = n.ref
    return child
  })
  return h(Fragment, normalizeXamlNodes(nodes, instance))
}})
const panelStyle = computed((): CSSProperties => {
  const horizontal = Orientation.value === 'Horizontal'
  const flow = resolve(props.FlowDirection)
  const toolkitHorizontal = horizontalOverride.value, toolkitVertical = verticalOverride.value
  return {
    ...frameworkLayoutStyle(props, instance),
    ...resolveBrushStyle(resolve(props.Background) as string, instance),
    flexDirection: horizontal ? 'row' : 'column',
    rowGap: cssLength(toolkitVertical == null ? (horizontal ? LineSpacing.value : ItemSpacing.value) : spacing(toolkitVertical)),
    columnGap: cssLength(toolkitHorizontal == null ? (horizontal ? ItemSpacing.value : LineSpacing.value) : spacing(toolkitHorizontal)),
    padding: xamlThickness(Padding.value),
    direction: flow === 'RightToLeft' ? 'rtl' : flow === 'LeftToRight' ? 'ltr' : undefined,
  }
})
</script>

<style scoped>
.win-wrap-panel { display:flex; flex-wrap:wrap; align-content:flex-start; align-items:stretch; min-width:0; min-height:0; box-sizing:border-box }
.win-wrap-panel > :deep(*) { flex:0 0 auto !important }
.win-wrap-panel[data-items-stretch="Last"] > :deep(:last-child:not([data-wrap-fixed])) { flex:1 0 auto !important }
</style>
