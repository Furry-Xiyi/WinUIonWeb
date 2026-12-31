<template>
  <div v-if="isGroup" class="win-radio-buttons" :class="{ 'is-disabled': !resolvedIsEnabled }" :style="rootStyle">
    <TextBlock v-if="resolvedHeader" class="win-radio-buttons-header" Text="{x:Bind RadioButtonsHeader}" />
    <div class="win-radio-buttons-items" :style="itemsStyle">
      <label
        v-for="(item, index) in normalizedItems"
        :key="index"
        class="win-radio-button"
        :class="{ 'is-checked': selectedIndexValue === index, 'is-disabled': !resolvedIsEnabled }">
        <input
          class="win-radio-input"
          type="radio"
          :name="groupName"
          :checked="selectedIndexValue === index"
          :disabled="!resolvedIsEnabled"
          @focus="sound.focus"
          @change="selectFromInput(index, $event)" />
        <span class="win-radio-glyph" aria-hidden="true"><span class="win-radio-check" /></span>
        <TextBlock class="win-radio-content" Foreground="inherit">{{ item.Text }}</TextBlock>
      </label>
      <slot v-if="normalizedItems.length === 0" />
    </div>
  </div>

  <label
    v-else
    class="win-radio-button"
    :class="{ 'is-checked': resolvedChecked === true, 'is-disabled': !resolvedIsEnabled }"
    :style="rootStyle" @pointerdown="radioPointerDown" @pointerenter="radioPointerEnter">
    <input
      ref="radioInput"
      class="win-radio-input"
      type="radio"
      :name="radioGroupName || undefined"
      :checked="resolvedChecked === true"
      :disabled="!resolvedIsEnabled"
      :tabindex="group?.tabIndex ? group.tabIndex(groupIndex) : undefined"
      @focus="sound.focus"
      @change="check" @click="radioClick"
      @keydown="radioKeyDown" @keyup="radioKeyUp" />
    <span class="win-radio-glyph" aria-hidden="true"><span class="win-radio-check" /></span>
    <span v-if="transitionRecipe()" ref="transitionHost" class="win-radio-transition-content"><RadioContentOutlet /></span>
    <RadioContentOutlet v-else />
  </label>
</template>

<script>
import {buttonContentProperty} from './buttonContentRuntime'
export default {ContentTemplate:buttonContentProperty('RadioButton','ContentTemplate'),ContentTemplateSelector:buttonContentProperty('RadioButton','ContentTemplateSelector'),ContentTransitions:buttonContentProperty('RadioButton','ContentTransitions'),Resources:buttonContentProperty('RadioButton','Resources')}
// A named XAML group spans sibling RadioButton instances in the same app.
// Browser radios alone cannot update the dependency properties or glyphs.
const namedRadioGroups = new WeakMap();
</script>

<script setup>
import {getButtonContentProperty,useButtonContent} from './buttonContentRuntime'
import {contentThemeRecipe,useContentThemeTransitions} from './contentThemeTransitions'
import {useUICommand} from './uiCommandRuntime'
import {normalizeClickMode} from './buttonClickMode'
import {isHoverPointer} from './pointerInput' 
import { ElementSoundKind, useInteractionSound } from './useInteractionSound'
import { computed, defineComponent, Fragment, h, isVNode, nextTick, getCurrentInstance, inject, onBeforeUnmount, onMounted, provide, ref, useAttrs, useSlots, watch } from 'vue';
import TextBlock from './TextBlock.vue';
import { normalizeXamlNodes, resolveXamlHandler, resolveXamlValue, useXamlTargetValue, updateXamlBinding, xamlScopeKey } from './xamlRuntime';

const radioButtonsGroupKey = Symbol.for('WinUIonWeb.RadioButtons');

const props = defineProps({
  Content: { type: null, default: '' },
  ContentTemplate: {type:null,default:undefined},ContentTemplateSelector:{type:null,default:undefined},ContentTransitions:{type:null,default:undefined},
  Command:{type:[Object,String,Function],default:undefined},CommandParameter:{type:null,default:undefined},ClickMode:{type:[String,Number],default:'Release'},
  IsChecked: { type: [Boolean, String], default: undefined },
  IsThreeState:{type:[Boolean,String],default:false},
  IsEnabled: { type: [Boolean, String], default: true },
  GroupName: { type: String, default: '' },
  Tag: { type: [String, Number, Boolean, Object], default: undefined },
  name: { type: String, default: '' },
  Header: { type: String, default: '' },
  ItemsSource: { type: [Array, String], default: () => [] },
  SelectedIndex: { type: [Number, String], default: undefined },
  SelectedItem: { type: null, default: undefined },
  MaxColumns: { type: [Number, String], default: 1 },
  Margin: { type: String, default: '' },
  value: { type: [String, Number, Boolean, Object], default: undefined },
  modelValue: { type: [String, Number, Boolean, Object], default: undefined }
});

const emit = defineEmits(['Click','update:IsChecked','update:IsThreeState', 'Checked', 'Unchecked','Indeterminate', 'update:modelValue', 'update:SelectedIndex', 'update:SelectedItem', 'SelectionChanged']);

const groupName = `win-radio-buttons-${Math.random().toString(36).slice(2)}`;
const instance = getCurrentInstance();
const sound = useInteractionSound()
const attrs = useAttrs();
const slots=useSlots();
const {ContentTemplate,ContentTemplateSelector,ContentTransitions,renderTemplate}=useButtonContent(props,()=>slots.default?.()??[],instance)
const transitionHost=ref(null)
const transitionRecipe=()=>contentThemeRecipe(ContentTransitions.value,instance)
useContentThemeTransitions(transitionHost,transitionRecipe,true)
const command=useUICommand(()=>resolveXamlValue(props.Command,instance))
const commandParameter=computed(()=>resolveXamlValue(props.CommandParameter,instance))
const clickMode=computed(()=>normalizeClickMode(resolveXamlValue(props.ClickMode,instance)))
const radioInput = ref(null);
const group = inject(radioButtonsGroupKey, null);
const resolvedItemsSource = computed(() => {
  const value = resolveXamlValue(props.ItemsSource, instance);
  return Array.isArray(value) ? value : [];
});
const resolvedHeader = useXamlTargetValue(() => props.Header, instance);
const resolvedIsEnabled = computed(() => resolveXamlValue(props.IsEnabled, instance) !== false && group?.isEnabled?.value !== false && (command.value?.CanExecute?.(commandParameter.value)??true));
const resolvedIsChecked = useXamlTargetValue(() => props.IsChecked, instance);
const localChecked = ref(resolvedIsChecked.value===null?null:resolvedIsChecked.value === true || (props.value !== undefined && props.modelValue === props.value));
const boundThreeState=computed(()=>[true,'True','true',1,'1'].includes(resolveXamlValue(props.IsThreeState,instance))),localThreeState=ref(boundThreeState.value)
watch(boundThreeState,value=>{localThreeState.value=value})
const IsThreeState=computed({get:()=>localThreeState.value,set:value=>{localThreeState.value=[true,'True','true',1,'1'].includes(resolveXamlValue(value,instance));updateXamlBinding(props.IsThreeState,localThreeState.value,instance);emit('update:IsThreeState',localThreeState.value)}})
const resolvedSelectedIndex = computed(() => {
  const value = resolveXamlValue(props.SelectedIndex, instance);
  return value === undefined || value === '' ? undefined : Number(value);
});
const internalSelectedIndex = ref(resolvedSelectedIndex.value ?? -1);
const groupIndex = group?.register?.({
  getItem: () => eventSender,
  isEnabled: () => resolvedIsEnabled.value,
  getBounds: () => radioInput.value?.parentElement?.getBoundingClientRect(),
  focus: () => radioInput.value?.focus()
});
let nextSlotIndex = 0;

const cssLength = (value) => {
  if (value === '' || value === undefined || value === null) return '';
  if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value.trim()))) return `${Number(value.trim())}px`;
  return typeof value === 'number' ? `${value}px` : value;
};

const xamlThickness = (value) => {
  if (!value) return '';
  const parts = String(value).split(',').map((part) => cssLength(Number.isNaN(Number(part.trim())) ? part.trim() : Number(part.trim())));
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[1]} ${parts[0]}`;
  if (parts.length === 4) return `${parts[1]} ${parts[2]} ${parts[3]} ${parts[0]}`;
  return value;
};

const isGroup = computed(() => resolvedHeader.value !== '' || resolvedItemsSource.value.length > 0 || resolvedSelectedIndex.value !== undefined || props.SelectedItem !== undefined);
const normalizedItems = computed(() => resolvedItemsSource.value.map((item) => {
  if (typeof item === 'string' || typeof item === 'number') return { Text: String(item), Value: item };
  return { ...item, Text: item.Text ?? item.Content ?? item.label ?? String(item), Value: item.Value ?? item };
}));
const selectedIndexValue = computed(() => resolvedSelectedIndex.value ?? internalSelectedIndex.value);
const defaultGroupName = `win-radio-parent-${instance?.parent?.uid ?? instance?.uid}`;
const radioGroupName = computed(() => group?.name || props.GroupName || props.name || (group ? '' : defaultGroupName));
const resolvedChecked = computed(() => {
  // RadioButtons owns the selection state for its direct RadioButton
  // children.  A declarative IsChecked="True" establishes the initial
  // selection only; it must not pin that item after the user picks another
  // item, which is how WinUI's RadioButton group behaves.
  if (group && groupIndex !== undefined) return group.selectedIndex.value === groupIndex?true:localChecked.value===null?null:false;
  return localChecked.value;
});
const contentOverride=ref(undefined);
const sourceContent=useXamlTargetValue(()=>props.Content,instance)
const rawContent=computed(()=>contentOverride.value!==undefined?contentOverride.value:sourceContent.value)
watch(sourceContent.bindingState,()=>{contentOverride.value=undefined})
const contentText = computed(()=>rawContent.value==null?'':String(rawContent.value))
const RadioContentOutlet=defineComponent({setup:()=>()=>{
 const nodes=(slots.default?.()??[]).filter(n=>!getButtonContentProperty(n))
 if(nodes.length)return h(TextBlock,{class:'win-radio-content',Foreground:'inherit'},{default:()=>normalizeXamlNodes(nodes,instance)})
 const value=rawContent.value,rendered=renderTemplate(value)
 if(rendered)return h('span',{class:'win-radio-content'},Array.isArray(rendered)?rendered:[rendered])
 if(isVNode(value))return h('span',{class:'win-radio-content'},normalizeXamlNodes([value],instance))
 return h(TextBlock,{class:'win-radio-content',Foreground:'inherit',Text:contentText.value})
}})
const RadioButtonsHeader = computed(() => resolvedHeader.value);
const RadioContent = computed(() => contentText.value);
const setChecked = (value) => {
  const resolved=resolveXamlValue(value,instance);const checked=resolved===null?null:resolved===true;
  if (group && groupIndex !== undefined) {
    if (checked===true){localChecked.value=true;group.select(groupIndex,false)}
    else {localChecked.value=checked;if(group.selectedIndex.value===groupIndex)group.select(-1,false)}
  } else {
    if (checked===true && registeredNamedGroup) {
      for (const member of appRadioGroups.get(registeredNamedGroup) ?? []) {
        if (member !== namedMember&&member.isChecked()) member.setChecked(false);
      }
    }
    localChecked.value = checked;
  }
};
let registeredNamedGroup = '';
let appRadioGroups = namedRadioGroups.get(instance.appContext);
if (!appRadioGroups) { appRadioGroups = new Map(); namedRadioGroups.set(instance.appContext, appRadioGroups); }
const namedMember = { setChecked,isChecked:()=>localChecked.value===true };
const unregisterNamedGroup = () => {
  const members = appRadioGroups.get(registeredNamedGroup);
  members?.delete(namedMember);
  if (members?.size === 0) appRadioGroups.delete(registeredNamedGroup);
  registeredNamedGroup = '';
};
watch(radioGroupName, name => {
  unregisterNamedGroup();
  if (group || !name) return;
  registeredNamedGroup = name;
  let members = appRadioGroups.get(name);
  if (!members) { members = new Set(); appRadioGroups.set(name, members); }
  members.add(namedMember);
  if (localChecked.value) setChecked(true);
}, { immediate: true });
const eventSender = {
  get Name() { return String(attrs['data-xaml-ref'] ?? attrs['x:Name'] ?? ''); },
  get Tag() { return resolveXamlValue(props.Tag, instance); },
  get Content() { return rawContent.value; },set Content(value){contentOverride.value=value;updateXamlBinding(props.Content,value,instance)},
  get IsChecked() { return resolvedChecked.value; },
  set IsChecked(value) { setChecked(value); },
  get IsThreeState(){return IsThreeState.value},set IsThreeState(value){IsThreeState.value=value},
  get IsEnabled() { return resolvedIsEnabled.value; },
  get GroupName() { return radioGroupName.value; }
};
const rootStyle = computed(() => props.Margin ? { margin: xamlThickness(resolveXamlValue(props.Margin, instance)) } : {});
const itemsStyle = computed(() => {
  const maxColumns = Math.max(1, Number(props.MaxColumns) || 1);
  return maxColumns > 1
    ? { gridTemplateColumns: `repeat(${maxColumns}, max-content)` }
    : { gridTemplateColumns: 'max-content' };
});

const check = () => {
  if (!resolvedIsEnabled.value || resolvedChecked.value) return;
  sound.play(ElementSoundKind.Invoke,radioInput.value);
  if (group && groupIndex !== undefined) group.select(groupIndex);
  else setChecked(true);
};
const activateRadio=(event)=>{
 if(!resolvedIsEnabled.value)return;
 if(resolvedChecked.value)sound.play(ElementSoundKind.Invoke,radioInput.value);else check()
 const args={OriginalSource:eventSender,OriginalEvent:event,Handled:false}
 emit('Click',eventSender,args)
 if(!instance?.vnode.props?.onClick)resolveXamlHandler(attrs.Click,instance)?.(eventSender,args)
 if(command.value?.CanExecute?.(commandParameter.value)??true)command.value?.Execute(commandParameter.value)
}
const radioPointerDown=event=>{if(clickMode.value!=='Press'||event.button!==0||!resolvedIsEnabled.value)return;event.preventDefault();radioInput.value?.focus();activateRadio(event)}
const radioPointerEnter=event=>{if(clickMode.value==='Hover'&&isHoverPointer(event))activateRadio(event)}
const radioClick=event=>{if(clickMode.value==='Release'){activateRadio(event);return}event.preventDefault();void nextTick(()=>{if(radioInput.value)radioInput.value.checked=resolvedChecked.value===true})}
let enterPressed=false
const radioKeyDown=event=>{
 group?.navigate?.(groupIndex,event)
 if(event.key!==' '&&event.key!=='Enter')return
 if(clickMode.value==='Hover'||clickMode.value==='Press'||event.key==='Enter'){
  event.preventDefault()
  if(clickMode.value==='Press'&&!event.repeat)activateRadio(event)
  if(clickMode.value==='Release'&&event.key==='Enter'&&!event.repeat)enterPressed=true
 }
}
const radioKeyUp=event=>{
 if(event.key!==' '&&event.key!=='Enter')return
 if(clickMode.value!=='Release'||event.key==='Enter')event.preventDefault()
 if(enterPressed&&event.key==='Enter'&&clickMode.value==='Release')activateRadio(event)
 enterPressed=false
}


watch(resolvedIsChecked.bindingState, ({value}) => {
  if (value !== undefined) setChecked(value);
});
watch(() => props.modelValue, (value) => {
  if (props.value !== undefined) setChecked(value === props.value);
});
watch(resolvedChecked, (value, previous) => {
  if (value === previous) return;
  emit('update:IsChecked', value);
  updateXamlBinding(props.IsChecked, value, instance);
  const eventName = value===null?'Indeterminate':value===true?'Checked':'Unchecked';
  const args = { OriginalSource: eventSender, RoutedEvent: eventName };
  emit(eventName, eventSender, args);
  resolveXamlHandler(attrs[eventName], instance)?.(eventSender, args);
  if (value && props.value !== undefined) emit('update:modelValue', props.value);
}, { flush: 'sync' });
if(group&&groupIndex!==undefined)watch(()=>group.selectedIndex.value,index=>{if(index===groupIndex)localChecked.value=true;else if(localChecked.value===true)localChecked.value=false},{flush:'sync'})

onMounted(() => {
  if (group && groupIndex !== undefined && resolvedIsChecked.value === true && group.selectedIndex.value < 0) {
    if (group.initialize) group.initialize(groupIndex);
    else group.select(groupIndex);
  }
});
onBeforeUnmount(() => { group?.unregister?.(groupIndex); unregisterNamedGroup(); });

const select = (index) => {
  if (!resolvedIsEnabled.value) return;
  const oldItem = normalizedItems.value[selectedIndexValue.value];
  const newItem = normalizedItems.value[index];
  internalSelectedIndex.value = index;
  emit('update:SelectedIndex', index);
  emit('update:SelectedItem', newItem?.Value ?? newItem);
  const args = {
    SelectedIndex: index,
    SelectedItem: newItem?.Value ?? newItem,
    AddedItems: newItem ? [newItem.Value ?? newItem] : [],
    RemovedItems: oldItem ? [oldItem.Value ?? oldItem] : []
  };
  emit('SelectionChanged', args);
  resolveXamlHandler(attrs.SelectionChanged, instance)?.(args);
};

const selectFromInput = (index, event) => {
  if (!resolvedIsEnabled.value || index === selectedIndexValue.value) return;
  sound.play(ElementSoundKind.Invoke, event.currentTarget);
  select(index);
};

provide(xamlScopeKey, { RadioButtonsHeader, RadioContent });

provide(radioButtonsGroupKey, {
  selectedIndex: selectedIndexValue,
  register: () => nextSlotIndex++,
  select
});

defineExpose({
  Name: computed(() => eventSender.Name),
  IsChecked: computed({ get: () => resolvedChecked.value, set: setChecked }),
  IsThreeState,
  Content: computed({get:()=>rawContent.value,set:value=>{contentOverride.value=value;updateXamlBinding(props.Content,value,instance)}}), ContentTemplate,ContentTemplateSelector,ContentTransitions,Command:command,CommandParameter:commandParameter,ClickMode:clickMode,
  Tag: computed(() => resolveXamlValue(props.Tag, instance)),
  IsEnabled: resolvedIsEnabled,
  GroupName: radioGroupName
});
</script>

<style>
.win-radio-buttons {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
}

.win-radio-buttons-header {
  margin: 0 0 8px;
}

.win-radio-buttons-items {
  display: grid;
  column-gap: 7px;
  row-gap: 8px;
  align-items: start;
}

.win-radio-button {
  position: relative;
  display: inline-flex;
  align-items: flex-start;
  gap: 8px;
  box-sizing: border-box;
  /* Default RadioButton is left-aligned; it must not stretch across its StackPanel. */
  width: fit-content;
  min-width: 120px;
  max-width: 100%;
  min-height: 32px;
  padding: 0;
  color: var(--RadioButtonForeground);
  cursor: pointer;
  user-select: none;
}

.win-radio-input {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  opacity: 0;
  pointer-events: none;
}

.win-radio-button:has(.win-radio-input:focus-visible) {
  outline: 2px solid var(--FocusStrokeColorOuterBrush, var(--TextFillColorPrimaryBrush));
  outline-offset: 2px;
  border-radius: 2px;
}

.win-radio-glyph {
  width: 20px;
  height: 20px;
  box-sizing: border-box;
  display: inline-grid;
  place-items: center;
  flex: 0 0 20px;
  border: var(--RadioButtonBorderThemeThickness, 1px) solid var(--RadioButtonOuterEllipseStroke);
  border-radius: 50%;
  background: var(--RadioButtonOuterEllipseFill);
  margin-top: 6px;
}

.win-radio-check {
  width: 12px;
  height: 12px;
  box-sizing: border-box;
  border-radius: 50%;
  background: transparent;
  transform: scale(0);
  transition: transform var(--fast-duration) var(--fast-out-slow-in);
}

.win-radio-button:not(.is-disabled):hover .win-radio-glyph {
  border-color: var(--RadioButtonOuterEllipseStrokePointerOver);
  background: var(--RadioButtonOuterEllipseFillPointerOver);
}

.win-radio-button:not(.is-disabled):active .win-radio-glyph {
  border-color: var(--RadioButtonOuterEllipseStrokePressed);
  background: var(--RadioButtonOuterEllipseFillPressed);
}

.win-radio-button.is-checked .win-radio-glyph {
  border-color: var(--RadioButtonOuterEllipseCheckedStroke);
  background: var(--RadioButtonOuterEllipseCheckedFill);
}

.win-radio-button.is-checked:not(.is-disabled):hover .win-radio-glyph {
  border-color: var(--RadioButtonOuterEllipseCheckedStrokePointerOver);
  background: var(--RadioButtonOuterEllipseCheckedFillPointerOver);
}

.win-radio-button.is-checked:not(.is-disabled):active .win-radio-glyph {
  border-color: var(--RadioButtonOuterEllipseCheckedStrokePressed);
  background: var(--RadioButtonOuterEllipseCheckedFillPressed);
}

.win-radio-button.is-checked .win-radio-check {
  background: var(--RadioButtonCheckGlyphFill);
  transform: scale(1);
}

.win-radio-button.is-checked:not(.is-disabled):hover .win-radio-check {
    background: var(--RadioButtonCheckGlyphFillPointerOver);
  transform: scale(calc(14 / 12));
}

.win-radio-button.is-checked:not(.is-disabled):active .win-radio-check {
  background: var(--RadioButtonCheckGlyphFillPressed);
  transform: scale(calc(10 / 12));
}

.win-radio-button:not(.is-disabled):hover { color: var(--RadioButtonForegroundPointerOver); }
.win-radio-button:not(.is-disabled):active { color: var(--RadioButtonForegroundPressed); }

.win-radio-button.is-checked.is-disabled .win-radio-check {
  background: var(--RadioButtonCheckGlyphFillDisabled);
  transform: scale(calc(14 / 12));
}

/* On press, the native template reveals a separate centered glyph even before selection. */
.win-radio-button:not(.is-checked):not(.is-disabled):active .win-radio-check {
  background: var(--RadioButtonCheckGlyphFillPressed);
  transform: scale(calc(10 / 12));
}

.win-radio-content {
  min-width: 0;
  font-size: var(--ControlContentThemeFontSize, 14px);
  line-height: var(--winui-font-Body-line);
  padding-top: 6px;
}

.win-radio-button.is-disabled {
  cursor: default;
  color: var(--RadioButtonForegroundDisabled);
}

.win-radio-button.is-disabled .win-radio-glyph {
  border-color: var(--RadioButtonOuterEllipseStrokeDisabled);
  background: var(--RadioButtonOuterEllipseFillDisabled);
}

.win-radio-button.is-disabled.is-checked .win-radio-glyph {
    border-color: var(--RadioButtonOuterEllipseCheckedStrokeDisabled);
  background: var(--RadioButtonOuterEllipseCheckedFillDisabled);
}
@media (forced-colors: active) {
  .win-radio-button, .win-radio-glyph, .win-radio-check { forced-color-adjust: none; }
}
</style>
