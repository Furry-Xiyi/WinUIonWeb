<template>
  <div class="win-switch-root" :style="rootStyle">
    <div v-if="hasHeader" :id="headerId" class="win-switch-header" :class="{ 'is-disabled': !IsEnabledResolved }">
      <HeaderOutlet v-if="hasHeaderVisual" /><TextBlock v-else Text="{x:Bind ToggleSwitchHeader}" Foreground="inherit" TextWrapping="Wrap" />
    </div>
    <div
      ref="wrapRef"
      class="win-switch-wrap"
      :class="{ 'is-disabled': !IsEnabledResolved }"
      role="switch"
      :tabindex="IsEnabledResolved || allowFocusWhenDisabled ? 0 : -1"
      :aria-checked="isOnValue ? 'true' : 'false'"
      :aria-disabled="IsEnabledResolved ? undefined : 'true'"
      :aria-labelledby="hasHeader ? headerId : undefined"
      :aria-label="hasHeader ? undefined : String(attrs['aria-label'] ?? ToggleSwitchContent)"
      @pointerdown="onWrapPointerDown"
      @click="onWrapClick"
      @keydown="onKeyDown"
      @keyup="onKeyUp"
      @focus="sound.focus"
      @blur="onBlur">
    <div class="win-switch"
         :class="{ 'is-on': isOnValue, 'dragging': isDragging, 'is-pressed': isPressed, 'is-disabled': !IsEnabledResolved }"
         @pointerdown.stop="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onCancel" @lostpointercapture="onLostPointerCapture">
      <div class="track"></div>
      <div class="knob" :style="knobStyle">
        <div class="thumb"></div>
      </div>
    </div>
      <div v-if="hasContentVisual" class="win-switch-label"><LabelOutlet /></div>
      <TextBlock v-else-if="directContent.length" class="win-switch-label" Foreground="inherit"><DirectOutlet /></TextBlock>
      <TextBlock v-else class="win-switch-label" Foreground="inherit" Text="{x:Bind ToggleSwitchContent}" />
    </div>
  </div>
</template>
<script>
import { createContentProperty } from './contentTemplateSupport';
export default Object.fromEntries(['Header','HeaderTemplate','OnContent','OffContent','OnContentTemplate','OffContentTemplate'].map(name => [name, createContentProperty('ToggleSwitch', name)]));
</script>
<script setup>
import { ElementSoundKind, useInteractionSound } from './useInteractionSound'
import { ref, computed, getCurrentInstance, provide, useAttrs, useSlots, watch, onBeforeUnmount, inject, isVNode, h, Fragment, defineComponent } from 'vue';
import { xamlResourceDictionaryKey } from './Page.vue';
import { contentPropertyNodes, isContentProperty, resolveContentTemplate, renderContentTemplate } from './contentTemplateSupport';
import { useI18n } from './i18n/index';
import TextBlock from './TextBlock.vue';
import { normalizeXamlNodes, resolveXamlHandler, resolveXamlValue, useXamlTargetValue, updateXamlBinding, xamlScopeKey } from './xamlRuntime';

const { t } = useI18n();
const instance = getCurrentInstance();
const sound = useInteractionSound()
const attrs = useAttrs();
const props = defineProps({
  IsOn: { type: [Boolean, String], default: undefined },
  Header: { type: null, default: '' },
  OnContent: { type: null, default: '' },
  OffContent: { type: null, default: '' },
  HeaderTemplate: { type: null, default: undefined },
  OnContentTemplate: { type: null, default: undefined },
  OffContentTemplate: { type: null, default: undefined },
  AllowFocusWhenDisabled: { type: [Boolean, String], default: false },
  IsEnabled: { type: [Boolean, String], default: true },
  FlowDirection: { type: String, default: '' },
  Width: { type: [String, Number], default: '' },
  MinWidth: { type: [String, Number], default: '' },
  Margin: { type: [String, Number], default: '' },
  modelValue: { type: Boolean, default: undefined },
  onContent: { type: String, default: '' },
  offContent: { type: String, default: '' },
  disabled: Boolean
});
const emit = defineEmits(['update:IsOn', 'Toggled', 'update:modelValue']);
const isDragging = ref(false);
const isPressed = ref(false);
const currentTx = ref(0);
const wrapRef = ref(null);
const resolvedIsOn = useXamlTargetValue(() => props.IsOn, instance);
const resolvedModelValue = computed(() => resolveXamlValue(props.modelValue, instance));
const internalIsOn = ref(resolvedIsOn.value ?? resolvedModelValue.value ?? false);
const isOnValue = computed(() => internalIsOn.value);
const sourceIsEnabled = computed(() => resolveXamlValue(props.IsEnabled, instance) !== false && !props.disabled);
const localIsEnabled = ref(undefined);
const IsEnabledResolved = computed(() => localIsEnabled.value ?? sourceIsEnabled.value);
const allowFocusWhenDisabled = computed(() => [true,"True","true"].includes(resolveXamlValue(props.AllowFocusWhenDisabled, instance)));
watch([resolvedIsOn.bindingState, resolvedModelValue], ([state, modelValue]) => {
  internalIsOn.value = state.value ?? modelValue ?? internalIsOn.value;
});
watch(sourceIsEnabled, () => { localIsEnabled.value = undefined; });
const resolvedHeader = useXamlTargetValue(() => props.Header, instance);
const resolvedOnContent = useXamlTargetValue(() => props.OnContent || props.onContent || t('Text_On'), instance);
const resolvedOffContent = useXamlTargetValue(() => props.OffContent || props.offContent || t('Text_Off'), instance);
const ToggleSwitchHeader = computed(() => resolvedHeader.value);
const ToggleSwitchContent = computed(() => isOnValue.value ? resolvedOnContent.value : resolvedOffContent.value);
const slots = useSlots();
const resources = inject(xamlResourceDictionaryKey, null);
const propertyNodes = name => contentPropertyNodes(slots.default?.() || [], name);
const directContent = computed(() => (slots.default?.() || []).filter(node => !isContentProperty(node)));
const headerTemplate = computed(() => propertyNodes('HeaderTemplate') ?? resolveContentTemplate(props.HeaderTemplate, resources, instance));
const activePropertyName = computed(() => isOnValue.value ? 'OnContent' : 'OffContent');
const activeTemplate = computed(() => propertyNodes(activePropertyName.value + 'Template') ?? resolveContentTemplate(props[activePropertyName.value + 'Template'], resources, instance));
const hasHeaderVisual = computed(() => Boolean(headerTemplate.value || propertyNodes('Header') || isVNode(resolvedHeader.value)));
const hasHeader = computed(() => Boolean(resolvedHeader.value || hasHeaderVisual.value));
const hasContentVisual = computed(() => Boolean(activeTemplate.value || propertyNodes(activePropertyName.value) || isVNode(ToggleSwitchContent.value)));
const HeaderOutlet = defineComponent({setup: () => () => headerTemplate.value ? renderContentTemplate(headerTemplate.value, resolvedHeader.value, instance) : propertyNodes('Header') ? h(Fragment, normalizeXamlNodes(propertyNodes('Header'), instance)) : renderContentTemplate(null, resolvedHeader.value, instance)});
const LabelOutlet = defineComponent({setup: () => () => activeTemplate.value ? renderContentTemplate(activeTemplate.value, ToggleSwitchContent.value, instance) : propertyNodes(activePropertyName.value) ? h(Fragment, normalizeXamlNodes(propertyNodes(activePropertyName.value), instance)) : renderContentTemplate(null, ToggleSwitchContent.value, instance)});
const DirectOutlet = defineComponent({setup: () => () => h(Fragment, normalizeXamlNodes(directContent.value, instance))});
const headerId = `toggle-switch-header-${instance?.uid ?? 'control'}`;
const cssLength = (value) => {
  if (value === '' || value === undefined || value === null) return '';
  if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value.trim()))) return `${Number(value.trim())}px`;
  return typeof value === 'number' ? `${value}px` : value;
};
const rootStyle = computed(() => {
  const margin = String(resolveXamlValue(props.Margin, instance) ?? '').split(',').map((part) => cssLength(part.trim()));
  return {
    width: props.Width !== '' ? cssLength(resolveXamlValue(props.Width, instance)) : undefined,
    minWidth: props.MinWidth !== '' ? cssLength(resolveXamlValue(props.MinWidth, instance)) : undefined,
    margin: props.Margin !== '' ? margin.length === 4 ? `${margin[1]} ${margin[2]} ${margin[3]} ${margin[0]}` : margin.length === 2 ? `${margin[1]} ${margin[0]}` : margin[0] : undefined
  };
});
let startX = 0, initialChecked = false, moved = false, didToggle = false;
let activePointerId = null;
let pointerTarget = null;
let handledKey = null;
const minKnobTranslation = 0;
const maxKnobTranslation = 20;
const movementThreshold = 3;

watch(isOnValue, v => {
  if (!isDragging.value) currentTx.value = v ? maxKnobTranslation : minKnobTranslation;
}, { immediate: true });

const knobStyle = computed(() => {
  if (isDragging.value || isPressed.value) return { '--tx': currentTx.value + 'px' };
  return {};
});

const onWrapPointerDown = () => {
  didToggle = false;
  if (IsEnabledResolved.value) wrapRef.value?.focus({ preventScroll: true });
};

const onWrapClick = () => {
  if (!IsEnabledResolved.value) return;
  if (didToggle) { didToggle = false; return; }
  setIsOn(!isOnValue.value);
};

const setIsOn = (value, programmatic = false) => {
  value = Boolean(value);
  if ((!programmatic && !IsEnabledResolved.value) || value === Boolean(isOnValue.value)) return;
  internalIsOn.value = value;
  emit('update:IsOn', value);
  if (!programmatic) sound.play(ElementSoundKind.Invoke, wrapRef.value);
  updateXamlBinding(props.IsOn, value, instance);
  emit('update:modelValue', value);
  const args = { IsOn: value };
  const toggled = instance?.vnode.props?.onToggled;
  if (typeof toggled === 'function') toggled(args);
  else if (Array.isArray(toggled)) toggled.forEach((handler) => handler(args));
  else resolveXamlHandler(attrs.Toggled, instance)?.(args);
};

// x:Name references expose the dependency property itself so official
// bindings such as `IsLightDismissEnabledToggleSwitch.IsOn` stay writable.
const exposedIsOn = computed({
  get: () => Boolean(isOnValue.value),
  set: (value) => setIsOn(value, true)
});
const exposedIsEnabled = computed({
  get: () => Boolean(IsEnabledResolved.value),
  set: (value) => {
    localIsEnabled.value = Boolean(value);
    updateXamlBinding(props.IsEnabled, Boolean(value), instance);
  }
});
defineExpose({ IsOn: exposedIsOn, IsEnabled: exposedIsEnabled, Element: wrapRef });

provide(xamlScopeKey, { ToggleSwitchHeader, ToggleSwitchContent });

const onDown = (e) => {
  if (!IsEnabledResolved.value || activePointerId !== null || e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)) return;
  handledKey = null;
  wrapRef.value?.focus({ preventScroll: true });
  isPressed.value = true; isDragging.value = true; moved = false; didToggle = false;
  activePointerId = e.pointerId;
  pointerTarget = e.currentTarget;
  startX = e.clientX; initialChecked = Boolean(isOnValue.value);
  currentTx.value = initialChecked ? maxKnobTranslation : minKnobTranslation;
  try { pointerTarget.setPointerCapture?.(e.pointerId); } catch { /* The pointer may already have been canceled. */ }
};
const onMove = (e) => {
  if (!isDragging.value || e.pointerId !== activePointerId) return;
  const delta = e.clientX - startX;
  if (Math.abs(delta) > movementThreshold) moved = true;
  const nextTranslation = initialChecked ? maxKnobTranslation + delta : minKnobTranslation + delta;
  currentTx.value = Math.max(minKnobTranslation, Math.min(maxKnobTranslation, nextTranslation));
};
const onUp = (e) => {
  if (!isDragging.value || e.pointerId !== activePointerId) return;
  const wasMoved = moved;
  const wasChecked = initialChecked;
  const translation = currentTx.value;
  clearPointerState();
  didToggle = true;
  if (wasMoved) {
    const halfOfTranslationRange = (maxKnobTranslation - minKnobTranslation) / 2;
    const shouldToggle = wasChecked ? translation <= halfOfTranslationRange : translation >= halfOfTranslationRange;
    setIsOn(shouldToggle ? !wasChecked : wasChecked);
  }
  else setIsOn(!wasChecked);
};

const clearPointerState = () => {
  const target = pointerTarget;
  const pointerId = activePointerId;
  activePointerId = null;
  pointerTarget = null;
  isDragging.value = false;
  isPressed.value = false;
  currentTx.value = isOnValue.value ? maxKnobTranslation : minKnobTranslation;
  moved = false;
  if (target && pointerId !== null && target.hasPointerCapture?.(pointerId)) {
    try { target.releasePointerCapture(pointerId); } catch { /* Capture may be gone after pointercancel. */ }
  }
};

const onCancel = (e) => {
  if (!isDragging.value || e.pointerId !== activePointerId) return;
  clearPointerState();
  didToggle = true;
};

const onLostPointerCapture = (e) => {
  if (!isDragging.value || e.pointerId !== activePointerId) return;
  clearPointerState();
  didToggle = true;
};

const keyName = (e) => e.key === 'Spacebar' ? ' ' : e.key;
const handledKeys = new Set([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']);
const onKeyDown = (e) => {
  const key = keyName(e);
  if (!IsEnabledResolved.value || !handledKeys.has(key)) return;
  e.preventDefault();
  if (e.repeat || handledKey !== null || isDragging.value) return;
  handledKey = key;
  didToggle = false;
};

const onKeyUp = (e) => {
  const key = keyName(e);
  if (!handledKeys.has(key)) return;
  e.preventDefault();
  const accepted = key === handledKey;
  handledKey = null;
  if (!accepted || !IsEnabledResolved.value || isDragging.value) return;
  if (key === ' ') setIsOn(!isOnValue.value);
  else {
    const flowDirection = String(resolveXamlValue(props.FlowDirection, instance));
    const isRtl = flowDirection === 'RightToLeft' || (!flowDirection && wrapRef.value && getComputedStyle(wrapRef.value).direction === 'rtl');
    setIsOn(key === 'ArrowUp' || key === 'End' || (isRtl ? key === 'ArrowLeft' : key === 'ArrowRight'));
  }
};

const onBlur = () => {
  handledKey = null;
  if (!isDragging.value) isPressed.value = false;
};

watch(IsEnabledResolved, enabled => {
  if (enabled) return;
  handledKey = null;
  clearPointerState();
  didToggle = true;
});

onBeforeUnmount(() => {
  clearPointerState();
  handledKey = null;
});
</script>
<style>
  .win-switch-root {
    display: inline-flex;
    flex-direction: column;
    align-items: flex-start;
    min-width: 154px;
  }

  .win-switch-header {
    margin: 0 0 4px;
    color: var(--ToggleSwitchHeaderForeground);
  }

  .win-switch-header.is-disabled {
    color: var(--ToggleSwitchHeaderForegroundDisabled);
  }

  .win-switch {
    position: relative;
    display: inline-flex;
    align-items: center;
    --tx: 0px;
    width: 40px;
    height: 20px;
    border-radius: 10px;
    cursor: pointer;
    touch-action: none;
    flex-shrink: 0;
  }

    .win-switch .track {
      position: absolute;
      inset: 0;
      border-radius: 10px;
      border: 1px solid var(--ToggleSwitchStrokeOff);
      background-color: var(--ToggleSwitchFillOff);
      transition: all var(--fast-duration) var(--fast-out-slow-in);
    }

    .win-switch:hover .track {
      border-color: var(--ToggleSwitchStrokeOffPointerOver);
      background-color: var(--ToggleSwitchFillOffPointerOver);
    }

    .win-switch.is-pressed:not(.is-on) .track,
    .win-switch.dragging:not(.is-on) .track {
      border-color: var(--ToggleSwitchStrokeOffPressed);
      background-color: var(--ToggleSwitchFillOffPressed);
    }

    .win-switch.is-on .track {
      border-width: 0;
      background-color: var(--ToggleSwitchFillOn);
      border-color: var(--ToggleSwitchStrokeOn);
    }

    .win-switch.is-on:hover .track {
    border-color: var(--ToggleSwitchStrokeOnPointerOver);
      background-color: var(--ToggleSwitchFillOnPointerOver);
    }

    .win-switch.is-on.is-pressed .track,
    .win-switch.is-on.dragging .track {
    border-color: var(--ToggleSwitchStrokeOnPressed);
      background-color: var(--ToggleSwitchFillOnPressed);
    }

    .win-switch .knob {
      position: absolute;
      top: 0;
      left: 0;
      width: 20px;
      height: 20px;
      transform: translateX(var(--tx));
      transition: transform var(--fast-duration) var(--fast-out-slow-in);
    }

    .win-switch.is-on .knob {
      --tx: 20px;
    }

    .win-switch .thumb {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 12px;
      height: 12px;
      border-radius: 6px;
      background-color: var(--ToggleSwitchKnobFillOff);
      transform: translate(-50%, -50%) translateX(-0.5px);
      transition: width var(--fast-duration) var(--fast-out-slow-in), height var(--fast-duration) var(--fast-out-slow-in), background-color var(--fast-duration);
    }

    .win-switch.is-on .thumb {
      background-color: var(--ToggleSwitchKnobFillOn);
      transform: translate(-50%, -50%) translateX(-0.5px);
    }

    .win-switch:hover .thumb {
      width: 14px;
      height: 14px;
      border-radius: 7px;
      background-color: var(--ToggleSwitchKnobFillOffPointerOver);
    }

    .win-switch:hover.is-on .thumb {
      background-color: var(--ToggleSwitchKnobFillOnPointerOver);
    }

    .win-switch.is-pressed .knob,
    .win-switch.dragging .knob {
      transition: none;
    }

    .win-switch.is-pressed:not(.is-on) .thumb,
    .win-switch.dragging:not(.is-on) .thumb {
      width: 17px;
      height: 14px;
      border-radius: 7px;
      background-color: var(--ToggleSwitchKnobFillOffPressed);
      /* WinUI Pressed: SwitchKnobOff is left-aligned inside the 20px knob with Margin="3,0,0,0". */
      transform: translate(-50%, -50%) translateX(1.5px);
      transition: none;
    }

    .win-switch.is-pressed.is-on .thumb,
    .win-switch.dragging.is-on .thumb {
      width: 17px;
      height: 14px;
      border-radius: 7px;
      background-color: var(--ToggleSwitchKnobFillOnPressed);
      /* WinUI Pressed: SwitchKnobOn is right-aligned inside the 20px knob with Margin="0,0,3,0". */
      transform: translate(-50%, -50%) translateX(-1.5px);
      transition: none;
    }

  .win-switch-wrap {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    min-height: 40px;
    color: var(--ToggleSwitchContentForeground);
    cursor: pointer;
    touch-action: none;
    user-select: none;
  }

  .win-switch-wrap:focus-visible {
    outline: 2px solid var(--FocusVisualPrimaryBrush, var(--TextFillColorPrimaryBrush));
    outline-offset: 2px;
  }

  .win-switch-wrap:not(.is-disabled):hover .win-switch:not(.is-on) .track {
    border-color: var(--ToggleSwitchStrokeOffPointerOver);
    background-color: var(--ToggleSwitchFillOffPointerOver);
  }

  .win-switch-wrap:not(.is-disabled):active .win-switch:not(.is-on) .track,
  .win-switch-wrap .win-switch.is-pressed:not(.is-on) .track,
  .win-switch-wrap .win-switch.dragging:not(.is-on) .track {
    border-color: var(--ToggleSwitchStrokeOffPressed);
    background-color: var(--ToggleSwitchFillOffPressed);
  }

  .win-switch-wrap:not(.is-disabled):hover .win-switch .thumb {
    width: 14px;
    height: 14px;
    border-radius: 7px;
    background-color: var(--ToggleSwitchKnobFillOffPointerOver);
  }

  .win-switch-wrap:not(.is-disabled):hover .win-switch.is-on .track {
    border-color: var(--ToggleSwitchStrokeOnPointerOver);
    background-color: var(--ToggleSwitchFillOnPointerOver);
  }

  .win-switch-wrap:not(.is-disabled):hover .win-switch.is-on .thumb {
    background-color: var(--ToggleSwitchKnobFillOnPointerOver);
  }

  .win-switch-wrap:not(.is-disabled):active .win-switch:not(.is-on) .thumb {
    width: 17px;
    height: 14px;
    border-radius: 7px;
    background-color: var(--ToggleSwitchKnobFillOffPressed);
    transform: translate(-50%, -50%) translateX(1.5px);
    transition: none;
  }

  .win-switch-wrap:not(.is-disabled):active .win-switch.is-on .thumb {
    width: 17px;
    height: 14px;
    border-radius: 7px;
    background-color: var(--ToggleSwitchKnobFillOnPressed);
    transform: translate(-50%, -50%) translateX(-1.5px);
    transition: none;
  }

  .win-switch-wrap:not(.is-disabled):active .win-switch.is-on .track,
  .win-switch-wrap .win-switch.is-on.is-pressed .track,
  .win-switch-wrap .win-switch.is-on.dragging .track {
    border-color: var(--ToggleSwitchStrokeOnPressed);
    background-color: var(--ToggleSwitchFillOnPressed);
  }

  .win-switch-label {
    user-select: none;
    min-width: 20px;
    cursor: pointer;
  }

  /* --- 禁用状态 --- */
  .win-switch-wrap.is-disabled {
    color: var(--ToggleSwitchContentForegroundDisabled);
    cursor: default;
  }

    .win-switch-wrap.is-disabled .win-switch-label {
      cursor: default;
    }

  .win-switch.is-disabled {
    cursor: default;
  }

    .win-switch.is-disabled .track {
      border-color: var(--ToggleSwitchStrokeOffDisabled);
      background-color: var(--ToggleSwitchFillOffDisabled);
    }

    .win-switch.is-disabled .thumb {
      background-color: var(--ToggleSwitchKnobFillOffDisabled);
    }

    .win-switch.is-disabled.is-on .track {
      background-color: var(--ToggleSwitchFillOnDisabled);
      border-color: var(--ToggleSwitchStrokeOnDisabled);
    }

    .win-switch.is-disabled.is-on .thumb {
      background-color: var(--ToggleSwitchKnobFillOnDisabled);
    }

    .win-switch.is-disabled:hover .track {
      border-color: var(--ToggleSwitchStrokeOffDisabled);
    }

    .win-switch.is-disabled:hover .thumb {
      width: 12px;
      height: 12px;
      border-radius: 6px;
      background-color: var(--ToggleSwitchKnobFillOffDisabled);
    }

    .win-switch.is-disabled:hover.is-on .track {
    border-color: var(--ToggleSwitchStrokeOnDisabled);
      background-color: var(--ToggleSwitchFillOnDisabled);
    }

    .win-switch.is-disabled:hover.is-on .thumb {
      background-color: var(--ToggleSwitchKnobFillOnDisabled);
    }
  @media (forced-colors: active) {
    .win-switch .track, .win-switch .thumb, .win-switch-label, .win-switch-header { forced-color-adjust: none; }
    .win-switch.is-on .track { border-width: 1px; }
  }
</style>
