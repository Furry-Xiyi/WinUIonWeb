<template>
  <div
    ref="rootRef"
    class="win-scroll-viewer"
    :class="[
      `zoom-mode-${effectiveZoomMode.toLowerCase()}`,
      {
        'is-disabled': !effectiveIsEnabled,
        'scrolling': isScrolling,
        'zooming': isZooming,
        'has-vertical-scrollbar': hasVerticalScrollBar,
        'has-horizontal-scrollbar': hasHorizontalScrollBar,
        'has-frozen-headers': hasFrozenHeaders
      }
    ]"
    :style="scrollViewerStyle"
    v-acrylic-brush="backgroundStyle"
    @pointerenter="handleViewerPointerEnter"
    @pointermove="handleViewerPointerMove"
    @pointerleave="handleViewerPointerLeave"
  >
    <div v-if="hasTopLeftHeader" class="viewer-frozen-corner"><TopLeftHeaderOutlet /></div>
    <div v-if="hasTopHeader" class="viewer-frozen-top"><div class="viewer-frozen-top-track" :style="topHeaderStyle"><div :style="{zoom:String(currentZoomFactor)}"><TopHeaderOutlet /></div></div></div>
    <div v-if="hasLeftHeader" class="viewer-frozen-left"><div class="viewer-frozen-left-track" :style="leftHeaderStyle"><div :style="{zoom:String(currentZoomFactor)}"><LeftHeaderOutlet /></div></div></div>
    <div
      ref="scrollViewerRef"
      class="win-scroll-viewer-viewport"
      :style="viewportStyle"
      :tabindex="effectiveIsTabStop ? 0 : -1"
      :aria-disabled="!effectiveIsEnabled || undefined"
      @scroll="handleScroll"
      @focusin="handleFocusIn"
      v-bind="gestureListeners"
      @keydown="handleKeyDown"
      @touchstart.passive="handleTouchStart"
      @touchend.passive="handleTouchEnd"
      @touchcancel.passive="handleTouchEnd"
    >
      <div
        ref="contentRef"
        class="scroll-content"
        :style="contentStyle"
      >
        <ContentOutlet />
      </div>
    </div>

    <div v-if="hasVerticalScrollBar" class="viewer-scrollbar-host viewer-scrollbar-host-vertical" :class="{ 'has-cross-scrollbar': hasHorizontalScrollBar }">
      <ScrollBar Orientation="Vertical" SmallChange="16" LargeChange="{x:Bind ScrollBars.Vertical.ViewportSize, Mode=OneWay}" Minimum="0" Maximum="{x:Bind ScrollBars.Vertical.Maximum, Mode=OneWay}" ViewportSize="{x:Bind ScrollBars.Vertical.ViewportSize, Mode=OneWay}" Value="{x:Bind ScrollBars.Vertical.Value, Mode=OneWay}" IndicatorMode="{x:Bind ScrollBars.IndicatorMode, Mode=OneWay}" IsEnabled="{x:Bind ScrollBars.IsEnabled, Mode=OneWay}" Scroll="VerticalScrollBar_Scroll" />
    </div>
    <div v-if="hasHorizontalScrollBar" class="viewer-scrollbar-host viewer-scrollbar-host-horizontal" :class="{ 'has-cross-scrollbar': hasVerticalScrollBar }">
      <ScrollBar Orientation="Horizontal" SmallChange="16" LargeChange="{x:Bind ScrollBars.Horizontal.ViewportSize, Mode=OneWay}" Minimum="0" Maximum="{x:Bind ScrollBars.Horizontal.Maximum, Mode=OneWay}" ViewportSize="{x:Bind ScrollBars.Horizontal.ViewportSize, Mode=OneWay}" Value="{x:Bind ScrollBars.Horizontal.Value, Mode=OneWay}" IndicatorMode="{x:Bind ScrollBars.IndicatorMode, Mode=OneWay}" IsEnabled="{x:Bind ScrollBars.IsEnabled, Mode=OneWay}" Scroll="HorizontalScrollBar_Scroll" />
    </div>
    <div v-if="hasVerticalScrollBar && hasHorizontalScrollBar" class="scrollbar-corner"></div>
  </div>
</template>

<script lang="ts">
export const ScrollViewerTemplate = defineComponent({
  name: 'ScrollViewer.Template',
  __scrollViewerTemplate: true,
  setup() { return () => null }
})
const makeFrozenHeader=(name:string)=>defineComponent({name:'ScrollViewer.'+name,__scrollHeader:name,setup:()=>()=>null})
const ZoomSnapPointsProperty=defineComponent({name:'ScrollViewer.ZoomSnapPoints',__scrollZoomPoints:true,setup:()=>()=>null})
export default { Template: ScrollViewerTemplate, LeftHeader:makeFrozenHeader('LeftHeader'),TopHeader:makeFrozenHeader('TopHeader'),TopLeftHeader:makeFrozenHeader('TopLeftHeader'),ZoomSnapPoints:ZoomSnapPointsProperty }
</script>

<script setup lang="ts">
import { useNativeScrollBoundary } from './nativeScrollBoundary'
import { scrollBarGeometryStyle } from './scrollBarGeometry'
import { ref, computed, shallowRef, isVNode, watch, onMounted, onBeforeUnmount, nextTick, defineComponent, Fragment, getCurrentInstance, h, inject, provide, unref, useAttrs, useSlots, type CSSProperties, type VNode } from 'vue'
import { normalizeXamlNodes, resolveXamlHandler, resolveXamlValue, updateXamlBinding, xamlScopeKey, xamlItemContextKey } from './xamlRuntime'
import { boolValue, cssLength, xamlThickness } from './layout'
import ScrollBar from './ScrollBar.vue'
import ContentPresenter from './ContentPresenter.vue'
import { getVNodeChildren } from './CollectionProperties'
import { scrollBarOwnerKey, type ScrollBarScrollEventArgs } from './scrollBarOwner'
import { uiSettings } from './uiSettings'
import { normalizeSnapType, normalizeSnapAlignment, cssSnapAlignment } from './scrollSnapPoints'
import { useAcrylicBrushStyle } from './AcrylicBrush'
import { vAcrylicBrush } from './acrylicBrushVisual'
import { useScrollViewerAnchoring, type AnchorRequestedEventArgs } from './scrollViewerAnchoring'
import { createZoomSnapPoints,chooseZoomSnapPoint } from './zoomSnapPoints'
import {scrollZoomChainKey,type ScrollZoomChain} from './scrollZoomChain'

import type { Props, ScrollViewerZoomMode, ScrollViewerScrollMode, ScrollViewerScrollBarVisibility, ScrollViewerHorizontalAlignment, ScrollViewerVerticalAlignment, ScrollViewerView, ViewChangedEventArgs, ViewChangingEventArgs } from './scrollViewerTypes'

const props = withDefaults(defineProps<Props>(), {
  ZoomMode: 'Disabled',
  HorizontalSnapPointsType:'None',VerticalSnapPointsType:'None',ZoomSnapPointsType:'None',HorizontalSnapPointsAlignment:'Near',VerticalSnapPointsAlignment:'Near',
  MinZoomFactor: 0.1,
  MaxZoomFactor: 10.0,
  // WinUI's ScrollViewer defaults differ per axis: HorizontalScrollBarVisibility
  // keeps its Disabled dependency-property default while the default style sets
  // VerticalScrollBarVisibility to Visible (generic.xaml, `Style
  // TargetType="ScrollViewer"`).  Matching that pair is what makes a sample which
  // asks only for vertical scrolling leave the horizontal axis disabled, giving
  // its content a finite width to be measured against.
  HorizontalScrollMode: 'Auto',
  VerticalScrollMode: 'Auto',
  HorizontalScrollBarVisibility: 'Disabled',
  VerticalScrollBarVisibility: 'Visible',
  IsVerticalScrollChainingEnabled: true,
  IsHorizontalScrollChainingEnabled: true,
  IsTabStop: false,
  IsEnabled: true,
  IsHorizontalRailEnabled: true,
  IsVerticalRailEnabled: true,
  IsDeferredScrollingEnabled: false,
  HorizontalAnchorRatio:0,VerticalAnchorRatio:0,BringIntoViewOnFocusChange:true,
  IsScrollInertiaEnabled:true,IsZoomInertiaEnabled:true,IsZoomChainingEnabled:true,
  HorizontalContentAlignment: 'Left',
  VerticalContentAlignment: 'Top',
  Padding: '0',
  BorderThickness: 0,
  BorderBrush: 'Transparent',
  Background: 'Transparent',
  CornerRadius: 0,
  Width: NaN,
  Height: NaN,
  HorizontalAlignment: 'Stretch',
  VerticalAlignment: 'Stretch'
})

type ScrollViewerEventArgs = {
  ViewChanged: ViewChangedEventArgs
  ViewChanging: ViewChangingEventArgs
  DirectManipulationStarted: Record<string, never>
  DirectManipulationCompleted: Record<string, never>
  Loaded: Record<string, unknown>
  AnchorRequested: AnchorRequestedEventArgs
}
const emit = defineEmits<{
  ViewChanged: [sender: Record<string, unknown>, args: ViewChangedEventArgs]
  ViewChanging: [sender: Record<string, unknown>, args: ViewChangingEventArgs]
  DirectManipulationStarted: [sender: Record<string, unknown>, args: Record<string, never>]
  DirectManipulationCompleted: [sender: Record<string, unknown>, args: Record<string, never>]
  Loaded: [sender: Record<string, unknown>, args: Record<string, unknown>]
  AnchorRequested: [sender: Record<string, unknown>, args: AnchorRequestedEventArgs]
}>()

const instance = getCurrentInstance()
const attrs = useAttrs()
const slots = useSlots()
function dispatch<K extends keyof ScrollViewerEventArgs>(name: K, args: ScrollViewerEventArgs[K]) {
  const dispatchEmit = emit as (name: K, sender: Record<string, unknown>, args: ScrollViewerEventArgs[K]) => void
  dispatchEmit(name, controlSender, args)
  // XAML event attributes also work when the ScrollViewer is composed directly
  // in another control. Normalized on<Event> listeners already receive emit.
  if (!instance?.vnode.props?.[`on${name}`]) resolveXamlHandler(attrs[name], instance)?.(controlSender, args)
}
const resolve = (value: unknown) => resolveXamlValue(value, instance)
const snapProperty=<T extends string>(key:'HorizontalSnapPointsType'|'VerticalSnapPointsType'|'ZoomSnapPointsType'|'HorizontalSnapPointsAlignment'|'VerticalSnapPointsAlignment',normalize:(v:unknown)=>T)=>{
 const source=computed(()=>normalize(resolve(props[key]))),local=ref<T>(source.value)
 watch(source,v=>{local.value=v})
 return computed({get:()=>local.value,set:v=>{local.value=normalize(v);updateXamlBinding(props[key],local.value,instance)}})
}
const HorizontalSnapPointsType=snapProperty('HorizontalSnapPointsType',normalizeSnapType),VerticalSnapPointsType=snapProperty('VerticalSnapPointsType',normalizeSnapType)
const ZoomSnapPointsType=snapProperty('ZoomSnapPointsType',normalizeSnapType),ZoomSnapPoints=createZoomSnapPoints()
const HorizontalSnapPointsAlignment=snapProperty('HorizontalSnapPointsAlignment',normalizeSnapAlignment),VerticalSnapPointsAlignment=snapProperty('VerticalSnapPointsAlignment',normalizeSnapAlignment)
const scrollSetting=<T>(key:'HorizontalAnchorRatio'|'VerticalAnchorRatio'|'BringIntoViewOnFocusChange'|'IsScrollInertiaEnabled'|'IsZoomInertiaEnabled'|'IsZoomChainingEnabled',normalize:(v:unknown)=>T)=>{
 const source=computed(()=>normalize(resolve(props[key]))),local=ref(source.value) as unknown as import('vue').Ref<T>
 watch(source,v=>{local.value=v});return computed({get:()=>local.value,set:v=>{local.value=normalize(v);updateXamlBinding(props[key],local.value,instance)}})
}
const ratio=(v:unknown)=>Math.min(1,Math.max(0,Number.isFinite(Number(v))?Number(v):0))
const HorizontalAnchorRatio=scrollSetting('HorizontalAnchorRatio',ratio),VerticalAnchorRatio=scrollSetting('VerticalAnchorRatio',ratio)
const BringIntoViewOnFocusChange=scrollSetting('BringIntoViewOnFocusChange',v=>v===undefined||boolValue(v))
const IsScrollInertiaEnabled=scrollSetting('IsScrollInertiaEnabled',v=>v===undefined||boolValue(v)),IsZoomInertiaEnabled=scrollSetting('IsZoomInertiaEnabled',v=>v===undefined||boolValue(v))
const IsZoomChainingEnabled=scrollSetting('IsZoomChainingEnabled',v=>v===undefined||boolValue(v))

const itemContext=inject(xamlItemContextKey,undefined)
const zoomDeclarationValues=shallowRef<number[]|undefined>()
const propertyNodes = computed(() => {
  // A reused DataTemplate may replace its item while the slot closure is cached.
  unref(itemContext)
  const content: VNode[] = []
  const headers:Partial<Record<'LeftHeader'|'TopHeader'|'TopLeftHeader',VNode[]>>={}
  let zoomPoints:number[]|undefined
  const nodeValue=(node:VNode):string=>typeof node.children==='string'?node.children:getVNodeChildren(node).map(nodeValue).join('')
  let hasTemplate = false
  const collect = (nodes: VNode[]) => {
    for (const node of nodes) {
      if (node.type === Fragment && Array.isArray(node.children)) collect(node.children as VNode[])
      else if ((node.type as { __scrollViewerTemplate?: boolean; name?: string })?.__scrollViewerTemplate || (node.type as { name?: string })?.name === 'ScrollViewer.Template') hasTemplate = true
      else {
        if((node.type as {__scrollZoomPoints?:boolean})?.__scrollZoomPoints){zoomPoints=getVNodeChildren(node).map(n=>Number(resolve(nodeValue(n).trim())));continue}
        const name=(node.type as {__scrollHeader?:'LeftHeader'|'TopHeader'|'TopLeftHeader'})?.__scrollHeader
        if(name)headers[name]=getVNodeChildren(node)
        else content.push(node)
      }
    }
  }
  collect(slots.default?.() ?? [])
  return { content: normalizeXamlNodes(content, instance), hasTemplate, headers,zoomPoints }
})
const declaredZoomPoints=computed(()=>{
 const value=resolve(props.ZoomSnapPoints)
 if(Array.isArray(value))return value.map(Number)
 if(typeof value==='string'&&value.trim()&&!value.startsWith('{'))return value.split(',').map(Number)
 return zoomDeclarationValues.value
})
let declarationSignature:string|undefined
watch(declaredZoomPoints,values=>{if(values===undefined){if(declarationSignature!==undefined){declarationSignature=undefined;ZoomSnapPoints.Clear()}return}const signature=JSON.stringify(values);if(signature===declarationSignature)return;declarationSignature=signature;ZoomSnapPoints.splice(0,ZoomSnapPoints.length,...values.filter(n=>Number.isFinite(n)&&n>0))},{immediate:true})
const ContentOutlet = defineComponent({ setup: () => () => {
 const properties=propertyNodes.value
 if(JSON.stringify(zoomDeclarationValues.value)!==JSON.stringify(properties.zoomPoints))zoomDeclarationValues.value=properties.zoomPoints
 return h(Fragment,properties.content)
} })
const frozenHeader=(key:'LeftHeader'|'TopHeader'|'TopLeftHeader')=>{
 const unset=Symbol(key),local=shallowRef<unknown>(unset),source=computed(()=>resolve(props[key]))
 watch(source,()=>{local.value=unset})
 return computed({get:()=>{if(local.value!==unset)return local.value;const nodes=propertyNodes.value.headers[key];return nodes?.length?nodes:source.value},set:v=>{local.value=v;updateXamlBinding(props[key],v,instance)}})
}
const LeftHeader=frozenHeader('LeftHeader'),TopHeader=frozenHeader('TopHeader'),TopLeftHeader=frozenHeader('TopLeftHeader')
const present=(v:unknown)=>v!==undefined&&v!==null
const hasLeftHeader=computed(()=>present(LeftHeader.value)),hasTopHeader=computed(()=>present(TopHeader.value)),hasTopLeftHeader=computed(()=>present(TopLeftHeader.value))
const hasFrozenHeaders=computed(()=>hasLeftHeader.value||hasTopHeader.value||hasTopLeftHeader.value)
const headerOutlet=(value:typeof LeftHeader)=>defineComponent({setup:()=>()=>isVNode(value.value)?h(Fragment,normalizeXamlNodes([value.value],instance)):Array.isArray(value.value)&&value.value.every(isVNode)?h(Fragment,normalizeXamlNodes(value.value,instance)):h(ContentPresenter,{Content:value.value})})
const LeftHeaderOutlet=headerOutlet(LeftHeader),TopHeaderOutlet=headerOutlet(TopHeader),TopLeftHeaderOutlet=headerOutlet(TopLeftHeader)

const inheritedScrollScope = inject<Record<string, unknown>>(xamlScopeKey, {})
const ScrollBars = computed(() => {
  scrollRevision.value; overflowRevision.value
  const port = scrollViewerRef.value
  return {
    Vertical: { Maximum: Math.max(0, (port?.scrollHeight ?? 0) - (port?.clientHeight ?? 0)), ViewportSize: port?.clientHeight ?? 0, Value: port?.scrollTop ?? 0 },
    Horizontal: { Maximum: Math.max(0, (port?.scrollWidth ?? 0) - (port?.clientWidth ?? 0)), ViewportSize: port?.clientWidth ?? 0, Value: port?.scrollLeft ?? 0 },
    IndicatorMode: indicatorMode.value === 'touch' ? 'TouchIndicator' : uiSettings.AutoHideScrollBars ? indicatorMode.value === 'mouse' ? 'MouseIndicator' : 'None' : 'MouseIndicator',
    IsEnabled: effectiveIsEnabled.value
  }
})
const scrollBarChanged = (axis: 'Vertical' | 'Horizontal', args: ScrollBarScrollEventArgs) => {
  const port = scrollViewerRef.value
  if (!port) return
  if (effectiveIsDeferredScrollingEnabled.value && args.ScrollEventType === 'ThumbTrack') {
    if (axis === 'Vertical') deferredVerticalOffset.value = args.NewValue
    else deferredHorizontalOffset.value = args.NewValue
    return
  }
  if (args.ScrollEventType === 'EndScroll') {
    deferredVerticalOffset.value = deferredHorizontalOffset.value = null
    finishViewChange()
  } else {
    // A thumb controls the offset directly, not through CSS smooth scrolling.
    port.scrollTo({ [axis === 'Vertical' ? 'top' : 'left']: args.NewValue, behavior: 'instant' })
  }
  scrollRevision.value += 1
}
const VerticalScrollBar_Scroll = (_sender: unknown, args: ScrollBarScrollEventArgs) => scrollBarChanged('Vertical', args)
const HorizontalScrollBar_Scroll = (_sender: unknown, args: ScrollBarScrollEventArgs) => scrollBarChanged('Horizontal', args)
provide(xamlScopeKey, { ...inheritedScrollScope, ScrollBars, VerticalScrollBar_Scroll, HorizontalScrollBar_Scroll })
provide(scrollBarOwnerKey, {
  autoHide: () => uiSettings.AutoHideScrollBars,
  onHover: (axis, over) => {
    if (axis === 'Vertical') isVerticalPointerOver.value = over; else isHorizontalPointerOver.value = over
    if (!over) scheduleIndicatorHide()
  },
  onPointerActivity: type => { lastIndicatorType = type === 'touch' ? 'touch' : 'mouse'; showIndicators(lastIndicatorType) },
  onInteraction: (axis, active) => {
    if (axis === 'Vertical') isDraggingVertical.value = active; else isDraggingHorizontal.value = active
    if (active) { cancelPendingAnimatedScrollForDirectInput(); beginDirectManipulation() }
    else { finishViewChange(); scheduleIndicatorHide() }
  }
})

// Refs
const rootRef = ref<HTMLDivElement>()
const scrollViewerRef = ref<HTMLDivElement>()
const contentRef = ref<HTMLDivElement>()
const currentZoomFactor = ref(1)
const topHeaderStyle=computed(()=>{scrollRevision.value;return {transform:'translateX('+(- (scrollViewerRef.value?.scrollLeft??0))+'px)'}})
const leftHeaderStyle=computed(()=>{scrollRevision.value;return {transform:'translateY('+(- (scrollViewerRef.value?.scrollTop??0))+'px)'}})
const isScrolling = ref(false)
const isZooming = ref(false)
const isDirectManipulationActive = ref(false)
const isRootPointerOver = ref(false)
const indicatorTimer = ref<number>()
const indicatorMode = ref<'none' | 'mouse' | 'touch'>('none')
let lastIndicatorType: 'mouse' | 'touch' = 'mouse'
const programmaticFrame = ref<number>()
let pendingViewChange = false
let lastIntermediateViewKey = ''
let lastFinalViewKey = ''
let programmaticAnimationActive = false
let programmaticGeneration = 0
let touching = false
let touchZoomCenter: { x: number; y: number } | undefined
let pendingZoomSnap:{start:number;center?:{x:number;y:number};discrete?:boolean}|undefined
const parentZoomChain=inject(scrollZoomChainKey,null)
let chainedParent=false,chainActive=false

// Touch/Gesture state
const touchStartDistance = ref(0)
const scrollTimer = ref<number>()
const isVerticalPointerOver = ref(false)
const isHorizontalPointerOver = ref(false)

// Drag state for custom scrollbars
const isDraggingVertical = ref(false)
const isDraggingHorizontal = ref(false)
const deferredVerticalOffset = ref<number | null>(null)
const deferredHorizontalOffset = ref<number | null>(null)
const overflowRevision = ref(0)
const scrollRevision = ref(0)
const anchorProvider=useScrollViewerAnchoring(scrollViewerRef,contentRef,()=>[HorizontalAnchorRatio.value,VerticalAnchorRatio.value],()=>programmaticAnimationActive||isDirectManipulationActive.value||isDraggingVertical.value||isDraggingHorizontal.value||isZooming.value,args=>dispatch('AnchorRequested',args),()=>!!(instance?.vnode.props?.onAnchorRequested||attrs.AnchorRequested))
let lastFocusScroll={left:0,top:0}
let resizeObserver: ResizeObserver | undefined
let resizeFrame: number | undefined

const scrollControllerSmallChange = 16

const effectiveZoomMode = computed<ScrollViewerZoomMode>(() => resolve(props.ZoomMode) as ScrollViewerZoomMode)
const effectiveMinZoomFactor = computed(() => Math.max(0.01, Number(resolve(props.MinZoomFactor)) || 0.1))
const effectiveMaxZoomFactor = computed(() => Math.max(effectiveMinZoomFactor.value, Number(resolve(props.MaxZoomFactor)) || 10))
const effectiveHorizontalScrollMode = computed<ScrollViewerScrollMode>(() => resolve(props.HorizontalScrollMode) as ScrollViewerScrollMode)
const effectiveVerticalScrollMode = computed<ScrollViewerScrollMode>(() => resolve(props.VerticalScrollMode) as ScrollViewerScrollMode)
const effectiveHorizontalScrollBarVisibility = computed<ScrollViewerScrollBarVisibility>(() => resolve(props.HorizontalScrollBarVisibility) as ScrollViewerScrollBarVisibility)
const effectiveVerticalScrollBarVisibility = computed<ScrollViewerScrollBarVisibility>(() => resolve(props.VerticalScrollBarVisibility) as ScrollViewerScrollBarVisibility)
const effectiveIsVerticalScrollChainingEnabled = computed(() => boolValue(resolve(props.IsVerticalScrollChainingEnabled)))
const effectiveIsHorizontalScrollChainingEnabled = computed(() => boolValue(resolve(props.IsHorizontalScrollChainingEnabled)))
const effectiveIsTabStop = computed(() => boolValue(resolve(props.IsTabStop)) && effectiveIsEnabled.value)
const effectiveIsEnabled = computed(() => boolValue(resolve(props.IsEnabled)))
const effectiveIsDeferredScrollingEnabled = computed(() => boolValue(resolve(props.IsDeferredScrollingEnabled)))
const effectiveWidth = computed(() => resolve(props.Width) as number | string)
const effectiveHeight = computed(() => resolve(props.Height) as number | string)
const effectiveHorizontalAlignment = computed<ScrollViewerHorizontalAlignment>(() => resolve(props.HorizontalAlignment) as ScrollViewerHorizontalAlignment)
const effectiveVerticalAlignment = computed<ScrollViewerVerticalAlignment>(() => resolve(props.VerticalAlignment) as ScrollViewerVerticalAlignment)
const isScrollBarlessTemplate = computed(() => propertyNodes.value.hasTemplate || props.Template?.trim() === '{StaticResource ScrollViewerScrollBarlessTemplate}')

const hasCssSize = (value: number | string | undefined) => (
  value !== undefined &&
  value !== null &&
  value !== '' &&
  !(typeof value === 'number' && Number.isNaN(value))
)

const cssSize = (value: number | string | undefined) => (
  typeof value === 'number' || (typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value.trim()))
    ? `${Number(value)}px`
    : value
)

// Computed styles
const backgroundStyle = useAcrylicBrushStyle(() => props.Background ?? 'Transparent', instance)
const scrollViewerStyle = computed(() => {
  const styles: CSSProperties & Record<string, unknown> = {
    ...backgroundStyle.value,
    ...scrollBarGeometryStyle(typeof window === 'undefined' ? null : window, resolve(attrs.UseLayoutRounding)),
    borderColor: String(resolve(props.BorderBrush) ?? 'transparent'),
    borderWidth: xamlThickness(resolve(props.BorderThickness)),
    borderRadius: xamlThickness(resolve(props.CornerRadius)),
    margin: xamlThickness(resolve(props.Margin))
  }

  if(hasFrozenHeaders.value){
    overflowRevision.value
    styles['--winui-frozen-header-left']=Math.max(0,scrollViewerRef.value?.offsetLeft??0)+'px'
    styles['--winui-frozen-header-top']=Math.max(0,scrollViewerRef.value?.offsetTop??0)+'px'
  }
  for (const name of ['MinWidth', 'MaxWidth', 'MinHeight', 'MaxHeight'] as const) {
    const value = resolve(props[name])
    if (value !== undefined && value !== '' && value !== null) {
      const cssName = name[0].toLowerCase() + name.slice(1)
      styles[cssName] = cssLength(value)
    }
  }

  if (hasCssSize(effectiveWidth.value)) {
    styles.width = cssSize(effectiveWidth.value) ?? ''
    styles.flexGrow = '0'
    styles.flexShrink = '1'
    styles.flexBasis = 'auto'
    styles.maxWidth = styles.maxWidth || '100%'
  }
  if (hasCssSize(effectiveHeight.value)) {
    styles.height = cssSize(effectiveHeight.value) ?? ''
  }

  const horizontalAlignment = {
    Left: 'flex-start',
    Center: 'center',
    Right: 'flex-end',
    Stretch: 'stretch'
  }[effectiveHorizontalAlignment.value]
  styles.justifySelf = horizontalAlignment
  styles.alignSelf = effectiveVerticalAlignment.value === 'Stretch'
    ? 'stretch'
    : ({ Top: 'start', Center: 'center', Bottom: 'end' }[effectiveVerticalAlignment.value] ?? 'stretch')
  // WinUI's default HorizontalAlignment is Stretch, which fills the width the
  // parent offers.  A CSS `align-self: stretch` only fills the *cross* axis of a
  // flex container, so when the repeater's ScrollViewer sits in the gallery's
  // row-direction display area it would otherwise be sized from its own content
  // and collapse to zero — taking every descendant measured against it with it.
  if (effectiveHorizontalAlignment.value === 'Stretch' && styles.width === undefined) {
    styles.flexGrow = '1'
    styles.flexShrink = '1'
    styles.flexBasis = hasCssSize(effectiveHeight.value) ? 'auto' : '0%'
    styles.minWidth = '0'
  }

  if (effectiveVerticalAlignment.value !== 'Stretch') {
    styles.verticalAlign = {
      Top: 'top',
      Center: 'middle',
      Bottom: 'bottom'
    }[effectiveVerticalAlignment.value] ?? 'top'
  }

  return styles
})

const viewportStyle = computed(() => {
  const styles: Record<string, string> = {}
  const overflowX = getOverflowValue(effectiveHorizontalScrollMode.value, effectiveHorizontalScrollBarVisibility.value)
  const overflowY = getOverflowValue(effectiveVerticalScrollMode.value, effectiveVerticalScrollBarVisibility.value)

  styles.overflowX = overflowX
  styles.overflowY = overflowY
  const hs=overflowX==='hidden'?'None':HorizontalSnapPointsType.value,vs=overflowY==='hidden'?'None':VerticalSnapPointsType.value
  const enabledAxes=[hs!=='None'?'x':'',vs!=='None'?'y':''].filter(Boolean)
  if(enabledAxes.length){
   styles.scrollSnapType=(enabledAxes.length===2?'both':enabledAxes[0])+' '+(hs.startsWith('Mandatory')||vs.startsWith('Mandatory')?'mandatory':'proximity')
   styles['--winui-snap-inline']=hs==='None'?'none':cssSnapAlignment(HorizontalSnapPointsAlignment.value)
   styles['--winui-snap-block']=vs==='None'?'none':cssSnapAlignment(VerticalSnapPointsAlignment.value)
   styles['--winui-snap-stop']=hs.endsWith('Single')||vs.endsWith('Single')?'always':'normal'
  }
  styles.padding = xamlThickness(resolve(props.Padding))
  // A finite MaxHeight/MaxWidth constrains the ScrollPresenter itself.  Without
  // these caps a percentage-sized viewport can resolve against its content's
  // auto size and let a templated flyout grow past the official boundary.
  styles.maxWidth = styles.maxWidth || '100%'
  styles.maxHeight = styles.maxHeight || '100%'
  if(anchorProvider.managed.value)styles.overflowAnchor='none'
  styles.touchAction = effectiveIsEnabled.value ? 'pan-x pan-y' : 'none'
  if (!effectiveIsEnabled.value) styles.overflowX = styles.overflowY = 'hidden'
  return styles
})

const contentStyle = computed(() => {
  const styles: Record<string, string> = {}

  // CSS zoom participates in layout, so extent and scrollbar geometry follow the
  // same scaled content size as ScrollPresenter instead of merely painting a
  // transform over an unscaled extent.
  const zoom = Math.max(effectiveMinZoomFactor.value, Math.min(effectiveMaxZoomFactor.value, currentZoomFactor.value))
  styles.zoom = String(zoom)

  styles.display = 'block'
  styles.width = '100%'
  styles.minWidth = '0'
  const horizontal = resolve(props.HorizontalContentAlignment)
  const vertical = resolve(props.VerticalContentAlignment)
  if (horizontal === 'Center' || horizontal === 'Right') {
    styles.display = 'flex'
    styles.justifyContent = horizontal === 'Center' ? 'center' : 'flex-end'
  }
  if (vertical === 'Center' || vertical === 'Bottom') {
    styles.display = 'flex'
    styles.alignItems = vertical === 'Center' ? 'center' : 'flex-end'
    styles.minHeight = `${(scrollViewerRef.value?.clientHeight ?? 0) / zoom}px`
  }

  return styles
})

const computedVerticalScrollBarVisibility = computed(() => {
  overflowRevision.value
  if (isScrollBarlessTemplate.value) return 'hidden'
  if (effectiveVerticalScrollBarVisibility.value === 'Disabled') return 'hidden'
  if (effectiveVerticalScrollBarVisibility.value === 'Hidden') return 'hidden'
  if (effectiveVerticalScrollBarVisibility.value === 'Visible') return 'visible'

  // Auto mode - show only when content overflows
  if (!scrollViewerRef.value) return 'hidden'
  return scrollViewerRef.value.scrollHeight > scrollViewerRef.value.clientHeight ? 'auto' : 'hidden'
})

const computedHorizontalScrollBarVisibility = computed(() => {
  overflowRevision.value
  if (isScrollBarlessTemplate.value) return 'hidden'
  if (effectiveHorizontalScrollBarVisibility.value === 'Disabled') return 'hidden'
  if (effectiveHorizontalScrollBarVisibility.value === 'Hidden') return 'hidden'
  if (effectiveHorizontalScrollBarVisibility.value === 'Visible') return 'visible'

  // Auto mode
  if (!scrollViewerRef.value) return 'hidden'
  return scrollViewerRef.value.scrollWidth > scrollViewerRef.value.clientWidth ? 'auto' : 'hidden'
})

const hasVerticalScrollBar = computed(() => computedVerticalScrollBarVisibility.value !== 'hidden')
const hasHorizontalScrollBar = computed(() => computedHorizontalScrollBarVisibility.value !== 'hidden')

// Helper functions
function getOverflowValue(scrollMode: ScrollViewerScrollMode, visibility: ScrollViewerScrollBarVisibility): string {
  if (scrollMode === 'Disabled' || visibility === 'Disabled') return 'hidden'
  if (visibility === 'Hidden') return 'scroll'
  if (visibility === 'Visible') return 'scroll'
  return 'auto' // Auto or default
}

function emitViewChanged(isIntermediate: boolean) {
  if (!scrollViewerRef.value) return

  const view: ScrollViewerView = {
    HorizontalOffset: scrollViewerRef.value.scrollLeft,
    VerticalOffset: scrollViewerRef.value.scrollTop,
    ZoomFactor: currentZoomFactor.value
  }
  const viewKey = `${view.HorizontalOffset}:${view.VerticalOffset}:${view.ZoomFactor}`
  if (isIntermediate) {
    if (lastIntermediateViewKey === viewKey) return
    lastIntermediateViewKey = viewKey
    pendingViewChange = true
  } else {
    if (!pendingViewChange && lastFinalViewKey === viewKey) return
    pendingViewChange = false
    lastFinalViewKey = viewKey
    lastIntermediateViewKey = viewKey
  }

  if (isIntermediate) {
    dispatch('ViewChanging', {
      NextView: view,
      FinalView: view,
      IsInertial: !touching && lastIndicatorType === 'touch' && isDirectManipulationActive.value
    })
  }
  dispatch('ViewChanged', { IsIntermediate: isIntermediate })
}

function beginDirectManipulation() {
  if (scrollTimer.value !== undefined) clearTimeout(scrollTimer.value)
  scrollTimer.value = window.setTimeout(finishViewChange, 150)
  if (isDirectManipulationActive.value) return
  isDirectManipulationActive.value = true
  dispatch('DirectManipulationStarted', {})
}

function completeDirectManipulation() {
  if (!isDirectManipulationActive.value) return
  isDirectManipulationActive.value = false
  dispatch('DirectManipulationCompleted', {})
}

// Scroll handling
function handleScroll() {
  if(scrollViewerRef.value)lastFocusScroll={left:scrollViewerRef.value.scrollLeft,top:scrollViewerRef.value.scrollTop}
  if(anchorProvider.managed.value)anchorProvider.choose()

  scrollRevision.value += 1

  isScrolling.value = true

  // Clear previous timer
  if (scrollTimer.value) {
    clearTimeout(scrollTimer.value)
  }

  // Emit intermediate event
  emitViewChanged(true)

  // Set timer for final event
  scrollTimer.value = window.setTimeout(finishViewChange, 150)

  // Update scrollbar visibility
  showIndicators(lastIndicatorType)
}

function handleFocusIn(event:FocusEvent){
 const view=scrollViewerRef.value,target=event.target
 if(!view||!(target instanceof HTMLElement)||target===view||!contentRef.value?.contains(target))return
 // Leave normal browser focus scrolling unchanged unless the caller opted out.
 // Focus changes still occur; only this viewer's scroll offsets are restored.
 if(!BringIntoViewOnFocusChange.value){const previous={...lastFocusScroll};view.scrollTo({...previous,behavior:'instant'});queueMicrotask(()=>{if(document.activeElement===target)view.scrollTo({...previous,behavior:'instant'})})}
}

function updateScrollBarVisibility() {
  // The shared ScrollBar resolves visibility and geometry from this revision.
  overflowRevision.value += 1
}

function scheduleIndicatorHide() {
  if (indicatorTimer.value !== undefined) clearTimeout(indicatorTimer.value)
  indicatorTimer.value = undefined
  if (!effectiveIsEnabled.value) { indicatorMode.value = 'none'; return }
  if (!uiSettings.AutoHideScrollBars) { indicatorMode.value = 'mouse'; return }
  if (isVerticalPointerOver.value || isHorizontalPointerOver.value || isDraggingVertical.value || isDraggingHorizontal.value) return
  indicatorTimer.value = window.setTimeout(() => {
    indicatorTimer.value = undefined
    if (isVerticalPointerOver.value || isHorizontalPointerOver.value || isDraggingVertical.value || isDraggingHorizontal.value || isZooming.value || touching || isScrolling.value) {
      scheduleIndicatorHide()
      return
    }
    indicatorMode.value = 'none'
    updateScrollBarVisibility()
  }, indicatorMode.value === 'touch' ? 500 : 2000)
}

function showIndicators(type: 'mouse' | 'touch') {
  if (!effectiveIsEnabled.value) return
  // MouseIndicator wins while it is already visible, as in ShowIndicators.
  indicatorMode.value = type === 'mouse' || indicatorMode.value === 'mouse' ? 'mouse' : 'touch'
  scheduleIndicatorHide()
}

function handleViewerPointerEnter(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  isRootPointerOver.value = true
  lastIndicatorType = 'mouse'
  showIndicators('mouse')
}

function handleViewerPointerMove(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || !effectiveIsEnabled.value) return
  lastIndicatorType = 'mouse'
  showIndicators('mouse')
}

function handleViewerPointerLeave() {
  isRootPointerOver.value = false
  isVerticalPointerOver.value = false
  isHorizontalPointerOver.value = false
  scheduleIndicatorHide()
}

// Native scrolling owns both axes. Only control zoom needs a cancellable
// wheel event. CSS pan-x pan-y reserves pinch without taking over panning.
const gestureListeners = computed(() => effectiveZoomMode.value === 'Enabled'
  ? { onWheel: handleWheel, onTouchmovePassive: handleTouchMove }
  : { onWheelPassive: handleWheel })

function handleWheel(event: WheelEvent) {
  if (event.defaultPrevented || !effectiveIsEnabled.value) return
  lastIndicatorType = 'mouse'
  if (!event.ctrlKey) {
    if (programmaticAnimationActive) cancelPendingAnimatedScrollForDirectInput()
    if (!isDirectManipulationActive.value) beginDirectManipulation()
    return
  }
  if (!event.cancelable) return
  // Ctrl+Wheel for zoom (standard browser behavior)
  if (event.ctrlKey && effectiveZoomMode.value !== 'Disabled') {
    cancelPendingAnimatedScrollForDirectInput(true)
    const delta = -event.deltaY
    const zoomDelta = delta > 0 ? 1.1 : 0.9
    beginDirectManipulation()
    const bounds = scrollViewerRef.value?.getBoundingClientRect()
    const center=bounds?{x:event.clientX-bounds.left,y:event.clientY-bounds.top}:undefined
    pendingZoomSnap??={start:currentZoomFactor.value,discrete:true};pendingZoomSnap.center=center
    setZoomFactor(currentZoomFactor.value * zoomDelta, center)
    event.preventDefault()
    event.stopPropagation()
    return
  }
}

function cancelPendingAnimatedScrollForDirectInput(preserveZoomSnap=false) {
  if(!preserveZoomSnap)pendingZoomSnap=undefined
  programmaticGeneration += 1
  if (programmaticFrame.value !== undefined) cancelAnimationFrame(programmaticFrame.value)
  programmaticFrame.value = undefined
  programmaticAnimationActive = false
}

// Touch/Pinch handling
function handleTouchStart(event: TouchEvent) {
  if(event.defaultPrevented)return
  lastIndicatorType = 'touch'
  if (!effectiveIsEnabled.value) return
  showIndicators('touch')
  cancelPendingAnimatedScrollForDirectInput()
  endParentZoomChain(true)
  pendingZoomSnap=undefined
  touching = true
  beginDirectManipulation()
  if (effectiveZoomMode.value !== 'Enabled') return
  event.stopPropagation()
  if (event.touches.length !== 2) return
  const touch1 = event.touches[0]
  const touch2 = event.touches[1]

  touchStartDistance.value = Math.hypot(
    touch2.clientX - touch1.clientX,
    touch2.clientY - touch1.clientY
  )
  const bounds = scrollViewerRef.value?.getBoundingClientRect()
  touchZoomCenter = bounds ? { x: (touch1.clientX + touch2.clientX) / 2 - bounds.left, y: (touch1.clientY + touch2.clientY) / 2 - bounds.top } : undefined
  pendingZoomSnap={start:currentZoomFactor.value,center:touchZoomCenter}
}

function handleTouchMove(event: TouchEvent) {
  if (event.defaultPrevented || !effectiveIsEnabled.value) return
  if (event.touches.length !== 2 || touchStartDistance.value <= 0) return

  const touch1 = event.touches[0]
  const touch2 = event.touches[1]

  const currentDistance = Math.hypot(
    touch2.clientX - touch1.clientX,
    touch2.clientY - touch1.clientY
  )

  const multiplier=currentDistance/touchStartDistance.value
  touchStartDistance.value=currentDistance
  const centerClient={x:(touch1.clientX+touch2.clientX)/2,y:(touch1.clientY+touch2.clientY)/2}
  touchZoomCenter=localZoomCenter(centerClient)
  if(pendingZoomSnap)pendingZoomSnap.center=touchZoomCenter
  applyDirectPinch(multiplier,centerClient)
  isZooming.value = true
  event.stopPropagation()
}

function handleTouchEnd(event: TouchEvent) {
  if (!touching) return
  if (effectiveZoomMode.value === 'Enabled') event.stopPropagation()
  if (event.type === 'touchcancel') pendingZoomSnap = undefined
  touching = event.touches.length > 0
  touchZoomCenter = undefined
  touchStartDistance.value = 0
  isZooming.value = false
  endParentZoomChain(event.type === 'touchcancel')
  if (!touching && !isScrolling.value) finishViewChange()
  else if (!touching) beginDirectManipulation()
}

function localZoomCenter(center:{x:number;y:number}){
 const view=scrollViewerRef.value,r=view?.getBoundingClientRect()
 return r&&view?{x:(center.x-r.left)*view.clientWidth/Math.max(1,r.width),y:(center.y-r.top)*view.clientHeight/Math.max(1,r.height)}:undefined
}
function applyDirectPinch(multiplier:number,center:{x:number;y:number}){
 const view=scrollViewerRef.value;if(!view||!Number.isFinite(multiplier)||multiplier<=0)return false
 const before=currentZoomFactor.value
 setZoomFactor(before*multiplier,localZoomCenter(center))
 const applied=currentZoomFactor.value/before,residual=multiplier/applied
 if(IsZoomChainingEnabled.value&&parentZoomChain&&Math.abs(Math.log(residual))>.0001)chainedParent=parentZoomChain.apply(residual,center,view)||chainedParent
 return Math.abs(applied-1)>.0001||chainedParent
}
function endParentZoomChain(cancelled:boolean){if(chainedParent){chainedParent=false;parentZoomChain?.end(cancelled)}}
const zoomChain:ScrollZoomChain={
 apply(multiplier,center,source){
  if(!effectiveIsEnabled.value||effectiveZoomMode.value==='Disabled'||!contentRef.value?.contains(source))return false
  if(!chainActive){cancelPendingAnimatedScrollForDirectInput();chainActive=true;pendingZoomSnap={start:currentZoomFactor.value,center:localZoomCenter(center)};isZooming.value=true;beginDirectManipulation()}
  if(pendingZoomSnap)pendingZoomSnap.center=localZoomCenter(center)
  applyDirectPinch(multiplier,center);return true
 },
 end(cancelled){if(!chainActive)return;chainActive=false;isZooming.value=false;if(cancelled)pendingZoomSnap=undefined;endParentZoomChain(cancelled);finishViewChange()}
}
provide(scrollZoomChainKey,zoomChain)

function handleKeyDown(event: KeyboardEvent) {
  if (!effectiveIsEnabled.value || event.target !== scrollViewerRef.value || event.altKey || event.ctrlKey || event.metaKey) return
  const container = scrollViewerRef.value
  if (!container) return
  let horizontal = 0
  let vertical = 0
  if (event.key === 'ArrowLeft') horizontal = -scrollControllerSmallChange
  else if (event.key === 'ArrowRight') horizontal = scrollControllerSmallChange
  else if (event.key === 'ArrowUp') vertical = -scrollControllerSmallChange
  else if (event.key === 'ArrowDown') vertical = scrollControllerSmallChange
  else if (event.key === 'PageUp') vertical = -container.clientHeight
  else if (event.key === 'PageDown') vertical = container.clientHeight
  else if (event.key === 'Home') vertical = -container.scrollTop
  else if (event.key === 'End') vertical = container.scrollHeight - container.clientHeight - container.scrollTop
  else return
  if (effectiveHorizontalScrollMode.value === 'Disabled' || effectiveHorizontalScrollBarVisibility.value === 'Disabled') horizontal = 0
  if (effectiveVerticalScrollMode.value === 'Disabled' || effectiveVerticalScrollBarVisibility.value === 'Disabled') vertical = 0
  const canMove = (delta: number, offset: number, limit: number) =>
    delta < 0 ? offset > 0 : delta > 0 && offset < limit
  if (canMove(horizontal, container.scrollLeft, container.scrollWidth - container.clientWidth) ||
      canMove(vertical, container.scrollTop, container.scrollHeight - container.clientHeight)) {
    container.scrollBy({ left: horizontal, top: vertical, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    beginDirectManipulation()
    event.preventDefault()
  }
}

// Public methods (exposed for programmatic control)
function setZoomFactor(factor: number, center?: { x: number; y: number }) {
  if (!Number.isFinite(factor)) return
  const clampedFactor = Math.max(effectiveMinZoomFactor.value, Math.min(effectiveMaxZoomFactor.value, factor))
  if (Math.abs(clampedFactor - currentZoomFactor.value) < 0.0001) return
  const previousZoom = currentZoomFactor.value
  const container = scrollViewerRef.value
  const centerPoint = center ?? { x: 0, y: 0 }
  const left = container ? (container.scrollLeft + centerPoint.x) * clampedFactor / previousZoom - centerPoint.x : 0
  const top = container ? (container.scrollTop + centerPoint.y) * clampedFactor / previousZoom - centerPoint.y : 0
  currentZoomFactor.value = clampedFactor
  overflowRevision.value += 1
  scrollRevision.value += 1
  void nextTick(() => {
    if (container) {
      container.scrollLeft = Math.max(0, left)
      container.scrollTop = Math.max(0, top)
    }
    scrollRevision.value += 1
    updateScrollBarVisibility()
    emitViewChanged(true)
    if (scrollTimer.value !== undefined) clearTimeout(scrollTimer.value)
    scrollTimer.value = window.setTimeout(finishViewChange, 150)
  })
}

function finishViewChange() {
  if (programmaticAnimationActive || isDraggingHorizontal.value || isDraggingVertical.value || isZooming.value || touching) return
  if (scrollTimer.value !== undefined) clearTimeout(scrollTimer.value)
  scrollTimer.value = undefined
  if(pendingZoomSnap){const pending=pendingZoomSnap;pendingZoomSnap=undefined;const next=chooseZoomSnapPoint(ZoomSnapPoints,ZoomSnapPointsType.value,pending.start,currentZoomFactor.value,effectiveMinZoomFactor.value,effectiveMaxZoomFactor.value,pending.discrete);if(Math.abs(next-currentZoomFactor.value)>.0001){setZoomFactor(next,pending.center);return}}
  isScrolling.value = false
  emitViewChanged(false)
  completeDirectManipulation()
  scheduleIndicatorHide()
}

function ChangeView(
  horizontalOffset?: number | null,
  verticalOffset?: number | null,
  zoomFactor?: number | null,
  disableAnimation = false
) {
  if (!scrollViewerRef.value) return false
  if ([horizontalOffset, verticalOffset, zoomFactor].some(value => value !== undefined && value !== null && !Number.isFinite(value))) return false
  pendingZoomSnap=undefined
  cancelPendingAnimatedScrollForDirectInput()
  const container = scrollViewerRef.value
  const targetZoom = Math.max(effectiveMinZoomFactor.value, Math.min(effectiveMaxZoomFactor.value, zoomFactor ?? currentZoomFactor.value))
  const from = { x: container.scrollLeft, y: container.scrollTop, zoom: currentZoomFactor.value }
  const target = { x: Math.max(0, horizontalOffset ?? from.x), y: Math.max(0, verticalOffset ?? from.y), zoom: targetZoom }
  const generation = programmaticGeneration
  if (disableAnimation || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    currentZoomFactor.value = target.zoom
    void nextTick(() => {
      if (generation !== programmaticGeneration) return
      setOffsets(target.x, target.y)
      overflowRevision.value += 1
      updateScrollBarVisibility()
      finishViewChange()
    })
    return true
  }
  programmaticAnimationActive = true
  const startTime = performance.now()
  const animate = (time: number) => {
    if (generation !== programmaticGeneration) return
    const progress = Math.min(1, (time - startTime) / 300)
    const eased = 1 - (1 - progress) ** 3
    currentZoomFactor.value = from.zoom + (target.zoom - from.zoom) * eased
    void nextTick(() => {
      if (!programmaticAnimationActive || generation !== programmaticGeneration) return
      setOffsets(from.x + (target.x - from.x) * eased, from.y + (target.y - from.y) * eased)
      overflowRevision.value += 1
      emitViewChanged(true)
      if (progress < 1) programmaticFrame.value = requestAnimationFrame(animate)
      else {
        programmaticAnimationActive = false
        programmaticFrame.value = undefined
        finishViewChange()
      }
    })
  }
  programmaticFrame.value = requestAnimationFrame(animate)
  return true
}

function ZoomToFactor(factor: number) { return ChangeView(null, null, factor, true) }

function setOffsets(
  horizontalOffset?: number | null,
  verticalOffset?: number | null
) {
  if (!scrollViewerRef.value) return

  if (horizontalOffset !== null && horizontalOffset !== undefined) {
    scrollViewerRef.value.scrollLeft = horizontalOffset
  }

  if (verticalOffset !== null && verticalOffset !== undefined) {
    scrollViewerRef.value.scrollTop = verticalOffset
  }
  lastFocusScroll={left:scrollViewerRef.value.scrollLeft,top:scrollViewerRef.value.scrollTop}
  scrollRevision.value += 1
}

const measure = (name: 'scrollLeft' | 'scrollTop' | 'clientWidth' | 'clientHeight' | 'scrollWidth' | 'scrollHeight') => {
  scrollRevision.value
  overflowRevision.value
  return scrollViewerRef.value?.[name] ?? 0
}
const publicProperties = {
  HorizontalSnapPointsType,VerticalSnapPointsType,ZoomSnapPointsType,HorizontalSnapPointsAlignment,VerticalSnapPointsAlignment,LeftHeader,TopHeader,TopLeftHeader,ZoomSnapPoints:computed(()=>ZoomSnapPoints),
  HorizontalAnchorRatio,VerticalAnchorRatio,BringIntoViewOnFocusChange,IsScrollInertiaEnabled,IsZoomInertiaEnabled,IsZoomChainingEnabled,CurrentAnchor:anchorProvider.CurrentAnchor,
  ZoomFactor: computed(() => currentZoomFactor.value),
  MinZoomFactor: effectiveMinZoomFactor,
  MaxZoomFactor: effectiveMaxZoomFactor,
  IsDeferredScrollingEnabled: effectiveIsDeferredScrollingEnabled,
  HorizontalOffset: computed(() => measure('scrollLeft')),
  VerticalOffset: computed(() => measure('scrollTop')),
  ViewportWidth: computed(() => measure('clientWidth')),
  ViewportHeight: computed(() => measure('clientHeight')),
  ExtentWidth: computed(() => measure('scrollWidth')),
  ExtentHeight: computed(() => measure('scrollHeight')),
  ScrollableWidth: computed(() => Math.max(0, measure('scrollWidth') - measure('clientWidth'))),
  ScrollableHeight: computed(() => Math.max(0, measure('scrollHeight') - measure('clientHeight'))),
  ComputedHorizontalScrollBarVisibility: computed(() => hasHorizontalScrollBar.value ? 'Visible' : 'Collapsed'),
  ComputedVerticalScrollBarVisibility: computed(() => hasVerticalScrollBar.value ? 'Visible' : 'Collapsed')
}
const controlSender: Record<string, unknown> = { ChangeView, ZoomToFactor,RegisterAnchorCandidate:anchorProvider.RegisterAnchorCandidate,UnregisterAnchorCandidate:anchorProvider.UnregisterAnchorCandidate }
for (const [name, value] of Object.entries(publicProperties)) {
  Object.defineProperty(controlSender, name, { enumerable: true, get: () => value.value })
}
// The viewport handle is private implementation access for existing controls'
// focus/bring-into-view logic; public samples use the WinUI property names.
defineExpose({ ...publicProperties, ChangeView, ZoomToFactor, scrollViewerRef, RegisterAnchorCandidate:anchorProvider.RegisterAnchorCandidate,UnregisterAnchorCandidate:anchorProvider.UnregisterAnchorCandidate })

watch(effectiveIsDeferredScrollingEnabled, () => {
  // The native property change synchronizes cached offsets even mid-drag.
  if (scrollViewerRef.value) {
    if (deferredVerticalOffset.value !== null) scrollViewerRef.value.scrollTop = deferredVerticalOffset.value
    if (deferredHorizontalOffset.value !== null) scrollViewerRef.value.scrollLeft = deferredHorizontalOffset.value
  }
  deferredVerticalOffset.value = deferredHorizontalOffset.value = null
  scrollRevision.value += 1
})
watch(() => uiSettings.AutoHideScrollBars, () => {
  if (indicatorTimer.value !== undefined) clearTimeout(indicatorTimer.value)
  indicatorTimer.value = undefined
  if (!uiSettings.AutoHideScrollBars || isVerticalPointerOver.value || isHorizontalPointerOver.value || isDraggingVertical.value || isDraggingHorizontal.value) showIndicators(lastIndicatorType)
  else { indicatorMode.value = 'none'; updateScrollBarVisibility() }
})

watch([effectiveMinZoomFactor, effectiveMaxZoomFactor], () => {
  if (currentZoomFactor.value < effectiveMinZoomFactor.value || currentZoomFactor.value > effectiveMaxZoomFactor.value) ZoomToFactor(currentZoomFactor.value)
})
watch(effectiveIsEnabled, enabled => {
  if (enabled) return
  cancelPendingAnimatedScrollForDirectInput()
  handleViewerPointerLeave()
  finishViewChange()
})
watch(IsZoomChainingEnabled,enabled=>{if(!enabled)endParentZoomChain(true)})
watch([effectiveHorizontalScrollBarVisibility, effectiveVerticalScrollBarVisibility, effectiveHorizontalScrollMode, effectiveVerticalScrollMode], () => {
  void nextTick(() => {
    overflowRevision.value += 1
    scrollRevision.value += 1
    updateScrollBarVisibility()
  })
})

const updateBoundary = useNativeScrollBoundary(scrollViewerRef, axis =>
  (axis === 'x' ? effectiveIsHorizontalScrollChainingEnabled.value : effectiveIsVerticalScrollChainingEnabled.value)
    ? 'Auto' : 'Never')

// Lifecycle
onMounted(() => {
  void nextTick(() => {
    updateScrollBarVisibility()
    dispatch('Loaded', { OriginalSource: controlSender })
    if (scrollViewerRef.value) {
      emitViewChanged(false)
    }
    resizeObserver = new ResizeObserver(() => {
      if (resizeFrame !== undefined) cancelAnimationFrame(resizeFrame)
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = undefined
        updateBoundary()
        overflowRevision.value += 1
        scrollRevision.value += 1
        updateScrollBarVisibility()
      })
    })
    if (rootRef.value) resizeObserver.observe(rootRef.value)
    if (scrollViewerRef.value) resizeObserver.observe(scrollViewerRef.value)
    if (contentRef.value) resizeObserver.observe(contentRef.value)
  })
})

onBeforeUnmount(() => {
  endParentZoomChain(true)
  programmaticGeneration += 1
  if (programmaticFrame.value !== undefined) cancelAnimationFrame(programmaticFrame.value)
  programmaticAnimationActive = false
  if (indicatorTimer.value !== undefined) clearTimeout(indicatorTimer.value)
  if (scrollTimer.value) {
    clearTimeout(scrollTimer.value)
  }
  resizeObserver?.disconnect()
  if (resizeFrame !== undefined) cancelAnimationFrame(resizeFrame)

})
</script>

<style scoped>
.win-scroll-viewer {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  box-sizing: border-box;
  background: transparent;
  border-style: solid;
  border-radius: 0;
  min-width: 0;
  min-height: 0;
}

.win-scroll-viewer-viewport {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
  scrollbar-width: none;
  -ms-overflow-style: none;
  contain: layout style paint;
  will-change: scroll-position;
}

.win-scroll-viewer-viewport:focus-visible {
  outline: 2px solid var(--FocusVisualPrimaryBrush, var(--SystemControlFocusVisualPrimaryBrush, var(--FocusStrokeColorOuterBrush)));
  outline-offset: -2px;
  box-shadow: inset 0 0 0 3px var(--FocusVisualSecondaryBrush, var(--SystemControlFocusVisualSecondaryBrush, var(--FocusStrokeColorInnerBrush, var(--app-bg))));
}

.scroll-content {
  width: 100%;
  min-width: 0;
  min-height: max-content;
}

.viewer-scrollbar-host { position: absolute; display: grid; grid-template-columns: minmax(0,1fr); grid-template-rows: minmax(0,1fr); box-sizing: border-box; z-index: 2; min-width: 0; min-height: 0; }
/* An absolute ScrollViewer host applies the official Margin around the 12px
   bar. ScrollView's Grid host applies that same margin as its 14px cell inset. */
.viewer-scrollbar-host-vertical { top: var(--ScrollViewerScrollBarMargin,1px); right: var(--ScrollViewerScrollBarMargin,1px); bottom: var(--ScrollViewerScrollBarMargin,1px); width: var(--wui-scrollbar-size, 12px); }
.viewer-scrollbar-host-horizontal { left: var(--ScrollViewerScrollBarMargin,1px); right: var(--ScrollViewerScrollBarMargin,1px); bottom: var(--ScrollViewerScrollBarMargin,1px); height: var(--wui-scrollbar-size, 12px); }
.viewer-scrollbar-host-vertical.has-cross-scrollbar { bottom: calc(var(--wui-scrollbar-size, 12px) + 3 * var(--ScrollViewerScrollBarMargin, 1px)); }
.viewer-scrollbar-host-horizontal.has-cross-scrollbar { right: calc(var(--wui-scrollbar-size, 12px) + 3 * var(--ScrollViewerScrollBarMargin, 1px)); }
.scrollbar-corner { position: absolute; right: 0; bottom: 0; width: calc(var(--wui-scrollbar-size, 12px) + 2 * var(--ScrollViewerScrollBarMargin, 1px)); height: calc(var(--wui-scrollbar-size, 12px) + 2 * var(--ScrollViewerScrollBarMargin, 1px)); background: var(--ScrollViewerScrollBarSeparatorBackground, var(--ControlFillColorTransparentBrush)); }

/* Hide native scrollbars when using custom ones */
.win-scroll-viewer::-webkit-scrollbar {
  display: none;
}

.win-scroll-viewer-viewport::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

@media (prefers-reduced-motion: reduce) {
  .scroll-content {
    transition: none;
  }
}
/* Browser compositor owns touch/wheel snap settling for opt-in direct StackPanel content. */
.win-scroll-viewer-viewport > .scroll-content > :deep(.win-stack-panel[data-winui-snap-orientation="Vertical"] > *) {
  scroll-snap-align: var(--winui-snap-block, none) none;
  scroll-snap-stop: var(--winui-snap-stop, normal);
}
.win-scroll-viewer-viewport > .scroll-content > :deep(.win-stack-panel[data-winui-snap-orientation="Horizontal"] > *) {
  scroll-snap-align: none var(--winui-snap-inline, none);
  scroll-snap-stop: var(--winui-snap-stop, normal);
}
/* Frozen headers participate in the viewport grid and only move on their
   corresponding axis. The custom scrollbars remain aligned to that viewport. */
.win-scroll-viewer.has-frozen-headers {grid-template-columns: max-content minmax(0,1fr);grid-template-rows: max-content minmax(0,1fr);}
.has-frozen-headers > .win-scroll-viewer-viewport {grid-column:2;grid-row:2;}
.viewer-frozen-corner {grid-column:1;grid-row:1;overflow:hidden;min-width:0;min-height:0;}
.viewer-frozen-top {grid-column:2;grid-row:1;overflow:hidden;min-width:0;}
.viewer-frozen-left {grid-column:1;grid-row:2;overflow:hidden;min-height:0;}
.viewer-frozen-top-track {width:max-content;will-change:transform;}
.viewer-frozen-left-track {height:max-content;will-change:transform;}
.has-frozen-headers > .viewer-scrollbar-host-vertical {top:calc(var(--winui-frozen-header-top,0px) + var(--ScrollViewerScrollBarMargin,1px));}
.has-frozen-headers > .viewer-scrollbar-host-horizontal {left:calc(var(--winui-frozen-header-left,0px) + var(--ScrollViewerScrollBarMargin,1px));}
</style>

