<template>
  <ScrollViewer class="win-list-box"
    Width="{x:Bind TemplateWidth, Mode=OneWay}" Height="{x:Bind TemplateHeight, Mode=OneWay}"
    Padding="{x:Bind TemplatePadding, Mode=OneWay}"
    VerticalScrollMode="{x:Bind ScrollSettings.VerticalScrollMode, Mode=OneWay}"
    VerticalScrollBarVisibility="{x:Bind ScrollSettings.VerticalScrollBarVisibility, Mode=OneWay}"
    HorizontalScrollMode="{x:Bind ScrollSettings.HorizontalScrollMode, Mode=OneWay}"
    HorizontalScrollBarVisibility="{x:Bind ScrollSettings.HorizontalScrollBarVisibility, Mode=OneWay}"
    IsHorizontalRailEnabled="{x:Bind ScrollSettings.IsHorizontalRailEnabled, Mode=OneWay}"
    IsVerticalRailEnabled="{x:Bind ScrollSettings.IsVerticalRailEnabled, Mode=OneWay}"
    IsHorizontalScrollChainingEnabled="{x:Bind ScrollSettings.IsHorizontalScrollChainingEnabled, Mode=OneWay}"
    IsVerticalScrollChainingEnabled="{x:Bind ScrollSettings.IsVerticalScrollChainingEnabled, Mode=OneWay}"
    BringIntoViewOnFocusChange="{x:Bind ScrollSettings.BringIntoViewOnFocusChange, Mode=OneWay}"
    IsScrollInertiaEnabled="{x:Bind ScrollSettings.IsScrollInertiaEnabled, Mode=OneWay}"
    IsZoomInertiaEnabled="{x:Bind ScrollSettings.IsZoomInertiaEnabled, Mode=OneWay}"
    IsZoomChainingEnabled="{x:Bind ScrollSettings.IsZoomChainingEnabled, Mode=OneWay}"
    ZoomMode="{x:Bind ScrollSettings.ZoomMode, Mode=OneWay}"
    IsEnabled="{x:Bind ScrollTemplateIsEnabled, Mode=OneWay}" IsTabStop="False">
    <div ref="itemsHost" :class="{ 'virtual-list-window': virtualActive }" class="win-list-box-items" role="listbox" :aria-disabled="!isEnabled" :aria-multiselectable="isMultiple || undefined">
      <template v-for="entry in renderedEntries" :key="entry.kind === 'row' ? itemKey(entry.item, entry.index) : entry.key">
      <div v-if="entry.kind === 'gap'" class="win-list-window-gap" :style="{height: entry.size+'px'}" aria-hidden="true" />
      <div v-else :data-virtual-index="entry.index" :aria-posinset="virtualActive ? entry.index+1 : undefined" :aria-setsize="virtualActive ? items.length : undefined" class="win-list-box-item"
        :class="{ selected: isSelected(entry.item, entry.index) }" role="option" :aria-selected="isSelected(entry.item, entry.index)"
        :aria-disabled="!isEnabled" :tabindex="isEnabled ? (isSelected(entry.item, entry.index) ? 0 : -1) : -1"
        @focus="focusedIndex=entry.index; sound.focus($event)" @click="invoke(entry.index, $event)" @keydown="onItemKeyDown($event, entry.index)">
        <ItemContent :Item="entry.item" />
      </div>
      </template>
    </div>
  </ScrollViewer>
</template>

<script>
import { CollectionItemTemplate } from './CollectionProperties';
export default { ItemTemplate: CollectionItemTemplate };
</script>

<script setup>
import { useSelectorCurrency } from './selectorCurrency'
import { ElementSoundKind, useInteractionSound } from './useInteractionSound'
import { useCollectionPaths, collectionValueMatches } from './collectionValuePaths'
import { computed, defineComponent, Fragment, getCurrentInstance, h, inject, isVNode, nextTick, provide, ref, toRaw, useAttrs, useSlots, watch } from 'vue';
import ScrollViewer from './ScrollViewer.vue';
import {useVirtualListWindow,isBoundedListLength,listZeroThickness} from './virtualListWindow';
import TextBlock from './TextBlock.vue';
import { scrollViewerTemplateBindings } from './scrollViewerTemplateBindings';
import { materializeXamlVNode, normalizeXamlNodes, resolveXamlHandler, resolveXamlValue, updateXamlBinding, xamlItemContextKey, xamlScopeKey } from './xamlRuntime';
import { getCollectionProperty, getVNodeChildren } from './CollectionProperties';
import { collectionInlineNodes } from './CollectionInlineItems';
import { xamlResourceDictionaryKey } from './Page.vue';

const props = defineProps({
  ItemsSource: { type: [Array, String, Object], default: null }, SelectedIndex: { type: [Number, String], default: undefined },
  SelectedValue:{type:null,default:undefined}, SelectedValuePath:{type:String,default:''}, DisplayMemberPath:{type:String,default:''}, SingleSelectionFollowsFocus:{type:[Boolean,String],default:true},
  SelectedItem: { type: null, default: undefined }, SelectedItems: { type: [Array, String], default: undefined },
  ItemTemplate: { type: [String, Object, Function], default: undefined },
  SelectionMode: { type: String, default: 'Single' }, IsEnabled: { type: [Boolean, String], default: true },
  IsSynchronizedWithCurrentItem:{type:[Boolean,String],default:null},
  Padding: { type: [String, Number], default: 0 }, Width: { type: [String, Number], default: '' }, Height: { type: [String, Number], default: '' }
});
const emit = defineEmits(['SelectionChanged', 'update:SelectedIndex', 'update:SelectedItem', 'update:SelectedItems','update:SelectedValue']);
const sound = useInteractionSound()
const attrs = useAttrs(), slots = useSlots(), instance = getCurrentInstance(), inheritedScope = inject(xamlScopeKey, {});
const ScrollSettings = scrollViewerTemplateBindings(name => attrs[name], instance);
const isEnabled = computed(() => { const value = resolveXamlValue(props.IsEnabled, instance); return value !== false && value !== 'False'; });
provide(xamlScopeKey, { ...inheritedScope, ScrollSettings,
  get TemplateWidth() { return resolveXamlValue(props.Width, instance); }, get TemplateHeight() { return resolveXamlValue(props.Height, instance); },
  get TemplatePadding() { return resolveXamlValue(props.Padding, instance); }, get ScrollTemplateIsEnabled() { return isEnabled.value; }
});
const resources = inject(xamlResourceDictionaryKey, null);
const collectionPaths=useCollectionPaths(props,instance);
const propertyNodes = slots.default?.() ?? [];
const itemTemplate = computed(() => {
  const value = resolveXamlValue(props.ItemTemplate, instance);
  const resource = typeof value === 'string' ? resources?.[value.match(/^\{StaticResource\s+([^}]+)\}$/)?.[1] ?? value] : value;
  if (resource && typeof resource === 'object') return getVNodeChildren(resource);
  const node = propertyNodes.find(node => getCollectionProperty(node) === 'itemTemplate');
  return node ? getVNodeChildren(node) : [];
});
const ItemContent = defineComponent({ props: { Item: { type: null, default: null } }, setup(itemProps) {
  provide(xamlItemContextKey, computed(() => itemProps.Item));
  return () => itemTemplate.value.length ? h(Fragment, materializeXamlVNode(itemTemplate.value, itemProps.Item, instance)) : isVNode(itemProps.Item) ? h(Fragment, normalizeXamlNodes([itemProps.Item], instance)) : h(TextBlock, { Text: collectionPaths.displayOf(itemProps.Item) });
} });
const items = computed(() => { const source = resolveXamlValue(props.ItemsSource, instance); return Array.isArray(source) ? source : collectionInlineNodes(slots.default?.() ?? []); });
const mode = computed(() => String(resolveXamlValue(props.SelectionMode, instance) ?? 'Single'));
const isMultiple = computed(() => mode.value === 'Multiple' || mode.value === 'Extended');
const initialIndex = Number(resolveXamlValue(props.SelectedIndex, instance));
const initialItem = resolveXamlValue(props.SelectedItem, instance);
const localIndex = ref(Number.isFinite(initialIndex) ? initialIndex : initialItem!==undefined?items.value.findIndex(item => toRaw(item) === toRaw(initialItem)):collectionPaths.requestedValue.value!==undefined?collectionPaths.findValue(items.value,collectionPaths.requestedValue.value):-1), localItems = ref(isMultiple.value&&props.SelectedItems===undefined&&localIndex.value>=0?[items.value[localIndex.value]]:undefined);
const selectedItems = computed(() => { const bound = resolveXamlValue(props.SelectedItems, instance); if (isMultiple.value) return localItems.value ?? (Array.isArray(bound) ? bound : []); return localIndex.value >= 0 && localIndex.value < items.value.length ? [items.value[localIndex.value]] : []; });
const itemKey = (item, index) => item && typeof item === 'object' ? item.Key ?? item.Id ?? index : index;
const same = (a, b) => toRaw(a) === toRaw(b);
const isSelected = (item, index) => isMultiple.value ? selectedItems.value.some(selected => same(selected, item)) : index === localIndex.value;
const sender = { get SelectedIndex() { return selectedItems.value.length?items.value.findIndex(item=>same(item,selectedItems.value[0])):-1; }, get SelectedItem() { return selectedItems.value[0] ?? null; }, get SelectedItems() { return selectedItems.value; },get SelectedValue(){return selectedItems.value.length?collectionPaths.valueOf(selectedItems.value[0]):null;} };
const publishValue=items=>{const value=items.length?collectionPaths.valueOf(items[0]):null;if(props.SelectedValue!==undefined)collectionPaths.requestedValue.value=value;else updateXamlBinding(props.SelectedValue,value,instance);emit('update:SelectedValue',value);};
const raise = (args) => { emit('SelectionChanged', sender, args); if (!instance.vnode.props?.onSelectionChanged) resolveXamlHandler(attrs.SelectionChanged, instance)?.(sender, args); };
const select = (index,programmatic=false) => {
  if ((!isEnabled.value&&!programmatic) || mode.value === 'None') return;
  if (!Number.isInteger(index) || index < -1 || index >= items.value.length || (!isMultiple.value && index === localIndex.value) || (isMultiple.value && index < 0)) return;
  const item = index < 0 ? null : items.value[index];
  if (isMultiple.value) { const next = [...selectedItems.value], found = next.findIndex(selected => same(selected, item)); if (found >= 0) next.splice(found, 1); else next.push(item); localItems.value = next; updateXamlBinding(props.SelectedItems, next, instance); emit('update:SelectedItems', next); publishValue(next); raise({ AddedItems: found < 0 ? [item] : [], RemovedItems: found >= 0 ? [item] : [], SelectedItems: next }); return; }
  const previous = items.value[localIndex.value]; localIndex.value = index; updateXamlBinding(props.SelectedIndex, index, instance); updateXamlBinding(props.SelectedItem, item, instance); emit('update:SelectedIndex', index); emit('update:SelectedItem', item); publishValue(index>=0?[item]:[]); raise({ AddedItems: index < 0 ? [] : [item], RemovedItems: previous == null ? [] : [previous], SelectedIndex: index, SelectedItem: item });
};
const invoke = (index, event) => {
  if (!isEnabled.value || mode.value === 'None') return;
  sound.play(ElementSoundKind.Invoke, event.currentTarget);
  select(index);
};
const itemsHost=ref(null),focusedIndex=ref(-1);
const virtualWindow=useVirtualListWindow(itemsHost,()=>items.value,
  ()=>isBoundedListLength(resolveXamlValue(props.Height,instance))&&listZeroThickness(resolveXamlValue(props.Padding,instance))&&ScrollSettings.HorizontalScrollMode==='Disabled'&&ScrollSettings.ZoomMode==='Disabled'&&ScrollSettings.VerticalScrollMode!=='Disabled',
  ()=>36,()=>focusedIndex.value>=0?focusedIndex.value:localIndex.value);
const virtualActive=virtualWindow.active,renderedEntries=virtualWindow.entries;
const onItemKeyDown = async (event, index) => {
  if (!isEnabled.value) return;
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); invoke(index, event); return; }
  const next = event.key === 'ArrowDown' ? Math.min(items.value.length - 1, index + 1) : event.key === 'ArrowUp' ? Math.max(0, index - 1) : event.key === 'Home' ? 0 : event.key === 'End' ? items.value.length - 1 : -1;
  if (next < 0) return;
  event.preventDefault();
  if (!isMultiple.value && ![false,'False','false',0,'0'].includes(resolveXamlValue(props.SingleSelectionFollowsFocus,instance))) select(next);
  const parent=event.currentTarget?.parentElement;
  if(virtualActive.value){virtualWindow.ensureVisible(next);await nextTick();}
  const target = virtualActive.value ? parent?.querySelector(':scope > [data-virtual-index="'+next+'"]') : parent?.children[next];
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
};
watch(() => resolveXamlValue(props.SelectedIndex, instance), value => { const index = Number(value); localIndex.value = Number.isFinite(index) ? index : -1; });
watch(() => resolveXamlValue(props.SelectedItem, instance), value => { if (value !== undefined) localIndex.value = items.value.findIndex(item => same(item, value)); });
watch(() => resolveXamlValue(props.SelectedItems, instance), () => { localItems.value = undefined; });
watch([()=>resolveXamlValue(props.SelectedValue,instance),collectionPaths.valuePath],([value])=>{
 if(value===undefined||collectionValueMatches(sender.SelectedValue,value))return;const next=collectionPaths.findValue(items.value,value);
 if(isMultiple.value)localItems.value=next>=0?[items.value[next]]:[];else localIndex.value=next;
});
const selectValue=value=>{const index=collectionPaths.findValue(items.value,value);if(isMultiple.value){const before=selectedItems.value;localItems.value=index>=0?[items.value[index]]:[];updateXamlBinding(props.SelectedItems,localItems.value,instance);emit('update:SelectedItems',localItems.value);publishValue(localItems.value);raise({AddedItems:localItems.value.filter(item=>!before.some(x=>same(x,item))),RemovedItems:before.filter(item=>!localItems.value.some(x=>same(x,item))),SelectedItems:localItems.value});}else select(index);};
const currencySync=useSelectorCurrency(props,instance,()=>resolveXamlValue(props.ItemsSource,instance),()=>items.value,()=>localIndex.value,index=>select(index,true),()=>mode.value==='Single');
defineExpose({IsSynchronizedWithCurrentItem:currencySync,
  get SelectedIndex() { return localIndex.value; }, set SelectedIndex(index) { select(Number(index)); },
  get SelectedItem() { return items.value[localIndex.value] ?? null; }, set SelectedItem(item) { select(items.value.findIndex(candidate => same(candidate, item))); },
  get SelectedValue(){return sender.SelectedValue;},set SelectedValue(value){selectValue(value);},
  get SelectedValuePath(){return collectionPaths.valuePath.value;},set SelectedValuePath(value){collectionPaths.valuePath.value=value;},
  get DisplayMemberPath(){return collectionPaths.displayPath.value;},set DisplayMemberPath(value){collectionPaths.displayPath.value=value;},
  SelectedItems: selectedItems, Select: select
});
</script>

<style scoped>
.virtual-list-window { overflow-anchor:none; }
.win-list-window-gap { pointer-events:none; flex:none; min-height:0; width:1px; }
.virtual-list-window > .win-list-box-item { flex:none; }
.win-list-box { position: relative; isolation: isolate; min-width: 0; min-height: 0; background: var(--ListBoxBackground, transparent); color: var(--ListBoxForeground); border: var(--ListBoxBorderThemeThickness, 1px) solid var(--ListBoxBorder); border-radius: 0; }
.win-list-box-items { display: flex; flex-direction: column; min-width: 0; }
.win-list-box-item { min-width: 0; padding: 8px 12px; border-radius: 0; cursor: default; outline: none; }
.win-list-box-item:not([aria-disabled="true"]):hover { background: var(--ListBoxItemBackgroundPointerOver); }
.win-list-box-item:not([aria-disabled="true"]):active { background: var(--ListBoxItemBackgroundPressed); }
.win-list-box-item.selected { background: var(--ListBoxItemBackgroundSelected); color: var(--ListBoxItemForegroundSelected, var(--TextOnAccentFillColorPrimaryBrush)); }
.win-list-box-item.selected:not([aria-disabled="true"]):hover { background: var(--ListBoxItemBackgroundSelectedPointerOver); }
.win-list-box-item.selected:not([aria-disabled="true"]):active { background: var(--ListBoxItemBackgroundSelectedPressed); }
.win-list-box-item:focus-visible { outline: 2px solid var(--FocusStrokeColorOuterBrush); outline-offset: -2px; }
</style>
