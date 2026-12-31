<template>
  <div
    ref="rootRef"
    class="win-textbox"
    v-bind="forwardedAttrs"
    :class="{
      'is-readonly': props.IsReadOnly,
      'is-disabled': isDisabled,
      'is-focused': isFocused,
      'is-hovered': isHovered,
      'candidate-window-bottom-edge': props.DesiredCandidateWindowAlignment === 'BottomEdge'
    }"
    :style="rootStyle">
    <div v-if="resolvedHeader || headerNodes.length" class="win-textbox-header">
      <HeaderOutlet />
    </div>

    <div
      class="win-textbox-border"
      v-acrylic-brush="backgroundStyle"
      :style="backgroundStyle"
      @pointerenter="onPointerEnter"
      @pointerdown="onPointerEnter"
      @pointerup="onPointerRelease"
      @pointercancel="onPointerLeave"
      @lostpointercapture="onPointerRelease"
      @pointerleave="onPointerLeave">
      <div class="win-textbox-focus-border" aria-hidden="true"></div>
      <div class="win-textbox-content">
        <FieldOutlet v-if="inputTemplate?.Field" />
        <template v-else>
          <ScrollViewer
            class="win-textbox-content-element"
            HorizontalScrollMode="{x:Bind ScrollSettings.HorizontalScrollMode, Mode=OneWay}"
            VerticalScrollMode="{x:Bind ScrollSettings.VerticalScrollMode, Mode=OneWay}"
            HorizontalScrollBarVisibility="{x:Bind ScrollSettings.HorizontalScrollBarVisibility, Mode=OneWay}"
            VerticalScrollBarVisibility="{x:Bind ScrollSettings.VerticalScrollBarVisibility, Mode=OneWay}"
            IsHorizontalRailEnabled="{x:Bind ScrollSettings.IsHorizontalRailEnabled, Mode=OneWay}"
            IsVerticalRailEnabled="{x:Bind ScrollSettings.IsVerticalRailEnabled, Mode=OneWay}"
            IsHorizontalScrollChainingEnabled="{x:Bind ScrollSettings.IsHorizontalScrollChainingEnabled, Mode=OneWay}"
            IsVerticalScrollChainingEnabled="{x:Bind ScrollSettings.IsVerticalScrollChainingEnabled, Mode=OneWay}"
            IsDeferredScrollingEnabled="{x:Bind ScrollSettings.IsDeferredScrollingEnabled, Mode=OneWay}"
            BringIntoViewOnFocusChange="{x:Bind ScrollSettings.BringIntoViewOnFocusChange, Mode=OneWay}"
            IsScrollInertiaEnabled="{x:Bind ScrollSettings.IsScrollInertiaEnabled, Mode=OneWay}"
            IsEnabled="{x:Bind TextBoxScrollEnabled, Mode=OneWay}"
            ZoomMode="Disabled"
            IsTabStop="False">
          <textarea
            v-if="props.AcceptsReturn"
            rows="1"
            ref="fieldRef"
            class="win-textbox-field win-textbox-textarea"
            :value="currentText"
            :placeholder="props.PlaceholderText"
            :readonly="props.IsReadOnly"
            :disabled="isDisabled"
            :maxlength="props.MaxLength > 0 ? props.MaxLength : undefined"
            :spellcheck="props.IsSpellCheckEnabled"
            :inputmode="inputMode"
            :dir="readingDirection"
            :autocomplete="props.IsTextPredictionEnabled ? 'on' : 'off'"
            :autocapitalize="textPredictionAttr"
            :autocorrect="textPredictionAttr"
            :style="fieldStyle"
            :aria-label="automationName"
            @input="onInput"
            @focus="sound.focus($event); onFocus()"
            @blur="onBlur"
            @keydown="onKeydown"
            @keyup="onKeyup"
            @paste="onPaste"
            @mousedown="preserveRightClickSelection"
            @contextmenu="onContextMenu"
            @select="onSelect"
            @pointerup="onSelectionPointerUp"
            @cut="onCuttingToClipboard"
            @copy="onCopyingToClipboard"
            @compositionstart="onCompositionStart"
            @compositionupdate="onCompositionChanged"
            @compositionend="onCompositionEnd"
            @pointerenter="onPointerEnter"
            @pointerleave="onPointerLeave" />

          <input
            v-else
            ref="fieldRef"
            class="win-textbox-field"
            :class="{ 'is-ime-anchor': imePreview }"
            type="text"
            :value="isComposing && fieldRef ? fieldRef.value : currentText"
            :placeholder="props.PlaceholderText"
            :readonly="props.IsReadOnly"
            :disabled="isDisabled"
            :maxlength="props.MaxLength > 0 ? props.MaxLength : undefined"
            :spellcheck="props.IsSpellCheckEnabled"
            :inputmode="inputMode"
            :dir="readingDirection"
            :autocomplete="props.IsTextPredictionEnabled ? 'on' : 'off'"
            :autocapitalize="textPredictionAttr"
            :autocorrect="textPredictionAttr"
            :style="fieldStyle"
            :aria-label="automationName"
            @input="onInput"
            @focus="sound.focus($event); onFocus()"
            @blur="onBlur"
            @keydown="onKeydown"
            @keyup="onKeyup"
            @paste="onPaste"
            @mousedown="preserveRightClickSelection"
            @contextmenu="onContextMenu"
            @select="onSelect"
            @pointerup="onSelectionPointerUp"
            @cut="onCuttingToClipboard"
            @copy="onCopyingToClipboard"
            @compositionstart="onCompositionStart"
            @compositionupdate="onCompositionChanged"
            @compositionend="onCompositionEnd"
            @pointerenter="onPointerEnter"
            @pointerleave="onPointerLeave" />
          <div
            v-if="imePreview"
            ref="imePreviewRef"
            class="win-textbox-ime-preview"
            :style="fieldStyle"
            aria-hidden="true"
            @pointerdown="imePreview = undefined">
            {{ imePreview.before }}<span class="win-textbox-ime-text">{{ imePreview.left }}<span class="win-textbox-ime-caret"></span>{{ imePreview.right }}</span>{{ imePreview.after }}
          </div>
          </ScrollViewer>
        </template>

        <button
          v-if="showDeleteButton"
          class="win-textbox-delete-button"
          type="button"
          :aria-label="t('text.clear-text')"
          v-bind="{ 'tooltipservice.tooltip': t('text.clear-text') }"
          @pointerdown.prevent
          @click="clearText">
          <span class="win-textbox-delete-button-layout">
            <span class="win-textbox-delete-glyph"></span>
          </span>
        </button>

        <ActionsOutlet v-if="inputTemplate?.Actions" />
      </div>
    </div>

    <div v-if="resolvedDescription || descriptionNodes.length" class="win-textbox-description">
      <DescriptionOutlet v-if="descriptionNodes.length" />
      <template v-else>{{ resolvedDescription }}</template>
    </div>

    <ContextMenu />
    <CustomFlyouts />
  </div>
</template>

<script lang="ts">
import { brushProperty } from './brushProperties';
import { textProperty, readTextProperty } from './xamlTextProperty';
const textBoxProperty = (name: string) => defineComponent({ name: `TextBox.${name}`, __textInputProperty: name, setup: () => () => null });
export const TextBoxHeader = textBoxProperty('Header');
export const TextBoxHeaderTemplate = textBoxProperty('HeaderTemplate');
export const TextBoxDescription = textBoxProperty('Description');
export const TextBoxContextFlyout = textBoxProperty('ContextFlyout');
export const TextBoxSelectionFlyout = textBoxProperty('SelectionFlyout');
export default { Text: textProperty('TextBox','Text'), TextProperty: 'Text' as const, Background: brushProperty('TextBox', 'Background'), Header: TextBoxHeader, HeaderTemplate: TextBoxHeaderTemplate, Description: TextBoxDescription, ContextFlyout: TextBoxContextFlyout, SelectionFlyout: TextBoxSelectionFlyout };
</script>

<script setup lang="ts">
import { useInteractionSound } from './useInteractionSound'
import { cloneVNode, computed, defineComponent, Fragment, h, getCurrentInstance, inject, nextTick, onBeforeUnmount, onMounted, provide, ref, useAttrs, useSlots, watch } from 'vue';
import type { CSSProperties } from 'vue';
import { textCommandFlyout } from './textCommandFlyout';
import { useI18n } from './i18n/index';
import { eventNames, normalizeXamlNodes, resolveXamlHandler, resolveXamlValue, updateXamlBinding, useXamlTargetValue, bindingOwner, sameXamlBindingInput, xamlBindingUpdateMode, xamlScopeKey } from './xamlRuntime';
import { textInputTemplateKey } from './textInputTemplate';
import { candidateWindowHost, observeCandidateWindow } from './candidateWindow';
import { alignment, cssLength, xamlThickness, xamlCornerRadius } from './layout';
import ScrollViewer from './ScrollViewer.vue';
import { scrollViewerTemplateBindings } from './scrollViewerTemplateBindings';
import { useAcrylicBrushStyle } from './AcrylicBrush';
import { vAcrylicBrush } from './acrylicBrushVisual';
import { contextRequestPoint, isContextHoldRelease, isHoverPointer } from './pointerInput';
import { useBrushProperty } from './brushProperties';
import { getVNodeChildren } from './CollectionProperties';
import ContentPresenter from './ContentPresenter.vue';
import { xamlResourceDictionaryKey } from './Page.vue';

defineOptions({ inheritAttrs: false });

const { t } = useI18n();
const instance = getCurrentInstance();
const sound = useInteractionSound()
const attrs = useAttrs();
const slots = useSlots();
const propertyNodes = (name: string) => {
  const collect = (nodes: ReturnType<NonNullable<typeof slots.default>>): ReturnType<NonNullable<typeof slots.default>> => nodes.flatMap(node => node.type === Fragment ? collect(getVNodeChildren(node)) : (node.type as { __textInputProperty?: string })?.__textInputProperty === name ? getVNodeChildren(node) : []);
  return normalizeXamlNodes(collect(slots.default?.() ?? []),instance);
};
const headerNodes = computed(() => propertyNodes('Header'));
const resources = inject<Record<string, unknown>>(xamlResourceDictionaryKey, {});
const headerTemplate = computed(() => {
  const declaration = propertyNodes('HeaderTemplate')[0];
  if (declaration) return declaration;
  const name = String(rawProps.HeaderTemplate ?? '').match(/^\{(?:StaticResource|ThemeResource)\s+([^}]+)\}$/)?.[1];
  return name && resources[name] ? resources[name] : resolveXamlValue(rawProps.HeaderTemplate, instance);
});
const descriptionNodes = computed(() => propertyNodes('Description'));
const HeaderOutlet = defineComponent({ setup: () => () => headerNodes.value.length ? h(Fragment,headerNodes.value)
  : h(ContentPresenter, { Content: resolvedHeader.value, ContentTemplate: headerTemplate.value }) });
const DescriptionOutlet = defineComponent({ setup: () => () => h(Fragment,descriptionNodes.value) });
const inputTemplate = inject(textInputTemplateKey, null);
const FieldOutlet = defineComponent({ setup: () => () => h(Fragment, [inputTemplate?.Field?.({ Focused: onFocus, Blurred: onBlur, PointerEntered: onPointerEnter, PointerExited: onPointerLeave })]) });
const ActionsOutlet = defineComponent({ setup: () => () => h(Fragment, [inputTemplate?.Actions?.()]) });
const forwardedAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([name]) => !name.startsWith('ScrollViewer.') && !eventNames.has(name) && !name.startsWith('AutomationProperties.'))));
const ScrollSettings = scrollViewerTemplateBindings(name => attrs[name], instance, {
  HorizontalScrollMode: 'Auto', VerticalScrollMode: 'Auto',
  HorizontalScrollBarVisibility: 'Hidden', VerticalScrollBarVisibility: 'Hidden',
  IsDeferredScrollingEnabled: false
});
const inheritedScrollTemplateScope = inject(xamlScopeKey, {});
provide(xamlScopeKey, Object.assign(Object.create(inheritedScrollTemplateScope), { ScrollSettings,
  TextBoxScrollEnabled: computed(() => !isDisabled.value)
}));

type TextAlignment = 'Left' | 'Center' | 'Right' | 'Justify';
type TextWrapping = 'NoWrap' | 'Wrap' | 'WrapWholeWords';
type CharacterCasing = 'Normal' | 'Lower' | 'Upper';
type CandidateWindowAlignment = 'Default' | 'BottomEdge';
type XamlExpression = `{${string}}`;
type TextBoxMenuCommand = 'cut' | 'copy' | 'paste' | 'undo' | 'redo' | 'selectAll';
type TextBoxMenuItem = {
  Text?: string;
  Background?: string | object;
  Icon?: string;
  Value?: TextBoxMenuCommand;
};

const rawProps = withDefaults(defineProps<{
  Text?: string;
  PlaceholderText?: string;
  Header?: unknown;
  HeaderTemplate?: unknown;
  ContextFlyout?: unknown;
  SelectionFlyout?: unknown;
  Description?: string;
  AcceptsReturn?: boolean | string;
  IsReadOnly?: boolean | string;
  IsEnabled?: boolean | string;
  ShowDeleteButton?: boolean | string;
  MaxLength?: number | string;
  TextWrapping?: TextWrapping | XamlExpression;
  TextAlignment?: TextAlignment | XamlExpression;
  HorizontalTextAlignment?: TextAlignment | XamlExpression;
  TextReadingOrder?: 'UseFlowDirection' | 'DetectFromContent' | 'Default' | XamlExpression;
  IsSpellCheckEnabled?: boolean | string;
  IsTextPredictionEnabled?: boolean | string;
  InputScope?: string;
  CharacterCasing?: CharacterCasing | XamlExpression;
  SelectionHighlightColor?: string;
  SelectionHighlightColorWhenNotFocused?: string;
  DesiredCandidateWindowAlignment?: CandidateWindowAlignment | XamlExpression;
  IsColorFontEnabled?: boolean | string;
  PreventKeyboardDisplayOnProgrammaticFocus?: boolean | string;

  FontFamily?: string;
  FontSize?: number | string;
  FontStyle?: string;
  FontWeight?: number | string;
  Foreground?: string;
  Background?: string | object;
  BorderBrush?: string;
  BorderThickness?: number | string;
  Padding?: number | string;
  CornerRadius?: number | string;
  PlaceholderForeground?: string;
  CharacterSpacing?: number | string;
  Width?: number | string;
  Height?: number | string;
  Margin?: number | string;
  HorizontalAlignment?: string;
  VerticalAlignment?: string;
  MinWidth?: number | string;
  MaxWidth?: number | string;
  MinHeight?: number | string;
  MaxHeight?: number | string;
}>(), {
  PlaceholderText: '',
  Background: '',
  Header: () => '',
  Description: '',
  AcceptsReturn: false,
  IsReadOnly: false,
  IsEnabled: true,
  ShowDeleteButton: true,
  MaxLength: 0,
  TextWrapping: 'NoWrap',
  TextAlignment: 'Left',
  TextReadingOrder: 'DetectFromContent',
  IsSpellCheckEnabled: true,
  IsTextPredictionEnabled: true,
  InputScope: 'Default',
  CharacterCasing: 'Normal',
  SelectionHighlightColor: '',
  SelectionHighlightColorWhenNotFocused: '',
  DesiredCandidateWindowAlignment: 'Default',
  IsColorFontEnabled: true,
  PreventKeyboardDisplayOnProgrammaticFocus: false,
  FontFamily: '',
  FontSize: '',
  FontStyle: 'Normal',
  FontWeight: '',
  Foreground: '',
  BorderBrush: '',
  BorderThickness: 1,
  Padding: '',
  CornerRadius: 4,
  PlaceholderForeground: '',
  CharacterSpacing: 0,
  Width: '',
  Height: '',
  Margin: '',
  HorizontalAlignment: '',
  VerticalAlignment: '',
  MinWidth: '',
  MaxWidth: '',
  MinHeight: '',
  MaxHeight: ''
});
const propertyOverrides = ref<Record<string, unknown>>({});
type BooleanProperty = 'AcceptsReturn' | 'IsReadOnly' | 'IsEnabled' | 'ShowDeleteButton' | 'IsSpellCheckEnabled' | 'IsTextPredictionEnabled' | 'IsColorFontEnabled' | 'PreventKeyboardDisplayOnProgrammaticFocus';
type ResolvedTextBoxProps = Omit<typeof rawProps, BooleanProperty | 'MaxLength' | 'CharacterSpacing' | 'TextWrapping' | 'TextAlignment' | 'CharacterCasing' | 'DesiredCandidateWindowAlignment'> & Record<BooleanProperty, boolean> & { MaxLength: number; CharacterSpacing: number; TextWrapping: TextWrapping; TextAlignment: TextAlignment; CharacterCasing: CharacterCasing; DesiredCandidateWindowAlignment: CandidateWindowAlignment };
const props = new Proxy(rawProps, { get: (target, property) => typeof property === 'string' && property in propertyOverrides.value
  ? propertyOverrides.value[property] : resolveXamlValue(Reflect.get(target, property), instance) }) as ResolvedTextBoxProps;
const propertyInput = (name: keyof typeof rawProps) => name in propertyOverrides.value ? propertyOverrides.value[name] : rawProps[name];
const resolvedHeader = useXamlTargetValue(() => propertyInput("Header"), instance);
const resolvedDescription = useXamlTargetValue(() => propertyInput("Description"), instance);
const automationName = computed(() => {
  const value = resolveXamlValue(attrs['AutomationProperties.Name'], instance) || resolvedHeader.value;
  return value === null || value === undefined ? undefined : String(value);
});
const textInput = computed((previous: unknown) => { const next=readTextProperty(slots.default?.() ?? [], 'Text', propertyInput('Text')); return sameXamlBindingInput(previous,next)?previous:next; });
const textSource = useXamlTargetValue(() => textInput.value, instance);
const editOwner = computed(() => bindingOwner(textInput.value, instance));
const resolvedText = computed(() => {
  const value = textSource.value;
  return value === undefined || value === null ? '' : String(value);
});

const emit = defineEmits<{
  'update:Text': [value: string];
  BeforeTextChanging: [args: { NewText: string; Cancel: boolean }];
  TextChanging: [args: { IsContentChanging: boolean }];
  TextChanged: [];
  SelectionChanged: [];
  SelectionChanging: [args: { SelectionStart: number; SelectionLength: number; Cancel: boolean }];
  GotFocus: [];
  LostFocus: [];
  KeyDown: [args: { Key: string; OriginalSource: HTMLElement | null; Handled: boolean }];
  Paste: [args: { Handled: boolean }];
  CuttingToClipboard: [args: { Handled: boolean }];
  CopyingToClipboard: [args: { Handled: boolean }];
  ContextMenuOpening: [args: { Handled: boolean; CursorLeft: number; CursorTop: number }];
  CandidateWindowBoundsChanged: [args: { Bounds: DOMRectReadOnly }];
  TextCompositionStarted: [];
  TextCompositionChanged: [];
  TextCompositionEnded: [];
}>();
const dispatch = (name: string, args?: unknown) => {
  const sender = instance?.exposeProxy ?? instance?.exposed ?? instance?.proxy;
  const eventArgs = args ?? { OriginalSource: fieldRef.value, Handled: false };
  const listener = instance?.vnode.props?.[`on${name}`];
  if (listener) {
    for (const handler of Array.isArray(listener) ? listener : [listener]) if (typeof handler === 'function') handler(sender, eventArgs);
  } else {
    (emit as (name: string, ...args: unknown[]) => void)(name, sender, eventArgs);
    resolveXamlHandler(attrs[name],instance)?.(sender,eventArgs);
  }
};

const rootRef = ref<HTMLElement | null>(null);
const naturalFieldWidth = ref(62);
const surfaceWidth = ref(0);
const naturalControlWidth = computed(() => naturalFieldWidth.value + 2 + (inputTemplate?.ActionsWidth?.() ?? 0) + (inputTemplate?.ReserveDeleteButtonWidth ?? 0));
watch(naturalControlWidth, width => inputTemplate?.DesiredWidthChanged?.(width), { immediate: true });
const fieldRef = ref<HTMLInputElement | HTMLTextAreaElement | null>(null);
let editorResizeObserver: ResizeObserver | undefined;
let caretFrame: number | undefined;
const isFocused = ref(false);
const isComposing = ref(false);
const imePreviewRef = ref<HTMLElement | null>(null);
const imePreview = ref<{ before: string; left: string; right: string; after: string }>();
let stopObservingCandidates: (() => void) | undefined;
let compositionKeyUpPending = false;
let pendingCompositionText: string | undefined;
const isHovered = ref(false);
const localText = ref(resolvedText.value);
const undoStack = ref<string[]>([]);
const redoStack = ref<string[]>([]);
const contextMenuOpen = ref(false);
const contextMenuRef = ref<any>(null);
const flyoutKind = ref<'Context' | 'Selection'>('Context');
const customContextFlyout = ref<any>(null);
const customSelectionFlyout = ref<any>(null);
const CustomFlyouts = defineComponent({ setup: () => () => h(Fragment, ['ContextFlyout', 'SelectionFlyout'].flatMap(name =>
  propertyNodes(name).map(node => cloneVNode(node, { ref: (control: unknown) => {
    if (name === 'ContextFlyout') customContextFlyout.value = control;
    else customSelectionFlyout.value = control;
  } }, true)))) });
let contextRequest = 0;
const isRestoringContextMenuFocus = ref(false);
const contextMenuAnchor = ref<DOMRect | {
  x: number;
  y: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
} | null>(null);
const contextSelection = ref({ start: 0, length: 0, text: '' });

// Text is a mutable dependency property. A XAML OneWay binding supplies its
// value but must still allow edits until the source changes again.
const currentText = computed(() => localText.value);
const isDisabled = computed(() => !props.IsEnabled);
const backgroundBrush = useBrushProperty('Background', () => props.Background, () => slots.default?.() ?? [], instance);
const backgroundStyle = useAcrylicBrushStyle(() => isDisabled.value || isFocused.value || isHovered.value
  ? undefined : backgroundBrush.value.value, instance);
const hasText = computed(() => currentText.value.length > 0);
const showDeleteButton = computed(() =>
  !inputTemplate?.HideDeleteButton && props.ShowDeleteButton && hasText.value && !props.AcceptsReturn && !props.IsReadOnly && props.IsEnabled && isFocused.value
    && surfaceWidth.value > (Number(props.FontSize) || 14) * 5
);

const inputMode = computed(() => {
  switch (props.InputScope) {
    case 'Number':
    case 'NumericPin':
    case 'Digits':
      return 'numeric';
    case 'TelephoneNumber':
      return 'tel';
    case 'EmailNameOrAddress':
    case 'EmailSmtpAddress':
      return 'email';
    case 'Url':
      return 'url';
    case 'Search':
      return 'search';
    case 'CurrencyAmount':
    case 'CurrencyAmountAndSymbol':
    case 'Decimal':
      return 'decimal';
    default:
      return 'text';
  }
});

const textPredictionAttr = computed(() => (props.IsTextPredictionEnabled ? 'on' : 'off'));

// Both WinUI alignment properties are aliases. Honor declaration order on
// initialization and the most recently updated property thereafter.
const alignmentOrder = Object.keys(instance?.vnode.props ?? {}).filter(name => name === 'TextAlignment' || name === 'HorizontalTextAlignment');
const alignmentSource = ref(alignmentOrder.at(-1) ?? 'TextAlignment');
watch(() => props.TextAlignment, () => { alignmentSource.value = 'TextAlignment'; }, { flush: 'sync' });
watch(() => props.HorizontalTextAlignment, () => { alignmentSource.value = 'HorizontalTextAlignment'; }, { flush: 'sync' });
const resolvedTextAlign = computed(() => String(alignmentSource.value === 'HorizontalTextAlignment' ? props.HorizontalTextAlignment ?? props.TextAlignment ?? 'Left' : props.TextAlignment ?? 'Left').toLowerCase());
const readingDirection = computed(() => props.TextReadingOrder === 'UseFlowDirection' || props.TextReadingOrder === 'Default' ? undefined : 'auto');

const cssSize = (value: number | string | undefined) => {
  if (value === undefined || value === '') return undefined;
  return cssLength(value);
};

const rootStyle = computed<CSSProperties & Record<string, string | number | undefined>>(() => {
  const style: CSSProperties & Record<string, string | number | undefined> = {};
  if (props.Padding !== '') style['--textbox-padding'] = xamlThickness(props.Padding);
  style['--textbox-natural-width'] = `${naturalFieldWidth.value}px`;
  style['--textbox-radius'] = xamlCornerRadius(resolveXamlValue(props.CornerRadius, instance));
  style['--textbox-border-thickness'] = xamlThickness(resolveXamlValue(props.BorderThickness, instance));
  const border = String(resolveXamlValue(props.BorderThickness, instance)).split(',').map(value => Number.parseFloat(value) || 0);
  style['--textbox-helper-margin-top'] = `${-(border[1] ?? border[0] ?? 1)}px`;
  style['--textbox-helper-margin-bottom'] = `${-(border[3] ?? border[1] ?? border[0] ?? 1)}px`;
  style['--textbox-helper-margin-right'] = `${-(border[2] ?? border[0] ?? 1)}px`;
  style['--textbox-helper-margin-left'] = `${-(border[0] ?? 1)}px`;
  if (props.BorderBrush) style['--textbox-border-override'] = String(resolveXamlValue(props.BorderBrush, instance));
  if (props.PlaceholderForeground) style['--textbox-placeholder-foreground-override'] = props.PlaceholderForeground;
  const selectionBrush = resolveXamlValue(props.SelectionHighlightColor, instance);
  if (typeof selectionBrush === 'string' && selectionBrush) style['--textbox-selection-background'] = selectionBrush;
  const inactiveSelectionBrush = resolveXamlValue(props.SelectionHighlightColorWhenNotFocused, instance);
  if (typeof inactiveSelectionBrush === 'string' && inactiveSelectionBrush) style['--textbox-selection-inactive-background'] = inactiveSelectionBrush;
  if (props.Width !== '') style.width = cssSize(props.Width);
  if (props.Height !== '') style.height = cssSize(props.Height);
  if (props.Margin !== '') style.margin = xamlThickness(props.Margin);
  if (props.HorizontalAlignment) style.justifySelf = alignment(props.HorizontalAlignment, 'horizontal');
  if (props.VerticalAlignment) style.alignSelf = alignment(props.VerticalAlignment, 'vertical');
  const minimum = cssSize(props.MinWidth === '' ? 64 : props.MinWidth);
  // Helper buttons occupy the existing input surface and do not change its
  // desired width when focus makes them visible.
  style.minWidth = minimum ? `min(max(${minimum}, ${naturalControlWidth.value}px), 100%)` : undefined;
  if (props.MaxWidth !== '') style.maxWidth = cssSize(props.MaxWidth);
  if (props.MinHeight !== '') style.minHeight = cssSize(props.MinHeight);
  if (props.MaxHeight !== '') style.maxHeight = cssSize(props.MaxHeight);
  return style;
});

const fieldStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = {
    textAlign: resolvedTextAlign.value as CSSProperties['textAlign']
  };

  if (props.FontFamily) style.fontFamily = props.FontFamily;
  if (props.FontSize !== '') style.fontSize = cssSize(props.FontSize);
  if (props.FontStyle && props.FontStyle !== 'Normal') style.fontStyle = props.FontStyle.toLowerCase();
  if (props.FontWeight !== '') style.fontWeight = ({ Normal: 400, SemiBold: 600, Bold: 700, Light: 300 } as Record<string, number>)[String(props.FontWeight)] ?? props.FontWeight;
  if (props.Foreground) style.color = props.Foreground;
  if (props.CharacterSpacing) style.letterSpacing = `${props.CharacterSpacing / 1000}em`;

  if (props.AcceptsReturn) {
    style.whiteSpace = props.TextWrapping === 'NoWrap' ? 'pre' : 'pre-wrap';
    style.overflowWrap = props.TextWrapping === 'WrapWholeWords' ? 'normal' : 'break-word';
  }

  return style;
});

const canUndo = computed(() => undoStack.value.length > 0);
const canRedo = computed(() => redoStack.value.length > 0);

const contextMenuItems = computed<TextBoxMenuItem[]>(() => {
  const items: TextBoxMenuItem[] = [];
  const hasSelection = contextSelection.value.length > 0;
  const hasText = currentText.value.length > 0;
  const canEdit = !props.IsReadOnly && props.IsEnabled;
  const canPaste = canEdit && typeof globalThis.navigator?.clipboard?.readText === 'function';

  if (hasSelection) {
    if (canEdit) items.push({ Text: t('text.cut'), Icon: '\uE8C6', Value: 'cut' });
    items.push({ Text: t('text.copy'), Icon: '\uE8C8', Value: 'copy' });
  }

  if (canPaste) {
    items.push({ Text: t('text.paste'), Icon: '\uE77F', Value: 'paste' });
  }

  if (canEdit && canUndo.value) {
    items.push({ Text: t('text.undo'), Icon: '\uE7A7', Value: 'undo' });
  }

  if (canEdit && canRedo.value) {
    items.push({ Text: t('text.redo'), Icon: '\uE7A6', Value: 'redo' });
  }

  if (hasText) {
    items.push({ Text: t('text.select-all'), Icon: '\uE8B3', Value: 'selectAll' });
  }

  return items;
});

const pushUndo = (previousText: string) => {
  if (undoStack.value.at(-1) === previousText) return;
  undoStack.value.push(previousText);
  redoStack.value = [];
};

let pendingTextSourceWrite = false;
let pendingOwner: unknown;
let pendingExpression: unknown;
const clearPendingWrite = () => {
  pendingTextSourceWrite = false;
  pendingOwner = pendingExpression = undefined;
};
const textBindingMode = () => xamlBindingUpdateMode(textInput.value, instance);
const commitTextSource = () => {
  const valid = pendingTextSourceWrite && sameXamlBindingInput(pendingExpression,textInput.value) && pendingOwner === editOwner.value;
  clearPendingWrite();
  if (valid) updateXamlBinding(textInput.value, currentText.value, instance);
};
const emitTextValue = (value: string, _reason: 'UserInput' | 'ProgrammaticChange', options: { undo?: boolean; fromSource?: boolean } = {}) => {
  const previous = currentText.value;
  if (previous === value) return;
  if (options.undo) pushUndo(previous);

  localText.value = value;
  dispatch('TextChanging', { IsContentChanging: true });
  emit('update:Text', value);
  const binding = textBindingMode();
  if (options.fromSource) clearPendingWrite();
  else if (binding?.twoWay && binding.trigger !== 'PropertyChanged') {
    pendingTextSourceWrite = true;
    pendingOwner = editOwner.value;
    pendingExpression = textInput.value;
    if (binding.trigger !== 'Explicit' && !isFocused.value) commitTextSource();
  } else updateXamlBinding(textInput.value, value, instance);
  dispatch('TextChanged');
};

const resizeTextarea = () => {
  const element = fieldRef.value;
  if (!element || imePreview.value) return;
  const viewport = element.closest('.win-scroll-viewer-viewport') as HTMLElement | null;
  if (!viewport || viewport.clientWidth === 0) return;
  const style = getComputedStyle(element);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  let contentWidth = 0;
  if (context) {
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    contentWidth = element.value.split('\n').reduce((maximum, line) => Math.max(maximum, context.measureText(line).width), 0);
  }
  const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
  if (context) {
    const placeholderWidth = context.measureText(String(props.PlaceholderText ?? '')).width;
    const spacing = (parseFloat(style.letterSpacing) || 0) * Math.max(0, (element.value || props.PlaceholderText || '').length - 1);
    naturalFieldWidth.value = Math.max(62, Math.ceil(Math.max(contentWidth, placeholderWidth) + spacing + padding + 1));
  }
  const canScrollHorizontally = ScrollSettings.HorizontalScrollMode !== 'Disabled' && ScrollSettings.HorizontalScrollBarVisibility !== 'Disabled';
  const wrap = props.AcceptsReturn && props.TextWrapping !== 'NoWrap';
  element.style.width = `${wrap || !canScrollHorizontally ? viewport.clientWidth : Math.max(viewport.clientWidth, Math.ceil(contentWidth + padding + 1))}px`;
  if (element instanceof HTMLTextAreaElement) {
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight}px`;
  }
  // The shared ScrollViewer owns scrolling. Native editing fields must not
  // retain a second, hidden scroll offset after browser caret navigation.
  element.scrollLeft = 0;
  element.scrollTop = 0;
};

const scrollCaretIntoView = () => {
  const element = fieldRef.value;
  if (!element || imePreview.value || document.activeElement !== element) return;
  const viewport = element.closest('.win-scroll-viewer-viewport') as HTMLElement | null;
  if (!viewport) return;
  const caretIndex = element.selectionDirection === 'backward' ? element.selectionStart : element.selectionEnd;
  const caret = getRectFromCharacterIndex(caretIndex ?? 0);
  const bounds = viewport.getBoundingClientRect();
  const style = getComputedStyle(element);
  const leftInset = parseFloat(style.paddingLeft) || 0;
  const topInset = parseFloat(style.paddingTop) || 0;
  if (ScrollSettings.HorizontalScrollMode !== 'Disabled' && ScrollSettings.HorizontalScrollBarVisibility !== 'Disabled') {
    if (caret.x < bounds.left + leftInset) viewport.scrollLeft += caret.x - bounds.left - leftInset;
    else if (caret.x + caret.width > bounds.right - 6) viewport.scrollLeft += caret.x + caret.width - bounds.right + 6;
  }
  if (ScrollSettings.VerticalScrollMode !== 'Disabled' && ScrollSettings.VerticalScrollBarVisibility !== 'Disabled') {
    if (caret.y < bounds.top + topInset) viewport.scrollTop += caret.y - bounds.top - topInset;
    else if (caret.y + caret.height > bounds.bottom - 6) viewport.scrollTop += caret.y + caret.height - bounds.bottom + 6;
  }
};
const scheduleCaretIntoView = () => {
  if (caretFrame !== undefined) cancelAnimationFrame(caretFrame);
  caretFrame = requestAnimationFrame(() => {
    caretFrame = undefined;
    resizeTextarea();
    scrollCaretIntoView();
  });
};

watch([textSource.bindingState, editOwner, textInput], ([,owner,expression], [,oldOwner,oldExpression]) => {
  const value = resolvedText.value;
  clearPendingWrite();
  if (owner !== oldOwner || (!sameXamlBindingInput(expression,oldExpression) && (xamlBindingUpdateMode(expression, instance) || xamlBindingUpdateMode(oldExpression, instance)))) {
    undoStack.value = [];
    redoStack.value = [];
    pendingCompositionText = undefined;
  }
  if (isComposing.value) { pendingCompositionText = value; return; }
  if (localText.value !== value) {
    emitTextValue(value, 'ProgrammaticChange', { fromSource: true });
  }
  void nextTick(resizeTextarea);
});
watch(rawProps, () => { propertyOverrides.value = {}; });
watch(isDisabled, disabled => {
  if (disabled) { isHovered.value = false; isFocused.value = false; contextMenuRef.value?.Hide?.(); fieldRef.value?.blur(); }
});

watch(() => [props.AcceptsReturn, props.TextWrapping, props.FontFamily, props.FontSize, props.FontWeight, props.CharacterSpacing], () => void nextTick(resizeTextarea));

const normalizeInput = (value: string) => {
  let nextValue = value;
  if (props.CharacterCasing === 'Upper') nextValue = nextValue.toUpperCase();
  if (props.CharacterCasing === 'Lower') nextValue = nextValue.toLowerCase();
  if (props.MaxLength > 0 && nextValue.length > props.MaxLength) {
    nextValue = nextValue.slice(0, props.MaxLength);
  }
  return nextValue;
};

const onInput = (event: Event) => {
  const element = event.target as HTMLInputElement | HTMLTextAreaElement;
  if (isComposing.value || (event as InputEvent).isComposing) {
    if (imePreview.value) updateImePreview(element);
    return;
  }
  const nextValue = normalizeInput(element.value);
  const beforeChangingArgs = { NewText: nextValue, Cancel: false };

  dispatch('BeforeTextChanging', beforeChangingArgs);
  if (beforeChangingArgs.Cancel) {
    element.value = currentText.value;
    return;
  }

  if (element.value !== nextValue) {
    element.value = nextValue;
  }

  emitTextValue(nextValue, 'UserInput', { undo: true });
  resizeTextarea();
  scheduleCaretIntoView();
};

const onFocus = () => {
  isFocused.value = true;
  requestCandidateWindowAlignment();
  dispatch('GotFocus');
  resizeTextarea();
  scheduleCaretIntoView();
};

const onBlur = () => {
  clearCandidateWindow();
  // A TextBox context menu is a logical child of the control even though its
  // flyout is teleported to body. Keep the TextBox focused until that flyout
  // closes and restores DOM focus to the editing field.
  if (contextMenuOpen.value || isRestoringContextMenuFocus.value) return;
  if (!isFocused.value) return;
  isFocused.value = false;
  requestCandidateWindowAlignment('Default');
  if (pendingTextSourceWrite && textBindingMode()?.trigger !== 'Explicit') commitTextSource();
  dispatch('LostFocus');
};

const applyLegacyCandidateWindowAlignment = () => {
  const field = fieldRef.value;
  if (!field) return;
  field.style.setProperty(
    '-ms-ime-align',
    props.DesiredCandidateWindowAlignment === 'BottomEdge' ? 'after' : 'auto'
  );
};

const requestCandidateWindowAlignment = (
  alignment: CandidateWindowAlignment = props.DesiredCandidateWindowAlignment
) => {
  applyLegacyCandidateWindowAlignment();
  const field = fieldRef.value;
  if (!field) return;
  const border = field.closest('.win-textbox-border') as HTMLElement | null;
  const rect = (border ?? field).getBoundingClientRect();
  const textEditControlBounds = {
    x: rect.x,
    y: rect.y,
    top: rect.top,
    bottom: rect.bottom,
    left: rect.left,
    right: rect.right,
    width: rect.width,
    height: rect.height
  };

  candidateWindowHost(window)?.postMessage?.({
    source: 'WinUIonWeb',
    type: 'desiredCandidateWindowAlignmentChanged',
    DesiredCandidateWindowAlignment: alignment,
    TextEditControlBounds: textEditControlBounds,
    devicePixelRatio: window.devicePixelRatio,
    visualViewport: window.visualViewport ? {
      offsetLeft: window.visualViewport.offsetLeft,
      offsetTop: window.visualViewport.offsetTop,
      scale: window.visualViewport.scale
    } : null
  });
};

// Chromium uses the native composition range to position the IME. Keep the
// focused input and its selection intact, but lay that range out at the lower
// left edge and paint the in-progress text separately until commit/cancel.
let compositionStart = 0;
let compositionSuffixLength = 0;
const updateImePreview = (field: HTMLInputElement | HTMLTextAreaElement) => {
  const value = field.value;
  const end = Math.max(compositionStart, value.length - compositionSuffixLength);
  const caret = Math.max(compositionStart, Math.min(field.selectionEnd ?? end, end));
  imePreview.value = {
    before: value.slice(0, compositionStart), left: value.slice(compositionStart, caret),
    right: value.slice(caret, end), after: value.slice(end)
  };
};

watch(imePreview, () => {
  const preview = imePreviewRef.value;
  const caret = preview?.querySelector<HTMLElement>('.win-textbox-ime-caret');
  if (!preview || !caret) return;
  const bounds = preview.getBoundingClientRect();
  const x = caret.getBoundingClientRect().left;
  if (x > bounds.right - 6) preview.scrollLeft += x - bounds.right + 6;
  else if (x < bounds.left + 10) preview.scrollLeft += x - bounds.left - 10;
}, { flush: 'post' });

const clearCandidateWindow = () => {
  stopObservingCandidates?.();
  stopObservingCandidates = undefined;
  imePreview.value = undefined;
};

const onCompositionStart = () => {
  clearCandidateWindow();
  isComposing.value = true;
  pendingCompositionText = undefined;
  const field = fieldRef.value;
  if (field instanceof HTMLInputElement && props.DesiredCandidateWindowAlignment === 'BottomEdge'
      && !CSS.supports('-ms-ime-align', 'after')) {
    compositionStart = field.selectionStart ?? 0;
    compositionSuffixLength = field.value.length - (field.selectionEnd ?? compositionStart);
    updateImePreview(field);
  }
  dismissTextMenus();
  dispatch('TextCompositionStarted');
  if (field && props.DesiredCandidateWindowAlignment === 'BottomEdge') {
    stopObservingCandidates = observeCandidateWindow(field, Bounds => dispatch('CandidateWindowBoundsChanged', { Bounds }));
  }
  requestCandidateWindowAlignment();
};

const onCompositionChanged = () => {
  requestCandidateWindowAlignment();
  dispatch('TextCompositionChanged');
};

const onCompositionEnd = () => {
  isComposing.value = false;
  clearCandidateWindow();
  const pending = pendingCompositionText;
  pendingCompositionText = undefined;
  if (pending !== undefined) {
    if (fieldRef.value) fieldRef.value.value = pending;
    emitTextValue(pending, 'ProgrammaticChange', { fromSource: true });
  } else if (fieldRef.value) onInput({ target: fieldRef.value } as unknown as Event);
  dispatch('TextCompositionEnded');
};

watch(() => props.DesiredCandidateWindowAlignment, () => {
  void nextTick(() => {
    applyLegacyCandidateWindowAlignment();
    if (isFocused.value) requestCandidateWindowAlignment();
  });
});

const onPointerEnter = (event: PointerEvent) => {
  isHovered.value = !isDisabled.value && (isHoverPointer(event) || event.type === 'pointerdown');
};

const onPointerRelease = (event: PointerEvent) => {
  if (!isHoverPointer(event)) isHovered.value = false;
};

const onPointerLeave = () => {
  isHovered.value = false;
};

const onKeydown = (event: KeyboardEvent) => {
  const compositionKey = isComposing.value || event.isComposing || event.keyCode === 229;
  if (!compositionKey) inputTemplate?.KeyDown?.(event);
  const args = { Key: event.key, OriginalSource: fieldRef.value, Handled: event.defaultPrevented };
  dispatch('KeyDown', args);
  if (args.Handled) { event.preventDefault(); return; }
  if (compositionKey) {
    compositionKeyUpPending = true;
    event.stopPropagation();
    return;
  }
  compositionKeyUpPending = false;
  if ((event.ctrlKey || event.metaKey) && !props.IsReadOnly) {
    if (event.key.toLowerCase() === 'z') { event.preventDefault(); event.shiftKey ? redo() : undo(); }
    if (event.key.toLowerCase() === 'y') { event.preventDefault(); redo(); }
  }
  if (event.key === 'Enter' && !props.AcceptsReturn) {
    event.preventDefault();
  }
  scheduleCaretIntoView();
};

const onKeyup = (event: KeyboardEvent) => {
  if (isComposing.value || event.isComposing || event.keyCode === 229 || compositionKeyUpPending) {
    compositionKeyUpPending = false;
    event.stopPropagation();
  }
};

const readSelection = () => {
  const element = fieldRef.value;
  if (!element) return { start: 0, length: 0, text: '' };
  const start = element.selectionStart ?? 0;
  const end = element.selectionEnd ?? 0;
  const normalizedStart = Math.min(start, end);
  const normalizedEnd = Math.max(start, end);
  return {
    start: normalizedStart,
    length: normalizedEnd - normalizedStart,
    text: element.value.substring(normalizedStart, normalizedEnd)
  };
};

const lastSelection = ref({ start: 0, length: 0, text: '' });
let restoringSelection = false;
const onSelect = () => {
  if (restoringSelection || isComposing.value) return;
  const selection = readSelection();
  if (selection.start === lastSelection.value.start && selection.length === lastSelection.value.length) return;
  const changingArgs = { SelectionStart: selection.start, SelectionLength: selection.length, Cancel: false };
  dispatch('SelectionChanging', changingArgs);
  if (changingArgs.Cancel) {
    restoringSelection = true;
    fieldRef.value?.setSelectionRange(lastSelection.value.start, lastSelection.value.start + lastSelection.value.length);
    queueMicrotask(() => { restoringSelection = false; });
    return;
  }
  lastSelection.value = selection;
  dispatch('SelectionChanged');
  scheduleCaretIntoView();
};

const onCuttingToClipboard = (event: ClipboardEvent) => {
  const args = { Handled: false };
  dispatch('CuttingToClipboard', args);
  if (args.Handled) event.preventDefault();
};

const onCopyingToClipboard = (event: ClipboardEvent) => {
  const args = { Handled: false };
  dispatch('CopyingToClipboard', args);
  if (args.Handled) event.preventDefault();
};

const onPaste = (event: ClipboardEvent) => {
  const args = { Handled: false };
  dispatch('Paste', args);
  if (args.Handled) event.preventDefault();
};

const readClipboardText = async () => {
  try {
    return await navigator.clipboard?.readText() ?? '';
  } catch {
    return '';
  }
};

const preserveRightClickSelection = (event: MouseEvent) => {
  if (event.button === 2 && readSelection().length) event.preventDefault();
};

const onContextMenu = async (event: MouseEvent) => {
  event.preventDefault();
  if (isDisabled.value) return;
  const args = { Handled: false, CursorLeft: event.offsetX, CursorTop: event.offsetY };
  dispatch('ContextMenuOpening', args);
  if (args.Handled || props.ContextFlyout === null) return;

  // WinUI focuses a TextBox from the pointer before opening its selection
  // menu. This also makes a second TextBox right-tapped while another menu is
  // closing become the popup's previous-focus target.
  fieldRef.value?.focus({ preventScroll: true });
  flyoutKind.value = 'Context';
  const custom = customContextFlyout.value ?? props.ContextFlyout;
  if (custom?.ShowAt && fieldRef.value) {
    void custom.ShowAt(fieldRef.value, { ContextPoint: contextRequestPoint(event, fieldRef.value) });
    return;
  }
  const request = ++contextRequest;
  contextMenuOpen.value = false;
  contextSelection.value = readSelection();
  if (request !== contextRequest || !fieldRef.value?.isConnected || isDisabled.value || document.activeElement !== fieldRef.value) return;

  if (!contextMenuItems.value.length) return;

  const x = event.clientX;
  const y = event.clientY;
  contextMenuAnchor.value = {
    x,
    y,
    top: y,
    bottom: y,
    left: x,
    right: x,
    width: 0,
    height: 0
  };
  isRestoringContextMenuFocus.value = true;
  contextMenuOpen.value = true;
  await nextTick();
  const target = fieldRef.value;
  if (target) void contextMenuRef.value?.ShowAt?.(target, { ContextPoint: contextRequestPoint(event, target) });
};

const onSelectionPointerUp = async (event: PointerEvent) => {
  if (isContextHoldRelease(event) || event.button !== 0 || !['touch', 'pen'].includes(event.pointerType) || isComposing.value || isDisabled.value || props.SelectionFlyout === null) return;
  contextSelection.value = readSelection();
  if (!contextSelection.value.length || !fieldRef.value) return;
  flyoutKind.value = 'Selection';
  const custom = customSelectionFlyout.value ?? props.SelectionFlyout;
  if (custom?.ShowAt) { void custom.ShowAt(fieldRef.value, { ShowMode: 'Transient' }); return; }
  const request = ++contextRequest;
  const selected = { ...contextSelection.value };
  await nextTick();
  const current = readSelection();
  if (request !== contextRequest || !fieldRef.value?.isConnected || document.activeElement !== fieldRef.value
    || current.start !== selected.start || current.length !== selected.length) return;
  contextMenuOpen.value = true;
  void contextMenuRef.value?.ShowAt?.(fieldRef.value, { ShowMode: 'Transient', Placement: 'TopEdgeAlignedLeft' });
};

const dismissTextMenus = () => {
  contextRequest++;
  contextMenuOpen.value = false;
  isRestoringContextMenuFocus.value = false;
  contextMenuRef.value?.Hide?.(false);
  customContextFlyout.value?.Hide?.(false);
  customSelectionFlyout.value?.Hide?.(false);
};
const isMenuTarget = (target: EventTarget | null) => target instanceof Element
  && !!target.closest('.win-commandbar-flyout,.win-menu-flyout,.win-flyout');
const isOwnedPopupTarget = (target: EventTarget | null) => {
  if (!(target instanceof Element) || !rootRef.value) return false;
  const numberPopup = target.closest('.win-number-compact-popup');
  if (numberPopup && rootRef.value.closest('.win-number-box')?.contains(document.activeElement)) return true;
  const suggestions = target.closest('.win-asb-popup');
  return !!suggestions && !!rootRef.value.closest('.win-auto-suggest-box')?.contains(document.activeElement);
};
const onDocumentPointerDown = (event: PointerEvent) => {
  const target = event.target as Node | null;
  if (!rootRef.value || !target) return;
  // A document listener sees the host for a field in a shadow tree.
  // Slotted editors are in the composed path but not in root.contains().
  const path = event.composedPath();
  if (path.includes(rootRef.value) || rootRef.value.contains(target)) {
    if (event.button === 0 && (path[0] ?? target) === fieldRef.value) dismissTextMenus();
    return;
  }
  if (isMenuTarget(event.target) || isOwnedPopupTarget(event.target)) return;
  dismissTextMenus();
  fieldRef.value?.blur();
  if (isFocused.value) onBlur();
};
const onDocumentFocusIn = (event: FocusEvent) => {
  if (rootRef.value && event.composedPath().includes(rootRef.value)) return;
  if (!rootRef.value?.contains(event.target as Node) && !isMenuTarget(event.target) && !isOwnedPopupTarget(event.target)) {
    dismissTextMenus();
    if (isFocused.value) onBlur();
  }
};

const clearText = () => {
  emitTextValue('', 'ProgrammaticChange', { undo: true });
  requestAnimationFrame(() => {
    fieldRef.value?.focus();
    resizeTextarea();
  });
};

const closeContextMenu = () => {
  contextRequest++;
  contextMenuOpen.value = false;
  contextMenuRef.value?.Hide?.();
  nextTick(() => {
    focus();
    requestAnimationFrame(() => {
      isRestoringContextMenuFocus.value = false;
    });
  });
};

const onContextMenuClosed = () => {
  // Closed follows the presenter's own focus decision. External dismissal or
  // another menu opening must not schedule a second focus restoration here.
  contextMenuOpen.value = false;
  isRestoringContextMenuFocus.value = false;
  if (document.activeElement !== fieldRef.value) onBlur();
};

const onContextMenuSelect = (item: TextBoxMenuItem) => {
  if (!item.Value) return;
  const command = item.Value;
  closeContextMenu();

  if (command === 'cut') cutContextSelectionToClipboard();
  if (command === 'copy') copyContextSelectionToClipboard();
  if (command === 'paste') void pasteFromClipboard();
  if (command === 'undo') undo();
  if (command === 'redo') redo();
  if (command === 'selectAll') selectAll();
};

const ContextMenu = textCommandFlyout(contextMenuRef, () => contextMenuItems.value, onContextMenuSelect, onContextMenuClosed,
  () => ({ ShowMode: flyoutKind.value === 'Selection' ? 'Transient' : 'Standard' }));

const focus = (options: FocusOptions = {}) => {
  fieldRef.value?.focus({
    preventScroll: props.PreventKeyboardDisplayOnProgrammaticFocus || options.preventScroll
  });
};

const selectAll = () => {
  fieldRef.value?.select();
  onSelect();
};

const select = (start: number, length: number) => {
  const element = fieldRef.value;
  if (!element) return;
  const selectionStart = Math.max(0, Math.min(start, element.value.length));
  const selectionEnd = Math.max(selectionStart, Math.min(selectionStart + length, element.value.length));
  element.setSelectionRange(selectionStart, selectionEnd);
  onSelect();
};

const getRectFromCharacterIndex = (index: number, trailingEdge = false) => {
  const element = fieldRef.value;
  if (!element || typeof document === 'undefined') {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  const rect = element.getBoundingClientRect();
  const computedStyle = getComputedStyle(element);
  const normalizedIndex = Math.max(0, Math.min(index, element.value.length));
  const lineHeight = parseFloat(computedStyle.lineHeight) || 20;
  // A measurement-only mirror uses the same text layout as the native editor,
  // including wrapping, explicit newlines, alignment and character spacing.
  const mirror = document.createElement('div');
  for (const name of ['fontFamily', 'fontSize', 'fontStyle', 'fontWeight', 'lineHeight', 'letterSpacing', 'textAlign', 'overflowWrap', 'wordBreak', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'boxSizing'] as const) mirror.style[name] = computedStyle[name];
  Object.assign(mirror.style, { position: 'fixed', visibility: 'hidden', pointerEvents: 'none', top: '0', left: '0', width: `${element.clientWidth}px`, whiteSpace: props.AcceptsReturn && props.TextWrapping !== 'NoWrap' ? 'pre-wrap' : 'pre' });
  mirror.textContent = element.value.slice(0, normalizedIndex);
  const marker = document.createElement('span');
  marker.textContent = '\u200b';
  mirror.append(marker);
  document.body.append(mirror);
  const caret = marker.getBoundingClientRect();
  const result = {
    x: rect.left + caret.left - element.scrollLeft + (trailingEdge ? 1 : 0),
    y: rect.top + caret.top - element.scrollTop,
    width: 1,
    height: lineHeight
  };
  mirror.remove();
  return result;
};

const replaceSelectedText = (replacement: string) => {
  const element = fieldRef.value;
  if (!element) return;
  const selection = readSelection();
  replaceTextRange(selection.start, selection.length, replacement);
};

const replaceTextRange = (start: number, length: number, replacement: string) => {
  const element = fieldRef.value;
  if (!element || props.IsReadOnly || isDisabled.value) return;
  const selectionStart = Math.max(0, Math.min(start, element.value.length));
  const selectionLength = Math.max(0, Math.min(length, element.value.length - selectionStart));
  const nextValue = normalizeInput(
    element.value.slice(0, selectionStart) + replacement + element.value.slice(selectionStart + selectionLength)
  );
  const before = { NewText: nextValue, Cancel: false };
  dispatch('BeforeTextChanging', before);
  if (before.Cancel) return;
  element.value = nextValue;
  emitTextValue(nextValue, 'ProgrammaticChange', { undo: true });
  requestAnimationFrame(resizeTextarea);
};

const undo = () => {
  if (props.IsReadOnly || isDisabled.value || !undoStack.value.length) return;
  const previous = undoStack.value.pop() ?? '';
  redoStack.value.push(currentText.value);
  emitTextValue(previous, 'ProgrammaticChange');
  requestAnimationFrame(resizeTextarea);
};

const redo = () => {
  if (props.IsReadOnly || isDisabled.value || !redoStack.value.length) return;
  const next = redoStack.value.pop() ?? '';
  undoStack.value.push(currentText.value);
  emitTextValue(next, 'ProgrammaticChange');
  requestAnimationFrame(resizeTextarea);
};

const copySelectionToClipboard = () => {
  const selection = readSelection();
  if (selection.text) void navigator.clipboard?.writeText(selection.text);
};

const cutSelectionToClipboard = () => {
  const selection = readSelection();
  if (!selection.text) return;
  void navigator.clipboard?.writeText(selection.text);
  replaceSelectedText('');
};

const pasteFromClipboard = async () => {
  const args = { Handled: false };
  dispatch('Paste', args);
  if (args.Handled || props.IsReadOnly || isDisabled.value) return;
  const text = await readClipboardText();
  if (text) replaceSelectedText(text);
};

const copyContextSelectionToClipboard = () => {
  const args = { Handled: false };
  dispatch('CopyingToClipboard', args);
  if (args.Handled) return;
  if (contextSelection.value.text) void navigator.clipboard?.writeText(contextSelection.value.text);
};

const cutContextSelectionToClipboard = () => {
  const args = { Handled: false };
  dispatch('CuttingToClipboard', args);
  if (args.Handled || props.IsReadOnly || isDisabled.value) return;
  if (!contextSelection.value.text) return;
  void navigator.clipboard?.writeText(contextSelection.value.text);
  replaceTextRange(contextSelection.value.start, contextSelection.value.length, '');
};

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown, true);
  document.addEventListener('focusin', onDocumentFocusIn, true);
  applyLegacyCandidateWindowAlignment();
  void nextTick(() => {
    resizeTextarea();
    const viewport = fieldRef.value?.closest('.win-scroll-viewer-viewport');
    editorResizeObserver = new ResizeObserver(() => {
      surfaceWidth.value = rootRef.value?.querySelector('.win-textbox-border')?.getBoundingClientRect().width ?? 0;
      resizeTextarea();
    });
    if (rootRef.value) editorResizeObserver.observe(rootRef.value);
    if (viewport) editorResizeObserver.observe(viewport);
  });
});

onBeforeUnmount(() => {
  clearCandidateWindow();
  document.removeEventListener('pointerdown', onDocumentPointerDown, true);
  document.removeEventListener('focusin', onDocumentFocusIn, true);
  contextRequest++;
  editorResizeObserver?.disconnect();
  if (caretFrame !== undefined) cancelAnimationFrame(caretFrame);
  if (isFocused.value) requestCandidateWindowAlignment('Default');
  undoStack.value = [];
  redoStack.value = [];
  contextMenuOpen.value = false;
  isRestoringContextMenuFocus.value = false;
});

defineExpose({
  GetBindingExpression(property: string) {
    const mode = textBindingMode();
    if (property !== 'Text' || !mode?.runtimeBinding) return null;
    const binding = textInput.value;
    const owner = editOwner.value;
    return { UpdateSource: () => {
      if (sameXamlBindingInput(textInput.value,binding) && editOwner.value === owner && mode.twoWay) commitTextSource();
    } };
  },
  get Element() { return fieldRef.value; },
  get HorizontalTextAlignment() { return (resolvedTextAlign.value[0]?.toUpperCase() + resolvedTextAlign.value.slice(1)) as TextAlignment; },
  set HorizontalTextAlignment(value: TextAlignment) { propertyOverrides.value.HorizontalTextAlignment = value; alignmentSource.value = 'HorizontalTextAlignment'; },
  get TextAlignment() { return (resolvedTextAlign.value[0]?.toUpperCase() + resolvedTextAlign.value.slice(1)) as TextAlignment; },
  set TextAlignment(value: TextAlignment) { propertyOverrides.value.TextAlignment = value; alignmentSource.value = 'TextAlignment'; },
  get IsEnabled() { return props.IsEnabled; }, set IsEnabled(value: boolean) { propertyOverrides.value.IsEnabled = value; },
  get IsReadOnly() { return props.IsReadOnly; }, set IsReadOnly(value: boolean) { propertyOverrides.value.IsReadOnly = value; },
  get AcceptsReturn() { return props.AcceptsReturn; }, set AcceptsReturn(value: boolean) { propertyOverrides.value.AcceptsReturn = value; },
  get TextWrapping() { return props.TextWrapping; }, set TextWrapping(value: TextWrapping) { propertyOverrides.value.TextWrapping = value; },
  get Text() {
    return currentText.value;
  },
  set Text(value: string) {
    const nextValue = value === undefined || value === null ? '' : String(value);
    if (nextValue === currentText.value) return;
    emitTextValue(nextValue, 'ProgrammaticChange');
    void nextTick(resizeTextarea);
  },
  Focus: focus,
  get ContextFlyout() { return props.ContextFlyout !== undefined ? props.ContextFlyout : customContextFlyout.value ?? contextMenuRef.value; },
  set ContextFlyout(value: unknown) { propertyOverrides.value.ContextFlyout = value; },
  get SelectionFlyout() { return props.SelectionFlyout !== undefined ? props.SelectionFlyout : customSelectionFlyout.value ?? contextMenuRef.value; },
  set SelectionFlyout(value: unknown) { propertyOverrides.value.SelectionFlyout = value; },
  SelectAll: selectAll,
  Select: select,
  GetRectFromCharacterIndex: getRectFromCharacterIndex,
  Undo: undo,
  Redo: redo,
  CopySelectionToClipboard: copySelectionToClipboard,
  CutSelectionToClipboard: cutSelectionToClipboard,
  PasteFromClipboard: pasteFromClipboard,
  get CanUndo() {
    return canUndo.value;
  },
  get CanRedo() {
    return canRedo.value;
  },
  get SelectedText() {
    return readSelection().text;
  },
  set SelectedText(value: string) {
    replaceSelectedText(value);
  },
  get SelectionStart() {
    return readSelection().start;
  },
  set SelectionStart(value: number) { select(value, readSelection().length); },
  get SelectionLength() {
    return readSelection().length;
  },
  set SelectionLength(value: number) { select(readSelection().start, value); }
});
</script>

<style scoped>
.win-textbox {
  --textbox-content-min-height: max(0px, calc(var(--TextControlThemeMinHeight, 32px) - 2px));
  --textbox-background: var(--TextControlBackground);
  --textbox-background-pointer-over: var(--TextControlBackgroundPointerOver);
  --textbox-background-pressed: var(--ControlFillColorTertiaryBrush);
  --textbox-background-focused: var(--TextControlBackgroundFocused);
  --textbox-background-disabled: var(--TextControlBackgroundDisabled);
  --textbox-border-normal: var(--textbox-border-override, var(--TextControlBorderBrush));
  --textbox-border-focused: var(--TextControlBorderBrushFocused);
  --textbox-foreground: var(--TextControlForeground);
  --textbox-foreground-pointer-over: var(--TextControlForegroundPointerOver);
  --textbox-foreground-focused: var(--TextControlForegroundFocused);
  --textbox-foreground-disabled: var(--TextControlForegroundDisabled);
  --textbox-placeholder-foreground: var(--textbox-placeholder-foreground-override, var(--TextControlPlaceholderForeground));
  --textbox-placeholder-foreground-pointer-over: var(--textbox-placeholder-foreground-override, var(--TextControlPlaceholderForegroundPointerOver));
  --textbox-placeholder-foreground-focused: var(--textbox-placeholder-foreground-override, var(--TextControlPlaceholderForegroundFocused));
  --textbox-placeholder-foreground-disabled: var(--TextControlPlaceholderForegroundDisabled);
  --textbox-button-background-pointer-over: var(--TextControlButtonBackgroundPointerOver);
  --textbox-button-background-pressed: var(--TextControlButtonBackgroundPressed);
  --textbox-button-foreground: var(--TextControlButtonForeground);
  --textbox-button-foreground-pointer-over: var(--TextControlButtonForegroundPointerOver);
  --textbox-button-foreground-pressed: var(--TextControlButtonForegroundPressed);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: auto;
  min-width: 64px;
  max-width: 100%;
}



.win-textbox-header {
  margin: var(--TextBoxTopHeaderMargin, 0 0 8px 0);
  color: var(--TextFillColorPrimaryBrush);
  font-size: var(--winui-font-Body-size);
  font-weight: var(--winui-font-Body-weight);
  line-height: var(--winui-font-Body-line);
}

.win-textbox-border {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: var(--TextControlThemeMinHeight, 32px);
  overflow: visible;
  background: var(--textbox-background);
  border: solid transparent;
  border-width: var(--textbox-border-thickness, 1px);
  background-clip: padding-box;
  border-radius: var(--textbox-radius, 4px);
  box-shadow: inset 0 0 0 transparent;
  box-sizing: border-box;
  flex: 1 1 auto;
}

/* Paint the actual XAML brush into the whole rounded stroke mask.
   The bottom contrast color is an absolute 1–2px gradient, not a CSS
   bottom-edge color extending around the entire corner arc. */
.win-textbox-focus-border {
  position: absolute;
  inset: var(--textbox-helper-margin-top,-1px) var(--textbox-helper-margin-right,-1px) var(--textbox-helper-margin-bottom,-1px) var(--textbox-helper-margin-left,-1px);
  z-index: 4;
  box-sizing: border-box;
  padding: var(--textbox-border-thickness,1px);
  background: var(--textbox-border-normal);
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
  pointer-events: none;
  border-radius: inherit;
}

.win-textbox.is-hovered:not(.is-disabled) .win-textbox-border {
  background: var(--textbox-background-pointer-over) padding-box;
}

.win-textbox.is-focused:not(.is-disabled) .win-textbox-border {
  background: var(--textbox-background-focused) padding-box;
}

.win-textbox.is-focused:not(.is-disabled) .win-textbox-focus-border {
  background: var(--textbox-border-focused);
  padding-bottom: max(2px,calc(-1 * var(--textbox-helper-margin-bottom,-1px)));
}

.win-textbox-content {
  display: flex;
  flex: 1 1 auto;
  align-items: stretch;
  min-width: 0;
  min-height: var(--textbox-content-min-height);
}

.win-textbox-content-element {
  flex: 1 1 0%;
  width: 0;
  min-width: 0;
  min-height: var(--textbox-content-min-height);
  max-height: 100%;
  overflow: hidden;
}

.win-textbox-field,
.win-textbox-ime-preview {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  padding: var(--textbox-padding, var(--TextControlThemePadding, 5px 6px 6px 10px));
  color: var(--TextControlForeground);
  background: transparent;
  border: 0;
  outline: 0;
  font-family: "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  font-size: var(--ControlContentThemeFontSize, 14px);
  line-height: normal;
  min-height: var(--textbox-content-min-height);
  user-select: text;
  display: block;
  overflow: hidden;
}

.win-textbox.candidate-window-bottom-edge .win-textbox-field {
  -ms-ime-align: after;
}

/* Keep a nonzero native caret height for the IME. Only its horizontal
   advance is compressed, including when the editor was scrolled. */
.win-textbox-field.is-ime-anchor {
  position: absolute;
  bottom: 0;
  left: 0;
  max-width: 100%;
  min-height: 0;
  padding: 0;
  transform-origin: left;
  transform: scaleX(0.0001);
  opacity: 0;
}

.win-textbox-ime-preview {
  white-space: pre;
  user-select: none;
  cursor: text;
}

.win-textbox-ime-text { text-decoration: underline dotted; }
.win-textbox-ime-caret { border-left: 1px solid currentColor; margin-right: -1px; }

.win-textbox-textarea {
  min-height: var(--textbox-content-min-height);
  height: auto;
  resize: none;
  overflow: hidden;
}

.win-textbox-delete-button {
  appearance: none;
  -webkit-appearance: none;
  align-self: stretch;
  position: relative;
  width: 30px;
  min-width: 30px;
  height: auto;
  min-height: 0;
  margin: var(--textbox-helper-margin-top, -1px) 0 var(--textbox-helper-margin-bottom, -1px);
  padding: 0;
  overflow: hidden;
  color: var(--TextControlButtonForeground);
  background: transparent;
  border: 0;
  border-radius: 0;
  cursor: pointer;
  flex: 0 0 30px;
  font: inherit;
  line-height: 1;
}

:deep(.win-textbox-action-button) {
  appearance: none;
  -webkit-appearance: none;
  align-self: stretch;
  position: relative;
  height: auto;
  min-height: 0;
  margin: var(--textbox-helper-margin-top, -1px) 0 var(--textbox-helper-margin-bottom, -1px);
  padding: 0;
  overflow: hidden;
  color: var(--TextControlButtonForeground);
  background: transparent;
  border: 0;
  border-radius: 0;
  cursor: pointer;
  font: inherit;
  line-height: 1;
}

:deep(.win-textbox-action-button:hover) {
  color: var(--textbox-button-foreground-pointer-over);
}

:deep(.win-textbox-action-button:active) {
  color: var(--TextControlButtonForegroundPressed);
}

:deep(.win-textbox-action-button:disabled) {
  color: var(--TextFillColorDisabledBrush, rgba(0, 0, 0, 0.36));
  cursor: default;
}

.win-textbox-delete-button-layout {
  position: absolute;
  inset: 4px 4px 4px 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 4px;
  box-sizing: border-box;
}

.win-textbox-delete-button,
:deep(.win-textbox-action-button) {
  display: block;
}

.win-textbox-delete-button:hover .win-textbox-delete-button-layout {
  background: var(--textbox-button-background-pointer-over);
}

.win-textbox-delete-button:hover {
  color: var(--textbox-button-foreground-pointer-over);
}

.win-textbox-delete-button:active .win-textbox-delete-button-layout {
  background: var(--textbox-button-background-pressed);
  color: var(--TextControlButtonForegroundPressed);
}

.win-textbox-delete-button:active {
  color: var(--TextControlButtonForegroundPressed);
}

.win-textbox-delete-glyph {
  display: block;
  font-size: 12px;
  line-height: 12px;
}

.win-textbox-field::placeholder {
  color: var(--textbox-placeholder-foreground);
  opacity: 1;
}

.win-textbox.is-hovered:not(.is-disabled) .win-textbox-field {
  color: var(--textbox-foreground-pointer-over);
}

.win-textbox.is-hovered:not(.is-disabled) .win-textbox-field::placeholder {
  color: var(--textbox-placeholder-foreground-pointer-over);
}

.win-textbox.is-focused:not(.is-disabled) .win-textbox-field,
.win-textbox.is-focused:not(.is-disabled) .win-textbox-ime-preview {
  color: var(--textbox-foreground-focused);
}

.win-textbox.is-focused:not(.is-disabled) .win-textbox-field::placeholder {
  color: var(--textbox-placeholder-foreground-focused);
}

.win-textbox-field::selection {
  background-color: var(--textbox-selection-background, var(--TextControlSelectionHighlightColor, Highlight));
  color: var(--TextOnAccentFillColorSelectedTextBrush, HighlightText);
}

@media (forced-colors: active) {
  .win-textbox-field::selection { background-color: Highlight; color: HighlightText; }
}

 .win-textbox:not(.is-focused) :deep(.win-textbox-field::selection) {
  background-color: var(--textbox-selection-inactive-background, transparent);
  color: inherit;
}

.win-textbox-description {
  margin-top: 6px;
  color: var(--TextFillColorSecondaryBrush, rgba(0, 0, 0, 0.62));
  font-size: var(--winui-font-Caption-size);
  line-height: var(--winui-font-Caption-line);
}

.win-textbox.is-disabled {
  pointer-events: none;
}

.win-textbox.is-disabled .win-textbox-border {
  background: var(--textbox-background-disabled) padding-box;
}
.win-textbox.is-disabled .win-textbox-focus-border {
  background: var(--textbox-border-override, var(--TextControlBorderBrushDisabled));
}

.win-textbox.is-disabled .win-textbox-header,
.win-textbox.is-disabled .win-textbox-description,
.win-textbox.is-disabled .win-textbox-field {
  color: var(--TextControlForegroundDisabled);
}

.win-textbox.is-disabled .win-textbox-field::placeholder {
  color: var(--textbox-placeholder-foreground-disabled);
}
@media (forced-colors: active) {
  .win-textbox-focus-border { forced-color-adjust: none; }
}
</style>
