<script lang="ts">
import { InkToolbarChildren } from './inkToolbarTools';
export default { Children: InkToolbarChildren };
</script>
<script setup lang="ts">
import { computed, getCurrentInstance, provide, reactive, ref, shallowRef, watch, watchEffect, useAttrs, onBeforeUnmount } from 'vue';
import WrapPanel from './WrapPanel.vue';
import { useI18n } from './i18n';
import { resolveXamlValue, updateXamlBinding, xamlEventSender, dispatchXamlControlEvent } from './xamlRuntime';
import { InkToolbarBallpointPenButton, InkToolbarPencilButton, InkToolbarHighlighterButton, InkToolbarEraserButton, inkToolbarKey, type InkToolbarTool, type InkToolSettings } from './inkToolbarTools';
type InkTarget = { InkPresenter?: { StrokeContainer: { Clear(): void }; UpdateDefaultDrawingAttributes(settings?: InkToolSettings): void } };
const props = withDefaults(defineProps<{ TargetInkCanvas?: InkTarget | string; TargetInkPresenter?: InkTarget['InkPresenter'] | string; Orientation?: string; ActiveTool?: InkToolbarTool | string; InitialControls?: string; ButtonFlyoutPlacement?: string; Labels?: Record<string,string> }>(), {
  ActiveTool: 'BallpointPen', InitialControls:'All', ButtonFlyoutPlacement:'Auto'
});
const emit = defineEmits<{ ActiveToolChanged:[sender:unknown,args:unknown]; EraseAllClicked:[sender:unknown,args:unknown]; InkDrawingAttributesChanged:[sender:unknown,args:unknown]; 'update:ActiveTool':[tool:InkToolbarTool] }>();
const self = getCurrentInstance();
const { t } = useI18n();
const attrs = useAttrs();
const active = ref<InkToolbarTool>('BallpointPen');
const settings = reactive<Record<InkToolbarTool,InkToolSettings>>({
  BallpointPen:{tool:'BallpointPen',color:'#000000',width:2},
  FountainPen:{tool:'FountainPen',color:'#000000',width:3},
  Pencil:{tool:'Pencil',color:'#000000',width:4},
  Highlighter:{tool:'Highlighter',color:'#ffe600',width:16},
  Eraser:{tool:'Eraser',color:'#000000',width:8}
});
const standardLabels: Record<string,string> = { BallpointPen:'Ballpoint pen', Pencil:'Pencil', Highlighter:'Highlighter', Eraser:'Eraser', InkColor:'Ink color', StrokeWidth:'Stroke width', Colors:'Colors', Size:'Size', EraseAll:'Erase all ink' };
const event = (name:string, args:object={}) => dispatchXamlControlEvent(self,name,xamlEventSender(self),args);
function writable<T>(name:'TargetInkCanvas'|'TargetInkPresenter'|'Orientation'|'ButtonFlyoutPlacement'|'InitialControls') {
  const input = computed(() => resolveXamlValue(props[name], self) as T)
  const local = shallowRef<T>()
  watch(input, () => { local.value = undefined })
  return computed({get: () => local.value === undefined ? input.value : local.value,
    set: (value:T) => { local.value=value; updateXamlBinding(props[name],value,self) }})
}
const target = writable<InkTarget | null>('TargetInkCanvas')
const TargetInkPresenter = writable<InkTarget['InkPresenter'] | null>('TargetInkPresenter')
const presenter = computed(() => TargetInkPresenter.value ?? target.value?.InkPresenter)
const Orientation = writable<string>('Orientation')
const InitialControls = writable<string>('InitialControls')
const InkDrawingAttributes = computed(() => ({ ...settings[active.value] }))
watch(InkDrawingAttributes, (next,previous) => event('InkDrawingAttributesChanged',{NewValue:next,OldValue:previous}))
watch(active,(next,previous) => event('ActiveToolChanged',{NewValue:next,OldValue:previous}))
const placement = writable<string>('ButtonFlyoutPlacement')
let lastTarget: InkTarget['InkPresenter'];
watchEffect(() => {
  const input = resolveXamlValue(props.ActiveTool,self);
  if (typeof input === 'string' && Object.hasOwn(settings,input)) active.value = input as InkToolbarTool;
});
watchEffect(() => {
  if (lastTarget && lastTarget !== presenter.value) lastTarget.UpdateDefaultDrawingAttributes();
  lastTarget = presenter.value;
  lastTarget?.UpdateDefaultDrawingAttributes(InkDrawingAttributes.value);
});
onBeforeUnmount(() => lastTarget?.UpdateDefaultDrawingAttributes());
function select(value: InkToolbarTool) {
  if (active.value === value) return;
  active.value = value;
  updateXamlBinding(props.ActiveTool,value,self);
  emit('update:ActiveTool',value);

}
provide(inkToolbarKey,{
  active: () => active.value, select, placement: () => placement.value, setting: tool => settings[tool],
  label: key => props.Labels?.[key] ?? (key === 'FountainPen' ? t('InkToolbarFountainPenName') : standardLabels[key] ?? key),
  clear: () => {
    presenter.value?.StrokeContainer.Clear()
    event('EraseAllClicked')
  }
});
defineExpose({ ActiveTool: computed({ get: () => active.value, set: select }), TargetInkCanvas: target, TargetInkPresenter, InkDrawingAttributes, Orientation, InitialControls, ButtonFlyoutPlacement: placement });
</script>
<template>
  <WrapPanel class="wui-ink-toolbar" :Orientation="Orientation" ItemSpacing="4" LineSpacing="4" role="toolbar" :aria-label="String(attrs['AutomationProperties.Name'] ?? attrs['aria-label'] ?? '') || undefined">
    <template v-if="InitialControls !== 'None'">
      <InkToolbarBallpointPenButton />
      <InkToolbarPencilButton />
      <InkToolbarHighlighterButton />
      <InkToolbarEraserButton />
    </template>
    <slot />
  </WrapPanel>
</template>

