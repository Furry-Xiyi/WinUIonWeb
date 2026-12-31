<template>
  <ExpanderBase
    ref="base"
    class="win-settings-expander"
    :class="{ 'auto-header-height': Height === '' || String(Height).toLowerCase() === 'auto' }"
    v-bind="forwardedAttrs"
    :HeaderAutomationName="automationName"
    :Header="typeof header === 'string' || typeof header === 'number' ? header : ''"
    :Description="typeof description === 'string' || typeof description === 'number' ? description : ''"
    :HeaderIcon="typeof headerIcon === 'string' ? headerIcon : ''"
    :IsExpanded="expandedInput"
    :IsEnabled="enabled"
    :Padding="Padding"
    :Background="Background"
    :BorderBrush="BorderBrush"
    :BorderThickness="BorderThickness"
    :CornerRadius="CornerRadius"
    :Width="Width"
    :MinWidth="MinWidth"
    :MaxWidth="MaxWidth"
    :Height="Height"
    :HorizontalAlignment="HorizontalAlignment"
    :VerticalAlignment="VerticalAlignment"
    :HorizontalContentAlignment="HorizontalContentAlignment"
    :VerticalContentAlignment="VerticalContentAlignment"
    @update:IsExpanded="onExpandedUpdate"
    @Expanding="fire('Expanded')"
    @Collapsed="fire('Collapsed')">
    <template v-if="propertyNodes('Header').length || isVNode(header)" #Header><HeaderOutlet /></template>
    <template v-if="propertyNodes('Description').length || isVNode(description)" #Description><DescriptionOutlet /></template>
    <template v-if="propertyNodes('HeaderIcon').length || isVNode(headerIcon)" #HeaderIcon><HeaderIconOutlet /></template>
    <template v-if="propertyNodes('Content').length || content != null" #HeaderControls>
      <div style="display: contents" :inert="!enabled"><ContentOutlet /></div>
    </template>
    <div class="win-settings-expander-items" :inert="!enabled">
      <UnifiedBodyOutlet v-if="UnifiedContentMode" />
      <ItemsHeaderOutlet />
      <ItemsOutlet />
      <ItemsFooterOutlet />
    </div>
  </ExpanderBase>
</template>

<script lang="ts">
import {
  SettingsExpanderHeader, SettingsExpanderDescription, SettingsExpanderHeaderIcon,
  SettingsExpanderContent, SettingsExpanderItems, SettingsExpanderItemsHeader, SettingsExpanderItemsFooter,
  SettingsExpanderItemTemplate, SettingsExpanderItemContainerStyle, SettingsExpanderItemContainerStyleSelector,
  SettingsExpanderResources
} from './SettingsExpanderProperties'
export default {
  name: 'SettingsExpander', Header: SettingsExpanderHeader, Description: SettingsExpanderDescription, HeaderIcon: SettingsExpanderHeaderIcon,
  Content: SettingsExpanderContent, Items: SettingsExpanderItems, ItemsHeader: SettingsExpanderItemsHeader, ItemsFooter: SettingsExpanderItemsFooter,
  ItemTemplate: SettingsExpanderItemTemplate, ItemContainerStyle: SettingsExpanderItemContainerStyle,
  ItemContainerStyleSelector: SettingsExpanderItemContainerStyleSelector, Resources: SettingsExpanderResources
}
</script>

<script setup lang="ts">
import { cloneVNode, Comment, computed, defineComponent, Fragment, getCurrentInstance, h, inject, isVNode, onBeforeUnmount, onScopeDispose, provide, ref, shallowReactive, shallowRef, Text, useAttrs, useSlots, watch, type VNode } from 'vue'
import ExpanderBaseControl from './ExpanderBase.vue'
import SettingsCardControl from './SettingsCard.vue'
import { getExpanderProperty } from './ExpanderProperties'
import { getSettingsExpanderProperty, type SettingsExpanderPropertyName } from './SettingsExpanderProperties'
import { getVNodeChildren } from './CollectionProperties'
import { xamlResourceDictionaryKey } from './Page.vue'
import { materializeXamlVNode, normalizeXamlNodes, xamlEventSender, resolveXamlHandler, resolveXamlResourceObject, resolveXamlValue, updateXamlBinding, xamlItemContextKey } from './xamlRuntime'

import { boolValue } from './layout'
import { forwardFrameworkAttrs } from './frameworkElementBase'

defineOptions({ inheritAttrs: false })
const ExpanderBase = ExpanderBaseControl as unknown as {
  new(): Omit<InstanceType<typeof ExpanderBaseControl>, '$slots'> & { $slots: {
    Header?: () => VNode[]; Description?: () => VNode[]; HeaderIcon?: () => VNode[]; HeaderControls?: () => VNode[]; default?: () => VNode[]
  } }
}
const props = defineProps({
  UnifiedContentMode: {type:Boolean,default:false}, UnifiedBodyContent: {type:null,default:undefined},
  Header: { type: null, default: null }, Description: { type: null, default: null }, HeaderIcon: { type: null, default: null },
  Content: { type: null, default: null }, Items: { type: [Array, Object], default: null }, ItemsSource: { type: [Array, Object, String], default: null },
  ItemsHeader: { type: null, default: null }, ItemsFooter: { type: null, default: null },
  ItemTemplate: { type: null, default: null }, ItemContainerStyle: { type: null, default: null }, ItemContainerStyleSelector: { type: null, default: null },
  IsExpanded: { type: [String, Boolean], default: false }, IsEnabled: { type: [String, Boolean], default: true },
  // Use the ordinary body brush unless nested card surfaces own the fill.
  // Explicit Background remains an inline override.
  Padding: { type: [String, Number], default: '0' }, Background: { type: [String, Object], default: null },
  BorderBrush: { type: [String, Object], default: '{ThemeResource ExpanderContentBorderBrush}' }, BorderThickness: { type: [String, Number], default: '' },
  CornerRadius: { type: [String, Number], default: '{ThemeResource ControlCornerRadius}' },
  Width: { type: [String, Number], default: '' }, MinWidth: { type: [String, Number], default: '' }, MaxWidth: { type: [String, Number], default: '' }, Height: { type: [String, Number], default: '' },
  HorizontalAlignment: { type: String, default: 'Stretch' }, VerticalAlignment: { type: String, default: '' },
  HorizontalContentAlignment: { type: String, default: 'Stretch' }, VerticalContentAlignment: { type: String, default: 'Stretch' }
})
const emit = defineEmits(['update:IsExpanded', 'Expanded', 'Collapsed'])
const slots = useSlots(), attrs = useAttrs(), instance = getCurrentInstance()
const base = ref<{ IsExpanded: boolean } | null>(null)
const overrides = shallowRef<Record<string, unknown>>({})
const hasOverride = (key: string) => Object.prototype.hasOwnProperty.call(overrides.value, key)
const value = (key: keyof typeof props) => resolveXamlValue(hasOverride(key) ? overrides.value[key] : props[key], instance)
for (const key of Object.keys(props) as (keyof typeof props)[]) watch(() => resolveXamlValue(props[key], instance), () => {
  if (hasOverride(key)) { const next = { ...overrides.value }; delete next[key]; overrides.value = next }
})
const expandedInput = computed(() => boolValue(value('IsExpanded')))
const enabled = computed(() => boolValue(value('IsEnabled')))
const forwardedAttrs = computed(() => Object.fromEntries(Object.entries(forwardFrameworkAttrs(attrs)).filter(([key]) => key !== 'Expanded' && key !== 'Collapsed')))
const onExpandedUpdate = (next: boolean) => {
  emit('update:IsExpanded', next)
  updateXamlBinding(props.IsExpanded, next, instance)
}
const fire = (name: 'Expanded' | 'Collapsed') => {
  const sender = xamlEventSender(instance)
  const listeners = instance?.vnode.props?.[`on${name}`]
  for (const cb of Array.isArray(listeners) ? listeners : [listeners]) if (typeof cb === 'function') cb(sender, {})
  resolveXamlHandler(attrs[name], instance)?.(sender, {})
}
const childrenOf = (node: VNode): VNode[] => Array.isArray(node.children) ? node.children as VNode[] : (node.children as { default?: () => VNode[] })?.default?.() ?? []
const nameOf = (node: VNode) => typeof node.type === 'string' ? node.type : (node.type as { name?: string; __name?: string })?.name ?? (node.type as { __name?: string })?.__name ?? ''
const flatten = (nodes: VNode[]): VNode[] => nodes.flatMap(node => node.type === Fragment ? flatten(childrenOf(node)) : node.type === Comment || node.type === Text && !String(node.children ?? '').trim() ? [] : [node])
const declarations = computed(() => flatten(slots.default?.() ?? []))
const propertyElements = (name: SettingsExpanderPropertyName) => declarations.value.filter(node => getSettingsExpanderProperty(node) === name)
const propertyNodes = (name: SettingsExpanderPropertyName) => {
  if (hasOverride(name)) return []
  const named = slots[name]?.() ?? []
  const explicit = propertyElements(name).flatMap(childrenOf)
  return [...named, ...explicit, ...(name === 'Content' && !props.UnifiedContentMode && !named.length && !explicit.length ? declarations.value.filter(node => !getSettingsExpanderProperty(node)) : [])]
}
const inherited = inject<Record<string, VNode>>(xamlResourceDictionaryKey, {})
const resources = computed(() => {
  const result = { ...inherited }
  const collect = (nodes: VNode[]) => { for (const node of nodes) {
    if (nameOf(node) === 'ResourceDictionary') collect(childrenOf(node))
    else if (node.props?.['x:Key']) result[String(node.props['x:Key'])] = node
  } }
  collect(propertyElements('Resources').flatMap(childrenOf))
  return result
})
provide(xamlResourceDictionaryKey, new Proxy({}, { get: (_target, key) => resources.value[String(key)], ownKeys: () => Object.keys(resources.value), getOwnPropertyDescriptor: () => ({ configurable: true, enumerable: true }) }))
const objectProperty = (key: keyof typeof props, property: SettingsExpanderPropertyName = key as SettingsExpanderPropertyName) => {
  const raw = hasOverride(key) ? overrides.value[key] : props[key]
  const resource = typeof raw === 'string' ? raw.match(/^\{(?:StaticResource|ThemeResource)\s+([^}]+)\}$/)?.[1] : undefined
  return resource ? resources.value[resource] ?? resolveXamlResourceObject(resource, instance) : value(key) ?? propertyNodes(property)[0]
}
const header = computed(() => objectProperty('Header'))
const automationName = computed(() => String(resolveXamlValue(attrs['aria-label'] ?? attrs['AutomationProperties.Name'] ?? (typeof header.value === 'string' ? header.value : ''), instance) ?? ''))
const description = computed(() => objectProperty('Description'))
const headerIcon = computed(() => objectProperty('HeaderIcon'))
const content = computed(() => objectProperty('Content'))
const renderValue = (data: unknown) => isVNode(data) ? normalizeXamlNodes([data], instance) : data == null ? [] : [String(data)]
const outlet = (name: SettingsExpanderPropertyName) => defineComponent({ name: `SettingsExpander${name}Outlet`, setup: () => () => {
  const nodes = propertyNodes(name)
  return h(Fragment, nodes.length ? normalizeXamlNodes(nodes, instance) : renderValue(objectProperty(name as keyof typeof props)))
} })
const UnifiedBodyOutlet=defineComponent({setup:()=>()=>{const nodes=declarations.value.filter(n=>getExpanderProperty(n)==='content').flatMap(childrenOf);const implicit=declarations.value.filter(n=>!getSettingsExpanderProperty(n)&&!getExpanderProperty(n));return h(Fragment,normalizeXamlNodes([...nodes,...implicit],instance).concat(renderValue(resolveXamlValue(props.UnifiedBodyContent,instance)) as VNode[]))}})
const HeaderOutlet = outlet('Header'), DescriptionOutlet = outlet('Description'), HeaderIconOutlet = outlet('HeaderIcon')
const ContentOutlet = outlet('Content'), ItemsHeaderOutlet = outlet('ItemsHeader'), ItemsFooterOutlet = outlet('ItemsFooter')
const revision = ref(0)
const directItems = computed(() => propertyNodes('Items'))
const mutableItems = shallowReactive<unknown[]>([])
watch(directItems, next => { mutableItems.splice(0, mutableItems.length, ...next) }, { immediate: true })
const configuredItems = computed(() => value('Items') ?? mutableItems)
const source = computed(() => value('ItemsSource') ?? configuredItems.value)
let detach = () => {}
watch(source, collection => {
  detach()
  const observable = collection as { addEventListener?: (name: string, handler: () => void) => void; removeEventListener?: (name: string, handler: () => void) => void } | null
  const changed = () => revision.value++
  for (const event of ['CollectionChanged', 'VectorChanged']) observable?.addEventListener?.(event, changed)
  detach = () => { for (const event of ['CollectionChanged', 'VectorChanged']) observable?.removeEventListener?.(event, changed) }
}, { immediate: true, flush: 'sync' })
onScopeDispose(() => detach())
const items = computed<unknown[]>(() => {
  void revision.value
  const c = source.value as any
  if (c == null) return []
  if (Array.isArray(c)) return c
  if (typeof c !== 'string' && typeof c[Symbol.iterator] === 'function') return Array.from(c)
  const count = Number(c.Count ?? c.Size ?? c.length ?? 0)
  return Array.from({ length: Number.isFinite(count) ? Math.max(0, count) : 0 }, (_, i) => c.GetAt?.(i) ?? c[i])
})
const nameFor = (obj: unknown) => isVNode(obj) ? nameOf(obj) : ''
const styleProperties = (style: any): Record<string, unknown> => {
  if (!style) return {}
  if (typeof style === 'string') {
    const name = style.match(/^\{StaticResource\s+([^}]+)\}$/)?.[1]
    return name ? styleProperties(resources.value[name] ?? resolveXamlResourceObject(name, instance)) : {}
  }
  if (!isVNode(style)) return typeof style === 'object' ? style : {}
  const result: Record<string, unknown> = { ...styleProperties(style.props?.BasedOn) }
  const visit = (nodes: VNode[]) => { for (const node of nodes) {
    if (node.props?.Property) result[String(node.props.Property)] = resolveXamlValue(node.props.Value, instance)
    else visit(childrenOf(node))
  } }
  visit(childrenOf(style))
  return result
}
const ItemOutlet = defineComponent({ props: ['item', 'index'], setup: itemProps => {
  provide(xamlItemContextKey, computed(() => itemProps.item))
  let factory: any, factoryResult: any, factoryItem: unknown
  const recycle = () => {
    const recycleElement = factory?.RecycleElement ?? factory?.RecycleElementCore
    if (typeof recycleElement === 'function' && factoryResult != null) recycleElement.call(factory, { Element: factoryResult, Data: factoryItem, Parent: api })
    factory = null; factoryResult = null; factoryItem = undefined
  }
  onBeforeUnmount(recycle)
  return () => {
    const item = itemProps.item
    let template: any = objectProperty('ItemTemplate')
    template = template?.SelectTemplate?.(item, api) ?? template?.SelectTemplateCore?.(item, api) ?? template
    let result: any
    if (template?.GetElement || template?.GetElementCore) {
      if (factory !== template || factoryItem !== item) { recycle(); factory = template; factoryItem = item; factoryResult = (template.GetElement ?? template.GetElementCore).call(template, { Data: item, Index: itemProps.index, Parent: api }) }
      result = factoryResult
    } else if (typeof template === 'function') { recycle(); result = template(item) }
    else if (isVNode(template)) result = materializeXamlVNode(nameFor(template) === 'DataTemplate' ? getVNodeChildren(template) : [template], item, instance)
    else result = isVNode(item) ? item : String(item ?? '')
    const raw = Array.isArray(result) ? result : [result]
    const nodes = raw.flatMap(node => isVNode(node) ? normalizeXamlNodes([node], instance) : [node])
    const selectorValue: any = objectProperty('ItemContainerStyleSelector')
    const selector: any = isVNode(selectorValue) ? selectorValue.props : selectorValue
    const styled = nodes.map(node => {
      if (!isVNode(node)) return node
      const clickEnabled = boolValue(resolveXamlValue(node.props?.IsClickEnabled, instance))
      const selected = node.props?.Style ?? selector?.SelectStyle?.(item, node) ?? selector?.SelectStyleCore?.(item, node)
        ?? (typeof selector === 'function' ? selector(item, node) : (clickEnabled ? selector?.ClickableStyle : selector?.DefaultStyle))
        ?? objectProperty('ItemContainerStyle')
      const style = styleProperties(selected)
      // Production SFC builds may omit __name: use the control identity, not an inferred debug name.
      const card = node.type === SettingsCardControl || nameOf(node) === 'SettingsCard'
      const defaults = card ? { MinHeight: '52', Margin: '0', CornerRadius: '0', BorderThickness: '0,1,0,0', Padding: clickEnabled ? '58,8,16,8' : '58,8,44,8' } : {}
      const additions = { ...defaults, ...style }
      // Explicit local properties outrank styles, as in XAML.
      for (const key of Object.keys(additions)) if (key in (node.props ?? {})) delete (additions as Record<string, unknown>)[key]
      return cloneVNode(node, additions)
    })
    return h('div', { class: 'win-settings-expander-item', 'data-index': itemProps.index }, styled)
  }
} })
const itemIdentities = new WeakMap<object, number>()
let nextIdentity = 0
const identity = (item: unknown): string => {
  if (isVNode(item) && item.key != null) return 'key:' + String(item.key)
  if (item && typeof item === 'object' && !isVNode(item)) {
    let id = itemIdentities.get(item)
    if (id == null) { id = ++nextIdentity; itemIdentities.set(item, id) }
    return 'obj:' + id
  }
  return 'literal:' + String(item)
}
const ItemsOutlet = defineComponent({ setup: () => () => {
  const seen = new Map<string, number>()
  return h(Fragment, items.value.map((item, index) => {
    const id = identity(item), count = seen.get(id) ?? 0
    seen.set(id, count + 1)
    return h(ItemOutlet, { key: id + ':' + count, item, index })
  }))
} })
const writable = (name: keyof typeof props) => computed({ get: () => value(name), set: next => {
  overrides.value = { ...overrides.value, [name]: next }; updateXamlBinding(props[name], next, instance)
} })
const api = {
  get IsExpanded() { return base.value?.IsExpanded ?? expandedInput.value },
  set IsExpanded(v: boolean) { if (base.value) base.value.IsExpanded = v },
  get Header() { return objectProperty('Header') }, set Header(next: unknown) { writable('Header').value = next },
  get Description() { return objectProperty('Description') }, set Description(next: unknown) { writable('Description').value = next },
  get HeaderIcon() { return objectProperty('HeaderIcon') }, set HeaderIcon(next: unknown) { writable('HeaderIcon').value = next },
  get Content() { return objectProperty('Content') }, set Content(next: unknown) { writable('Content').value = next },
  get ItemsHeader() { return objectProperty('ItemsHeader') }, set ItemsHeader(next: unknown) { writable('ItemsHeader').value = next },
  get ItemsFooter() { return objectProperty('ItemsFooter') }, set ItemsFooter(next: unknown) { writable('ItemsFooter').value = next },
  get IsEnabled() { return enabled.value }, set IsEnabled(next: boolean) { writable('IsEnabled').value = next },
  get Items() { return configuredItems.value }, set Items(next) { writable('Items').value = next },
  get ItemsSource() { return value('ItemsSource') }, set ItemsSource(next) { writable('ItemsSource').value = next },
  get ItemTemplate() { return objectProperty('ItemTemplate') }, set ItemTemplate(next) { writable('ItemTemplate').value = next },
  get ItemContainerStyle() { return objectProperty('ItemContainerStyle') }, set ItemContainerStyle(next) { writable('ItemContainerStyle').value = next },
  get ItemContainerStyleSelector() { return objectProperty('ItemContainerStyleSelector') }, set ItemContainerStyleSelector(next) { writable('ItemContainerStyleSelector').value = next }
}
defineExpose(api)
</script>

<style scoped>
.win-settings-expander.auto-header-height > :deep(.win-expander-header) {
  height: auto;
  min-height: 68px;
  padding-block: 12px;
}
/* CommunityToolkit SettingsExpander.xaml places the entire ContentPresenter
   at Margin="0,-2,0,0" inside ExpanderContentClip. Preserve the header's
   1px bottom stroke and each item's top-only stroke; the clip hides the
   first two units of the presenter instead of joining two adjacent strokes.
   Plain WinUI Expander content does not use this Toolkit-specific offset. */
.win-settings-expander-items { display: flex; flex-direction: column; width: 100%; min-width: 0; margin-top: -2px; }
.win-settings-expander-item { min-width: 0; box-sizing: border-box; }
</style>

<style>
/* The Items presenter owns its card style; explicit inline XAML properties
   still win over these defaults, including in optimized production builds. */
/* Plain Items use the native body brush; nested cards own their translucent surface. */
.win-settings-expander > .win-expander-grid > .win-expander-inner > .win-expander-content {
  background: var(--ExpanderContentBackground);
}
.win-settings-expander > .win-expander-grid > .win-expander-inner > .win-expander-content:has(> .win-settings-expander-items > .win-settings-expander-item > :is(.win-settings-card, .win-expander)) {
  background: transparent;
}
.win-settings-expander-item > .win-settings-card {
  margin: 0;
  border-width: 1px 0 0;
  border-radius: 0;
  min-height: 52px;
  --settings-card-padding: 8px 44px 8px 58px;
}
.win-settings-expander-item > .win-settings-card.clickable {
  --settings-card-padding: 8px 16px 8px 58px;
}
</style>
