<template>
  <SettingsExpanderControl v-if="itemsMode" ref="toolkit" v-bind="toolkitProps" UnifiedContentMode @update:IsExpanded="onToolkitExpanded" @Expanded="forwardExpanding" @Collapsed="forwardCollapsed"><slot /></SettingsExpanderControl>
  <ExpanderBase v-else
    ref="expanderBase"
    v-bind="forwardFrameworkAttrs($attrs)"
    :Header="textValue('Header')"
    :Content="hasContentPresentation ? '' : String(resolvedContent??'')"
    :Description="textValue('Description')"
    :HeaderIcon="textValue('HeaderIcon')"
    :IsExpanded="IsExpanded"
    :ExpandDirection="textValue('ExpandDirection')"
    :Padding="Padding"
    :Background="Background"
    :BorderBrush="BorderBrush"
    :BorderThickness="BorderThickness"
    :CornerRadius="CornerRadius"
    :IsEnabled="boolValue(read('IsEnabled'))"
    :HorizontalContentAlignment="HorizontalContentAlignment"
    :VerticalContentAlignment="VerticalContentAlignment"
    :Width="Width"
    :MinWidth="MinWidth"
    :Height="Height"
    :MaxWidth="MaxWidth"
    :HorizontalAlignment="HorizontalAlignment"
    :VerticalAlignment="VerticalAlignment"
    @update:IsExpanded="$emit('update:IsExpanded', $event)"
    @Expanding="forwardExpanding"
    @Collapsed="forwardCollapsed">
    <template v-if="headerTemplate || headerSelector" #Header>
      <ContentPresenter :Content="read('Header')" :ContentTemplate="headerTemplate" :ContentTemplateSelector="headerSelector" />
    </template>
    <template v-else-if="headerNodes.length" #Header><HeaderOutlet /></template>
    <template v-if="descriptionNodes.length" #Description><DescriptionOutlet /></template>
    <template v-if="headerIconNodes.length" #HeaderIcon><HeaderIconOutlet /></template>
    <template v-if="headerControlsNodes.length" #HeaderControls><HeaderControlsOutlet /></template>
    <ContentPresenter v-if="hasContentPresentation && contentNodes.length" :Content="resolvedContent" :ContentTemplate="ContentTemplate" :ContentTemplateSelector="ContentTemplateSelector" :ContentTransitions="ContentTransitions"><ContentOutlet/></ContentPresenter>
    <ContentPresenter v-else-if="hasContentPresentation" :Content="resolvedContent" :ContentTemplate="ContentTemplate" :ContentTemplateSelector="ContentTemplateSelector" :ContentTransitions="ContentTransitions"/>
    <ContentOutlet v-else-if="contentNodes.length" />
  </ExpanderBase>
</template>

<script lang="ts">
import {
  ExpanderContent,
  ExpanderDescription,
  ExpanderHeader,
  ExpanderHeaderTemplate, ExpanderHeaderTemplateSelector,
  ExpanderHeaderControls,
  ExpanderHeaderIcon
} from './ExpanderProperties'
import { buttonContentProperty } from './buttonContentRuntime'
import { SettingsExpanderItems, SettingsExpanderItemsHeader, SettingsExpanderItemsFooter, SettingsExpanderItemTemplate, SettingsExpanderItemContainerStyle, SettingsExpanderItemContainerStyleSelector, SettingsExpanderResources } from './SettingsExpanderProperties'

// Vue compiles <Expander.Header> as Expander.Header when the parent imports
// Expander. Keep the XAML property-element names available on that object.
export default {
  Header: ExpanderHeader,
  HeaderTemplate: ExpanderHeaderTemplate, HeaderTemplateSelector: ExpanderHeaderTemplateSelector,
  Content: ExpanderContent,
  Description: ExpanderDescription,
  HeaderIcon: ExpanderHeaderIcon,
  HeaderControls: ExpanderHeaderControls, Items: SettingsExpanderItems, ItemsHeader: SettingsExpanderItemsHeader, ItemsFooter: SettingsExpanderItemsFooter, ItemTemplate: SettingsExpanderItemTemplate, ItemContainerStyle: SettingsExpanderItemContainerStyle, ItemContainerStyleSelector: SettingsExpanderItemContainerStyleSelector, Resources: SettingsExpanderResources, ContentTemplate:buttonContentProperty('Expander','ContentTemplate'),ContentTemplateSelector:buttonContentProperty('Expander','ContentTemplateSelector'),ContentTransitions:buttonContentProperty('Expander','ContentTransitions')
}
</script>

<script setup lang="ts">
import { computed, defineComponent, Fragment, getCurrentInstance, h, ref, shallowRef, shallowReactive, useAttrs, useSlots, watch, type VNode, type PropType } from 'vue'
import ExpanderBaseControl from './ExpanderBase.vue'
import SettingsExpanderControl from './SettingsExpander.vue'
import { getSettingsExpanderProperty } from './SettingsExpanderProperties'
import { boolValue } from './layout'
import ContentPresenter from './ContentPresenter.vue'
import { getButtonContentProperty,useButtonContent } from './buttonContentRuntime'
import { getExpanderProperty, type ExpanderPropertyName } from './ExpanderProperties'
import { forwardFrameworkAttrs } from './frameworkElementBase'
import { normalizeXamlNodes, xamlEventSender, resolveXamlHandler, useXamlTargetValue, resolveXamlValue, updateXamlBinding } from './xamlRuntime'

defineOptions({ inheritAttrs: false })
// The JavaScript SFC exposes these named slots without a TypeScript declaration.
const ExpanderBase = ExpanderBaseControl as unknown as {
  new(): Omit<InstanceType<typeof ExpanderBaseControl>, '$slots'> & { $slots: {
    Header?: () => VNode[]
    Description?: () => VNode[]
    HeaderIcon?: () => VNode[]
    HeaderControls?: () => VNode[]
    default?: () => VNode[]
  } }
}
const emit=defineEmits(['update:IsExpanded', 'Expanding', 'Collapsed'])
const instance = getCurrentInstance()
const expanderBase = ref<{ IsExpanded: boolean } | null>(null)
const forwardLifecycleEvent = (name: string, _sender: unknown, args: unknown) => {
  const sender = xamlEventSender(instance)
  const handler = instance?.vnode.props?.[`on${name}`]
  for (const callback of Array.isArray(handler) ? handler : [handler]) {
    if (typeof callback === 'function') callback(sender, args)
  }
  resolveXamlHandler(instance?.attrs[name], instance)?.(sender, args)
}
const forwardExpanding = (sender: unknown, args: unknown) => forwardLifecycleEvent('Expanding', sender, args)
const forwardCollapsed = (sender: unknown, args: unknown) => forwardLifecycleEvent('Collapsed', sender, args)
const props = defineProps({
  HeaderTemplate: {type:null,default:undefined}, HeaderTemplateSelector: {type:null,default:undefined},
  ItemsMode: {type:[Boolean,String],default:false},
  Items: {type:[Array,Object],default:undefined}, ItemsSource: {type:[Array,Object,String],default:undefined}, ItemsHeader: {type:null,default:undefined}, ItemsFooter: {type:null,default:undefined}, ItemTemplate: {type:null,default:undefined}, ItemContainerStyle: {type:null,default:undefined}, ItemContainerStyleSelector: {type:null,default:undefined},
  Header: { type: [String, Number], default: '' }, Content: { type: null as unknown as PropType<unknown>, default: '' as unknown },ContentTemplate:{type:null as unknown as PropType<unknown>,default:undefined},ContentTemplateSelector:{type:null as unknown as PropType<unknown>,default:undefined},ContentTransitions:{type:null as unknown as PropType<unknown>,default:undefined}, Description: { type: [String, Number], default: '' },
  HeaderIcon: { type: String, default: '' }, IsExpanded: { type: [Boolean, String], default: false },
  ExpandDirection: { type: [String, Number], default: 'Down' }, Padding: { type: [String, Number], default: '16' },
  Background: { type: [String, Object], default: '{ThemeResource ExpanderContentBackground}' },
  BorderBrush: { type: [String, Object], default: '{ThemeResource ExpanderContentBorderBrush}' },
  BorderThickness: { type: [String, Number], default: '' }, CornerRadius: { type: [String, Number], default: '{ThemeResource ControlCornerRadius}' },
  IsEnabled: { type: [Boolean, String], default: true },
  HorizontalContentAlignment: { type: String, default: 'Stretch' }, VerticalContentAlignment: { type: String, default: 'Stretch' },
  Width: { type: [String, Number], default: '' }, MinWidth: { type: [String, Number], default: '' },
  Height: { type: [String, Number], default: '' }, MaxWidth: { type: [String, Number], default: '' },
  HorizontalAlignment: { type: String, default: '' }, VerticalAlignment: { type: String, default: '' }
})
const slots = useSlots(), attrs = useAttrs()
const toolkit = ref<InstanceType<typeof SettingsExpanderControl>|null>(null)
const itemKeys = ['Items','ItemsSource','ItemsHeader','ItemsFooter','ItemTemplate','ItemContainerStyle','ItemContainerStyleSelector'] as const
const isItemMarkup=(nodes:VNode[]):boolean=>nodes.some(n=>n.type===Fragment&&Array.isArray(n.children)?isItemMarkup(n.children as VNode[]):itemKeys.some(k=>k===getSettingsExpanderProperty(n)))
const itemsMode=computed(()=>boolValue(resolveXamlValue(props.ItemsMode,instance))||itemKeys.some(k=>props[k]!==undefined)||isItemMarkup(slots.default?.()??[]))
const ownKeys = ['Header','Description','HeaderIcon','IsEnabled','ExpandDirection','HeaderTemplate','HeaderTemplateSelector'] as const
type OwnKey = typeof ownKeys[number]
const assigned = shallowReactive<Partial<Record<OwnKey,unknown>>>({})
const sources = new Map(ownKeys.map(key => [key, useXamlTargetValue(() => props[key],instance)] as const))
for(const [key,source] of sources) watch(source.bindingState,()=>{delete assigned[key]})
const read = (key:OwnKey) => key in assigned ? assigned[key] : sources.get(key)?.value
const assign = (key:OwnKey,value:unknown) => {
  assigned[key]=value
  updateXamlBinding(props[key],value,instance)
}
const textValue = (key:OwnKey) => String(read(key) ?? '')
const toolkitProps=computed(()=>{

 const supplied=instance?.vnode.props??{}
 const result:Record<string,unknown>=forwardFrameworkAttrs(attrs)
 // Bind markup in the public Expander's lexical owner before forwarding
 // through the inner Toolkit component. A nested component cannot resolve
 // arbitrary bindings declared in the original caller's local setup scope.
 for(const [key,value] of Object.entries(props))if(key!=='ItemsMode'&&Object.keys(supplied).some(k=>k.replace(/-/g,'').toLowerCase()===key.toLowerCase()))result[key]=typeof value==='string'&&/^\{(?:x:Bind|Binding)(?:[\s,}])/.test(value.trim())?resolveXamlValue(value,instance):value
 Object.assign(result,assigned)
 if ('Content' in result || contentOverride.value!==undefined) {result.UnifiedBodyContent=resolvedContent.value;delete result.Content}
 return result
})

const onToolkitExpanded=(next:boolean)=>{updateXamlBinding(props.IsExpanded,next,instance);emit('update:IsExpanded',next)}
const {ContentTemplate,ContentTemplateSelector,ContentTransitions}=useButtonContent(props,()=>slots.default?.()??[],instance)
const contentOverride=shallowRef<unknown>(undefined)
watch(()=>resolveXamlValue(props.Content,instance),()=>{contentOverride.value=undefined})
const resolvedContent=computed(()=>contentOverride.value!==undefined?contentOverride.value:resolveXamlValue(props.Content,instance))
const hasContentPresentation=computed(()=>!!(ContentTemplate.value||ContentTemplateSelector.value||ContentTransitions.value))
defineExpose({
  ContentTemplate,ContentTemplateSelector,ContentTransitions,
  get Content(){return resolvedContent.value},set Content(value:unknown){contentOverride.value=value;updateXamlBinding(props.Content,value,instance)},
  get Items(){return toolkit.value?.Items},set Items(value){if(toolkit.value) toolkit.value.Items=value??[]},
  get ItemsSource(){return toolkit.value?.ItemsSource},set ItemsSource(value){if(toolkit.value) toolkit.value.ItemsSource=value??[]},
  get Header(){return headerNodes.value[0] ?? read('Header')},set Header(value:unknown){assign('Header',value)},
  get HeaderTemplate(){return headerTemplate.value},set HeaderTemplate(value:unknown){assign('HeaderTemplate',value)},
  get HeaderTemplateSelector(){return headerSelector.value},set HeaderTemplateSelector(value:unknown){assign('HeaderTemplateSelector',value)},
  get ExpandDirection(){return read('ExpandDirection')},set ExpandDirection(value:unknown){assign('ExpandDirection',value)},
  get Description(){return read('Description')},set Description(value:unknown){assign('Description',value)},
  get HeaderIcon(){return read('HeaderIcon')},set HeaderIcon(value:unknown){assign('HeaderIcon',value)},
  get ItemsHeader(){return toolkit.value?.ItemsHeader},set ItemsHeader(value){if(toolkit.value) toolkit.value.ItemsHeader=value},
  get ItemsFooter(){return toolkit.value?.ItemsFooter},set ItemsFooter(value){if(toolkit.value) toolkit.value.ItemsFooter=value},
  get ItemTemplate(){return toolkit.value?.ItemTemplate},set ItemTemplate(value){if(toolkit.value) toolkit.value.ItemTemplate=value},
  get ItemContainerStyle(){return toolkit.value?.ItemContainerStyle},set ItemContainerStyle(value){if(toolkit.value) toolkit.value.ItemContainerStyle=value},
  get ItemContainerStyleSelector(){return toolkit.value?.ItemContainerStyleSelector},set ItemContainerStyleSelector(value){if(toolkit.value) toolkit.value.ItemContainerStyleSelector=value},
  get IsEnabled(){return boolValue(read('IsEnabled'))},set IsEnabled(value:boolean){assign('IsEnabled',value)},
  get IsExpanded() { return toolkit.value?.IsExpanded ?? expanderBase.value?.IsExpanded ?? resolveXamlValue(props.IsExpanded, instance) === true },
  set IsExpanded(value: boolean) { if(toolkit.value) toolkit.value.IsExpanded=value;else if (expanderBase.value) expanderBase.value.IsExpanded = value }
})

const propertyNodes = computed(() => {
  const result: Record<ExpanderPropertyName, ReturnType<NonNullable<typeof slots.default>>> = {
    header: [], content: [], description: [], headerIcon: [], headerControls: [], headerTemplate: [], headerTemplateSelector: []
  }
  const defaultContent: ReturnType<NonNullable<typeof slots.default>> = []
  const collect = (nodes: ReturnType<NonNullable<typeof slots.default>>) => { for (const node of nodes) {
    if (node.type === Fragment && Array.isArray(node.children)) { collect(node.children as ReturnType<NonNullable<typeof slots.default>>); continue }
    if(getButtonContentProperty(node))continue;
    const propertyName = getExpanderProperty(node)
    if (!propertyName || !node.children || typeof node.children !== 'object') {
      defaultContent.push(node)
      continue
    }
    const propertySlot = (node.children as { default?: () => ReturnType<NonNullable<typeof slots.default>> }).default
    if (propertySlot) result[propertyName] = normalizeXamlNodes(propertySlot(), instance)
  } }
  collect(slots.default?.() ?? [])
  if (!result.content.length) result.content = normalizeXamlNodes(defaultContent, instance)
  return result
})

const outlet = (name: ExpanderPropertyName) => defineComponent({
  name: `Expander${name[0].toUpperCase()}${name.slice(1)}Outlet`,
  setup() {
    return () => h(Fragment, propertyNodes.value[name])
  }
})
const HeaderOutlet = outlet('header')
const DescriptionOutlet = outlet('description')
const HeaderIconOutlet = outlet('headerIcon')
const HeaderControlsOutlet = outlet('headerControls')
const ContentOutlet = outlet('content')
const headerNodes = computed(() => 'Header' in assigned ? [] : propertyNodes.value.header)
const headerTemplate = computed(() => 'HeaderTemplate' in assigned ? assigned.HeaderTemplate : propertyNodes.value.headerTemplate[0] ?? read('HeaderTemplate'))
const headerSelector = computed(() => 'HeaderTemplateSelector' in assigned ? assigned.HeaderTemplateSelector : propertyNodes.value.headerTemplateSelector[0] ?? read('HeaderTemplateSelector'))
const descriptionNodes = computed(() => 'Description' in assigned ? [] : propertyNodes.value.description)
const headerIconNodes = computed(() => 'HeaderIcon' in assigned ? [] : propertyNodes.value.headerIcon)
const headerControlsNodes = computed(() => propertyNodes.value.headerControls)
const contentNodes = computed(() => propertyNodes.value.content)
</script>
