<template>
  <Border
    :ref="registerRoot"
    v-bind="$attrs" :Background="Background" :BackgroundTransition="backgroundTransition ?? undefined"
    class="win-content-presenter"
    :style="contentStyle">
    <ContentOutlet />
  </Border>
</template>

<script lang="ts">
import { defineComponent as defineXamlProperty } from 'vue'
const makeProperty = (name: string) => defineXamlProperty({name: 'ContentPresenter.'+name, __contentPresenterProperty: name, setup: () => () => null})
export default { Content: makeProperty('Content'), ContentTemplate: makeProperty('ContentTemplate'), ContentTemplateSelector: makeProperty('ContentTemplateSelector'), ContentTransitions: makeProperty('ContentTransitions'), BackgroundTransition: makeProperty('BackgroundTransition') }
</script>
<script setup lang="ts">
import { cloneVNode, computed, defineComponent, Fragment, getCurrentInstance, h, inject, isVNode, reactive, ref, useSlots, watch, type ComponentPublicInstance, type PropType } from 'vue'
import Border from './Border.vue'
import TextBlock from './TextBlock.vue'
import { alignment, applyContentPresenterChildren, useLayoutObserver } from './layout'
import { getVNodeChildren } from './CollectionProperties'
import { xamlResourceDictionaryKey } from './Page.vue'
import { normalizeXamlNodes, resolveXamlValue, updateXamlBinding, xamlTemplateComponent } from './xamlRuntime'
import { clampOpacity, cssColor } from './brushCore'
import { selectContentTemplate } from './contentTemplateSelector'
import { contentThemeRecipe, useContentThemeTransitions } from './contentThemeTransitions'

defineOptions({ inheritAttrs: false })

// Border supplies the shared XAML sizing, padding, brush and corner properties.
const props = defineProps({
  Content: { type: null as unknown as PropType<unknown>, default: '' as unknown },
  ContentTemplate: { type: null as unknown as PropType<unknown>, default: undefined as unknown },
  ContentTemplateSelector: { type: null as unknown as PropType<unknown>, default: undefined as unknown },
  ContentTransitions: { type: null as unknown as PropType<unknown>, default: undefined as unknown },
  Background: {type:[String,Object],default:""},
  BackgroundTransition: {type:[Object,String],default:null},
  Foreground: { type: [String, Object], default: '' },
  CharacterSpacing:[String,Number],FontFamily:String,FontSize:[String,Number],FontStretch:[String,Number],
  FontStyle:[String,Number],FontWeight:[String,Number],LineHeight:[String,Number],
  LineStackingStrategy:[String,Number],MaxLines:[String,Number],OpticalMarginAlignment:[String,Number],
  TextLineBounds:[String,Number],TextWrapping:[String,Number],
  IsTextScaleFactorEnabled:{type:[Boolean,String],default:undefined},
  HorizontalContentAlignment: { type: String, default: 'Stretch' },
  VerticalContentAlignment: { type: String, default: 'Stretch' }
})

const instance = getCurrentInstance()
const slots = useSlots()
const root = ref<HTMLElement | null>(null)
const registerRoot = (value: Element | ComponentPublicInstance | null) => {
  if (value instanceof HTMLElement) root.value = value
  else {
    const component = value as { Element?: HTMLElement; $el?: HTMLElement } | null
    root.value = component?.Element ?? component?.$el ?? null
  }
}
useLayoutObserver(root, () => {
  if (root.value) applyContentPresenterChildren(root.value, resolveXamlValue(props.HorizontalContentAlignment, instance), resolveXamlValue(props.VerticalContentAlignment, instance))
})
const backgroundTransition=computed(()=>{
 const property=(slots.default?.()??[]).find(n=>(n.type as {__contentPresenterProperty?:string})?.__contentPresenterProperty==='BackgroundTransition')
 if(property){const child=getVNodeChildren(property)[0];return child?{Duration:resolveXamlValue(child.props?.Duration,instance)??'0:0:0.2'}:null}
 return resolveXamlValue(props.BackgroundTransition,instance) as Record<string,unknown>|string|null
})
const contentOverrides=reactive<Record<string,unknown>>({})
const contentKeys=['Content','ContentTemplate','ContentTemplateSelector','ContentTransitions'] as const
const contentInput=(key:typeof contentKeys[number])=>key in contentOverrides?contentOverrides[key]:props[key]
const setContent=(key:typeof contentKeys[number],value:unknown)=>{contentOverrides[key]=value;updateXamlBinding(props[key],value,instance)}
for(const key of contentKeys)watch(()=>resolveXamlValue(props[key],instance),()=>{delete contentOverrides[key]})
const resolvedContent = computed(() => resolveXamlValue(contentInput('Content'), instance))
const resources = inject(xamlResourceDictionaryKey, null)
const resolveTemplate = (value: unknown) => {
  const resolved=resolveXamlValue(value,instance)
  const key=typeof value==='string'?value.match(/^\{(?:StaticResource|ThemeResource)\s+([^}]+)\}$/)?.[1]:undefined
  return (key&&resources?.[key])||resolved
}
const resolvedTemplate = computed(() => resolveTemplate(contentInput('ContentTemplate')))
// A selector may choose a different DataTemplate whose visual root has the same
// component type. Recreate the template subtree only when the chosen template
// identity changes, so cached panel slots don't retain the previous template.
const selectedTemplate = computed(()=>{
  const selectorNode=(slots.default?.()??[]).find(n=>(n.type as {__contentPresenterProperty?:string})?.__contentPresenterProperty==='ContentTemplateSelector')
  const selector=selectorNode?getVNodeChildren(selectorNode)[0]:resolveTemplate(contentInput('ContentTemplateSelector'))
  return selectContentTemplate(selector,resolvedContent.value,instance,resolveTemplate)
})
const selectorTemplateKeys=new WeakMap<object,symbol>()
const selectorTemplateKey=(template:object)=>{
  let key=selectorTemplateKeys.get(template)
  if(!key){key=Symbol('SelectedContentTemplate');selectorTemplateKeys.set(template,key)}
  return key
}

const transitionsInput=()=> {
 const node=(slots.default?.()??[]).find(n=>(n.type as {__contentPresenterProperty?:string})?.__contentPresenterProperty==='ContentTransitions')
 return node?getVNodeChildren(node):resolveTemplate(contentInput('ContentTransitions'))
}
const transitionRecipe=()=>contentThemeRecipe(transitionsInput(),instance)
useContentThemeTransitions(root,transitionRecipe)

const foreground = computed(() => {
  const value = resolveXamlValue(props.Foreground, instance)
  if (!value) return undefined
  if (typeof value === 'object' && 'Color' in value) {
    const color = cssColor(value.Color)
    const opacity = 'Opacity' in value ? value.Opacity : undefined
    return opacity === undefined || opacity === 1 ? color
      : `color-mix(in srgb, ${color} ${clampOpacity(opacity) * 100}%, transparent)`
  }
  return cssColor(value)
})
// The native presenter applies these typography properties to its generated
// string-content text element. Keep direct UIElement/template content intact.
const textKeys=['CharacterSpacing','FontFamily','FontSize','FontStretch','FontStyle','FontWeight','LineHeight','LineStackingStrategy','MaxLines','OpticalMarginAlignment','TextLineBounds','TextWrapping','IsTextScaleFactorEnabled'] as const
const textOverrides=reactive<Record<string,unknown>>({})
const textValue=(key:typeof textKeys[number])=>key in textOverrides?textOverrides[key]:resolveXamlValue(props[key],instance)
const setTextValue=(key:typeof textKeys[number],value:unknown)=>{textOverrides[key]=value;updateXamlBinding(props[key],value,instance)}
for(const key of textKeys)watch(()=>resolveXamlValue(props[key],instance),()=>{delete textOverrides[key]})
const names:Record<string,string[]>={
 FontStretch:['Undefined','UltraCondensed','ExtraCondensed','Condensed','SemiCondensed','Normal','SemiExpanded','Expanded','ExtraExpanded','UltraExpanded'],
 FontStyle:['Normal','Oblique','Italic'],LineStackingStrategy:['MaxHeight','BlockLineHeight','BaselineToBaseline'],
 OpticalMarginAlignment:['None','TrimSideBearings'],TextLineBounds:['Full','TrimToCapHeight','TrimToBaseline','Tight'],
 TextWrapping:['WrapWholeWords','NoWrap','Wrap']
}
const stringFormat=computed(()=>Object.fromEntries(textKeys.flatMap(key=>{
 const value=textValue(key);
 if(value==null||value==='')return []
 const normalized=names[key]&&/^\d+$/.test(String(value))?names[key][Number(value)]??value:value
 return [[key,normalized]]
})))
const renderString=(content:unknown)=>Object.keys(stringFormat.value).length?h(TextBlock,{Text:String(content),...stringFormat.value,Foreground:props.Foreground,class:'win-content-presenter-text'}):transitionRecipe()?h('span',{class:'win-content-presenter-plain-text'},String(content)):String(content)
const textApi={
 get CharacterSpacing() {return textValue('CharacterSpacing')},set CharacterSpacing(v:unknown){setTextValue('CharacterSpacing',v)},
 get FontFamily() {return textValue('FontFamily')},set FontFamily(v:unknown){setTextValue('FontFamily',v)},
 get FontSize() {return textValue('FontSize')},set FontSize(v:unknown){setTextValue('FontSize',v)},
 get FontStretch() {return textValue('FontStretch')},set FontStretch(v:unknown){setTextValue('FontStretch',v)},
 get FontStyle() {return textValue('FontStyle')},set FontStyle(v:unknown){setTextValue('FontStyle',v)},
 get FontWeight() {return textValue('FontWeight')},set FontWeight(v:unknown){setTextValue('FontWeight',v)},
 get LineHeight() {return textValue('LineHeight')},set LineHeight(v:unknown){setTextValue('LineHeight',v)},
 get LineStackingStrategy() {return textValue('LineStackingStrategy')},set LineStackingStrategy(v:unknown){setTextValue('LineStackingStrategy',v)},
 get MaxLines() {return textValue('MaxLines')},set MaxLines(v:unknown){setTextValue('MaxLines',v)},
 get OpticalMarginAlignment() {return textValue('OpticalMarginAlignment')},set OpticalMarginAlignment(v:unknown){setTextValue('OpticalMarginAlignment',v)},
 get TextLineBounds() {return textValue('TextLineBounds')},set TextLineBounds(v:unknown){setTextValue('TextLineBounds',v)},
 get TextWrapping() {return textValue('TextWrapping')},set TextWrapping(v:unknown){setTextValue('TextWrapping',v)},
 get IsTextScaleFactorEnabled() {return textValue('IsTextScaleFactorEnabled')},set IsTextScaleFactorEnabled(v:unknown){setTextValue('IsTextScaleFactorEnabled',v)},
 get Content(){return resolvedContent.value},set Content(v:unknown){setContent('Content',v)},
 get ContentTemplate(){return resolvedTemplate.value},set ContentTemplate(v:unknown){setContent('ContentTemplate',v)},
 get ContentTemplateSelector(){return resolveTemplate(contentInput('ContentTemplateSelector'))},set ContentTemplateSelector(v:unknown){setContent('ContentTemplateSelector',v)},
 get ContentTransitions(){return transitionsInput()},set ContentTransitions(v:unknown){setContent('ContentTransitions',v)},
 get Background(){return resolveXamlValue(props.Background,instance)},get Foreground(){return resolveXamlValue(props.Foreground,instance)},
 get HorizontalContentAlignment(){return resolveXamlValue(props.HorizontalContentAlignment,instance)},get VerticalContentAlignment(){return resolveXamlValue(props.VerticalContentAlignment,instance)},
 get Element(){return root.value}
}
defineExpose(textApi)
const ContentOutlet = defineComponent({ setup: () => () => {
  const children=slots.default?.() ?? []
  const propertyName=(node: unknown) => (node as { type?: { __contentPresenterProperty?: string } })?.type?.__contentPresenterProperty
  const contentProperty=children.find(node=>propertyName(node)==='Content')
  const templateProperty=children.find(node=>propertyName(node)==='ContentTemplate')
  if (contentProperty) return h(Fragment, normalizeXamlNodes(getVNodeChildren(contentProperty), instance))
  const direct=children.filter(node=>!propertyName(node))
  if (direct.length) return h(Fragment, normalizeXamlNodes(direct, instance))
  if (templateProperty) return xamlTemplateComponent(getVNodeChildren(templateProperty), resolvedContent.value, instance)
  const template = resolvedTemplate.value ?? selectedTemplate.value
  if (isVNode(template)) {
    const type = template.type as { name?: string; __name?: string }
    const host=xamlTemplateComponent((type?.name ?? type?.__name) === 'DataTemplate' ? getVNodeChildren(template) : [template], resolvedContent.value, instance)
    return resolvedTemplate.value ? host : cloneVNode(host,{key:selectorTemplateKey(template)})
  }
  if (typeof template === 'function') return template(resolvedContent.value)
  if(template&&typeof template==='object'&&('render' in template||'setup' in template))return h(template as any,{Content:resolvedContent.value})
  const content = resolvedContent.value
  return isVNode(content) ? h(Fragment, normalizeXamlNodes([content], instance))
    : typeof content === 'string' || typeof content === 'number' ? renderString(content) : null
} })
const contentStyle = computed(() => ({
  color: foreground.value,
  justifyItems: alignment(resolveXamlValue(props.HorizontalContentAlignment, instance), 'horizontal'),
  alignItems: alignment(resolveXamlValue(props.VerticalContentAlignment, instance), 'vertical')
}))
</script>

<style scoped>
.win-content-presenter {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  color: inherit;
}
.win-content-presenter :deep(.win-text-block) { color: inherit; }
</style>
