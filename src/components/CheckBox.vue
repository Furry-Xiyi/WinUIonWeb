<template>
  <div
    ref="checkboxElement"
    class="win-checkbox"
    :class="stateClasses"
    :style="checkboxStyle"
    :tabindex="isTabStop ? (isDisabled && !allowFocusWhenDisabled ? -1 : 0) : -1"
    role="checkbox"
    :aria-checked="ariaChecked"
    :aria-disabled="isDisabled"
    v-bind="forwardedAttrs"
    @focus="sound.focus"
    @click="onNativeClick"
    @pointerenter="onPointerEnter"
    @pointerleave="iconInput.PointerExited"
    @pointerdown="onPointerDown"
    @pointerup="iconInput.PointerReleased"
    @pointercancel="iconInput.PointerExited"
    @lostpointercapture="iconInput.PointerExited"
    @keydown="onKeyDown"
    @keyup="onKeyUp"
    @focusout="onLostFocus">
    <span class="checkbox-box" aria-hidden="true">
      <AnimatedIcon class="checkbox-glyph" Width="18" Height="18" HorizontalAlignment="Center" VerticalAlignment="Center" Margin="{x:Bind CheckGlyphMargin, Mode=OneWay}">
        <AnimatedIcon.Source><animatedvisuals:AnimatedAcceptVisualSource /></AnimatedIcon.Source>
        <AnimatedIcon.FallbackIconSource><FontIconSource Glyph="&#xE73E;" FontSize="12" /></AnimatedIcon.FallbackIconSource>
      </AnimatedIcon>
    </span>
    <span ref="transitionHost" class="checkbox-content">
      <ContentOutlet />
    </span>
  </div>
</template>

<script lang="ts">
import {buttonContentProperty} from './buttonContentRuntime'
export default {ContentTemplate:buttonContentProperty('CheckBox','ContentTemplate'), ContentTemplateSelector:buttonContentProperty('CheckBox','ContentTemplateSelector'),ContentTransitions:buttonContentProperty('CheckBox','ContentTransitions'),Resources:buttonContentProperty('CheckBox','Resources')}
</script>
<script setup lang="ts">
import {getButtonContentProperty,useButtonContent} from './buttonContentRuntime'
import {contentThemeRecipe,useContentThemeTransitions} from './contentThemeTransitions'
import {useUICommand} from './uiCommandRuntime'
import {normalizeClickMode} from './buttonClickMode'
import {isHoverPointer} from './pointerInput' 
import { ElementSoundKind, useInteractionSound } from './useInteractionSound'
import { computed, defineComponent, Fragment, h, isVNode, getCurrentInstance, inject, provide, ref, useAttrs, useSlots, watch } from 'vue';
import { normalizeXamlNodes, resolveXamlHandler, resolveXamlValue, useXamlTargetValue, updateXamlBinding, xamlScopeKey } from './xamlRuntime';
import AnimatedIcon from './AnimatedIcon.vue';
import { useAnimatedIconInput } from './animatedIconInput';

const props = defineProps({
  Content: { type: null, default: '' },
  ContentTemplate: {type:null,default:undefined},ContentTemplateSelector:{type:null,default:undefined},ContentTransitions:{type:null,default:undefined},
  Command:{type:[Object,String,Function],default:undefined},CommandParameter:{type:null,default:undefined},ClickMode:{type:[String,Number],default:'Release'},
  IsChecked: { type: [Boolean, String, null], default: undefined },
  IsThreeState: { type: [Boolean, String], default: undefined },
  AllowFocusWhenDisabled: { type: [Boolean, String], default: false },
  IsEnabled: { type: [Boolean, String], default: true },
  IsTabStop: { type: [Boolean, String], default: true },
  Margin: { type: String, default: '' }
});
const instance = getCurrentInstance();
const sound = useInteractionSound()
const attrs = useAttrs();
const slots=useSlots();
const {ContentTemplate,ContentTemplateSelector,ContentTransitions,renderTemplate}=useButtonContent(props,()=>slots.default?.()??[],instance)
const transitionHost=ref(null)
const transitionRecipe=()=>contentThemeRecipe(ContentTransitions.value,instance)
useContentThemeTransitions(transitionHost,transitionRecipe,true)
const command=useUICommand(()=>resolveXamlValue(props.Command,instance));
const commandParameter=computed(()=>resolveXamlValue(props.CommandParameter,instance));
const clickMode=computed(()=>normalizeClickMode(resolveXamlValue(props.ClickMode,instance)));
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, Click: _click, onClick: _onClick, onPointerdown: _onPointerdown, ...rest } = attrs;
  return rest;
});
const localContent=ref<unknown>(undefined);
const sourceContent = useXamlTargetValue(() => props.Content, instance);
const resolvedContent = computed(() => localContent.value!==undefined?localContent.value:sourceContent.value);
watch(sourceContent.bindingState,()=>{localContent.value=undefined})
const ContentOutlet=defineComponent({setup:()=>()=>{const nodes=(slots.default?.()??[]).filter(n=>!getButtonContentProperty(n));if(nodes.length)return h(Fragment,normalizeXamlNodes(nodes,instance));const content=resolvedContent.value;return renderTemplate(content)??(isVNode(content)?h(Fragment,normalizeXamlNodes([content],instance)):content==null?'':String(content))}})
const resolvedIsChecked = useXamlTargetValue(() => props.IsChecked, instance);
const resolvedIsThreeState = useXamlTargetValue(() => props.IsThreeState, instance);
const sourceIsEnabled = useXamlTargetValue(() => props.IsEnabled, instance);
const enabledOverride = ref<boolean>();
watch(sourceIsEnabled.bindingState, () => { enabledOverride.value = undefined });
const resolvedIsEnabled = computed(() => enabledOverride.value ?? (sourceIsEnabled.value !== false));

const emit = defineEmits([
  'Click',
  'update:IsChecked',
  'Checked',
  'Unchecked',
  'Indeterminate'
]);

const localChecked = ref(false);
const boundChecked = ref<boolean | null | undefined>(undefined);
const isThreeState = computed(() => resolvedIsThreeState.value === true);
// XAML's IsTabStop="False" removes the control from the tab order without
// disabling it, which is what ItemContainer's selection checkbox uses.
const isTabStop = computed(() => resolveXamlValue(props.IsTabStop, instance) !== false);
const isDisabled = computed(() => !resolvedIsEnabled.value||!(command.value?.CanExecute?.(commandParameter.value)??true));
const allowFocusWhenDisabled = computed(() => [true,"True","true"].includes(resolveXamlValue(props.AllowFocusWhenDisabled, instance) as boolean|string));

const currentValue = computed(() => {
  if (boundChecked.value !== undefined) return boundChecked.value;
  return localChecked.value;
});

watch(resolvedIsChecked.bindingState, ({value: isChecked}) => {
  if (isChecked !== undefined) {
    // A three-state XAML binding uses null for Indeterminate. Do not coerce it
    // to false when the page's TwoWay source sends the value back down.
    boundChecked.value = isChecked === null ? null : isChecked === true;
  }
  else boundChecked.value = undefined;
}, { immediate: true });

const isChecked = computed(() => currentValue.value === true);
const isIndeterminate = computed(() => isThreeState.value && currentValue.value === null);
const ariaChecked = computed(() => isIndeterminate.value ? 'mixed' as const : isChecked.value);

const stateClasses = computed(() => ({
  'is-checked': isChecked.value,
  'is-unchecked': !isChecked.value && !isIndeterminate.value,
  'is-indeterminate': isIndeterminate.value,
  'is-disabled': isDisabled.value
}));

const checkboxElement = ref<HTMLElement | null>(null);
const iconInput = useAnimatedIconInput(false, state => `${state === 'Disabled' ? 'Normal' : state}${isIndeterminate.value ? 'Indeterminate' : isChecked.value ? 'On' : 'Off'}`);
watch(checkboxElement, element => iconInput.Attach(element), { flush: 'post' });
watch([isChecked, isIndeterminate, isDisabled], () => iconInput.Refresh(), { flush: 'post' });
provide(xamlScopeKey, {
  ...inject(xamlScopeKey, {}),
  CheckGlyphMargin: computed(() => isIndeterminate.value ? '0' : '0,1,0,-1')
});

const cssLength = (value: string | number | null | undefined) => {
  if (value === '' || value === undefined || value === null) return '';
  if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value.trim()))) return `${Number(value.trim())}px`;
  return typeof value === 'number' ? `${value}px` : value;
};

const xamlThickness = (value: string | number) => {
  if (!value) return '';
  const parts = String(value).split(',').map((part) => cssLength(Number.isNaN(Number(part.trim())) ? part.trim() : Number(part.trim())));
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[1]} ${parts[0]}`;
  if (parts.length === 4) return `${parts[1]} ${parts[2]} ${parts[3]} ${parts[0]}`;
  return value;
};

const checkboxStyle = computed(() => props.Margin ? { margin: xamlThickness(props.Margin) } : {});

const emitState = (value: boolean | null, originalEvent?: MouseEvent | KeyboardEvent) => {
  if (value === currentValue.value) return;
  // XAML OneWay bindings still allow the control to change its target value.
  // Keep a local value until the source sends a newer value back down.
  boundChecked.value = value;
  localChecked.value = value === true;
  emit('update:IsChecked', value);
  updateXamlBinding(props.IsChecked, value, instance);
  const args = { OriginalSource: publicApi, OriginalEvent: originalEvent, Handled: false };

  const name = value === true ? 'Checked' : value === null ? 'Indeterminate' : 'Unchecked';
  const listener = instance?.vnode.props?.[`on${name}`];
  if (listener) {
    for (const handler of Array.isArray(listener) ? listener : [listener]) if (typeof handler === 'function') handler(publicApi, args);
  } else {
    emit(name, publicApi, args);
    resolveXamlHandler(attrs[name], instance)?.(publicApi, args);
  }
};

const publicApi = {
  get IsChecked() { return currentValue.value; },
  set IsChecked(value: boolean | null) { emitState(value); },
  get IsEnabled() { return !isDisabled.value; },
  set IsEnabled(value: boolean) {
    enabledOverride.value = value;
    updateXamlBinding(props.IsEnabled, value, instance);
  },
  get Content() { return resolvedContent.value; }, set Content(value:unknown){localContent.value=value;updateXamlBinding(props.Content,value,instance)},
  ContentTemplate,ContentTemplateSelector,ContentTransitions,Command:command,CommandParameter:commandParameter,ClickMode:clickMode,
  get Element() { return checkboxElement.value; }
};
defineExpose(publicApi);

const toggle = (originalEvent?: MouseEvent | KeyboardEvent) => {
  if (isDisabled.value || (originalEvent instanceof KeyboardEvent && originalEvent.repeat)) return;
  sound.play(ElementSoundKind.Invoke, checkboxElement.value);
  if (isThreeState.value) {
    if (currentValue.value === false) emitState(true, originalEvent);
    else if (currentValue.value === true) emitState(null, originalEvent);
    else emitState(false, originalEvent);
  } else emitState(!isChecked.value, originalEvent);
  const args = { OriginalEvent: originalEvent, Handled: false };
  emit('Click', publicApi, args);
  if (!instance?.vnode.props?.onClick) resolveXamlHandler(attrs.Click, instance)?.(publicApi, args);
  if(command.value?.CanExecute?.(commandParameter.value)??true)command.value?.Execute(commandParameter.value);
};
const onNativeClick=(event:MouseEvent)=>{if(clickMode.value==='Release')toggle(event)}
const onPointerEnter=(event:PointerEvent)=>{iconInput.PointerEntered(event);if(clickMode.value==='Hover'&&isHoverPointer(event))toggle(event)}
const onPointerDown=(event:PointerEvent)=>{iconInput.PointerPressed(event);if(event.button===0&&clickMode.value==='Press')toggle(event)}
let spacePressed = false;
const onKeyDown = (event: KeyboardEvent) => {
  iconInput.KeyDown(event);
  if (event.key !== ' ' && event.key !== 'Spacebar' && event.key !== 'Enter') return;
  event.preventDefault();
  if (!event.repeat && !isDisabled.value&&clickMode.value!=='Hover') {spacePressed=true;if(clickMode.value==='Press')toggle(event)};
};
const onKeyUp = (event: KeyboardEvent) => {
  iconInput.KeyUp(event);
  if (event.key !== ' ' && event.key !== 'Spacebar' && event.key !== 'Enter') return;
  event.preventDefault();
  const invoke = spacePressed && !isDisabled.value;
  spacePressed = false;
  if (invoke&&clickMode.value==='Release') toggle(event);
};
const onLostFocus = (event: FocusEvent) => { spacePressed = false; iconInput.LostFocus(event); };
watch(isDisabled, disabled => { if (disabled) spacePressed = false; });
</script>

<style>
.win-checkbox {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: var(--CheckBoxMinWidth, 120px);
  min-height: var(--CheckBoxHeight, 32px);
  padding: 0;
  width: fit-content;
  align-self: flex-start;
  color: var(--checkbox-content-foreground, var(--CheckBoxForeground, var(--TextFillColorPrimaryBrush)));
  background: transparent;
  border: 0;
  font-family: var(--ContentControlThemeFontFamily, 'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif);
  font-size: var(--winui-font-Body-size);
  line-height: var(--winui-font-Body-line);
  text-align: left;
  cursor: pointer;
  user-select: none;
}

.win-checkbox:focus-visible {
  outline: 2px solid var(--FocusStrokeColorOuterBrush, var(--TextFillColorPrimaryBrush));
  outline-offset: 2px;
  border-radius: 2px;
}

.checkbox-box {
  width: 20px;
  height: 20px;
  min-width: 20px;
  position: relative;
  box-sizing: border-box;
  border: 1px solid var(--CheckBoxCheckBackgroundStroke, var(--ControlStrongStrokeColorDefaultBrush));
  border-radius: var(--ControlCornerRadius, 4px);
  background: var(--CheckBoxCheckBackgroundFill, var(--ControlFillColorDefaultBrush));
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.checkbox-glyph {
  font-size: 12px;
  line-height: 1;
  color: var(--CheckBoxCheckGlyphForeground, var(--TextOnAccentFillColorPrimaryBrush));
}

.checkbox-content {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  align-self: flex-start;
  margin-top: 5px;
  color: inherit;
}

.win-checkbox.is-unchecked {
  --CheckBoxCheckBackgroundFill: var(--CheckBoxCheckBackgroundFillUnchecked);
  --CheckBoxCheckBackgroundStroke: var(--CheckBoxCheckBackgroundStrokeUnchecked);
  --CheckBoxCheckGlyphForeground: var(--CheckBoxCheckGlyphForegroundUnchecked);
  --checkbox-content-foreground: var(--CheckBoxForegroundUnchecked);
}

.win-checkbox.is-unchecked:hover:not(.is-disabled) {
  --CheckBoxCheckBackgroundFill: var(--CheckBoxCheckBackgroundFillUncheckedPointerOver);
  --CheckBoxCheckBackgroundStroke: var(--CheckBoxCheckBackgroundStrokeUncheckedPointerOver);
  --CheckBoxCheckGlyphForeground: var(--CheckBoxCheckGlyphForegroundUncheckedPointerOver);
  --checkbox-content-foreground: var(--CheckBoxForegroundUncheckedPointerOver);
}

.win-checkbox.is-unchecked:active:not(.is-disabled) {
  --CheckBoxCheckBackgroundFill: var(--CheckBoxCheckBackgroundFillUncheckedPressed);
  --CheckBoxCheckBackgroundStroke: var(--CheckBoxCheckBackgroundStrokeUncheckedPressed);
  --CheckBoxCheckGlyphForeground: var(--CheckBoxCheckGlyphForegroundUncheckedPressed);
  --checkbox-content-foreground: var(--CheckBoxForegroundUncheckedPressed);
}

.win-checkbox.is-unchecked.is-disabled {
  --CheckBoxCheckBackgroundFill: var(--CheckBoxCheckBackgroundFillUncheckedDisabled);
  --CheckBoxCheckBackgroundStroke: var(--CheckBoxCheckBackgroundStrokeUncheckedDisabled);
  --CheckBoxCheckGlyphForeground: var(--CheckBoxCheckGlyphForegroundUncheckedDisabled);
  --checkbox-content-foreground: var(--CheckBoxForegroundUncheckedDisabled);
}

.win-checkbox.is-checked {
  --CheckBoxCheckBackgroundFill: var(--CheckBoxCheckBackgroundFillChecked);
  --CheckBoxCheckBackgroundStroke: var(--CheckBoxCheckBackgroundStrokeChecked);
  --CheckBoxCheckGlyphForeground: var(--CheckBoxCheckGlyphForegroundChecked);
  --checkbox-content-foreground: var(--CheckBoxForegroundChecked);
}

.win-checkbox.is-checked:hover:not(.is-disabled) {
  --CheckBoxCheckBackgroundFill: var(--CheckBoxCheckBackgroundFillCheckedPointerOver);
  --CheckBoxCheckBackgroundStroke: var(--CheckBoxCheckBackgroundStrokeCheckedPointerOver);
  --CheckBoxCheckGlyphForeground: var(--CheckBoxCheckGlyphForegroundCheckedPointerOver);
  --checkbox-content-foreground: var(--CheckBoxForegroundCheckedPointerOver);
}

.win-checkbox.is-checked:active:not(.is-disabled) {
  --CheckBoxCheckBackgroundFill: var(--CheckBoxCheckBackgroundFillCheckedPressed);
  --CheckBoxCheckBackgroundStroke: var(--CheckBoxCheckBackgroundStrokeCheckedPressed);
  --CheckBoxCheckGlyphForeground: var(--CheckBoxCheckGlyphForegroundCheckedPressed);
  --checkbox-content-foreground: var(--CheckBoxForegroundCheckedPressed);
}

.win-checkbox.is-checked.is-disabled {
  --CheckBoxCheckBackgroundFill: var(--CheckBoxCheckBackgroundFillCheckedDisabled);
  --CheckBoxCheckBackgroundStroke: var(--CheckBoxCheckBackgroundStrokeCheckedDisabled);
  --CheckBoxCheckGlyphForeground: var(--CheckBoxCheckGlyphForegroundCheckedDisabled);
  --checkbox-content-foreground: var(--CheckBoxForegroundCheckedDisabled);
}

.win-checkbox.is-indeterminate {
  --CheckBoxCheckBackgroundFill: var(--CheckBoxCheckBackgroundFillIndeterminate);
  --CheckBoxCheckBackgroundStroke: var(--CheckBoxCheckBackgroundStrokeIndeterminate);
  --CheckBoxCheckGlyphForeground: var(--CheckBoxCheckGlyphForegroundIndeterminate);
  --checkbox-content-foreground: var(--CheckBoxForegroundIndeterminate);
}

.win-checkbox.is-indeterminate:hover:not(.is-disabled) {
  --CheckBoxCheckBackgroundFill: var(--CheckBoxCheckBackgroundFillIndeterminatePointerOver);
  --CheckBoxCheckBackgroundStroke: var(--CheckBoxCheckBackgroundStrokeIndeterminatePointerOver);
  --CheckBoxCheckGlyphForeground: var(--CheckBoxCheckGlyphForegroundIndeterminatePointerOver);
  --checkbox-content-foreground: var(--CheckBoxForegroundIndeterminatePointerOver);
}

.win-checkbox.is-indeterminate:active:not(.is-disabled) {
  --CheckBoxCheckBackgroundFill: var(--CheckBoxCheckBackgroundFillIndeterminatePressed);
  --CheckBoxCheckBackgroundStroke: var(--CheckBoxCheckBackgroundStrokeIndeterminatePressed);
  --CheckBoxCheckGlyphForeground: var(--CheckBoxCheckGlyphForegroundIndeterminatePressed);
  --checkbox-content-foreground: var(--CheckBoxForegroundIndeterminatePressed);
}

.win-checkbox.is-indeterminate.is-disabled {
  --CheckBoxCheckBackgroundFill: var(--CheckBoxCheckBackgroundFillIndeterminateDisabled);
  --CheckBoxCheckBackgroundStroke: var(--CheckBoxCheckBackgroundStrokeIndeterminateDisabled);
  --CheckBoxCheckGlyphForeground: var(--CheckBoxCheckGlyphForegroundIndeterminateDisabled);
  --checkbox-content-foreground: var(--CheckBoxForegroundIndeterminateDisabled);
}

.win-checkbox.is-disabled {
  pointer-events: none;
  cursor: default;
}
@media (forced-colors: active) {
  .win-checkbox, .checkbox-box, .checkbox-glyph { forced-color-adjust: none; }
}
</style>
