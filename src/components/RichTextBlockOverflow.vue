<template>
  <div ref="element" v-bind="forwardedAttrs" class="win-rich-text-overflow" :style="[attrs.style,style]" />
</template>
<script setup lang="ts">
import { computed, getCurrentInstance, ref, shallowRef, useAttrs, watch } from 'vue';
import { alignment, cssLength, xamlThickness } from './layout';
import { resolveXamlHandler, resolveXamlValue, updateXamlBinding } from './xamlRuntime';
defineOptions({ inheritAttrs:false });
const props = defineProps({ OverflowContentTarget: { type: [String,Object], default: null }, MaxLines:{type:[String,Number],default:0}, Margin: { type: [String,Number], default: '' }, Padding: { type: [String,Number], default: '' }, Width: { type: [String,Number], default: '' }, Height: { type: [String,Number], default: '' }, MinWidth: { type:[String,Number],default:0 }, MinHeight: { type:[String,Number],default:0 }, MaxWidth: { type:[String,Number],default:'' }, MaxHeight: { type:[String,Number],default:'' }, HorizontalAlignment: { type:String,default:'Stretch' }, VerticalAlignment: { type:String,default:'Stretch' }, Visibility: { type:String,default:'Visible' }, Opacity: { type:[String,Number],default:1 } });
const emit=defineEmits(['IsTextTrimmedChanged']);
const instance = getCurrentInstance();
const attrs = useAttrs();
const element = ref<HTMLElement | null>(null);
const resolve = (name: keyof typeof props) => resolveXamlValue(props[name],instance);
const forwardedAttrs = computed(() => ({ ...Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'style' && name !== 'AutomationProperties.Name' && name!=='IsTextTrimmedChanged' && !name.startsWith('on'))), 'aria-label': resolveXamlValue(attrs['AutomationProperties.Name'],instance) as string | undefined }));
const style = computed<import('vue').CSSProperties>(() => ({ margin:xamlThickness(resolve('Margin')), padding:xamlThickness(resolve('Padding')), width:cssLength(resolve('Width')), height:cssLength(resolve('Height')), minWidth:cssLength(resolve('MinWidth')), minHeight:cssLength(resolve('MinHeight')), maxWidth:cssLength(resolve('MaxWidth')), maxHeight:cssLength(resolve('MaxHeight')), justifySelf:alignment(resolve('HorizontalAlignment'),'horizontal'), alignSelf:alignment(resolve('VerticalAlignment'),'vertical'), opacity:resolve('Opacity') as import('vue').CSSProperties['opacity'], ...(resolve('Visibility') === 'Collapsed' ? { display:'none' } : {}) }));
const targetOverride=shallowRef<unknown>(undefined),maxOverride=ref<number|undefined>(),overflow=ref(false),trimmed=ref(false)
watch(()=>resolve('OverflowContentTarget'),()=>{targetOverride.value=undefined})
watch(()=>resolve('MaxLines'),()=>{maxOverride.value=undefined})
const maxLines=computed(()=>Math.max(0,Math.floor(Number(maxOverride.value??resolve('MaxLines'))||0)))
const api={Element:element,get OverflowContentTarget(){return targetOverride.value===undefined?resolve('OverflowContentTarget'):targetOverride.value},set OverflowContentTarget(value:unknown){targetOverride.value=value;updateXamlBinding(props.OverflowContentTarget,value,instance)},get MaxLines(){return maxLines.value},set MaxLines(value:number){maxOverride.value=value;updateXamlBinding(props.MaxLines,value,instance)},get HasOverflowContent(){return overflow.value},get IsTextTrimmed(){return trimmed.value},
 __UpdateFlowState(hasOverflow:boolean,isTrimmed:boolean){
  overflow.value=hasOverflow
  if(trimmed.value!==isTrimmed){trimmed.value=isTrimmed;const sender=instance?.exposeProxy??api,args={IsTextTrimmed:isTrimmed};emit('IsTextTrimmedChanged',sender,args);if(!instance?.vnode.props?.onIsTextTrimmedChanged)resolveXamlHandler(attrs.IsTextTrimmedChanged,instance)?.(sender,args)}
 }}
defineExpose(api);
</script>
<style>
.win-rich-text-overflow { box-sizing: border-box; min-width: 0; min-height: 0; overflow: hidden; color: var(--TextFillColorPrimaryBrush); font-family: var(--ContentControlThemeFontFamily, 'Segoe UI Variable Text', 'Segoe UI', sans-serif); font-size: var(--winui-font-Body-size); line-height: var(--winui-font-Body-line); user-select: text; }
.win-rich-text-overflow p { margin: 0; }
.win-rich-text-overflow::selection, .win-rich-text-overflow *::selection { background: var(--rich-text-selection, Highlight); color: HighlightText; }
</style>
