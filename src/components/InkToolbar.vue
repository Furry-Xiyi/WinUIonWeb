<script lang="ts">
import { InkToolbarChildren } from './inkToolbarTools';
export default { Children: InkToolbarChildren };
</script>
<script setup lang="ts">
import { computed, getCurrentInstance, provide, reactive, ref, watchEffect, useAttrs, onBeforeUnmount } from 'vue';
import WrapPanel from './WrapPanel.vue';
import { useI18n } from './i18n';
import { resolveXamlValue, updateXamlBinding } from './xamlRuntime';
import { InkToolbarBallpointPenButton, InkToolbarPencilButton, InkToolbarHighlighterButton, InkToolbarEraserButton, inkToolbarKey, type InkToolbarTool, type InkToolSettings } from './inkToolbarTools';
type InkTarget = { InkPresenter?: { StrokeContainer: { Clear(): void }; UpdateDefaultDrawingAttributes(settings?: InkToolSettings): void } };
const props = withDefaults(defineProps<{ TargetInkCanvas?: InkTarget | string; ActiveTool?: InkToolbarTool | string; InitialControls?: string; ButtonFlyoutPlacement?: string; Labels?: Record<string,string> }>(), {
  ActiveTool: 'BallpointPen', InitialControls:'All', ButtonFlyoutPlacement:'Auto'
});
const emit = defineEmits<{ ActiveToolChanged:[tool:InkToolbarTool]; 'update:ActiveTool':[tool:InkToolbarTool] }>();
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
const target = computed(() => resolveXamlValue(props.TargetInkCanvas,self) as InkTarget | undefined);
const placement = computed(() => String(resolveXamlValue(props.ButtonFlyoutPlacement,self)));
let lastTarget: InkTarget | undefined;
watchEffect(() => {
  const input = resolveXamlValue(props.ActiveTool,self);
  if (typeof input === 'string' && Object.hasOwn(settings,input)) active.value = input as InkToolbarTool;
});
watchEffect(() => {
  if (lastTarget && lastTarget !== target.value) lastTarget.InkPresenter?.UpdateDefaultDrawingAttributes();
  lastTarget = target.value;
  target.value?.InkPresenter?.UpdateDefaultDrawingAttributes({ ...settings[active.value] });
});
onBeforeUnmount(() => lastTarget?.InkPresenter?.UpdateDefaultDrawingAttributes());
function select(value: InkToolbarTool) {
  if (active.value === value) return;
  active.value = value;
  updateXamlBinding(props.ActiveTool,value,self);
  emit('update:ActiveTool',value);
  emit('ActiveToolChanged',value);
}
provide(inkToolbarKey,{
  active: () => active.value, select, placement: () => placement.value, setting: tool => settings[tool],
  label: key => props.Labels?.[key] ?? (key === 'FountainPen' ? t('InkToolbarFountainPenName') : standardLabels[key] ?? key),
  clear: () => target.value?.InkPresenter?.StrokeContainer.Clear()
});
defineExpose({ ActiveTool: computed({ get: () => active.value, set: select }), TargetInkCanvas: target });
</script>
<template>
  <WrapPanel class="wui-ink-toolbar" ItemSpacing="4" LineSpacing="4" role="toolbar" :aria-label="String(attrs['AutomationProperties.Name'] ?? attrs['aria-label'] ?? '') || undefined">
    <template v-if="InitialControls !== 'None'">
      <InkToolbarBallpointPenButton />
      <InkToolbarPencilButton />
      <InkToolbarHighlighterButton />
      <InkToolbarEraserButton />
    </template>
    <slot />
  </WrapPanel>
</template>

