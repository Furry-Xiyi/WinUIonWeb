<template>
  <div
    ref="comboRef"
    v-bind="rootAttrs"
    class="win-combo-box win-theme-scope"
    :class="[attrs.class, themeClass, {
      'is-disabled': !resolvedIsEnabled,
      'is-drop-down-open': isOpen,
      'is-editable': resolvedIsEditable
    }]"
    :style="rootStyle"
    :aria-disabled="!resolvedIsEnabled"
    @keydown.capture="onInputKeyDown"
    @pointerdown.capture="onPointerDown"
    @pointerenter="AnimatedGlyphInput.PointerEntered"
    @pointerleave="AnimatedGlyphInput.PointerExited"
    @pointerdown="AnimatedGlyphInput.PointerPressed"
    @pointerup="AnimatedGlyphInput.PointerReleased"
    @pointercancel="AnimatedGlyphInput.PointerExited"
    @lostpointercapture="AnimatedGlyphInput.PointerReleased"
    @keydown="AnimatedGlyphInput.KeyDown"
    @keyup="AnimatedGlyphInput.KeyUp"
    @focusin="sound.focus"
    @focusout="AnimatedGlyphInput.LostFocus">
    <ContentPresenter v-if="resolvedHeader" x:Name="HeaderContentPresenter" class="win-combo-header" Content="{x:Bind resolvedHeader, Mode=OneWay}" ContentTemplate="{x:Bind resolvedHeaderTemplate, Mode=OneWay}" Margin="{ThemeResource ComboBoxTopHeaderMargin}" Foreground="{ThemeResource ComboBoxHeaderForeground}" VerticalAlignment="Top" />

    <div v-if="resolvedIsEditable" ref="backgroundRef" class="win-combo-editable" :style="editorFaceStyle" :class="{ 'is-editing': isEditing }">
      <span class="win-combo-background" aria-hidden="true" />
      <button
        v-if="!isEditing"
        class="win-combo-btn win-combo-edit-display"
        type="button"
        role="combobox"
        :aria-controls="listBoxId"
        :aria-expanded="isOpen"
        :aria-label="resolvedAutomationName"
        :disabled="!resolvedIsEnabled"
        :tabindex="resolvedIsTabStop ? undefined : -1"
        @click="beginEditing"
        @keydown="onEditableDisplayKeyDown">
        <span class="win-combo-content" :class="{ 'is-placeholder': !currentText && currentSelectedItem === undefined }" :style="[selectionBoxStyle,editorDisplayStyle]">
          {{ editableDisplayLabel }}
        </span>
      </button>
      <TextBox
        v-else
        ref="inputRef"
        class="win-combo-textbox"
        role="combobox"
        :aria-controls="listBoxId"
        :aria-expanded="isOpen"
        :aria-label="resolvedAutomationName"
        :AutomationProperties.Name="resolvedAutomationName"
        x:Name="EditableText"
        IsEnabled="{x:Bind resolvedIsEnabled, Mode=OneWay}"
        v-bind="editorProps"
        :Padding="editorTextPadding"
        PlaceholderText="{x:Bind resolvedPlaceholderText, Mode=OneWay}"
        ShowDeleteButton="False"
        :Text="currentText"
        LostFocus="onEditableLostFocus"
        TextChanged="onEditableTextChanged" />
      <button
        class="win-combo-drop-down-button"
        type="button"
        tabindex="-1"
        :aria-label="t('Text_Select')"
        :disabled="!resolvedIsEnabled"
        @click="toggleEditableDropDown"
        @pointerdown.prevent>
      </button>
      <AnimatedIcon class="win-combo-chevron" x:Name="DropDownGlyph" Width="12" Height="12" Margin="0,0,14,0" HorizontalAlignment="Right" VerticalAlignment="Center" Foreground="{ThemeResource ComboBoxDropDownGlyphForeground}" IsHitTestVisible="False" AutomationProperties.AccessibilityView="Raw">
        <AnimatedIcon.Source><animatedvisuals:AnimatedChevronDownSmallVisualSource /></AnimatedIcon.Source>
        <AnimatedIcon.FallbackIconSource><FontIconSource Foreground="{ThemeResource ComboBoxDropDownGlyphForeground}" FontFamily="{ThemeResource SymbolThemeFontFamily}" FontSize="12" Glyph="&#xE70D;" /></AnimatedIcon.FallbackIconSource>
      </AnimatedIcon>
    </div>

    <button
      v-else
      ref="backgroundRef"
      class="win-combo-btn"
      type="button"
      role="combobox"
      :aria-controls="listBoxId"
      :aria-expanded="isOpen"
        :aria-label="resolvedAutomationName"
        :disabled="!resolvedIsEnabled"
      :tabindex="resolvedIsTabStop ? undefined : -1"
      @click="toggle"
      @keydown="onButtonKeyDown"
      @wheel="onPointerWheelChanged">
      <span class="win-combo-background" aria-hidden="true" />
      <ContentPresenter x:Name="ContentPresenter" class="win-combo-content" :class="{ 'is-placeholder': currentSelectedIndex < 0 && currentSelectedItem === undefined }" Margin="{x:Bind SelectionBoxPadding, Mode=OneWay}" Opacity="{x:Bind SelectionBoxOpacity, Mode=OneWay}" HorizontalAlignment="{x:Bind props.HorizontalContentAlignment, Mode=OneWay}" VerticalAlignment="{x:Bind props.VerticalContentAlignment, Mode=OneWay}">
        <SelectionBoxRenderer />
      </ContentPresenter>
      <span v-pixel-snap="useLayoutRounding && 'x'" class="win-combo-focus-pill" :class="{ 'pixel-rounded': useLayoutRounding }" aria-hidden="true"><svg focusable="false"><rect class="pill-center" /><ellipse class="pill-cap start" /><ellipse class="pill-cap end" /></svg></span>
      <AnimatedIcon class="win-combo-chevron" x:Name="DropDownGlyph" Width="12" Height="12" Margin="0,0,14,0" HorizontalAlignment="Right" VerticalAlignment="Center" Foreground="{ThemeResource ComboBoxDropDownGlyphForeground}" IsHitTestVisible="False" AutomationProperties.AccessibilityView="Raw">
        <AnimatedIcon.Source><animatedvisuals:AnimatedChevronDownSmallVisualSource /></AnimatedIcon.Source>
        <AnimatedIcon.FallbackIconSource><FontIconSource Foreground="{ThemeResource ComboBoxDropDownGlyphForeground}" FontFamily="{ThemeResource SymbolThemeFontFamily}" FontSize="12" Glyph="&#xE70D;" /></AnimatedIcon.FallbackIconSource>
      </AnimatedIcon>
    </button>

    <ContentPresenter v-if="resolvedDescription" x:Name="DescriptionPresenter" class="win-combo-description" Content="{x:Bind resolvedDescription, Mode=OneWay}" />

    <Teleport :to="nativeSurfaceBody || 'body'">
      <div
        v-if="isOpen"
        :data-winui-app-surface="nativeSurface" class="win-combo-overlay"
        :class="[themeClass, { 'is-visible': isOverlayVisible }]"
        @contextmenu.prevent="close"
        @pointerdown="close">
      </div>
      <div
        v-if="popupVisible"
        :id="listBoxId"
        ref="flyoutRef"
        :data-winui-app-surface="nativeSurface" class="win-combo-flyout win-theme-scope"
        :class="[themeClass, {
          'is-positioned': flyoutReady,
          'is-closing': isClosing,
          'opens-up': openedUp,
          'touch-input': inputDeviceTypeUsedToOpen === 'Touch'
        }]"
        :style="[flyoutStyle, dropDownBackgroundStyle]"
        :dir="popupDirection"
        v-acrylic-brush.host-backdrop="dropDownBackgroundStyle"
        v-theme-shadow="{ Translation: 32, Enabled: defaultShadowEnabled }"
        role="listbox"
        tabindex="-1"
        @keydown="onFlyoutKeyDown"
        @pointerdown.stop="onFlyoutPointerDown"
        @pointerleave="onFlyoutPointerLeave">
        <div
          class="win-combo-flyout-hit-root"
          @pointermove="onFlyoutPointerMove"
          @click="onFlyoutClick">
        <ScrollViewer
          ref="scrollViewerRef"
          class="win-combo-scroll-viewer"
          HorizontalScrollMode="{x:Bind ComboBoxScrollSettings.HorizontalScrollMode, Mode=OneWay}"
          HorizontalScrollBarVisibility="{x:Bind ComboBoxScrollSettings.HorizontalScrollBarVisibility, Mode=OneWay}"
          VerticalScrollMode="{x:Bind ComboBoxScrollSettings.VerticalScrollMode, Mode=OneWay}"
          VerticalScrollBarVisibility="{x:Bind ComboBoxScrollSettings.VerticalScrollBarVisibility, Mode=OneWay}"
          IsHorizontalRailEnabled="{x:Bind ComboBoxScrollSettings.IsHorizontalRailEnabled, Mode=OneWay}"
          IsVerticalRailEnabled="{x:Bind ComboBoxScrollSettings.IsVerticalRailEnabled, Mode=OneWay}"
          IsDeferredScrollingEnabled="{x:Bind ComboBoxScrollSettings.IsDeferredScrollingEnabled, Mode=OneWay}"
          BringIntoViewOnFocusChange="{x:Bind ComboBoxScrollSettings.BringIntoViewOnFocusChange, Mode=OneWay}"
          IsScrollInertiaEnabled="{x:Bind ComboBoxScrollSettings.IsScrollInertiaEnabled, Mode=OneWay}"
          ZoomMode="Disabled"
          IsVerticalScrollChainingEnabled="False"
          IsTabStop="False"
          @ViewChanged="updateVirtualRows">
          <div ref="itemsPresenterRef" class="win-combo-items-presenter">
            <div v-if="virtualBefore" :style="{ height: virtualBefore + 'px' }" aria-hidden="true"></div>
            <button
              v-for="{ item, index } in virtualRows"
              :key="getItemKey(item, index)"
              :ref="(element) => setItemRef(element, index)"
              class="win-combo-item"
              :class="{ selected: visualSelectedIndex === index, hovered: isFlyoutAnimating && hoveredIndex === index, 'is-disabled': !IsItemEnabled(item) }"
              type="button"
              role="option"
              :aria-selected="currentSelectedIndex === index"
              :disabled="!IsItemEnabled(item)"
              :style="virtualEnabled ? { height: virtualRowHeight + 'px' } : itemContainerStyle(item)"
              :aria-posinset="index + 1"
              :aria-setsize="resolvedItemsSource.length"
              :tabindex="currentSelectedIndex === index ? 0 : -1"
              @click="select(index)">
              <span class="win-combo-item-layout">
                <span v-if="visualSelectedIndex === index" v-pixel-snap="useLayoutRounding && 'x'" class="win-combo-item-pill" :class="{ 'pixel-rounded': useLayoutRounding }" aria-hidden="true"><svg focusable="false"><rect class="pill-center" /><ellipse class="pill-cap start" /><ellipse class="pill-cap end" /></svg></span>
                <span v-if="virtualEnabled" class="win-combo-item-content win-combo-virtual-text">{{ GetItemLabel(item) }}</span>
                <ContentPresenter v-else class="win-combo-item-content" Margin="{ThemeResource ComboBoxItemThemePadding}" HorizontalAlignment="Stretch" VerticalAlignment="Top">
                  <ItemRenderer v-if="hasItemTemplate" :item="item" :index="index" />
                  <InlineItemRenderer v-else :item="item" />
                </ContentPresenter>
              </span>
            </button>
            <div v-if="virtualAfter" :style="{ height: virtualAfter + 'px' }" aria-hidden="true"></div>
          </div>
        </ScrollViewer>
        </div>
      </div>
      <div
        v-if="isOpen && isFlyoutAnimating"
        class="win-combo-flyout-hit-overlay"
        :style="flyoutStyle"
        @pointerdown.stop
        @pointermove="onFlyoutPointerMove"
        @pointerleave="onFlyoutPointerLeave"
        @click="onFlyoutClick" />
    </Teleport>
  </div>
</template>

<script>
import { CollectionItemTemplate, CollectionItems, CollectionResources, CollectionItemContainerStyle } from './CollectionProperties';
import { ComboBoxHeader, ComboBoxHeaderTemplate, ComboBoxDescription,ComboBoxTextBoxStyle } from './ComboBoxProperties';
export { ComboBoxItem, XamlString } from './inlineControlProperties';

// XAML's x:String is a structural inline item marker. Registering it as a
// component lets Vue resolve the official `<x:String>` element without
// creating a wrapper node; ComboBox.inlineItems reads its text/UID directly
// from the vnode when materializing the ItemsSource.
export default {
  ItemTemplate: CollectionItemTemplate,
  Items: CollectionItems,
  Resources: CollectionResources,
  ItemContainerStyle: CollectionItemContainerStyle,
  Header: ComboBoxHeader,
  HeaderTemplate: ComboBoxHeaderTemplate,
  Description: ComboBoxDescription,TextBoxStyle:ComboBoxTextBoxStyle
};
</script>

<script setup>
import { useNativeAppSurface, nativeAppSurfaceDocument } from './nativeAppInteraction'
const nativeSurface=useNativeAppSurface()
const nativeSurfaceBody=nativeAppSurfaceDocument(nativeSurface)?.body
import { useSelectorCurrency } from './selectorCurrency'
import {resolveFrameworkStyle} from './frameworkStyles'
import { ElementSoundKind, useInteractionSound } from './useInteractionSound'
import { useScopedPopupTheme } from './actualTheme'
import { computed, defineComponent, Fragment, getCurrentInstance, h, inject, isVNode, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowReactive, shallowRef, unref, useAttrs, useSlots, watch } from 'vue';
import { useI18n } from './i18n/index';
import ScrollViewer from './ScrollViewer.vue';
import { usePopupRows } from './usePopupRows';
import { getCollectionProperty, getVNodeChildren } from './CollectionProperties';
import { xamlResourceDictionaryKey } from './Page.vue';
import { normalizeXamlNodes, resolveXamlHandler, resolveXamlValue, updateXamlBinding, xamlItemContextKey, xamlScopeKey, xamlTemplateComponent } from './xamlRuntime';
import { pixelRoundingEnabled, vPixelSnap } from './pixelRounding';
import { scrollViewerTemplateBindings } from './scrollViewerTemplateBindings';
import TextBlock from './TextBlock.vue';
import TextBoxControl from './TextBox.vue';
import ContentPresenter from './ContentPresenter.vue';
import { boolValue, xamlThickness, alignment, xamlCornerRadius } from './layout';
import { getComboBoxProperty, isComboBoxProperty } from './ComboBoxProperties';
import { collectXamlResources, useXamlBrushResources } from './xamlBrushResources';
import { useBrushProperty, isBrushProperty } from './brushProperties';
import './comboBoxResources.css';
import { useFlyoutAnimation } from './useFlyoutAnimation';
import AnimatedIcon from './AnimatedIcon.vue';
import { useAnimatedIconInput } from './animatedIconInput';
import { colorString, createSolidColorBrush, xamlThemeKey } from './brushCore';
import { useAcrylicBrushStyle } from './AcrylicBrush';
import { vAcrylicBrush } from './acrylicBrushVisual';
import { vThemeShadow } from './themeShadowVisual';
import { primitiveResourceScope } from './xamlPrimitives';

const ComboBoxPopupMaxNumberOfItems = 15;
const ComboBoxPopupMaxNumberOfItemsThatCanBeShownOnOneSide = 7;
const DefaultComboBoxItemHeight = 36;

const { t } = useI18n();
defineOptions({ name: 'ComboBox', inheritAttrs: false });
const props = defineProps({
  ItemsSource: { type: [Array, String], default: undefined },
  ItemTemplate: { type: [String, Object, Function], default: undefined },
  Header: { type: null, default: '' },
  HeaderTemplate: { type: null, default: undefined },
  Description: { type: null, default: '' },
  ItemContainerStyle: { type: null, default: undefined },
  PlaceholderText: { type: [String, Number], default: '' },
  IsEditable: { type: [Boolean, String], default: false },
  UseLayoutRounding: { type: [Boolean, String], default: true },
  TextBoxStyle:{type:null,default:undefined},
  IsEnabled: { type: [Boolean, String], default: true },
  IsDropDownOpen: { type: [Boolean, String], default: undefined },
  SelectedIndex: { type: [Number, String], default: undefined },
  IsSynchronizedWithCurrentItem:{type:[Boolean,String],default:null},
  SelectedItem: { type: null, default: undefined },
  SelectedValue: { type: null, default: undefined },
  SelectedValuePath: { type: [String, Number], default: '' },
  DisplayMemberPath: { type: [String, Number], default: '' },
  Text: { type: [String, Number], default: undefined },
  IsTextSearchEnabled: { type: [Boolean, String], default: true },
  SelectionChangedTrigger: { type: String, default: 'Committed' },
  LightDismissOverlayMode: { type: String, default: 'Auto' },
  IsTabStop: { type: [Boolean, String], default: true },
  RequestedTheme: { type: String, default: 'Default' },
  Visibility: { type: String, default: 'Visible' },
  Background: { type: [String, Object], default: '' },
  Foreground: { type: String, default: '' },
  BorderBrush: { type: [String, Object], default: '' },
  BorderThickness: { type: [String, Number], default: 1 },
  CornerRadius: { type: [String, Number], default: 4 },
  Padding: { type: [String, Number], default: '' },
  PlaceholderForeground: { type: String, default: '' },
  FontFamily: { type: String, default: '' },
  FontSize: { type: [String, Number], default: '' },
  FontWeight: { type: [String, Number], default: '' },
  HorizontalContentAlignment: { type: String, default: 'Stretch' },
  VerticalContentAlignment: { type: String, default: 'Top' },
  Width: { type: [String, Number], default: '' },
  Height: { type: [String, Number], default: '' },
  MinWidth: { type: [String, Number], default: '' },
  MinHeight: { type: [String, Number], default: '' },
  MaxWidth: { type: [String, Number], default: '' },
  MaxHeight: { type: [String, Number], default: '' },
  Margin: { type: [String, Number], default: '' },
  HorizontalAlignment: { type: String, default: 'Left' },
  VerticalAlignment: { type: String, default: 'Top' },
  MaxDropDownHeight: { type: [Number, String], default: 504 }
});
const instance = getCurrentInstance();
const dropDownBackgroundStyle = useAcrylicBrushStyle('{ThemeResource ComboBoxDropDownBackground}', instance);
const AnimatedGlyphInput = useAnimatedIconInput(false, state => state === 'Disabled' ? 'Normal' : state);
const sound = useInteractionSound()
const attrs = useAttrs();
const rootAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([name]) => !['class', 'style', 'SelectionChanged', 'TextSubmitted', 'DropDownOpened', 'DropDownClosed', 'Loaded'].includes(name) && !name.startsWith('on'))));
const ComboBoxScrollSettings = scrollViewerTemplateBindings(name => attrs[name], instance, {
  VerticalScrollMode: 'Auto', IsDeferredScrollingEnabled: false
});
const slots = useSlots();
// ComboBox::OpenDropDown checks this control's local Resources dictionary.
const localPrimitiveResources = primitiveResourceScope(() => slots.default?.() ?? []);
const defaultShadowEnabled = computed(() => boolValue(localPrimitiveResources.value.IsDefaultShadowEnabled ?? true));
const backgroundBrush = useBrushProperty('Background', () => props.Background, () => slots.default?.() ?? [], instance);
const inheritedResources = inject(xamlResourceDictionaryKey, {});
const propertyNodes = computed(() => {
  const result = { Header: [], HeaderTemplate: [], Description: [], TextBoxStyle:[], resources: [], items: [], itemTemplate: [], itemContainerStyle: [] };
  const collect = nodes => { for (const node of nodes) {
    if (node.type === Fragment && Array.isArray(node.children)) { collect(node.children); continue; }
    const name = getComboBoxProperty(node) || getCollectionProperty(node);
    if (name && name in result) result[name].push(...getVNodeChildren(node));
  } };
  collect(slots.default?.() ?? []);
  return result;
});
const resourceNodes = computed(() => {
  const dictionary = {};
  const collect = nodes => { for (const node of nodes) {
    const type = typeof node.type === 'string' ? node.type : node.type?.name;
    if (node.type === Fragment || type === 'ResourceDictionary') collect(getVNodeChildren(node));
    else collectXamlResources([node], dictionary);
  } };
  collect(propertyNodes.value.resources);
  return dictionary;
});
const resources = new Proxy(inheritedResources, { get: (source, key) => resourceNodes.value[key] ?? source[key] });
provide(xamlResourceDictionaryKey, resources);
const brushResources = useXamlBrushResources(instance);
const templateValue = value => {
  const key = typeof value === 'string' ? value.match(/^\{(?:StaticResource|ThemeResource)\s+([^\s}]+)\}/)?.[1] : undefined;
  return key && resources[key] ? resources[key] : resolveXamlValue(value, instance);
};
const textBoxStyleOverride=shallowRef()
const textBoxStyleSource=computed(()=>textBoxStyleOverride.value!==undefined?textBoxStyleOverride.value:props.TextBoxStyle!==undefined?props.TextBoxStyle:propertyNodes.value.TextBoxStyle[0])
const textBoxStyle=computed(()=>templateValue(textBoxStyleSource.value))
watch(()=>templateValue(props.TextBoxStyle),()=>{textBoxStyleOverride.value=undefined})
const editorSetters=computed(()=>resolveFrameworkStyle(textBoxStyle.value,instance,'TextBox')?.setters??{})
const editorProps=computed(()=>Object.fromEntries(['FontSize','FontFamily','FontWeight','FontStyle','CharacterSpacing','Foreground','PlaceholderForeground','TextAlignment','HorizontalTextAlignment','MaxLength','IsReadOnly','CharacterCasing','IsSpellCheckEnabled','IsTextPredictionEnabled','SelectionHighlightColor','SelectionHighlightColorWhenNotFocused'].filter(name=>editorSetters.value[name]!==undefined).map(name=>[name,resolveXamlValue(editorSetters.value[name],instance)])))
const editorTextPadding=computed(()=>editorSetters.value.Padding===undefined?'{ThemeResource ComboBoxEditableTextPadding}':resolveXamlValue(editorSetters.value.Padding,instance))
const editorFaceStyle=computed(()=>{
 const s=editorSetters.value,style={}
 const v=k=>resolveXamlValue(s[k],instance)
 for(const name of ['FontFamily','FontSize','FontWeight','FontStyle'])if(s[name]!==undefined)style[name[0].toLowerCase()+name.slice(1)]=name==='FontSize'?cssLength(v(name)):v(name)
 if(s.Background!==undefined){const color=v('Background');if(typeof color==='string'){for(const key of ['Background','BackgroundFocused','BackgroundPointerOver','BackgroundPressed'])style['--ComboBox'+key]=color;style['--ComboBoxEditorBackgroundFocused']=color}}
 if(s.Foreground!==undefined)style['--ComboBoxForeground']=v('Foreground')
 if(s.BorderBrush!==undefined){const color=v('BorderBrush');if(typeof color==='string')style['--ComboBoxEditorBorderBrush']=color;if(typeof color==='string')for(const key of ['BorderBrush','BorderBrushPointerOver','BorderBrushPressed','BorderTop','BorderSide','BorderBottom'])style['--ComboBox'+key]=color}
 if(s.BorderThickness!==undefined){const stroke=xamlThickness(v('BorderThickness'));style['--ComboBoxBorderThemeThickness']=stroke;const parts=String(stroke).split(/\s+/);style['--ComboBoxBottomStrokeThickness']=parts[2]??parts[0]}
 if(s.CornerRadius!==undefined)style['--ComboBoxCornerRadius']=xamlCornerRadius(v('CornerRadius'))
 if(s.Height!==undefined||s.MinHeight!==undefined){const size=Number(v(s.Height!==undefined?'Height':'MinHeight'));if(Number.isFinite(size)&&size>0)style['--ComboBoxMinHeight']=cssLength(size)}
 if(s.Padding!==undefined){let raw=xamlThickness(v('Padding')).split(' ');if(raw.length===1)raw=[raw[0],raw[0],raw[0],raw[0]];if(raw.length===2)raw=[raw[0],raw[1],raw[0],raw[1]];if(raw.length===4){style['--ComboBoxEditableTextPadding']=raw[0]+' max(38px, '+raw[1]+') '+raw[2]+' '+raw[3];style['--ComboBoxEditorPaddingTop']=raw[0];style['--ComboBoxEditorPaddingBottom']=raw[2]}}
 return style
})
const editorDisplayStyle=computed(()=>{const s=editorSetters.value,style={}
 if(s.Foreground!==undefined)style.color=resolveXamlValue(s.Foreground,instance)
 if(s.FontSize!==undefined)style.fontSize=cssLength(resolveXamlValue(s.FontSize,instance))
 if(s.FontFamily!==undefined)style.fontFamily=resolveXamlValue(s.FontFamily,instance)
 if(s.FontWeight!==undefined)style.fontWeight=resolveXamlValue(s.FontWeight,instance)
 if(s.TextAlignment!==undefined||s.HorizontalTextAlignment!==undefined)style.textAlign=String(resolveXamlValue(s.HorizontalTextAlignment??s.TextAlignment,instance)).toLowerCase()
 return style
})
const itemTemplateNodes = computed(() => {
  const value = templateValue(props.ItemTemplate);
  if (value && typeof value === 'object' && value.type) return getVNodeChildren(value);
  return propertyNodes.value.itemTemplate;
});
const hasItemTemplate = computed(() => itemTemplateNodes.value.length > 0 || typeof templateValue(props.ItemTemplate) === 'function');
const ItemRenderer = defineComponent({
  name: 'ComboBoxItemTemplate',
  props: {
    item: { type: null, default: undefined },
    index: { type: Number, default: 0 }
  },
  setup(itemProps) {
    provide(xamlItemContextKey, computed(() => itemProps.item));
    return () => typeof templateValue(props.ItemTemplate) === 'function' ? templateValue(props.ItemTemplate)(itemProps.item)
      : xamlTemplateComponent(itemTemplateNodes.value, itemProps.item, instance);
  }
});
const InlineItemRenderer = defineComponent({
  props: { item: { type: null, default: undefined } },
  setup(itemProps) { return () => itemProps.item?.__contentNodes?.length
    ? h(Fragment, normalizeXamlNodes(itemProps.item.__contentNodes, instance))
    : isVNode(itemProps.item?.Content) ? h(Fragment, normalizeXamlNodes([itemProps.item.Content], instance))
      : GetItemLabel(itemProps.item); }
});
const SelectionBoxRenderer = defineComponent({ setup() { return () => {
  if (currentSelectedItem.value === undefined) return h(TextBlock, { Text: resolvedPlaceholderText.value, class: 'win-combo-placeholder', Foreground: 'var(--ComboBoxPlaceholderCurrent)' });
  return hasItemTemplate.value ? h(ItemRenderer, { item: currentSelectedItem.value, index: currentSelectedIndex.value })
    : h(InlineItemRenderer, { item: currentSelectedItem.value });
} } });
// A XAML ComboBoxItem remains the same container when its Content binding
// changes. Keep that identity across slot renders so a label/resource update
// cannot replace the selected item or replay the initial SelectedIndex.
const inlineItemContainers = new Map();
let inlineStringKeys = new Map();
let previousInlineStringKeys = new Map();
const inlineItems = computed(() => {
  const items = [];
  const containerKeys = new Set();
  const stringKeys = new Map();
  const textFromNode = (node) => {
    if (node === null || node === undefined) return '';
    if (Array.isArray(node)) return node.map(textFromNode).join('');
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (typeof node !== 'object') return '';
    const children = node.children;
    if (typeof children === 'string' || typeof children === 'number') return String(children);
    if (children && typeof children === 'object' && typeof children.default === 'function') {
      try {
        return textFromNode(children.default());
      } catch {
        return '';
      }
    }
    return textFromNode(children);
  };
  const visit = (node) => {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (typeof node === 'object') {
      const type = node.type;
      const typeName = typeof type === 'string' ? type : type?.name || type?.__name || '';
      if (getCollectionProperty(node) === 'items') { visit(getVNodeChildren(node)); }
      else if (isComboBoxProperty(node) || isBrushProperty(node)) return;
      else if (typeName === 'x:String') {
        const uid = node.props?.['x:Uid'];
        const text = uid ? t(uid) : textFromNode(node.children).trim();
        if (text) {
          stringKeys.set(node.key ?? uid ?? items.length, items.length);
          items.push(text);
        }
      } else if (typeName === 'SolidColorBrush') {
        const key = node.key ?? items.length;
        containerKeys.add(key);
        let brush = inlineItemContainers.get(key);
        if (!brush || brush.__xamlBrush !== 'SolidColorBrush') {
          brush = createSolidColorBrush();
          inlineItemContainers.set(key, brush);
        }
        brush.Color = colorString(resolveXamlValue(node.props?.Color, instance));
        brush.Opacity = Number(resolveXamlValue(node.props?.Opacity ?? 1, instance));
        items.push(brush);
      } else if (type?.__xamlComboBoxItem || typeName === 'ComboBoxItem') {
        const content = node.props?.Content === undefined ? undefined : resolveXamlValue(node.props.Content, instance);
        const contentNodes = node.props?.Content === undefined ? getVNodeChildren(node) : [];
        const tag = node.props?.Tag;
        const key = node.key ?? items.length;
        containerKeys.add(key);
        let container = inlineItemContainers.get(key);
        if (!container) {
          container = shallowReactive({ Content: undefined, Tag: undefined, IsEnabled: true, __contentNodes: [] });
          inlineItemContainers.set(key, container);
        }
        container.Content = content ?? textFromNode(node).trim();
        container.__contentNodes = contentNodes;
        container.IsEnabled = boolValue(resolveXamlValue(node.props?.IsEnabled ?? true, instance));
        container.Tag = typeof tag === 'string' && tag.startsWith('{}') ? tag.slice(2) : resolveXamlValue(tag, instance);
        items.push(container);
      } else if (typeof type === 'symbol') {
        visit(node.children);
      }
    }
  };
  visit(slots.default?.());
  for (const key of inlineItemContainers.keys()) {
    if (!containerKeys.has(key)) inlineItemContainers.delete(key);
  }
  previousInlineStringKeys = inlineStringKeys;
  inlineStringKeys = stringKeys;
  return items;
});
let isUsingInlineItems = true;
const resolvedItemsSource = computed(() => {
  const value = resolveXamlValue(props.ItemsSource, instance);
  if (Array.isArray(value)) {
    isUsingInlineItems = false;
    return value;
  }
  isUsingInlineItems = true;
  return inlineItems.value;
});
const resolvedHeader = computed(() => propertyNodes.value.Header[0] ?? resolveXamlValue(props.Header, instance));
const resolvedHeaderTemplate = computed(() => propertyNodes.value.HeaderTemplate[0] ?? templateValue(props.HeaderTemplate));
const resolvedDescription = computed(() => propertyNodes.value.Description[0] ?? resolveXamlValue(props.Description, instance));
const resolvedPlaceholderText = computed(() => resolveXamlValue(props.PlaceholderText, instance));
const resolvedAutomationName = computed(() => {
  const header=resolvedHeader.value;
  const fallback=typeof header==='string'||typeof header==='number'?header||resolvedPlaceholderText.value:resolvedPlaceholderText.value;
  const value=resolveXamlValue(attrs['AutomationProperties.Name'] ?? attrs['aria-label'],instance) ?? fallback;
  return typeof value==='string'||typeof value==='number'?String(value):undefined;
});
const resolvedIsEditable = computed(() => boolValue(resolveXamlValue(props.IsEditable, instance)));
const useLayoutRounding = computed(() => pixelRoundingEnabled(resolveXamlValue(props.UseLayoutRounding, instance)));
const localIsEnabled = ref(undefined);
const sourceIsEnabled = computed(() => boolValue(resolveXamlValue(props.IsEnabled, instance)));
watch(sourceIsEnabled, () => { localIsEnabled.value = undefined; });
const resolvedIsEnabled = computed(() => localIsEnabled.value ?? sourceIsEnabled.value);
const resolvedIsTabStop = computed(() => boolValue(resolveXamlValue(props.IsTabStop, instance)));
const resolvedIsDropDownOpen = computed(() => {
  const value = resolveXamlValue(props.IsDropDownOpen, instance);
  return value === undefined ? undefined : boolValue(value);
});
const resolvedSelectedIndex = computed(() => {
  const value = resolveXamlValue(props.SelectedIndex, instance);
  return value === undefined || value === '' ? undefined : Number(value);
});
const resolvedSelectedItem = computed(() => resolveXamlValue(props.SelectedItem, instance));
const resolvedSelectedValue = computed(() => resolveXamlValue(props.SelectedValue, instance));
const resolvedText = computed(() => resolveXamlValue(props.Text, instance));
const resolvedWidth = computed(() => resolveXamlValue(props.Width, instance));
const resolvedMinWidth = computed(() => resolveXamlValue(props.MinWidth, instance));
const resolvedMaxWidth = computed(() => resolveXamlValue(props.MaxWidth, instance));
const resolvedMaxDropDownHeight = computed(() => Number(resolveXamlValue(props.MaxDropDownHeight, instance)) || 504);

const emit = defineEmits([
  'DropDownOpened',
  'DropDownClosed',
  'SelectionChanged',
  'TextSubmitted',
  'update:SelectedIndex',
  'update:SelectedItem',
  'update:SelectedValue',
  'update:Text',
  'Loaded'
]);

const comboRef = ref(null);
const backgroundRef = ref(null);
const inputRef = ref(null);
const TextBox = defineComponent({
  name: 'ComboBoxEditableText', inheritAttrs: false,
  setup(_, { attrs: textAttrs, expose }) {
    const templateInstance = getCurrentInstance();
    const control = ref(null);
    const api = { Focus: () => control.value?.Focus(), SelectAll: () => control.value?.SelectAll() };
    Object.defineProperty(api, 'Text', { get: () => control.value?.Text });
    expose(api);
    return () => {
      const node = normalizeXamlNodes([h(TextBoxControl, { ...textAttrs, ref: control })], templateInstance)[0];
      for (const name of ['IsEnabled', 'ShowDeleteButton']) {
        if (node.props?.[name] !== undefined) node.props[name] = boolValue(resolveXamlValue(node.props[name], templateInstance));
      }
      return node;
    };
  }
});
const flyoutRef = ref(null);
const scrollViewerRef = ref(null);
const itemsPresenterRef = ref(null);
const itemRefs = new Map();
const hoveredIndex = ref(-1);
const focusedIndex = ref(-1);
const visualSelectedIndex = computed(() => isOpen.value && focusedIndex.value >= 0 ? focusedIndex.value : currentSelectedIndex.value);
const isOpen = ref(Boolean(resolvedIsDropDownOpen.value));
const SelectionBoxOpacity = computed(() => isOpen.value ? 0.5 : 1);
const isClosing = ref(false);
const popupVisible = computed(() => isOpen.value || isClosing.value);
const isEditing = ref(false);
const flyoutReady = ref(false);
const openedUp = ref(false);
const flyoutStyle = ref({ visibility: 'hidden' });
const popupDirection = ref('ltr');
const inputDeviceTypeUsedToOpen = ref('Mouse');
const isOverlayVisible = computed(() => resolveXamlValue(props.LightDismissOverlayMode, instance) === 'On');
const currentSelectedIndex = ref(-1);
const currentSelectedItem = shallowRef(undefined);
const currentText = ref(resolvedText.value === undefined ? '' : String(resolvedText.value));
const virtualEnabled = computed(() => resolvedItemsSource.value.length > 100 && !isUsingInlineItems && !hasItemTemplate.value
  && !propertyNodes.value.itemContainerStyle?.length && !props.ItemContainerStyle
  && resolvedItemsSource.value.every(item => !item?.__contentNodes?.length && !isVNode(item?.Content)));
const virtualRowHeight = computed(() => inputDeviceTypeUsedToOpen.value === 'Touch' ? 48 : 36);
const virtual = usePopupRows(resolvedItemsSource, virtualEnabled, virtualRowHeight);
const { rows: virtualRows, before: virtualBefore, after: virtualAfter } = virtual;
const virtualViewport = () => flyoutRef.value?.querySelector('.win-scroll-viewer-viewport');
const updateVirtualRows = () => { const viewport = virtualViewport(); if (!viewport || !virtualEnabled.value) return; const active = document.activeElement; virtual.update(viewport.scrollTop, viewport.clientHeight); if (active && Array.from(itemRefs.values()).includes(active)) nextTick(() => { if (!active.isConnected && document.activeElement === document.body) flyoutRef.value?.focus({ preventScroll: true }); }); };
const realizeVirtualItem = async (index) => {
  if (!virtualEnabled.value) return;
  const viewport = virtualViewport(); if (!viewport) return;
  const offset = virtual.offsetFor(index, viewport.scrollTop, viewport.clientHeight);
  virtual.update(offset, viewport.clientHeight, true);
  await nextTick();
  if (offset !== viewport.scrollTop) scrollViewerRef.value?.ChangeView(null, offset, null, true);
};
const listBoxId = `win-combo-box-${Math.random().toString(36).slice(2)}`;

const flyoutAnimation = useFlyoutAnimation(flyoutRef, {
  Duration: () => isClosing.value ? 167 : 250,
  Easing: 'cubic-bezier(0,0,0,1)',
  Origin: 'rect',
  StartRect: targetRect => {
    const faceRect = backgroundRef.value?.getBoundingClientRect();
    const center = faceRect ? faceRect.top + faceRect.height / 2 - targetRect.top : targetRect.height / 2;
    const offset = Math.abs(center - targetRect.height / 2);
    const ratio = isClosing.value ? 0.15 : 0.5;
    const maxOffset = targetRect.height * (1 - ratio) / 2;
    const clipHeight = targetRect.height * ratio + Math.max(0, offset - maxOffset) * 2;
    return { left: 0, right: targetRect.width, top: center - clipHeight / 2, bottom: center + clipHeight / 2 };
  },
  Direction: () => (openedUp.value ? 'bottom' : 'top'),
  StripSize: DefaultComboBoxItemHeight
});
const isFlyoutAnimating = computed(() => flyoutAnimation.isPlaying.value);
let opacityAnimations = [];
const cancelOpacityAnimations = () => {
  opacityAnimations.forEach(animation => animation.cancel());
  opacityAnimations = [];
};
const playOpacityAnimations = closing => {
  cancelOpacityAnimations();
  if (!flyoutAnimation.isPlaying.value) return;
  if (closing && flyoutRef.value?.animate) {
    opacityAnimations.push(flyoutRef.value.animate(
      [{ opacity: 1 }, { opacity: 1, offset: 84 / 167 }, { opacity: 0 }],
      { duration: 167, easing: 'linear', fill: 'none' }
    ));
  }
  const face = !resolvedIsEditable.value && backgroundRef.value?.querySelector('.win-combo-content');
  if (face?.animate) opacityAnimations.push(face.animate(
    closing ? [{ opacity: 0 }, { opacity: 0, offset: 84 / 167 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0.5 }],
    { duration: closing ? 167 : 83, easing: 'linear', fill: 'none' }
  ));
};
watch(isFlyoutAnimating, playing => {
  if (!playing && isClosing.value) {
    cancelOpacityAnimations();
    isClosing.value = false;
    flyoutReady.value = false;
  }
});

let resizeObserver = null;
let positionFrame = 0;
let lastInputDeviceType = 'Mouse';
let isCustomSelection = false;
let editingRestoreItem;
let editingRestoreText = '';
let submittingText = false;

const cssLength = (value) => {
  if (value === '' || value === undefined || value === null) return '';
  if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value.trim()))) return `${Number(value.trim())}px`;
  return typeof value === 'number' ? `${value}px` : value;
};

const rootStyle = computed(() => {
  const style = {};
  brushResources.sync(resourceNodes.value);
  if (resolvedWidth.value !== '') style.width = cssLength(resolvedWidth.value);
  if (resolvedMinWidth.value !== '') style.minWidth = cssLength(resolvedMinWidth.value);
  if (resolvedMaxWidth.value !== '') style.maxWidth = cssLength(resolvedMaxWidth.value);
  const margin = String(resolveXamlValue(props.Margin, instance) ?? '').split(',').map((part) => cssLength(part.trim()));
  if (props.Margin !== '') style.margin = margin.length === 4 ? `${margin[1]} ${margin[2]} ${margin[3]} ${margin[0]}` : margin.length === 2 ? `${margin[1]} ${margin[0]}` : margin[0];
  for (const name of ['Height', 'MinHeight', 'MaxHeight']) if (props[name] !== '') style[name[0].toLowerCase() + name.slice(1)] = cssLength(resolveXamlValue(props[name], instance));
  style.alignSelf = alignment(resolveXamlValue(props.VerticalAlignment, instance), 'vertical');
  style.justifySelf = alignment(resolveXamlValue(props.HorizontalAlignment, instance), 'horizontal');
  if (resolveXamlValue(props.HorizontalAlignment, instance) === 'Stretch' && resolvedWidth.value === '') style.width = '100%';
  for (const name of ['Background', 'Foreground', 'BorderBrush']) if (props[name]) style[`--ComboBox${name}`] = resolveXamlValue(props[name], instance);
  const borderBrush = resolveXamlValue(props.BorderBrush, instance);
  if (borderBrush !== undefined && borderBrush !== null && String(borderBrush).trim() !== '' && typeof borderBrush !== 'object' && !/gradient\(/i.test(String(borderBrush))) {
    style['--ComboBoxBorderSide'] = String(borderBrush);
    style['--ComboBoxBorderTop'] = String(borderBrush);
    style['--ComboBoxBorderBottom'] = String(borderBrush);
  }
  if (backgroundBrush.value.value && typeof backgroundBrush.value.value !== 'object') style['--ComboBoxBackground'] = backgroundBrush.value.value;
  if (props.PlaceholderForeground) style['--ComboBoxPlaceHolderForeground'] = resolveXamlValue(props.PlaceholderForeground, instance);
  style['--ComboBoxBorderThemeThickness'] = xamlThickness(resolveXamlValue(props.BorderThickness, instance));
  const strokeParts = String(style['--ComboBoxBorderThemeThickness']).split(/\s+/);
  style['--ComboBoxBottomStrokeThickness'] = strokeParts[2] ?? strokeParts[0];
  if (props.Padding !== '') style['--ComboBoxPadding'] = xamlThickness(resolveXamlValue(props.Padding, instance));
  style['--ComboBoxCornerRadius'] = xamlCornerRadius(resolveXamlValue(props.CornerRadius, instance));
  for (const name of ['FontFamily', 'FontSize', 'FontWeight']) if (props[name] !== '') style[name[0].toLowerCase() + name.slice(1)] = name === 'FontSize' ? cssLength(resolveXamlValue(props[name], instance)) : resolveXamlValue(props[name], instance);
  if (resolveXamlValue(props.Visibility, instance) === 'Collapsed') style.display = 'none';
  return [attrs.style, style];
});
const SelectionBoxPadding = computed(() => props.Padding === '' ? 'var(--combo-selection-padding)' : resolveXamlValue(props.Padding, instance));
const selectionBoxStyle = computed(() => ({
  margin: xamlThickness(SelectionBoxPadding.value),
  justifySelf: alignment(resolveXamlValue(props.HorizontalContentAlignment, instance), 'horizontal'),
  alignSelf: alignment(resolveXamlValue(props.VerticalContentAlignment, instance), 'vertical')
}));

const popupTheme = useScopedPopupTheme(() => comboRef.value?.parentElement, () => resolveXamlValue(props.RequestedTheme, instance), true);
provide(xamlThemeKey, popupTheme);
provide('winuiTheme', popupTheme);
const themeClass = computed(() => popupTheme.value ? 'theme-' + popupTheme.value : '');

const GetPathValue = (item, path) => {
  if (!path) return item;
  return path.split('.').reduce((value, key) => value?.[key], item);
};

const GetItemLabel = (item) => {
  const displayMemberPath = resolveXamlValue(props.DisplayMemberPath, instance);
  const value = displayMemberPath ? GetPathValue(item, displayMemberPath) : item;
  if (value === null || value === undefined) return '';
  if (typeof value !== 'object') return String(value);
  if (value.Content !== undefined) return typeof value.Content === 'string' || typeof value.Content === 'number' ? String(value.Content) : '';
  return typeof value.toString === 'function' && value.toString !== Object.prototype.toString ? String(value) : '';
};
const IsItemEnabled = item => item?.IsEnabled !== false;
const itemContainerStyle = item => {
  const node = propertyNodes.value.itemContainerStyle[0] ?? templateValue(props.ItemContainerStyle);
  const style = {};
  for (const setter of isVNode(node) ? getVNodeChildren(node) : []) {
    const name = setter.props?.Property;
    const value = resolveXamlValue(setter.props?.Value, instance);
    if (['Width', 'Height', 'MinWidth', 'MinHeight', 'MaxWidth', 'MaxHeight', 'FontSize'].includes(name)) style[name[0].toLowerCase() + name.slice(1)] = cssLength(value);
    if (name === 'Foreground') style.color = value;
    if (name === 'Padding') style['--ComboBoxItemPadding'] = xamlThickness(value);
  }
  return style;
};
const raiseEvent = (name, args = {}) => {
  args.OriginalSource ??= controlSender;
  const listener = instance?.vnode.props?.[`on${name}`];
  if (name === 'Loaded' && listener) {
    for (const handler of Array.isArray(listener) ? listener : [listener]) handler(controlSender, args);
    return;
  }
  emit(name, controlSender, args);
  if (!listener) resolveXamlHandler(attrs[name], instance)?.(controlSender, args);
};

const GetItemValue = (item) => {
  const selectedValuePath = resolveXamlValue(props.SelectedValuePath, instance);
  if (selectedValuePath) return GetPathValue(item, selectedValuePath);
  return item;
};

const getItemKey = (item, index) => {
  if (item && typeof item === 'object') return item.Key ?? item.Id ?? item.id ?? index;
  return `${String(item)}-${index}`;
};

const FindItemIndex = (item) => resolvedItemsSource.value.findIndex((candidate) => Object.is(candidate, item));
const FindValueIndex = (value) => resolvedItemsSource.value.findIndex((item) => Object.is(GetItemValue(item), value));

const selectedLabel = computed(() => {
  if (currentSelectedItem.value !== undefined) return GetItemLabel(currentSelectedItem.value);
  return resolvedPlaceholderText.value || '';
});

const editableDisplayLabel = computed(() => currentText.value || selectedLabel.value);

const SetCurrentSelection = (index, selectedItem, updateText = true) => {
  currentSelectedIndex.value = index;
  currentSelectedItem.value = selectedItem;
  isCustomSelection = resolvedIsEditable.value && selectedItem !== undefined && index < 0;
  if (updateText) currentText.value = selectedItem === undefined ? '' : GetItemLabel(selectedItem);
};

const GetSelectionProperties = () => [resolvedSelectedIndex.value, resolvedSelectedItem.value, resolvedSelectedValue.value];
let lastSelectionProperties;
let pendingSelectionFromProperties = false;
const HaveSelectionPropertiesChanged = (values) => !lastSelectionProperties
  || values.some((value, index) => !Object.is(value, lastSelectionProperties[index]));

const SyncSelectionFromProperties = () => {
  let selectedIndex;
  let selectedItem;
  const values = GetSelectionProperties();
  const changedProperty = lastSelectionProperties ? values.findIndex((value, index) => !Object.is(value, lastSelectionProperties[index])) : -1;
  const request = changedProperty >= 0 ? changedProperty : values.findIndex(value => value !== undefined);
  lastSelectionProperties = values;
  pendingSelectionFromProperties = false;

  if (request === 0) {
    selectedIndex = resolvedSelectedIndex.value >= 0 && resolvedSelectedIndex.value < resolvedItemsSource.value.length ? resolvedSelectedIndex.value : -1;
    selectedItem = selectedIndex >= 0 ? resolvedItemsSource.value[selectedIndex] : undefined;
    pendingSelectionFromProperties = resolvedSelectedIndex.value >= 0 && selectedIndex < 0;
  } else if (request === 1) {
    selectedIndex = FindItemIndex(resolvedSelectedItem.value);
    selectedItem = resolvedSelectedItem.value === null ? undefined : resolvedSelectedItem.value;
    pendingSelectionFromProperties = selectedItem !== undefined && selectedIndex < 0 && !resolvedIsEditable.value;
  } else if (request === 2) {
    selectedIndex = FindValueIndex(resolvedSelectedValue.value);
    selectedItem = selectedIndex >= 0 ? resolvedItemsSource.value[selectedIndex] : undefined;
    pendingSelectionFromProperties = selectedIndex < 0;
  } else {
    return;
  }

  const oldItem = currentSelectedItem.value;
  const selectionChanged = selectedIndex !== currentSelectedIndex.value || !Object.is(oldItem, selectedItem);
  SetCurrentSelection(selectedIndex, selectedItem, resolvedText.value === undefined);
  if (selectionChanged && !pendingSelectionFromProperties) RaiseSelectionChanged(oldItem, selectedItem, selectedIndex);
};

const RaiseSelectionChanged = (oldItem, selectedItem, selectedIndex) => {
  pendingSelectionFromProperties = false;
  const selectedValue = selectedItem === undefined ? undefined : GetItemValue(selectedItem);
  updateXamlBinding(props.SelectedIndex, selectedIndex, instance);
  updateXamlBinding(props.SelectedItem, selectedItem, instance);
  updateXamlBinding(props.SelectedValue, selectedValue, instance);
  updateXamlBinding(props.Text, currentText.value, instance);
  emit('update:SelectedIndex', selectedIndex);
  emit('update:SelectedItem', selectedItem);
  emit('update:SelectedValue', selectedValue);
  emit('update:Text', currentText.value);
  lastSelectionProperties = GetSelectionProperties();
  raiseEvent('SelectionChanged', {
    AddedItems: selectedItem === undefined ? [] : [selectedItem],
    RemovedItems: oldItem === undefined ? [] : [oldItem],
    Handled: false
  });
};

const SetSelectedIndex = (index) => {
  const selectedIndex = index >= 0 && index < resolvedItemsSource.value.length ? index : -1;
  const selectedItem = selectedIndex >= 0 ? resolvedItemsSource.value[selectedIndex] : undefined;
  const oldItem = currentSelectedItem.value;
  pendingSelectionFromProperties = false;
  if (selectedIndex === currentSelectedIndex.value && Object.is(selectedItem, oldItem)) return;

  SetCurrentSelection(selectedIndex, selectedItem);
  RaiseSelectionChanged(oldItem, selectedItem, selectedIndex);
};

const SetSelectedItem = (item) => {
  const selectedItem = item === null ? undefined : item;
  const selectedIndex = FindItemIndex(selectedItem);
  if (selectedItem !== undefined && selectedIndex < 0 && !resolvedIsEditable.value) return;
  const oldItem = currentSelectedItem.value;
  pendingSelectionFromProperties = false;
  if (selectedIndex === currentSelectedIndex.value && Object.is(selectedItem, oldItem)) return;
  SetCurrentSelection(selectedIndex, selectedItem);
  RaiseSelectionChanged(oldItem, selectedItem, selectedIndex);
};

const SetText = (value) => {
  const next = value === null || value === undefined ? '' : String(value);
  if (currentText.value === next) return;
  currentText.value = next;
  updateXamlBinding(props.Text, currentText.value, instance);
  emit('update:Text', currentText.value);
};

const SetSelectedValue = (value) => SetSelectedIndex(FindValueIndex(value));



const GetItemLayoutHeight = (index) => {
  const element = itemRefs.get(index);
  if (!element) return DefaultComboBoxItemHeight;
  const style = window.getComputedStyle(element);
  return element.getBoundingClientRect().height
    + Number.parseFloat(style.marginTop || '0')
    + Number.parseFloat(style.marginBottom || '0');
};

// WinUI's selected-item faceplate alignment, using measured DOM rows and
// the final capped popup viewport. Touch uses its larger realized row sizes.
// Unlike the native carousel, the web scroll presenter remains a finite list.
const GetCenteredPopupLayout = (centerIndex, face, viewport, maximumHeight) => {
  const count = resolvedItemsSource.value.length;
  const fixed = virtualEnabled.value ? virtualRowHeight.value : 0;
  const heights = fixed ? [] : Array.from({ length: count }, (_, i) => GetItemLayoutHeight(i));
  const presenter = itemsPresenterRef.value;
  const popup = flyoutRef.value;
  const style = getComputedStyle(popup);
  const borderTop = parseFloat(style.borderTopWidth) || 0;
  const borderBottom = parseFloat(style.borderBottomWidth) || 0;
  const borderHeight = borderTop + borderBottom;
  const paddingTop = presenter ? parseFloat(getComputedStyle(presenter).paddingTop) || 0 : 4;
  const paddingBottom = presenter ? parseFloat(getComputedStyle(presenter).paddingBottom) || 0 : 4;
  const index = count ? Math.max(0, Math.min(count - 1, centerIndex)) : 0;
  const first = Math.max(0, Math.min(index - ComboBoxPopupMaxNumberOfItemsThatCanBeShownOnOneSide,
    count - ComboBoxPopupMaxNumberOfItems));
  const maxRows = fixed ? Math.min(count, ComboBoxPopupMaxNumberOfItems) * fixed : heights.slice(first, first + ComboBoxPopupMaxNumberOfItems).reduce((sum, h) => sum + h, 0);
  const total = fixed ? count * fixed + paddingTop + paddingBottom : heights.reduce((sum, h) => sum + h, paddingTop + paddingBottom);
  const natural = count ? maxRows + paddingTop + paddingBottom + borderHeight : face.height;
  const center = Math.max(viewport.top, Math.min(viewport.bottom, face.top + face.height / 2));
  const selected = itemRefs.get(index);
  const rowCenter = fixed ? paddingTop + (index + .5) * fixed : selected && presenter
    ? selected.getBoundingClientRect().top - presenter.getBoundingClientRect().top + selected.getBoundingClientRect().height / 2
    : paddingTop + heights.slice(0, index).reduce((sum, h) => sum + h, 0) + (heights[index] || face.height) / 2;
  const unscrolledY = center - borderTop - rowCenter;
  // Near window edges, limit the visible subset rather than detaching the
  // selected row from its faceplate. Leave the remaining rows scrollable.
  const maxHeightAtTop = total + borderHeight - Math.max(0, viewport.top - unscrolledY);
  const maxHeightAtBottom = viewport.bottom - Math.max(viewport.top, unscrolledY);
  const fit = count ? Math.min(maxHeightAtTop, maxHeightAtBottom) : natural;
  const outerHeight = Math.max(0, Math.min(natural, maximumHeight + borderHeight, viewport.bottom - viewport.top, fit));
  const innerHeight = Math.max(0, outerHeight - borderHeight);
  const maxScroll = Math.max(0, total - innerHeight);
  const minY = viewport.top, maxY = Math.max(minY, viewport.bottom - outerHeight);
  const low = Math.max(minY, unscrolledY), high = Math.min(maxY, unscrolledY + maxScroll);
  const middle = center - outerHeight / 2;
  const popupY = low <= high ? Math.max(low, Math.min(high, middle))
    : Math.max(minY, Math.min(maxY, unscrolledY));
  const verticalOffset = Math.max(0, Math.min(maxScroll, popupY - unscrolledY));
  return { popupY, outerHeight, verticalOffset };
};

const positionFlyout = async () => {
  if (!isOpen.value || !backgroundRef.value || !flyoutRef.value) return;
  // A re-position (scroll/resize) must not leave the enter clip at stale
  // coordinates or sizes; cancel it so the flyout shows fully again.
  flyoutAnimation.cancel();

  await nextTick();
  const comboBoxRect = backgroundRef.value.getBoundingClientRect();
  const rootWindowSize = { Width: window.innerWidth, Height: window.innerHeight };
  if (rootWindowSize.Width === 0 || rootWindowSize.Height === 0 || comboBoxRect.width === 0 || comboBoxRect.height === 0) return;

  const vv = window.visualViewport;
  const viewport = { top: Math.max(0, vv?.offsetTop ?? 0), bottom: Math.min(rootWindowSize.Height, (vv?.offsetTop ?? 0) + (vv?.height ?? rootWindowSize.Height)), left: Math.max(0, vv?.offsetLeft ?? 0), right: Math.min(rootWindowSize.Width, (vv?.offsetLeft ?? 0) + (vv?.width ?? rootWindowSize.Width)) };
  const viewportWidth = Math.max(0, viewport.right - viewport.left);
  const maximumDropDownHeight = Math.min(resolvedMaxDropDownHeight.value, viewport.bottom - viewport.top);
  const touchInput = inputDeviceTypeUsedToOpen.value === 'Touch';
  const desiredPopupMinWidth = Math.max(touchInput ? 240 : 80, comboBoxRect.width);
  const popupMinWidth = Math.min(viewportWidth, desiredPopupMinWidth);
  flyoutReady.value = false;
  flyoutStyle.value = {
    top: '0px',
    left: '0px',
    minWidth: `${popupMinWidth}px`,
    maxWidth: `${viewportWidth}px`,
    maxHeight: `${maximumDropDownHeight}px`,
    visibility: 'hidden'
  };

  if (virtualEnabled.value) {
    const index = Math.max(0, currentSelectedIndex.value);
    virtual.update(index * virtualRowHeight.value, maximumDropDownHeight, true);
  }
  await nextTick();
  const measuredWidth = Math.max(comboBoxRect.width, Math.min(flyoutRef.value.getBoundingClientRect().width, rootWindowSize.Width));
  let naturalWidth = measuredWidth;
  if (virtualEnabled.value) {
    const context = document.createElement('canvas').getContext('2d');
    const first = itemRefs.values().next().value;
    if (context && first) {
      context.font = getComputedStyle(first).font;
      for (const item of resolvedItemsSource.value) naturalWidth = Math.max(naturalWidth, context.measureText(GetItemLabel(item)).width + 44);
    }
  }
  const childWidth = Math.min(viewportWidth, Math.ceil(naturalWidth));
  const flowDirection = window.getComputedStyle(backgroundRef.value).direction;
  popupDirection.value = flowDirection;
  const alignedPopupLeft = flowDirection === 'rtl' ? comboBoxRect.right - childWidth : comboBoxRect.left;
  const popupLeft = Math.max(viewport.left, Math.min(alignedPopupLeft, viewport.right - childWidth));
  const layout = GetCenteredPopupLayout(currentSelectedIndex.value, comboBoxRect, viewport, maximumDropDownHeight);
  const popupTop = layout.popupY;
  const outerHeight = layout.outerHeight;
  openedUp.value = popupTop < comboBoxRect.top;
  flyoutStyle.value = {
    top: `${popupTop}px`,
    left: `${popupLeft}px`,
    width: `${Math.ceil(childWidth)}px`,
    minWidth: `${popupMinWidth}px`,
    maxWidth: `${viewportWidth}px`,
    height: `${outerHeight}px`,
    maxHeight: `${outerHeight}px`,
    visibility: 'visible'
  };

  await nextTick();
  // Set the scroll offset before painting the opening animation, rather than
  // animating through an incorrect initial row for 300ms.
  if (virtualEnabled.value) { virtual.update(layout.verticalOffset, layout.outerHeight, true); await nextTick(); }
  scrollViewerRef.value?.ChangeView(null, layout.verticalOffset, null, true);
  await nextTick();
  flyoutReady.value = true;
  if (resolvedItemsSource.value.length > 0) {
    flyoutAnimation.play();
    playOpacityAnimations(false);
  }
};

const schedulePositionFlyout = () => {
  if (!isOpen.value || positionFrame) return;
  positionFrame = window.requestAnimationFrame(() => {
    positionFrame = 0;
    positionFlyout();
  });
};

const onVisualViewportChange = () => schedulePositionFlyout();

const onWindowScroll = (event) => {
  if (flyoutRef.value?.contains(event.target)) return;
  schedulePositionFlyout();
};

const setOpen = async (value) => {
  if (value === isOpen.value || (value && !resolvedIsEnabled.value)) return;
  sound.play(value ? ElementSoundKind.Show : ElementSoundKind.Hide, comboRef.value);
  isOpen.value = value;
  updateXamlBinding(props.IsDropDownOpen, value, instance);

  if (value) {
    flyoutAnimation.cancel();
    cancelOpacityAnimations();
    isClosing.value = false;
    inputDeviceTypeUsedToOpen.value = lastInputDeviceType;
    flyoutReady.value = false;
    focusedIndex.value = currentSelectedIndex.value;
    openingSelectedItem = currentSelectedItem.value;
    raiseEvent('DropDownOpened');
    await nextTick();
    await positionFlyout();
  } else {
    flyoutAnimation.cancel();
    if (flyoutReady.value && flyoutRef.value) {
      isClosing.value = true;
      flyoutAnimation.playReverse();
      playOpacityAnimations(true);
      if (!flyoutAnimation.isPlaying.value) { isClosing.value = false; flyoutReady.value = false; }
    } else flyoutReady.value = false;
    focusedIndex.value = -1;
    hoveredIndex.value = -1;
    raiseEvent('DropDownClosed');
  }
};

const open = () => setOpen(true);
const close = () => setOpen(false);
const toggle = () => setOpen(!isOpen.value);

const focusCombo = () => {
  if (!resolvedIsEditable.value) {
    backgroundRef.value?.focus();
    return;
  }

  if (isEditing.value) {
    inputRef.value?.Focus();
  } else {
    backgroundRef.value?.querySelector('.win-combo-edit-display')?.focus();
  }
};

const focusEditableText = (selectText = false) => {
  inputRef.value?.Focus();
  if (selectText) inputRef.value?.SelectAll();
};

const beginEditing = () => {
  if (!resolvedIsEnabled.value) return;
  if (!isEditing.value) {
    editingRestoreItem = currentSelectedItem.value;
    editingRestoreText = currentText.value;
  }
  isEditing.value = true;
  nextTick(() => focusEditableText(true));
};

const endEditing = (restoreFocus = false) => {
  if (!isEditing.value) return;
  isEditing.value = false;
  if (restoreFocus) nextTick(focusCombo);
};

const toggleEditableDropDown = () => {
  if (isOpen.value) {
    SubmitText();
    return;
  }

  beginEditing();
  open();
};

const select = (index) => {
  if (!resolvedIsEnabled.value || !IsItemEnabled(resolvedItemsSource.value[index])) return;
  hoveredIndex.value = -1;
  SetSelectedIndex(index);
  isEditing.value = false;
  close();
  nextTick(focusCombo);
};

const itemIndexAtPoint = (event) => {
  const x = event.clientX;
  const y = event.clientY;
  for (const [index, item] of itemRefs) {
    if (!item) continue;
    const rect = item.getBoundingClientRect();
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return index;
  }
  return -1;
};

const onFlyoutPointerMove = (event) => {
  if (event.pointerType === 'touch') { hoveredIndex.value = -1; return; }
  const index = itemIndexAtPoint(event);
  hoveredIndex.value = index;
};
const onFlyoutPointerLeave = () => { hoveredIndex.value = -1; };
const onFlyoutPointerDown = (event) => { if (event.pointerType === 'touch') hoveredIndex.value = -1; };
const onDocumentPointerMove = (event) => {
  if (!isOpen.value || event.pointerType === 'touch') {
    if (event.pointerType === 'touch') hoveredIndex.value = -1;
    return;
  }
  const target = event.target;
  const inFlyout = flyoutRef.value?.contains(target)
    || (target instanceof Element && target.closest('.win-combo-flyout-hit-overlay'));
  hoveredIndex.value = inFlyout ? itemIndexAtPoint(event) : -1;
};

const onFlyoutClick = (event) => {
  if ((event.target instanceof Element) && event.target.closest('.win-combo-item')) return;
  const index = itemIndexAtPoint(event);
  if (index >= 0) select(index);
};

const onEditableTextChanged = () => {
  SetText(inputRef.value?.Text ?? currentText.value);
  if (isOpen.value && boolValue(resolveXamlValue(props.IsTextSearchEnabled, instance))) {
    const text = currentText.value.toLocaleLowerCase();
    const index = resolvedItemsSource.value.findIndex(item => IsItemEnabled(item) && GetItemLabel(item).toLocaleLowerCase().startsWith(text));
    focusedIndex.value = text ? index : -1;
    if (index >= 0 && resolveXamlValue(props.SelectionChangedTrigger, instance) === 'Always') SetSelectedIndex(index);
  }
};

const commitEditableText = () => {
  const text = currentText.value;
  const selectedIndex = resolvedItemsSource.value.findIndex((item) => GetItemLabel(item) === text);
  if (selectedIndex >= 0) {
    if (selectedIndex !== currentSelectedIndex.value) SetSelectedIndex(selectedIndex);
    isCustomSelection = false;
    return true;
  }

  if (!text.trim()) {
    if (currentSelectedItem.value !== undefined) SetSelectedItem(undefined);
    return true;
  }

  if (isCustomSelection && GetItemLabel(currentSelectedItem.value) === text) return true;

  const args = { Text: text, Handled: false };
  submittingText = true;
  try {
    raiseEvent('TextSubmitted', args);
  } finally {
    submittingText = false;
  }
  if (args.Handled) return true;

  // WinUI keeps an unmatched editable value as a custom SelectedItem. It is
  // intentionally outside ItemsSource and therefore has SelectedIndex -1.
  SetSelectedItem(text);
  return true;
};

const onEditableLostFocus = () => {
  nextTick(() => {
    if (!isEditing.value || submittingText) return;
    const activeElement = document.activeElement;
    if (backgroundRef.value?.contains(activeElement) || flyoutRef.value?.contains(activeElement)) return;
    commitEditableText();
    endEditing();
  });
};

// All ComboBox events carry the same dependency-property-shaped sender.
const controlSender = {};
Object.defineProperties(controlSender, {
  IsSynchronizedWithCurrentItem:{get:()=>currencySync.value,set:value=>{currencySync.value=value}},
  Element: { get: () => comboRef.value },
  Name: { get: () => attrs['data-xaml-ref'] ?? attrs['x:Name'] ?? attrs.Name ?? '' },
  TextBoxStyle:{get:()=>textBoxStyle.value,set:value=>{textBoxStyleOverride.value=value;updateXamlBinding(props.TextBoxStyle,value,instance)}},
  IsEnabled: { get: () => resolvedIsEnabled.value, set: value => { localIsEnabled.value = boolValue(value); updateXamlBinding(props.IsEnabled, boolValue(value), instance); } },
  Text: {
    get: () => currentText.value,
    set: SetText
  },
  SelectedIndex: {
    get: () => currentSelectedIndex.value,
    set: (value) => SetSelectedIndex(Number(value))
  },
  SelectedItem: {
    get: () => currentSelectedItem.value,
    set: SetSelectedItem
  },
  SelectedValue: {
    get: () => currentSelectedItem.value === undefined ? undefined : GetItemValue(currentSelectedItem.value),
    set: SetSelectedValue
  },
  IsDropDownOpen: {
    get: () => isOpen.value,
    set: (value) => setOpen(boolValue(value))
  },
  Items: { get: () => resolvedItemsSource.value },
  ItemsSource: { get: () => resolvedItemsSource.value },
  SelectionBoxItem: { get: () => currentSelectedItem.value },
  SelectionBoxItemTemplate: { get: () => templateValue(props.ItemTemplate) },
  Focus: { value: () => { focusCombo(); return resolvedIsEnabled.value; } }
});

const SubmitText = () => {
  commitEditableText();
  close();
  endEditing(true);
};

const CancelEditableText = (restoreFocus = true) => {
  if (isEditing.value) {
    SetSelectedItem(editingRestoreItem);
    SetText(editingRestoreText);
  }
  close();
  endEditing(restoreFocus);
};

const MoveSelection = (delta) => {
  if (resolvedItemsSource.value.length === 0) return;
  const nextIndex = Math.min(
    resolvedItemsSource.value.length - 1,
    Math.max(0, currentSelectedIndex.value < 0 ? (delta > 0 ? 0 : resolvedItemsSource.value.length - 1) : currentSelectedIndex.value + delta)
  );
  let enabledIndex = nextIndex;
  while (enabledIndex >= 0 && enabledIndex < resolvedItemsSource.value.length && !IsItemEnabled(resolvedItemsSource.value[enabledIndex])) enabledIndex += delta;
  if (enabledIndex >= 0 && enabledIndex < resolvedItemsSource.value.length) SetSelectedIndex(enabledIndex);
};

const FocusItem = async (index, direction = 1) => {
  if (resolvedItemsSource.value.length === 0) return;
  let boundedIndex = Math.min(resolvedItemsSource.value.length - 1, Math.max(0, index));
  while (boundedIndex >= 0 && boundedIndex < resolvedItemsSource.value.length && !IsItemEnabled(resolvedItemsSource.value[boundedIndex])) boundedIndex += direction;
  if (boundedIndex < 0 || boundedIndex >= resolvedItemsSource.value.length) return;
  focusedIndex.value = boundedIndex;
  if (resolveXamlValue(props.SelectionChangedTrigger, instance) === 'Always') SetSelectedIndex(boundedIndex);
  if (virtualEnabled.value) await realizeVirtualItem(boundedIndex);
  if (focusedIndex.value !== boundedIndex || !isOpen.value) return;
  itemRefs.get(boundedIndex)?.focus({ preventScroll: virtualEnabled.value });
  if (!virtualEnabled.value) itemRefs.get(boundedIndex)?.scrollIntoView({ block: 'nearest' });
};

const onButtonKeyDown = (event) => {
  if (!resolvedIsEnabled.value || event.defaultPrevented) return;
  if (ProcessTextSearch(event)) return;
  if (event.key === 'ArrowDown' && !event.altKey && !isOpen.value) {
    event.preventDefault();
    MoveSelection(1);
  } else if (event.key === 'ArrowUp' && !isOpen.value) {
    event.preventDefault();
    MoveSelection(-1);
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    SetSelectedIndex(event.key === 'Home' ? 0 : resolvedItemsSource.value.length - 1);
  } else if (event.key === 'ArrowDown' || event.key === 'F4' || event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    open();
    nextTick(() => FocusItem(currentSelectedIndex.value < 0 ? 0 : currentSelectedIndex.value));
  }
};

const onEditableDisplayKeyDown = (event) => {
  if (!resolvedIsEnabled.value || event.defaultPrevented) return;
  if (event.key === 'Enter' || event.key === 'F2' || event.key === ' ') {
    event.preventDefault();
    beginEditing();
  } else if (event.key === 'F4' || (event.altKey && event.key === 'ArrowDown')) {
    event.preventDefault();
    open();
    nextTick(() => FocusItem(currentSelectedIndex.value < 0 ? 0 : currentSelectedIndex.value));
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    beginEditing();
    open();
  } else if (event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
    event.preventDefault();
    beginEditing();
    SetText(event.key);
  }
};

const onEditableKeyDown = (event) => {
  if (event.defaultPrevented || event.isComposing || !resolvedIsEnabled.value) return;
  if (event.key === 'Enter') {
    event.preventDefault();
    SubmitText();
  } else if (event.key === 'Escape') {
    event.preventDefault();
    CancelEditableText();
  } else if (event.key === 'F4' || (event.altKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp'))) {
    event.preventDefault();
    if (isOpen.value) SubmitText(); else open();
  } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !isOpen.value) {
    event.preventDefault();
    open();
  } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && isOpen.value) {
    event.preventDefault();
    const next = Math.max(0, Math.min(resolvedItemsSource.value.length - 1, (focusedIndex.value >= 0 ? focusedIndex.value : currentSelectedIndex.value) + (event.key === 'ArrowDown' ? 1 : -1)));
    focusedIndex.value = next;
    if (next >= 0 && IsItemEnabled(resolvedItemsSource.value[next])) {
      SetText(GetItemLabel(resolvedItemsSource.value[next]));
      if (resolveXamlValue(props.SelectionChangedTrigger, instance) === 'Always') SetSelectedIndex(next);
      if (virtualEnabled.value) void realizeVirtualItem(next); else itemRefs.get(next)?.scrollIntoView({ block: 'nearest' });
    }
  } else if (event.key === 'Tab') {
    commitEditableText();
    close();
    endEditing();
  }
};

const onFlyoutKeyDown = (event) => {
  const activeIndex = [...itemRefs.entries()].find(([,element]) => element === document.activeElement)?.[0] ?? focusedIndex.value;
  if (ProcessTextSearch(event)) return;
  if (event.altKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
    event.preventDefault();
    close();
    nextTick(focusCombo);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    if (resolvedIsEditable.value) CancelEditableText();
    else { if (resolveXamlValue(props.SelectionChangedTrigger, instance) === 'Always') SetSelectedItem(openingSelectedItem); close(); }
    nextTick(focusCombo);
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    FocusItem(activeIndex < 0 ? 0 : activeIndex + 1);
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    FocusItem(activeIndex < 0 ? resolvedItemsSource.value.length - 1 : activeIndex - 1, -1);
  } else if (event.key === 'Home') {
    event.preventDefault();
    FocusItem(0);
  } else if (event.key === 'End') {
    event.preventDefault();
    FocusItem(resolvedItemsSource.value.length - 1, -1);
  } else if (event.key === 'PageDown' || event.key === 'PageUp') {
    event.preventDefault();
    const delta = event.key === 'PageDown' ? 1 : -1;
    const page = Math.max(1, Math.floor((flyoutRef.value?.clientHeight ?? 252) / DefaultComboBoxItemHeight));
    FocusItem(Math.max(0, activeIndex) + delta * page, delta);
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (activeIndex >= 0) select(activeIndex);
  } else if (event.key === 'F4' || (event.altKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp'))) {
    event.preventDefault();
    close();
    nextTick(focusCombo);
  } else if (event.key === 'Tab') {
    if (focusedIndex.value >= 0) SetSelectedIndex(focusedIndex.value);
    focusCombo();
    close();
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
  }
};
let openingSelectedItem;
let searchText = '';
let searchTimestamp = 0;
const ProcessTextSearch = event => {
  if (!boolValue(resolveXamlValue(props.IsTextSearchEnabled, instance)) || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.key.length !== 1 || event.key === ' ' && !searchText) return false;
  const now = Date.now();
  searchText = now - searchTimestamp > 1000 ? event.key : searchText + event.key;
  searchTimestamp = now;
  let index = resolvedItemsSource.value.findIndex(item => IsItemEnabled(item) && GetItemLabel(item).toLocaleLowerCase().startsWith(searchText.toLocaleLowerCase()));
  if (index < 0 && [...searchText].every(key => key.toLocaleLowerCase() === event.key.toLocaleLowerCase())) {
    searchText = event.key;
    const start = isOpen.value ? focusedIndex.value : currentSelectedIndex.value;
    for (let offset = 1; offset <= resolvedItemsSource.value.length; offset += 1) {
      const candidate = (Math.max(-1, start) + offset) % resolvedItemsSource.value.length;
      if (IsItemEnabled(resolvedItemsSource.value[candidate]) && GetItemLabel(resolvedItemsSource.value[candidate]).toLocaleLowerCase().startsWith(searchText.toLocaleLowerCase())) { index = candidate; break; }
    }
  }
  if (index >= 0) { if (isOpen.value) FocusItem(index); else SetSelectedIndex(index); }
  event.preventDefault();
  return true;
};
const onPointerWheelChanged = event => {
  if (!resolvedIsEnabled.value || isOpen.value || document.activeElement !== backgroundRef.value || event.deltaY === 0) return;
  event.preventDefault();
  MoveSelection(event.deltaY > 0 ? 1 : -1);
};

const setItemRef = (element, index) => {
  if (element) itemRefs.set(index, element); else itemRefs.delete(index);
};

const onPointerDown = (event) => {
  lastInputDeviceType = event.pointerType === 'touch' ? 'Touch' : 'Mouse';
};

const onInputKeyDown = (event) => {
  lastInputDeviceType = 'Keyboard';
  // Handle the embedded TextBox's native keys at the ComboBox boundary;
  // TextBox's multi-root template cannot inherit a DOM key listener.
  if (isEditing.value && event.target instanceof Element && event.target.closest('.win-textbox')) {
    onEditableKeyDown(event);
  } else if (event.key === 'Escape' && (isOpen.value || isEditing.value)) {
    event.preventDefault();
    if (resolvedIsEditable.value) CancelEditableText();
    else { if (resolveXamlValue(props.SelectionChangedTrigger, instance) === 'Always') SetSelectedItem(openingSelectedItem); close(); nextTick(focusCombo); }
  }
};

const onDocumentPointerDown = (event) => {
  const isInsideComboBox = comboRef.value?.contains(event.target);
  const isInsideFlyout = flyoutRef.value?.contains(event.target)
    || (isOpen.value && event.target instanceof Element && event.target.closest('.win-combo-flyout-hit-overlay'));

  if (isEditing.value && !isInsideComboBox && !isInsideFlyout && !submittingText) {
    commitEditableText();
    endEditing();
  }
  if (!isOpen.value || isInsideComboBox || isInsideFlyout) return;
  close();
};

watch(
  GetSelectionProperties,
  (values) => {
    if (HaveSelectionPropertiesChanged(values)) SyncSelectionFromProperties();
  },
  { immediate: true }
);

watch(
  () => resolvedItemsSource.value.slice(),
  (items, oldItems) => {
    // A collection update and a TwoWay selection request can arrive in either
    // order within the same tick. Apply the latest request before an old item
    // removal can write an empty selection back over it. Retry only unresolved
    // property requests, never a literal initial value after user selection.
    if (HaveSelectionPropertiesChanged(GetSelectionProperties()) || pendingSelectionFromProperties) SyncSelectionFromProperties();
    if (pendingSelectionFromProperties) {
      if (isOpen.value) nextTick(schedulePositionFlyout);
      return;
    }
    const selectedItem = currentSelectedItem.value;
    if (selectedItem !== undefined) {
      const index = items.findIndex((item) => Object.is(item, selectedItem));
      if (index < 0) {
        // Resource localization updates an inline x:String's content in the
        // same logical item position. Preserve the chosen item through its
        // XAML UID/key rather than treating the new label as a removed item.
        const oldIndex = oldItems?.findIndex((item) => Object.is(item, selectedItem));
        const inlineKey = isUsingInlineItems ? [...previousInlineStringKeys].find(([, itemIndex]) => itemIndex === oldIndex)?.[0] : undefined;
        const updatedIndex = inlineKey === undefined ? undefined : inlineStringKeys.get(inlineKey);
        if (updatedIndex !== undefined && items[updatedIndex] !== undefined) {
          SetCurrentSelection(updatedIndex, items[updatedIndex], resolvedText.value === undefined);
          RaiseSelectionChanged(selectedItem, items[updatedIndex], updatedIndex);
        } else if (!isCustomSelection) {
          SetCurrentSelection(-1, undefined, resolvedText.value === undefined);
          RaiseSelectionChanged(selectedItem, undefined, -1);
        }
      } else {
        const indexChanged = index !== currentSelectedIndex.value;
        SetCurrentSelection(index, selectedItem, resolvedText.value === undefined);
        if (indexChanged) {
          updateXamlBinding(props.SelectedIndex, index, instance);
        }
      }
    }
    if (isOpen.value) nextTick(schedulePositionFlyout);
  }
);

watch(resolvedText, (value) => {
  if (value !== undefined) currentText.value = String(value);
});

watch(resolvedIsDropDownOpen, (value) => {
  if (value !== undefined) setOpen(value);
});

watch(resolvedIsEnabled, (value) => {
  if (!value) {
    endEditing();
    close();
  }
});

watch(resolvedIsEditable, (value) => {
  if (!value) endEditing();
});

onMounted(() => {
  AnimatedGlyphInput.Attach(comboRef.value);
  resizeObserver = new ResizeObserver(schedulePositionFlyout);
  if (backgroundRef.value) resizeObserver.observe(backgroundRef.value);
  window.addEventListener('resize', schedulePositionFlyout);
  window.visualViewport?.addEventListener('resize', onVisualViewportChange);
  window.visualViewport?.addEventListener('scroll', onVisualViewportChange);
  window.addEventListener('scroll', onWindowScroll, true);
  document.addEventListener('pointerdown', onDocumentPointerDown);
  document.addEventListener('pointermove', onDocumentPointerMove, true);
  nextTick(() => {
    // Vue's case-insensitive emit diagnostic mistakes official Loaded for
    // an in-DOM listener. Dispatch the canonical handler without lowercasing.
    raiseEvent('Loaded');
  });
});

watch(resolvedIsEnabled, AnimatedGlyphInput.Refresh, { flush: 'post' });

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  flyoutAnimation.cancel();
  cancelOpacityAnimations();
  window.removeEventListener('resize', schedulePositionFlyout);
  window.visualViewport?.removeEventListener('resize', onVisualViewportChange);
  window.visualViewport?.removeEventListener('scroll', onVisualViewportChange);
  window.removeEventListener('scroll', onWindowScroll, true);
  document.removeEventListener('pointerdown', onDocumentPointerDown);
  document.removeEventListener('pointermove', onDocumentPointerMove, true);
  if (positionFrame) window.cancelAnimationFrame(positionFrame);
});

provide(xamlScopeKey, { ...inject(xamlScopeKey, {}), props, ComboBoxScrollSettings, SelectionBoxPadding, SelectionBoxOpacity, currentText, resolvedIsEnabled, resolvedPlaceholderText, resolvedHeader, resolvedHeaderTemplate, resolvedDescription, onEditableTextChanged, onEditableLostFocus });
const currencySync=useSelectorCurrency(props,instance,()=>resolveXamlValue(props.ItemsSource,instance),()=>resolvedItemsSource.value,()=>currentSelectedIndex.value,index=>SetSelectedIndex(index));
defineExpose(controlSender);

</script>

<style>
.win-combo-box {
  --combo-selection-padding: var(--ComboBoxPadding, 5px 0 7px 12px);
  position: relative;
  display: inline-grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(var(--ComboBoxMinHeight, 32px), 1fr) auto;
  box-sizing: border-box;
  max-width: 100%;
  min-width: 64px;
  vertical-align: top;
  color: var(--TextFillColorPrimaryBrush);
  font-family: var(--ContentControlThemeFontFamily, "Segoe UI Variable", "Segoe UI", system-ui, sans-serif);
  font-size: var(--ControlContentThemeFontSize, 14px);
}

.win-combo-header {
  grid-row: 1;
  display: block;
  color: var(--ComboBoxHeaderForeground);
  font-size: var(--winui-font-Body-size);
  line-height: var(--winui-font-Body-line);
}
.win-combo-description { grid-row: 3; color: var(--SystemControlDescriptionTextForegroundBrush); font-size: var(--winui-font-Caption-size); line-height: var(--winui-font-Caption-line); }

.win-combo-btn {
  grid-row: 2;
  grid-column: 1;
  position: relative;
  appearance: none;
  box-sizing: border-box;
  width: 100%;
  min-width: var(--ComboBoxThemeMinWidth, 64px);
  min-height: var(--ComboBoxMinHeight, 32px);
  height: auto;
  padding: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 38px;
  gap: 0;
  align-items: stretch;
  text-align: left;
  font: inherit;
  color: var(--ComboBoxForeground);
  background: transparent;
  border: 0;
  border-radius: var(--ComboBoxCornerRadius, 4px);
  cursor: pointer;
  user-select: none;
  outline: none;
  transition: none;
  --ComboBoxBorderCurrent: var(--ComboBoxBorderBrush);
  --ComboBoxBorderSideCurrent: var(--ComboBoxBorderSide);
  --ComboBoxBorderTopCurrent: var(--ComboBoxBorderTop);
  --ComboBoxBorderBottomCurrent: var(--ComboBoxBorderBottom);
  --ComboBoxBackgroundCurrent: var(--ComboBoxBackground);
  --ComboBoxPlaceholderCurrent: var(--ComboBoxPlaceHolderForeground);
}
.win-combo-background { position: absolute; inset: 0; box-sizing: border-box; border: var(--ComboBoxBorderThemeThickness, 1px) solid transparent; border-radius: inherit; background: var(--ComboBoxBackgroundCurrent); background-clip: padding-box; pointer-events: none; }
.win-combo-btn::after, .win-combo-editable::after {
  content: ''; position: absolute; inset: 0; box-sizing: border-box;
  border-style: solid; border-width: var(--ComboBoxBorderThemeThickness, 1px);
  border-color: var(--ComboBoxBorderSideCurrent);
  border-top-color: var(--ComboBoxBorderTopCurrent);
  border-bottom-color: var(--ComboBoxBorderBottomCurrent);
  border-radius: inherit; pointer-events: none;
}

.win-combo-btn:hover {
  --ComboBoxBorderCurrent: var(--ComboBoxBorderBrushPointerOver);
  --ComboBoxBorderSideCurrent: var(--ComboBoxBorderSidePointerOver);
  --ComboBoxBorderTopCurrent: var(--ComboBoxBorderTopPointerOver);
  --ComboBoxBorderBottomCurrent: var(--ComboBoxBorderBottomPointerOver);
  --ComboBoxPlaceholderCurrent: var(--ComboBoxPlaceHolderForegroundPointerOver);
  --ComboBoxBackgroundCurrent: var(--ComboBoxBackgroundPointerOver);
  color: var(--ComboBoxForegroundPointerOver);
}

.win-combo-btn:active {
  --ComboBoxBorderCurrent: var(--ComboBoxBorderBrushPressed);
  --ComboBoxBorderSideCurrent: var(--ComboBoxBorderSidePressed);
  --ComboBoxBorderTopCurrent: var(--ComboBoxBorderTopPressed);
  --ComboBoxBorderBottomCurrent: var(--ComboBoxBorderBottomPressed);
  --ComboBoxPlaceholderCurrent: var(--ComboBoxPlaceHolderForegroundPressed);
  --ComboBoxBackgroundCurrent: var(--ComboBoxBackgroundPressed);
  color: var(--ComboBoxForegroundPressed);
}

.win-combo-btn:disabled {
  --ComboBoxBorderCurrent: var(--ComboBoxBorderBrushDisabled);
  --ComboBoxBorderSideCurrent: var(--ComboBoxBorderSideDisabled);
  --ComboBoxBorderTopCurrent: var(--ComboBoxBorderTopDisabled);
  --ComboBoxBorderBottomCurrent: var(--ComboBoxBorderBottomDisabled);
  --ComboBoxPlaceholderCurrent: var(--ComboBoxPlaceHolderForegroundDisabled);
  --ComboBoxBackgroundCurrent: var(--ComboBoxBackgroundDisabled);
  color: var(--ComboBoxForegroundDisabled);
  pointer-events: none;
}

/* HighlightBackground belongs to the background row, not the header. An
   absolutely positioned visual keeps all focus transitions out of measure. */
.win-combo-btn::before {
  content: '';
  position: absolute;
  inset: -4px;
  border: 2px solid var(--ComboBoxBackgroundBorderBrushFocused, var(--FocusStrokeColorOuterBrush));
  border-radius: var(--ComboBoxHiglightBorderCornerRadius, 7px);
  opacity: 0;
  pointer-events: none;
}

.win-combo-btn:focus-visible::before {
  opacity: 1;
}
html.winui-touch-input .win-combo-btn:focus-visible::before {
  /* ComboBox PointerFocused does not show the keyboard HighlightBackground. */
  opacity: 0;
}

.win-combo-box.is-drop-down-open .win-combo-btn::before {
  opacity: 0;
}
.win-combo-focus-pill { position: absolute; top: calc(50% - 8px); inset-inline-start: 1px; width: 3px; height: 16px; opacity: 0; z-index: 2; pointer-events: none; }
.win-combo-btn:focus-visible .win-combo-focus-pill { opacity: 1; }
html.winui-touch-input .win-combo-btn:focus-visible .win-combo-focus-pill { opacity: 0; }
.win-combo-box.is-drop-down-open .win-combo-focus-pill { opacity: 0; }

.win-combo-btn:active .win-combo-content.is-placeholder {
  color: var(--ComboBoxPlaceHolderForegroundPressed);
}

.win-combo-content {
  grid-row: 1;
  grid-column: 1;
  min-width: 0;
  position: relative;
  padding: 0;
  display: block;
  box-sizing: border-box;
  overflow: hidden;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.win-combo-content.is-placeholder {
  color: var(--ComboBoxPlaceholderCurrent);
}
.win-combo-placeholder { color: inherit; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.win-combo-content > * { min-width: 0; max-width: 100%; }

.win-combo-editable {
  position: relative;
  grid-row: 2;
  grid-column: 1;
  width: 100%;
  min-width: var(--ComboBoxThemeMinWidth, 64px);
  height: auto;
  min-height: var(--ComboBoxMinHeight, 32px);
  display: grid;
  grid-template-columns: minmax(0, 1fr) 38px;
  align-items: stretch;
  box-sizing: border-box;
  /* The display button's keyboard focus outline extends beyond the face. */
  overflow: visible;
  border-radius: var(--ComboBoxCornerRadius, 4px);
  --ComboBoxBorderCurrent: var(--ComboBoxBorderBrush);
  --ComboBoxBorderSideCurrent: var(--ComboBoxBorderSide);
  --ComboBoxBorderTopCurrent: var(--ComboBoxBorderTop);
  --ComboBoxBorderBottomCurrent: var(--ComboBoxBorderBottom);
  --ComboBoxBackgroundCurrent: var(--ComboBoxBackground);
}

.win-combo-editable::after { z-index: 4; }
.win-combo-edit-display::after { display: none; }

.win-combo-editable:hover {
  --ComboBoxBorderCurrent: var(--ComboBoxBorderBrushPointerOver);
  --ComboBoxBorderSideCurrent: var(--ComboBoxBorderSidePointerOver);
  --ComboBoxBorderTopCurrent: var(--ComboBoxBorderTopPointerOver);
  --ComboBoxBorderBottomCurrent: var(--ComboBoxBorderBottomPointerOver);
  --ComboBoxBackgroundCurrent: var(--ComboBoxBackgroundPointerOver);
}

.win-combo-box:not(.is-disabled) .win-combo-editable:hover:not(:active):not(.is-editing:focus-within)::after {
  border: 0;
  padding: var(--ComboBoxBorderThemeThickness, 1px);
  background: var(--ComboBoxEditorBorderBrush, var(--TextControlBorderBrush));
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
}

.win-combo-editable:active {
  --ComboBoxBorderCurrent: var(--ComboBoxBorderBrushPressed);
  --ComboBoxBorderSideCurrent: var(--ComboBoxBorderSidePressed);
  --ComboBoxBorderTopCurrent: var(--ComboBoxBorderTopPressed);
  --ComboBoxBorderBottomCurrent: var(--ComboBoxBorderBottomPressed);
  --ComboBoxBackgroundCurrent: var(--ComboBoxBackgroundPressed);
}

.win-combo-editable.is-editing:focus-within {
  --ComboBoxBorderCurrent: var(--ComboBoxBorderBrush);
  --ComboBoxBorderSideCurrent: var(--ComboBoxBorderSide);
  --ComboBoxBorderTopCurrent: var(--ComboBoxBorderTop);
  --ComboBoxBorderBottomCurrent: var(--ComboBoxBorderBottom);
  --ComboBoxBackgroundCurrent: var(--ComboBoxEditorBackgroundFocused, var(--TextControlBackgroundFocused));
}

.win-combo-edit-display {
  grid-row: 1;
  grid-column: 1 / -1;
}

.win-combo-textbox {
  grid-row: 1;
  grid-column: 1 / -1;
  width: 100%;
  min-width: 0;
  /* Official ComboBoxTextBoxStyle: one-pixel template margin plus
     11,5,38,6 padding, a 20px body line and a 32px minimum. The active
     row naturally measures 33px (32px when using the display presenter). */
  --ComboBoxEditorLineHeight: var(--winui-font-Body-line, 20px);
  --ComboBoxEditorTop: var(--ComboBoxEditorPaddingTop, 5px);
  --ComboBoxEditorBottom: var(--ComboBoxEditorPaddingBottom, 6px);
  --ComboBoxEditorHeight: max(var(--ComboBoxMinHeight, 32px), calc(var(--ComboBoxEditorLineHeight) + var(--ComboBoxEditorTop) + var(--ComboBoxEditorBottom) + 2px));
  height: var(--ComboBoxEditorHeight);
  min-height: var(--ComboBoxEditorHeight);
  z-index: 1;
}
.win-combo-textbox .win-textbox-header, .win-combo-textbox .win-textbox-focus-border { display: none !important; }
/* The actual editable template uses an input-active background and the TextBox
   focus brush. Only that special focused state has the straight accent band. */
.win-combo-editable.is-editing:focus-within::after {
  border: 0;
  padding: var(--ComboBoxBorderThemeThickness, 1px);
  padding-bottom: max(2px, var(--ComboBoxBottomStrokeThickness, 1px));
  background: var(--TextControlBorderBrushFocused);
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
}
.win-combo-textbox.win-textbox {
  /* The ComboBox owns the single background/border, including focused state. */
  --textbox-background: transparent;
  --textbox-background-focused: transparent;
  --textbox-background-pointer-over: transparent;
  --textbox-background-disabled: transparent;
}

.win-combo-textbox.win-textbox .win-textbox-border {
  height: var(--ComboBoxEditorHeight);
  min-height: var(--ComboBoxEditorHeight);
  background: transparent !important;
  border-color: transparent;
  border-radius: var(--ComboBoxCornerRadius, 4px);
}

.win-combo-textbox .win-textbox-content {
  height: calc(var(--ComboBoxEditorHeight) - 2px);
  min-height: calc(var(--ComboBoxEditorHeight) - 2px);
}

.win-combo-textbox .win-textbox-field {
  height: calc(var(--ComboBoxEditorHeight) - 2px);
  min-height: 0;
  padding: var(--ComboBoxEditableTextPadding, 5px 38px 6px 11px);
  line-height: var(--ComboBoxEditorLineHeight);
  font-family: var(--ContentControlThemeFontFamily, "Segoe UI Variable", "Segoe UI", system-ui, sans-serif);
}

.win-combo-drop-down-button {
  grid-row: 1;
  grid-column: 2;
  z-index: 1;
  align-self: stretch;
  appearance: none;
  width: 30px;
  min-width: 30px;
  height: auto;
  min-height: 0;
  margin: 4px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--TextFillColorSecondaryBrush);
  background: transparent;
  border: 0;
  border-radius: 4px;
  box-sizing: border-box;
  flex: 0 0 30px;
  line-height: normal;
}

.win-combo-drop-down-button:hover {
  background: var(--ComboBoxDropDownBackgroundPointerOver);
}

.win-combo-drop-down-button:active {
  background: var(--ComboBoxDropDownBackgroundPointerPressed);
}
.win-combo-textbox:focus-within ~ .win-combo-drop-down-button:active { background: var(--ComboBoxFocusedDropDownBackgroundPointerPressed); }

.win-combo-chevron {
  grid-row: 1;
  grid-column: 2;
  z-index: 2;
  width: 12px;
  height: 12px;
  margin: 0 14px 0 0;
  place-self: center end;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  color: var(--TextFillColorSecondaryBrush);
  font-size: 0;
  line-height: 12px;
}

.win-combo-box.is-disabled {
  --ComboBoxHeaderForeground: var(--ComboBoxHeaderForegroundDisabled);
  color: var(--TextFillColorDisabledBrush);
}

.win-combo-box.is-disabled .win-combo-header,
.win-combo-box.is-disabled .win-combo-btn,
.win-combo-box.is-disabled .win-combo-chevron {
  color: var(--ComboBoxForegroundDisabled);
}
.win-combo-box.is-disabled .win-combo-header { color: var(--ComboBoxHeaderForegroundDisabled); }

.win-combo-box.is-disabled .win-combo-content.is-placeholder {
  color: var(--ComboBoxPlaceHolderForegroundDisabled);
}
.win-combo-box.is-disabled .win-combo-editable {
  --ComboBoxBorderCurrent: var(--ComboBoxBorderBrushDisabled);
  --ComboBoxBorderSideCurrent: var(--ComboBoxBorderSideDisabled);
  --ComboBoxBorderTopCurrent: var(--ComboBoxBorderTopDisabled);
  --ComboBoxBorderBottomCurrent: var(--ComboBoxBorderBottomDisabled);
  --ComboBoxBackgroundCurrent: var(--ComboBoxBackgroundDisabled);
  pointer-events: none;
}

.win-combo-overlay {
  position: fixed;
  inset: 0;
  z-index: 999;
  pointer-events: none;
}
.win-combo-overlay.is-visible { background: var(--ComboBoxLightDismissOverlayBackground, rgba(0, 0, 0, 0.2)); pointer-events: auto; }

.win-combo-flyout {
  position: fixed;
  z-index: 10001;
  width: max-content;
  min-width: 80px;
  box-sizing: border-box;
  overflow: visible;
  color: var(--ComboBoxDropDownForeground);
  isolation: isolate;
  background: transparent;
  border: 1px solid var(--ComboBoxDropDownBorderBrush);
  border-radius: var(--OverlayCornerRadius, 8px);
}
.win-combo-flyout-hit-root { height: 100%; max-height: inherit; overflow: hidden; border-radius: inherit; }
.win-combo-flyout.is-closing { pointer-events: none; }

/* The reveal clip belongs to the presenter for visual fidelity. During that
   short interval this sibling keeps the already-visible options hit-testable
   when the pointer was positioned over the popup before it finished opening. */
.win-combo-flyout-hit-overlay {
  position: fixed;
  z-index: 10002;
  box-sizing: border-box;
  pointer-events: auto;
  background: transparent;
}

.win-combo-flyout.edge-square-top {
  border-top-left-radius: 0;
  border-top-right-radius: 0;
}

.win-combo-flyout.edge-square-bottom {
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
}

.win-combo-scroll-viewer {
  width: 100%;
  height: 100%;
  max-height: inherit;
}

.win-combo-scroll-viewer .win-scroll-viewer-viewport {
  max-height: inherit;
}

.win-combo-scroll-viewer .scroll-content {
  min-width: 100%;
}

.win-combo-items-presenter {
  width: 100%;
  box-sizing: border-box;
  padding: 4px 0;
}

.win-combo-flyout.touch-input .win-combo-items-presenter {
  padding: 4px 0;
}

.win-combo-item {
  appearance: none;
  position: relative;
  width: 100%;
  min-width: max-content;
  margin: 0;
  padding: 0;
  display: flex;
  box-sizing: border-box;
  color: var(--ComboBoxItemForeground);
  background: transparent;
  border: 0;
  border-radius: 3px;
  cursor: pointer;
  font: inherit;
  line-height: 20px;
  text-align: start;
  white-space: nowrap;
}

.win-combo-item-layout {
  position: relative;
  width: calc(100% - 10px);
  min-height: 32px;
  margin: 2px 5px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  box-sizing: border-box;
  border-radius: 3px;
  background: var(--ComboBoxItemBackground);
}

.win-combo-virtual-text { margin: var(--ComboBoxItemThemePadding); align-self: start; }

.win-combo-item-content {
  min-width: 0;
  padding: 0;
  display: block;
  box-sizing: border-box;
  overflow: hidden;
  text-overflow: ellipsis;
}

.win-combo-flyout.touch-input .win-combo-item-layout {
  min-height: 44px;
}

.win-combo-flyout.touch-input { --ComboBoxItemThemePadding: 11px 11px 13px 11px; }

.win-combo-item:hover .win-combo-item-layout {
  color: var(--ComboBoxItemForegroundPointerOver);
  background: var(--ComboBoxItemBackgroundPointerOver);
}

.win-combo-item.hovered .win-combo-item-layout {
  color: var(--ComboBoxItemForegroundPointerOver);
  background: var(--ComboBoxItemBackgroundPointerOver);
}

.win-combo-item:active .win-combo-item-layout {
  color: var(--ComboBoxItemForegroundPressed);
  background: var(--ComboBoxItemBackgroundPressed);
}

.win-combo-item.selected .win-combo-item-layout {
  color: var(--ComboBoxItemForegroundSelected);
  background: var(--ComboBoxItemBackgroundSelected);
}

.win-combo-item.selected:hover .win-combo-item-layout {
  color: var(--ComboBoxItemForegroundSelectedPointerOver);
  background: var(--ComboBoxItemBackgroundSelectedPointerOver);
}
.win-combo-item.selected.hovered .win-combo-item-layout {
  color: var(--ComboBoxItemForegroundSelectedPointerOver);
  background: var(--ComboBoxItemBackgroundSelectedPointerOver);
}
.win-combo-item.selected:active .win-combo-item-layout { color: var(--ComboBoxItemForegroundSelectedPressed); background: var(--ComboBoxItemBackgroundSelectedPressed); }
.win-combo-item.is-disabled .win-combo-item-layout { color: var(--ComboBoxItemForegroundDisabled); background: var(--ComboBoxItemBackgroundDisabled); }
.win-combo-item.is-disabled.selected .win-combo-item-layout { color: var(--ComboBoxItemForegroundSelectedDisabled); background: var(--ComboBoxItemBackgroundSelectedDisabled); }

.win-combo-item:focus-visible {
  outline: 2px solid var(--TextFillColorPrimaryBrush);
  outline-offset: -2px;
}

.win-combo-item-pill {
  position: absolute;
  inset-inline-start: 1px;
  top: calc(50% - 8px);
  display: block;
  box-sizing: border-box;
  width: 3px;
  min-width: 3px;
  max-width: 3px;
  height: 16px;
  min-height: 16px;
  max-height: 16px;
  /* Keep a native 3×16 layout box; its paint child uses the common
     device-pixel rounding coordinator, with a non-clipping SVG paint surface, as ListView does. */
  z-index: 1;
  transform: none;
  transform-origin: center;
  transform-box: border-box;
  transition: transform 167ms cubic-bezier(0, 0, 0, 1);
  pointer-events: none;
}


.win-combo-item-pill svg, .win-combo-focus-pill svg {
  /* Snap the SVG surface itself. Extending a pixel-snapped rectangle outside
     a fractional-width SVG/view box can still clip on the composited edge. */
  position: absolute;
  top: 0;
  left: var(--win-pixel-offset, 0px);
  display: block;
  width: var(--win-pixel-size, 3px);
  height: 100%;
  overflow: visible;
}
.win-combo-item-pill .pill-center, .win-combo-focus-pill .pill-center {
  x: 0;
  y: 1.5px;
  width: 100%;
  height: 13px;
  fill: var(--ComboBoxItemPillFillBrush);
}
.win-combo-item-pill.pixel-rounded .pill-center, .win-combo-focus-pill.pixel-rounded .pill-center { shape-rendering: crispEdges; }
.win-combo-item-pill .pill-cap, .win-combo-focus-pill .pill-cap {
  cx: 50%;
  cy: 1.5px;
  rx: 50%;
  ry: 1.5px;
  fill: var(--ComboBoxItemPillFillBrush);
}
.win-combo-item-pill .pill-cap.end, .win-combo-focus-pill .pill-cap.end { cy: 14.5px; }

.win-combo-item.selected:active .win-combo-item-pill {
  transform: scaleY(0.625);
}

@media (forced-colors: active) {
  .win-combo-btn::after, .win-combo-editable::after { forced-color-adjust:none; }
}
</style>
