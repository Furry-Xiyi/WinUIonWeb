<template>
  <span
    ref="rootRef"
    v-radial-gradient-foreground="Foreground"
    v-bind="textBlockAttrs"
    class="win-text-block"
    :class="[styleClass, attrs.class]"
    :style="textBlockStyle"
    @mousedown="preserveRightClickSelection"
    @contextmenu="onContextMenu"
    @copy="onCopyingToClipboard">
    <span v-if="!hasInlineContent" :style="opticalMargins" :class="{ 'win-text-block-empty-line': String(resolvedText ?? '') === '' }"><PlainText /></span>
    <InlineOutlet />
  </span>

  <ContextMenu v-if="resolvedIsTextSelectionEnabled" />
</template>

<script>
import { TextBlockInlines, TextBlockTextHighlighters } from './TextInline';
import { brushProperty } from './brushProperties';
import { textProperty } from './xamlTextProperty';
export default { Text:textProperty('TextBlock','Text'), Inlines:TextBlockInlines, TextHighlighters:TextBlockTextHighlighters, Foreground:brushProperty('TextBlock', 'Foreground') };
</script>

<script setup>
import { contextRequestPoint } from './pointerInput'
import { setTextSelectionOwner } from './nativeAppInteraction'
import { plainTextOpticalMargins } from './textOpticalMargins'
import { Comment, computed, defineComponent, Fragment, getCurrentInstance, h, inject, onBeforeUnmount, onMounted, onUpdated, reactive, ref, shallowRef, Text, toDisplayString, useAttrs, useSlots, watch } from 'vue';
import { typographyStyles as builtInTypography } from './typography';
import { textCommandFlyout } from './textCommandFlyout';
import { useI18n } from './i18n/index';
import { normalizeXamlNodes, resolveXamlValue, updateXamlBinding, originalXamlProps, useXamlTargetValue } from './xamlRuntime';
import { getToolTipServiceProperty } from './ToolTipServiceProperties';
import { xamlResourceDictionaryKey } from './Page.vue';
import { getVNodeChildren } from './CollectionProperties';
import { createTextHighlights, readTextHighlighters, textBrush, textContentNodes, textFontWeight, textPosition } from './TextInline';
import { isTextProperty, readTextProperty } from './xamlTextProperty';
import { isBrushProperty, useBrushProperty } from './brushProperties';
import { isGradientBrush } from './RadialGradientVisual';
import { isImageBrush } from './ImageBrush';
import { vRadialGradientForeground } from './radialGradientForeground';

const { t } = useI18n();
const emit = defineEmits(['SelectionChanged', 'ContextMenuOpening', 'IsTextTrimmedChanged', 'update:Foreground']);

defineOptions({
  inheritAttrs: false
});

const props = defineProps({
  Text: { type: [String, Number], default: '' },
  Style: { type: String, default: '' },
  CharacterSpacing: { type: [String, Number], default: '' },
  FontFamily: { type: String, default: '' },
  FontSize: { type: [String, Number], default: '' },
  FontStretch: { type: String, default: '' },
  FontStyle: { type: String, default: '' },
  FontWeight: { type: [String, Number], default: '' },
  Foreground: { type: [String,Object], default: '' },
  HorizontalTextAlignment: { type: String, default: '' },
  IsColorFontEnabled: { type: Boolean, default: true },
  IsTextSelectionEnabled: { type: [Boolean, String], default: false },
  IsTextScaleFactorEnabled: { type: [Boolean, String], default: true },
  LineHeight: { type: [String, Number], default: '' },
  LineStackingStrategy: { type: String, default: '' },
  Margin: { type: String, default: '' },
  MaxLines: { type: [String, Number], default: '' },
  OpticalMarginAlignment: { type: String, default: '' },
  Padding: { type: String, default: '' },
  SelectionFlyout: { type: [String, Object], default: '' },
  SelectionHighlightColor: { type: [String,Object], default: '' },
  TextAlignment: { type: String, default: '' },
  TextDecorations: { type: String, default: '' },
  TextLineBounds: { type: String, default: '' },
  TextReadingOrder: { type: String, default: '' },
  TextTrimming: { type: String, default: '' },
  TextWrapping: { type: String, default: '' },
  FlowDirection: { type: String, default: 'LeftToRight' },
  Width: { type: [String, Number], default: '' },
  Height: { type: [String, Number], default: '' },
  MinWidth: { type: [String, Number], default: '' },
  MinHeight: { type: [String, Number], default: '' },
  MaxWidth: { type: [String, Number], default: '' },
  MaxHeight: { type: [String, Number], default: '' },
  HorizontalAlignment: { type: String, default: '' },
  VerticalAlignment: { type: String, default: '' },
  Visibility: { type: String, default: 'Visible' },
  Opacity: { type: [String, Number], default: '' }
});

const attrs = useAttrs();
const slots = useSlots();
const contentNodes = () => textContentNodes(slots.default?.() ?? [], 'Inlines').filter(node => !isBrushProperty(node) && !isTextProperty(node));
const hasInlineContent = computed(() => {
  const containsInline = (nodes) => nodes.some(node => {
    if (getToolTipServiceProperty(node) || node.type === Comment) return false;
    if (node.type === Text) return String(node.children ?? '').trim() !== '';
    if (node.type === Fragment && Array.isArray(node.children)) return containsInline(node.children);
    return true;
  });
  return containsInline(contentNodes());
});
const instance = getCurrentInstance();
// Keep a Text vnode so Vue updates nodeValue in place. Replacing the child
// on every bound offset change invalidates ancestor :has() selectors during pan.
const PlainText = () => h(Text, null, toDisplayString(resolvedText.value));
const InlineOutlet = defineComponent({ setup: () => () => h(Fragment, normalizeXamlNodes(contentNodes(), instance)) });
const resources = inject(xamlResourceDictionaryKey, {});
const resolvedText = useXamlTargetValue(() => readTextProperty(slots.default?.() ?? [], 'Text', props.Text), instance, true);
const resolvedIsTextSelectionEnabled = computed(() => resolveXamlValue(props.IsTextSelectionEnabled, instance) === true);
const resolvedVisibility = computed(() => resolveXamlValue(props.Visibility, instance));
const resolvedStyleName = computed(() => {
  const value = resolveXamlValue(props.Style, instance);
  if (typeof value !== 'string') return '';
  // Style resources select the existing typography classes. They must not
  // become a brush variable or an unresolved binding used as a class name.
  return value.match(/^\{(?:StaticResource|ThemeResource)\s+([^\s}]+)\}$/)?.[1]
    ?? value.match(/^var\(--([^,)]+)\)$/)?.[1]
    ?? value;
});
const typographyStyles = new Set(['BaseTextBlockStyle', ...Object.keys(builtInTypography)]);
const styleSetters = computed(() => {
  const read = (key, visited = new Set()) => {
    if(!key || visited.has(key)) return {};
    visited.add(key);
    const declaration = resources[key];
    const basedOn = String((declaration?originalXamlProps(declaration).BasedOn:undefined) ?? '').match(/^\{(?:StaticResource|ThemeResource)\s+([^\s}]+)\}$/)?.[1];
    return { ...(typographyStyles.has(key) ? { TextWrapping:'Wrap', TextTrimming:'CharacterEllipsis', LineStackingStrategy:'MaxHeight', TextLineBounds:'Full' } : {}),
      ...read(basedOn,visited), ...Object.fromEntries(declaration ? getVNodeChildren(declaration).filter(node => node.props?.Property).map(node => [node.props.Property, resolveXamlValue(node.props.Value,instance)]) : []) };
  };
  return read(resolvedStyleName.value);
});
const foregroundBrush = useBrushProperty('Foreground', () => props.Foreground || styleSetters.value.Foreground, () => slots.default?.() ?? [], instance);
const localForeground = shallowRef();
const Foreground = computed({
  get: () => localForeground.value === undefined ? foregroundBrush.value.value : localForeground.value,
  set: value => { localForeground.value = resolveXamlValue(value, instance); updateXamlBinding(props.Foreground, value, instance); emit('update:Foreground', value); }
});
const resolvedTextWrapping = computed(() => resolveXamlValue(props.TextWrapping || styleSetters.value.TextWrapping || 'NoWrap', instance));
watch(foregroundBrush.value, () => { localForeground.value = undefined; });
const rootRef = ref(null);
const opticalMargins=shallowRef({});
const contextMenuOpen = ref(false);
const contextMenuRef = ref(null);
const contextMenuAnchor = ref(null);
const contextSelection = ref('');
const contextMenuItems = computed(() => {
  const hasText = rootRef.value?.textContent?.length > 0;
  const items = [];

  if (contextSelection.value) {
    items.push({ Text: t('Text_Copy'), Icon: 'Copy', Value: 'copy' });
  }

  if (hasText) {
    items.push({ Text: t('Text_SelectAll'), Icon: 'SelectAll', Value: 'selectAll' });
  }

  return items;
});

// x:Name bindings such as AutomationProperties.LabeledBy use the real text
// element as their ElementName target. Expose it through the XAML namescope.
const selectedText = ref('');
const isTextTrimmed = ref(false);
const highlighters = reactive([]);
let textHighlights;
const api = {
  get Foreground() { return Foreground.value; }, set Foreground(value) { Foreground.value = value; },
  Element: rootRef, get SelectedText() { return selectedText.value; }, get IsTextTrimmed() { return isTextTrimmed.value; },
  get ContentStart() { return { Offset:0 }; }, get ContentEnd() { return { Offset:rootRef.value?.textContent?.length ?? 0 }; },
  SelectAll: () => selectAll(), Select: (start,end) => select(start,end), CopySelectionToClipboard: () => copySelectionToClipboard(),
  TextHighlighters: { Add: item => highlighters.push(item), Clear: () => highlighters.splice(0), Remove: item => { const index = highlighters.indexOf(item); if(index >= 0) highlighters.splice(index,1); }, RemoveAt: index => highlighters.splice(index,1), GetAt: index => highlighters[index], get Count() { return highlighters.length; } }
};
defineExpose(api);

const textBlockAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  const liveSetting = resolveXamlValue(rest['AutomationProperties.LiveSetting'], instance);
  if (liveSetting !== undefined) {
    delete rest['AutomationProperties.LiveSetting'];
    rest['aria-live'] = ({ Off: 'off', Polite: 'polite', Assertive: 'assertive' })[String(liveSetting)] ?? 'off';
  }
  return rest;
});

const cssLength = (value) => {
  if (value === '' || value === undefined || value === null) {
    return '';
  }

  if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value.trim()))) {
    return `${Number(value.trim())}px`;
  }

  return typeof value === 'number' ? `${value}px` : value;
};

const xamlThickness = (value) => {
  if (value === '' || value === undefined || value === null) {
    return '';
  }

  const parts = String(value).split(',').map((part) => cssLength(Number.isNaN(Number(part.trim())) ? part.trim() : Number(part.trim())));

  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[1]} ${parts[0]}`;
  if (parts.length === 4) return `${parts[1]} ${parts[2]} ${parts[3]} ${parts[0]}`;

  return value;
};

const textWrapping = computed(() => {
  switch (resolvedTextWrapping.value) {
    case 'Wrap':
    case 'WrapWholeWords':
      return 'normal';
    case 'NoWrap':
      return 'nowrap';
    default:
      return '';
  }
});

const overflowWrap = computed(() => {
  switch (resolvedTextWrapping.value) {
    case 'Wrap':
      return 'anywhere';
    case 'WrapWholeWords':
      return 'normal';
    default:
      return '';
  }
});

const textBlockStyle = computed(() => {
  const style = {};
  const setters = styleSetters.value;
  const values = Object.fromEntries([
    'Width', 'Height', 'MinWidth', 'MinHeight', 'MaxWidth', 'MaxHeight',
    'HorizontalAlignment', 'VerticalAlignment', 'Opacity', 'CharacterSpacing',
    'FontFamily', 'FontSize', 'FontStretch', 'FontStyle', 'FontWeight', 'Foreground',
    'HorizontalTextAlignment', 'LineHeight', 'Margin', 'Padding',
    'SelectionHighlightColor', 'TextAlignment', 'TextDecorations', 'TextTrimming',
    'TextLineBounds', 'IsTextScaleFactorEnabled', 'MaxLines', 'TextReadingOrder', 'FlowDirection', 'LineStackingStrategy'
  ].map((name) => [name, resolveXamlValue(props[name] === '' ? setters[name] ?? props[name] : props[name], instance)]));
  const hasValue = (value) => value !== '' && value !== undefined && value !== null;

  for (const [property, value] of Object.entries({
    width: values.Width,
    height: values.Height,
    minWidth: values.MinWidth,
    minHeight: values.MinHeight,
    maxWidth: values.MaxWidth,
    maxHeight: values.MaxHeight
  })) {
    if (hasValue(value)) style[property] = value === 'Auto' ? 'auto' : cssLength(value);
  }
  if (values.HorizontalAlignment) {
    style.justifySelf = { Left: 'start', Center: 'center', Right: 'end', Stretch: 'stretch' }[values.HorizontalAlignment];
  }
  if (values.VerticalAlignment) {
    style.alignSelf = { Top: 'start', Center: 'center', Bottom: 'end', Stretch: 'stretch' }[values.VerticalAlignment];
  }
  if (hasValue(values.Opacity)) style.opacity = values.Opacity;

  if (hasValue(values.CharacterSpacing)) {
    const spacing = Number(values.CharacterSpacing);
    style.letterSpacing = Number.isFinite(spacing) ? `${spacing / 1000}em` : `calc(${values.CharacterSpacing} * .001em)`;
  }
  if (values.FontFamily) style.fontFamily = values.FontFamily === 'XamlAutoFontFamily' ? 'var(--ContentControlThemeFontFamily)' : values.FontFamily;
  if (hasValue(values.FontSize)) style.fontSize = cssLength(values.FontSize);
  if (values.FontStretch) style.fontStretch = String(values.FontStretch).replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  if (values.FontStyle) style.fontStyle = String(values.FontStyle).toLowerCase();
  if (hasValue(values.FontWeight)) {
    style.fontWeight = textFontWeight(values.FontWeight);
  }
  const foreground = Foreground.value;
  if (foreground && !isGradientBrush(foreground) && !isImageBrush(foreground)) style.color = textBrush(foreground);
  if (values.HorizontalTextAlignment) style.textAlign = String(values.HorizontalTextAlignment).toLowerCase();
  if (hasValue(values.LineHeight) && Number(values.LineHeight) > 0) {
    style.lineHeight = cssLength(values.LineHeight);
  } else if (values.TextLineBounds === 'Tight') {
    style.lineHeight = '1';
  } else if (hasValue(values.FontSize)) {
    style.lineHeight = 'normal';
  }
  if (values.TextLineBounds === 'TrimToBaseline') {
    style.textBoxTrim = 'trim-end';
    style.textBoxEdge = 'text alphabetic';
  }
  if (values.TextLineBounds === 'Tight') {
    style.textBoxTrim = 'trim-both';
    style.textBoxEdge = 'cap alphabetic';
  }
  if (values.TextLineBounds === 'TrimToCapHeight') {
    style.textBoxTrim = 'trim-start';
    style.textBoxEdge = 'cap alphabetic';
  }
  if (hasValue(values.Margin)) style.margin = xamlThickness(values.Margin);
  if (hasValue(values.Padding)) style.padding = xamlThickness(values.Padding);
  if (values.SelectionHighlightColor) style['--TextBlockSelectionHighlightColor'] = textBrush(values.SelectionHighlightColor);
  if (values.TextAlignment) style.textAlign = String(values.TextAlignment).toLowerCase();
  if (values.TextDecorations) {
    style.textDecorationLine = String(values.TextDecorations).split(/[\s,]+/).map((decoration) => decoration === 'Strikethrough' ? 'line-through' : decoration.toLowerCase()).join(' ');
  }
  if (values.IsTextScaleFactorEnabled === false) {
    style.textSizeAdjust = 'none';
    style.webkitTextSizeAdjust = 'none';
  }
  if (textWrapping.value) style.whiteSpace = textWrapping.value;
  if (String(resolvedText.value ?? '').includes('\n')) {
    style.whiteSpace = resolvedTextWrapping.value === 'NoWrap' ? 'pre' : 'pre-line';
  }
  if (overflowWrap.value) style.overflowWrap = overflowWrap.value;
  style.direction = values.FlowDirection === 'RightToLeft' ? 'rtl' : 'ltr';
  if(values.TextReadingOrder === 'DetectFromContent') style.unicodeBidi = 'plaintext';

  if (resolvedIsTextSelectionEnabled.value) {
    style.userSelect = 'text';
    style.webkitUserSelect = 'text';
    style.cursor = 'text';
  }

  if (values.TextTrimming && values.TextTrimming !== 'None') {
    style.overflow = 'hidden';
    style.textOverflow = values.TextTrimming === 'Clip' ? 'clip' : 'ellipsis';
    const wraps = resolvedTextWrapping.value === 'Wrap' || resolvedTextWrapping.value === 'WrapWholeWords';
    if (!wraps) {
      style.whiteSpace = 'nowrap';
    } else if (!hasValue(values.MaxLines) || Number(values.MaxLines) === 0) {
      const maxHeight = Number.parseFloat(String(values.MaxHeight));
      const explicitLineHeight = Number.parseFloat(String(values.LineHeight));
      const lineHeight = Number.isFinite(explicitLineHeight) && explicitLineHeight > 0
        ? explicitLineHeight
        : (builtInTypography[resolvedStyleName.value]?.lineHeight ?? builtInTypography.BodyTextBlockStyle.lineHeight);
      if (Number.isFinite(maxHeight) && maxHeight > 0) {
        style.display = '-webkit-box';
        style.WebkitLineClamp = String(Math.max(1, Math.floor(maxHeight / lineHeight)));
        style.WebkitBoxOrient = 'vertical';
      }
    }
  }

  if (hasValue(values.MaxLines) && Number(values.MaxLines) > 0) {
    style.display = '-webkit-box';
    style.overflow = 'hidden';
    style.WebkitLineClamp = String(values.MaxLines);
    style.WebkitBoxOrient = 'vertical';
  }

  // TrimToCapHeight reduces the line box; keep glyphs above the cap edge
  // visible while retaining the horizontal clipping used by ellipsis.
  if (['TrimToCapHeight','TrimToBaseline','Tight'].includes(values.TextLineBounds)
      && resolvedTextWrapping.value === 'NoWrap'
      && (!hasValue(values.MaxLines) || Number(values.MaxLines) === 0)) {
    style.overflow = 'visible';
    style.overflowX = 'clip';
    style.overflowY = 'visible';
  }

  if (resolvedVisibility.value === 'Collapsed' || resolvedVisibility.value === false) style.display = 'none';

  return [attrs.style, style];
});

const styleClass = computed(() => ({
  OutputTextBlockStyle: resolvedStyleName.value === 'OutputTextBlockStyle',
  BaseTextBlockStyle: resolvedStyleName.value === 'BaseTextBlockStyle',
  CaptionTextBlockStyle: resolvedStyleName.value === 'CaptionTextBlockStyle',
  BodyTextBlockStyle: resolvedStyleName.value === 'BodyTextBlockStyle',
  BodyStrongTextBlockStyle: resolvedStyleName.value === 'BodyStrongTextBlockStyle',
  BodyLargeTextBlockStyle: resolvedStyleName.value === 'BodyLargeTextBlockStyle',
  BodyLargeStrongTextBlockStyle: resolvedStyleName.value === 'BodyLargeStrongTextBlockStyle',
  SubtitleTextBlockStyle: resolvedStyleName.value === 'SubtitleTextBlockStyle',
  TitleTextBlockStyle: resolvedStyleName.value === 'TitleTextBlockStyle',
  TitleLargeTextBlockStyle: resolvedStyleName.value === 'TitleLargeTextBlockStyle',
  DisplayTextBlockStyle: resolvedStyleName.value === 'DisplayTextBlockStyle',
  'text-selection-enabled': resolvedIsTextSelectionEnabled.value
}));

const selectionTextInBlock = () => {
  const root = rootRef.value;
  const selection = window.getSelection?.();

  if (!root || !selection || selection.rangeCount === 0) {
    return '';
  }

  const range = selection.getRangeAt(0);
  const startsInside = root.contains(range.startContainer);
  const endsInside = root.contains(range.endContainer);

  return startsInside && endsInside ? selection.toString() : '';
};
const onSelectionChanged = () => {
  const text = resolvedIsTextSelectionEnabled.value ? selectionTextInBlock() : '';
  if(selectedText.value === text) return;
  selectedText.value = text;
  emit('SelectionChanged',api,{ OriginalSource:rootRef.value, Handled:false });
};

const onCopyingToClipboard = (event) => {
  const text = selectionTextInBlock();
  if (!text || !resolvedIsTextSelectionEnabled.value) return;

  event.clipboardData?.setData('text/plain', text);
  event.preventDefault();
};

const preserveRightClickSelection = (event) => {
  if (event.button === 2 && resolvedIsTextSelectionEnabled.value && selectionTextInBlock()) event.preventDefault();
};

const onContextMenu = (event) => {
  if (!resolvedIsTextSelectionEnabled.value) return;
  const args = { OriginalSource:event.target, CursorLeft:event.clientX, CursorTop:event.clientY, Handled:false };
  emit('ContextMenuOpening',api,args);
  if(args.Handled) { event.preventDefault(); return; }
  event.preventDefault();
  contextMenuOpen.value = false;
  contextSelection.value = selectionTextInBlock();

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
  contextMenuOpen.value = true;
  const flyout = resolveXamlValue(props.SelectionFlyout,instance);
  void (flyout?.ShowAt ? flyout : contextMenuRef.value)?.ShowAt?.(rootRef.value, { ContextPoint: contextRequestPoint(event, rootRef.value) });
};

const closeContextMenu = () => {
  contextMenuOpen.value = false;
  contextMenuRef.value?.Hide?.();
};

const copySelectionToClipboard = () => {
  if(!resolvedIsTextSelectionEnabled.value)return;
  const text = contextSelection.value || selectionTextInBlock();
  if (text) void navigator.clipboard?.writeText(text);
};

const selectAll = () => {
  const root = rootRef.value;
  if (!root || !resolvedIsTextSelectionEnabled.value) return;

  const range = document.createRange();
  range.selectNodeContents(root);

  const selection = window.getSelection?.();
  selection?.removeAllRanges();
  selection?.addRange(range);
  contextSelection.value = root.textContent ?? '';
  onSelectionChanged();
};
const select = (start,end) => {
  if(!rootRef.value || !resolvedIsTextSelectionEnabled.value) return;
  const range = document.createRange(); range.setStart(...textPosition(rootRef.value,start.Offset)); range.setEnd(...textPosition(rootRef.value,end.Offset));
  const selection = window.getSelection(); selection?.removeAllRanges(); selection?.addRange(range); onSelectionChanged();
};

const onContextMenuSelect = (item) => {
  if (!item.Value) return;
  closeContextMenu();

  if (item.Value === 'copy') copySelectionToClipboard();
  if (item.Value === 'selectAll') selectAll();
};

const ContextMenu = textCommandFlyout(contextMenuRef, () => contextMenuItems.value, onContextMenuSelect, closeContextMenu);
let resizeObserver, frame = 0, active = true, listeningSelection = false;
const updateOpticalMargins=(root)=>{
  const mode=resolveXamlValue(props.OpticalMarginAlignment||styleSetters.value.OpticalMarginAlignment,instance);
  const text=String(resolvedText.value??'');
  const trim=resolveXamlValue(props.TextTrimming||styleSetters.value.TextTrimming,instance)??'None';
  const eligible=(mode==='TrimSideBearings'||mode===1||mode==='1')&&!hasInlineContent.value&&resolvedTextWrapping.value==='NoWrap'&&trim==='None'&&!/[\r\n]/.test(text);
  const [left,right]=eligible?plainTextOpticalMargins(root,text):[0,0];
  const next={marginLeft:left?-left+'px':undefined,marginRight:right?-right+'px':undefined};
  if(opticalMargins.value.marginLeft!==next.marginLeft||opticalMargins.value.marginRight!==next.marginRight)opticalMargins.value=next;
};
const measureText = () => {
  if(!active) return;
  const trim = (resolveXamlValue(props.TextTrimming || styleSetters.value.TextTrimming,instance) ?? 'None') !== 'None';
  const optical = resolveXamlValue(props.OpticalMarginAlignment || styleSetters.value.OpticalMarginAlignment,instance);
  const opticalRequested = optical === 'TrimSideBearings' || optical === 1 || optical === '1';
  const highlights = [...readTextHighlighters(slots.default?.() ?? [],instance),...highlighters];
  const root = rootRef.value;
  cancelAnimationFrame(frame);
  // Default collection labels do not trim, use optical metrics, or highlight
  // ranges. No per-label observer, rAF or document layout measurement is needed.
  // Opt in dynamically when any of these public properties are enabled.
  if (!trim && !opticalRequested && !highlights.length) {
    resizeObserver?.disconnect(); resizeObserver = undefined;
    if (isTextTrimmed.value) { isTextTrimmed.value = false; emit('IsTextTrimmedChanged',api,{ IsTextTrimmed:false }); }
    if (opticalMargins.value.marginLeft || opticalMargins.value.marginRight) opticalMargins.value = {};
    textHighlights?.Clear(); textHighlights = undefined;
    return;
  }
  if (!resizeObserver && root && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(measureText); resizeObserver.observe(root);
  }
  frame = requestAnimationFrame(() => {
    const root = rootRef.value; if(!root) return;
    if (opticalRequested || opticalMargins.value.marginLeft || opticalMargins.value.marginRight) updateOpticalMargins(root);
    const trimmed = trim && (root.scrollWidth > root.clientWidth || root.scrollHeight > root.clientHeight);
    if(trimmed !== isTextTrimmed.value) { isTextTrimmed.value = trimmed; emit('IsTextTrimmedChanged',api,{ IsTextTrimmed:trimmed }); }
    if (highlights.length) {
      textHighlights ??= createTextHighlights(`win-text-block-${instance?.uid}`);
      textHighlights.Update([{ Element:root, Start:0 }],highlights);
    } else if (textHighlights) { textHighlights.Clear(); textHighlights = undefined; }
  });
};
const syncSelectionListener = enabled => {
  if(rootRef.value)setTextSelectionOwner(rootRef.value,enabled?selectAll:undefined);
  if (enabled && !listeningSelection) { document.addEventListener('selectionchange',onSelectionChanged); listeningSelection = true; }
  else if (!enabled && listeningSelection) { document.removeEventListener('selectionchange',onSelectionChanged); listeningSelection = false; }
};
onMounted(() => { syncSelectionListener(resolvedIsTextSelectionEnabled.value); measureText(); });
onUpdated(measureText);
watch(highlighters,measureText,{deep:true});
watch(resolvedIsTextSelectionEnabled,(enabled) => { syncSelectionListener(enabled); if(!enabled) { contextSelection.value=''; if(selectionTextInBlock()) window.getSelection()?.removeAllRanges(); onSelectionChanged(); closeContextMenu(); } });
onBeforeUnmount(() => {
  active = false; cancelAnimationFrame(frame); resizeObserver?.disconnect(); textHighlights?.Clear(); syncSelectionListener(false);
  contextMenuOpen.value = false;
});
</script>

<style>
.win-text-block {
  display: block;
  min-width: 0;
  margin: 0;
  color: var(--TextFillColorPrimaryBrush);
  font-family: var(--ContentControlThemeFontFamily, 'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif);
  font-size: var(--ControlContentThemeFontSize, 14px);
  line-height: 20px;
  white-space: nowrap;
  overflow-wrap: normal;
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
}

/* An empty XAML TextBlock measures one line with zero text width. */
.win-text-block-empty-line {
  display: block;
  width: 0;
  height: 1lh;
}

.win-text-block.text-selection-enabled,
.win-text-block.text-selection-enabled * {
  user-select: text !important;
  -webkit-user-select: text !important;
}

.win-text-block.CaptionTextBlockStyle {
  font-family: var(--winui-font-Caption-family);
  font-size: var(--winui-font-Caption-size);
  font-weight: var(--winui-font-Caption-weight);
  line-height: var(--winui-font-Caption-line);
}

.win-text-block.OutputTextBlockStyle,
.win-text-block.BodyTextBlockStyle {
  font-family: var(--winui-font-Body-family);
  font-size: var(--winui-font-Body-size);
  font-weight: var(--winui-font-Body-weight);
  line-height: var(--winui-font-Body-line);
}

.win-text-block.BaseTextBlockStyle,
.win-text-block.BodyStrongTextBlockStyle {
  font-family: var(--winui-font-BodyStrong-family);
  font-size: var(--winui-font-BodyStrong-size);
  font-weight: var(--winui-font-BodyStrong-weight);
  line-height: var(--winui-font-BodyStrong-line);
}

.win-text-block.BodyLargeTextBlockStyle {
  font-family: var(--winui-font-BodyLarge-family);
  font-size: var(--winui-font-BodyLarge-size);
  font-weight: var(--winui-font-BodyLarge-weight);
  line-height: var(--winui-font-BodyLarge-line);
}

.win-text-block.BodyLargeStrongTextBlockStyle {
  font-family: var(--winui-font-BodyLargeStrong-family);
  font-size: var(--winui-font-BodyLargeStrong-size);
  font-weight: var(--winui-font-BodyLargeStrong-weight);
  line-height: var(--winui-font-BodyLargeStrong-line);
}

.win-text-block.SubtitleTextBlockStyle {
  font-family: var(--winui-font-Subtitle-family);
  font-size: var(--winui-font-Subtitle-size);
  font-weight: var(--winui-font-Subtitle-weight);
  line-height: var(--winui-font-Subtitle-line);
}

.win-text-block.TitleTextBlockStyle {
  font-family: var(--winui-font-Title-family);
  font-size: var(--winui-font-Title-size);
  font-weight: var(--winui-font-Title-weight);
  line-height: var(--winui-font-Title-line);
}

.win-text-block.TitleLargeTextBlockStyle {
  font-family: var(--winui-font-TitleLarge-family);
  font-size: var(--winui-font-TitleLarge-size);
  font-weight: var(--winui-font-TitleLarge-weight);
  line-height: var(--winui-font-TitleLarge-line);
}

.win-text-block.DisplayTextBlockStyle {
  font-family: var(--winui-font-Display-family);
  font-size: var(--winui-font-Display-size);
  font-weight: var(--winui-font-Display-weight);
  line-height: var(--winui-font-Display-line);
}

.win-text-block.OutputTextBlockStyle { margin: 8px 0 0 8px; }

.win-text-block::selection {
  background-color: var(--TextBlockSelectionHighlightColor, var(--TextControlSelectionHighlightColor));
  color: var(--TextOnAccentFillColorSelectedTextBrush);
}

.win-text-block.text-selection-enabled *::selection {
  background-color: var(--TextBlockSelectionHighlightColor, var(--TextControlSelectionHighlightColor));
  color: var(--TextOnAccentFillColorSelectedTextBrush);
}

</style>
