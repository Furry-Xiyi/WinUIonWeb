import { getFrameworkElementProperty, hasFrameworkElementOverride, isFrameworkElementComponent, isFrameworkElementProperty, setFrameworkElementProperty } from './frameworkElementBase'
import { resolveFrameworkStyle } from './frameworkStyles'
import { localizeXamlProps, nodeI18n, xamlI18n, xamlUid } from './xamlLocalization'
import type { I18n } from './i18n'
import { resolveDefaultStyleResource } from './defaultStyleResource'
import { cloneVNode, computed, defineComponent, Fragment, getCurrentInstance, h, isRef, provide, type PropType, type ComponentInternalInstance, type VNode } from 'vue'
import { informationControlResources } from './informationControlResources'
import { buttonResources } from './buttonResources'
import { dropDownButtonResources } from './dropDownButtonResources'
import { appBarResources } from './appBarResources'
import { commandBarResources } from './commandBarResources'
import { xamlPrimitiveResourceKey } from './xamlPrimitives'
import { navigationViewResources } from './navigationViewResources'
import { breadcrumbBarResources } from './breadcrumbBarResources'
import { menuFlyoutResources } from './menuFlyoutResources'
import { menuBarResources } from './menuBarResources'
import { pivotResources } from './pivotResources'
import { selectorBarResources } from './selectorBarResources'
import { tabViewResources } from './tabViewResources'
import { swipeControlResources } from './swipeControlResources'
import { textControlResources } from './textControlResources'
import { resolveRevealResource } from './RevealBrush'
import { resolveAcrylicResource } from './AcrylicBrush'

type Scope = Record<string, unknown>

export const xamlScopeKey = Symbol('WinUIonWeb.xamlScope')
export const xamlNameScopeKey = Symbol('WinUIonWeb.xamlNameScope')
// Controls realized from a UIElement ItemsSource already expose a stable
// dependency-property object. Their x:Name must preserve that same identity.
export const xamlControlIdentityKey = Symbol('WinUIonWeb.xamlControlIdentity')
// Collection item templates provide their current data item through this
// scope so structural flyouts can invoke handlers with the same DataContext
// that WinUI supplies to a MenuFlyoutItem.
export const xamlItemContextKey = Symbol('WinUIonWeb.xamlItemContext')

// Internal Vue contexts can contain keys that are not valid JavaScript
// parameter names (or are reserved words).  Exclude those keys before
// constructing the small expression evaluator below.
const RESERVED_FUNCTION_PARAMETERS = new Set([
  'arguments', 'eval', 'await', 'yield', 'class', 'function', 'var', 'let',
  'const', 'if', 'else', 'return', 'switch', 'case', 'default', 'delete',
  'new', 'this', 'super', 'typeof', 'void', 'in', 'instanceof', 'true',
  'false', 'null', 'undefined'
])

export const eventNames = new Set([
  'TextCompositionStarted', 'TextCompositionChanged', 'TextCompositionEnded', 'PaneToggleRequested',
  'SuggestionChosen', 'PasswordChanged', 'PasswordChanging', 'BeforeTextChanging', 'TextChanging',
  'SelectionChanging', 'IsTextTrimmedChanged', 'Paste', 'CopyingToClipboard', 'CuttingToClipboard', 'ContextMenuOpening',
  'TextCompositionStarted', 'TextCompositionChanged', 'TextCompositionEnded', 'CandidateWindowBoundsChanged', 'Unloaded',
  'ExecuteRequested', 'CanExecuteRequested', 'CanExecuteChanged', 'ContainerContentChanging', 'ChoosingItemContainer', 'ChoosingGroupHeaderContainer', 'ThumbnailRequested', 'TransitionCompleted', 'LayoutUpdated',
  'Click', 'Checked', 'Unchecked', 'Indeterminate', 'SelectionChanged', 'Invoked',
  'AddTabButtonClick', 'TabCloseRequested', 'CloseRequested', 'TabItemsChanged',
  'TabDragStarting', 'TabDragCompleted', 'TabDroppedOutside', 'TabStripDragOver', 'TabStripDrop',
  'TabTearOutWindowRequested', 'TabTearOutRequested', 'ExternalTornOutTabsDropping', 'ExternalTornOutTabsDropped', 'BringIntoViewRequested',
  'PivotItemLoading', 'PivotItemLoaded', 'PivotItemUnloading', 'PivotItemUnloaded',
  'Selected', 'Select', 'IsEnabledChanged', 'ValueChanged', 'TextChanged', 'TextSubmitted',
  'IsCheckedChanged', 'IsOnChanged', 'Toggled',
  'DropDownOpened', 'DropDownClosed', 'Opening', 'Opened', 'Closing', 'Closed',
  'PaneOpening', 'PaneOpened', 'PaneClosing', 'PaneClosed', 'BackRequested', 'DisplayModeChanged',
  'Navigating', 'Navigated', 'NavigationFailed', 'NavigationStopped',
  'Expanding', 'Expanded', 'Collapsing', 'Collapsed',
  'DateChanged', 'SelectedDateChanged', 'SelectedDatesChanged', 'TimeChanged', 'SelectedTimeChanged', 'CalendarViewDayItemChanging', 'ColorChanged', 'QuerySubmitted', 'ItemClick', 'ItemClicked', 'GettingFocus',
  'KeyDown', 'GotFocus', 'LostFocus', 'ElementPrepared', 'ElementClearing', 'ElementIndexChanged',
  'ViewChanged', 'ViewChanging', 'PointerMoved', 'PointerPressed', 'PointerReleased', 'PointerEntered', 'PointerExited', 'PointerCanceled', 'PointerCaptureLost', 'PointerWheelChanged', 'PreviewKeyDown', 'PreviewKeyUp', 'KeyUp', 'Tapped', 'DoubleTapped', 'RightTapped', 'Holding', 'Loaded', 'SizeChanged', 'VisibilityChanged', 'HorizontalSnapPointsChanged','VerticalSnapPointsChanged','ItemInvoked',
  'DragItemsStarting', 'DragItemsCompleted', 'DragStarting', 'DragEnter', 'DragLeave', 'DropCompleted', 'DragOver', 'Drop', 'RefreshRequested', 'RefreshStateChanged',
  'PreviewFailed', 'MediaOpened', 'MediaFailed', 'MediaEnded', 'IsFullWindowChanged',
  'PrimaryButtonClick', 'SecondaryButtonClick', 'CloseButtonClick', 'ActionButtonClick', 'ContextRequested', 'DynamicOverflowItemsChanging'
  , 'ImageOpened', 'ImageFailed', 'DownloadProgress', 'OpenFailed', 'ActualPlacementChanged', 'SelectedIndexChanged',
  'DirectManipulationStarted', 'DirectManipulationCompleted', 'ViewChangeStarted', 'ViewChangeCompleted',
  'ExtentChanged', 'StateChanged', 'Scroll', 'ScrollStarting', 'ZoomStarting', 'ScrollAnimationStarting',
  'ZoomAnimationStarting', 'ScrollCompleted', 'ZoomCompleted', 'AnchorRequested', 'BringingIntoView',
  'Scrolling', 'DetailLabelRequested', 'StrokesErased', 'StrokesChanged', 'StrokesCollected', 'ActiveToolChanged', 'EraseAllClicked', 'InkDrawingAttributesChanged',
  'Sorting', 'Sorted', 'BeginningEdit', 'CellEditEnding', 'MinimizeRequested', 'MaximizeRequested', 'CaptionButtonRequested'
])

// Use the same publicly registered object as x:Name. In particular an event
// handler must be able to compare its sender against the named control and
// write through any exposed dependency-property setters.
export function xamlEventSender(instance: ComponentInternalInstance | null, fallback?: unknown): unknown {
  const props = instance?.vnode.props
  const name = props?.['data-xaml-ref'] ?? props?.['x:Name'] ?? props?.['x:name'] ?? props?.Name
  const names = instance?.provides?.[xamlNameScopeKey] as Record<string,unknown> | undefined
  return typeof name === 'string' && names?.[name] != null ? names[name] : fallback ?? instance?.exposed ?? instance?.proxy
}
export function dispatchXamlControlEvent(instance: ComponentInternalInstance | null, name: string, sender: unknown, args: unknown) {
  const props = instance?.vnode.props
  const listener = props?.['on'+name]
  if (listener) {
    for (const callback of Array.isArray(listener) ? listener : [listener]) {
      if (typeof callback === 'function') callback(sender,args)
    }
  } else resolveXamlHandler(props?.[name],instance)?.(sender,args)
}

const eventProp = (name: string) => `on${name}`
const xamlPropSources = new WeakMap<object, Record<string, unknown>>()
const styleAppliedKeys = new WeakMap<object, string[]>()
const localizedAppliedKeys = new WeakMap<object, string[]>()
export const originalXamlProps = (node:VNode)=>xamlPropSources.get(node)??node.props??{}

export const cloneXamlVNodeWithDefaults = (node: VNode, defaults: Record<string, unknown>): VNode => {
  const clone = cloneVNode(node, { ...defaults, ...node.props })
  xamlPropSources.set(clone, { ...defaults, ...(xamlPropSources.get(node) ?? node.props) })
  return clone
}
// A named control's dependency-property proxy must keep its identity when
// normalizeXamlVNode is called again. Replacing it during every Updated hook
// makes reactive namescopes schedule the same control/page indefinitely.
const xamlExposedBindingProxies = new WeakMap<object, Record<string, unknown>>()
const xamlFrameworkBindingProxies = new WeakMap<ComponentInternalInstance, object>()

// Components that call resolveXamlValue themselves must receive the original
// expression so bindings stay reactive. Layout-only components do not have a
// resolver and continue receiving the materialized value below.
const reactiveComponentNames = new Set([
  'GalleryItemsGrid', 'HomeHeaderTile', 'HorizontalScrollContainer', 'SwitchPresenter',
  'Run', 'Hyperlink', 'Span', 'Paragraph', 'Bold', 'Italic', 'Underline', 'InlineUIContainer', 'TextHighlighter', 'TextRange', 'RichTextBlockOverflow', 'SampleCodePresenter', 'PasswordBox',
  'AnimatedIcon', 'TitleBar',
  'AcrylicBrush', 'SolidColorBrush', 'RevealBackgroundBrush', 'RevealBorderBrush',
  'ParallaxView',
  'MenuBar', 'MenuBarItem',
  'UserControl', 'XamlUICommand', 'StandardUICommand',
  'MenuFlyout', 'MenuFlyoutPresenter', 'MenuFlyoutItem', 'ToggleMenuFlyoutItem', 'RadioMenuFlyoutItem', 'MenuFlyoutSubItem', 'SplitMenuFlyoutItem', 'MenuFlyoutSeparator', 'KeyboardAccelerator',
  'AutoSuggestBox', 'Border', 'BreadcrumbBar', 'BreadcrumbBarItem', 'Button', 'CalendarView', 'CalendarDatePicker', 'CheckBox', 'ColorPicker', 'ComboBox', 'ComboBoxItem', 'ItemsControl',
  'ContentDialog', 'ControlExample', 'ControlExampleSubstitution', 'DropDownButton', 'Expander', 'ExpanderBase', 'Card', 'ExpanderItemStyleSelector', 'SettingsCard', 'SettingsExpander', 'SettingsExpanderItemStyleSelector', 'Flyout',
  'CaptureElement', 'MediaPlayerElement', 'MediaTransportControls', 'PersonPicture', 'AppBarButton', 'AppBarToggleButton', 'AppBarSeparator', 'CommandBar', 'CommandBarFlyout', 'BitmapIcon', 'PathIcon',
  'FontIcon', 'ImageIcon', 'IconSourceElement', 'FontIconSource', 'SymbolIconSource', 'BitmapIconSource', 'PathIconSource', 'ImageIconSource', 'HyperlinkButton', 'Ellipse', 'Image', 'BitmapImage', 'SvgImageSource', 'Popup', 'RadioButton', 'RadioButtons',
  'Rating', 'Rectangle', 'RepeatButton', 'RichEditBox', 'RichTextBlock', 'SelectorBar', 'SelectorBarItem', 'Slider', 'NumberBox', 'ProgressBar', 'ProgressRing',
  'SplitButton', 'SplitView', 'SymbolIcon', 'TeachingTip', 'TextBlock', 'TextBox', 'ToggleButton',
  'ToggleSplitButton', 'ToggleSwitch', 'ToolTip'
  , 'FlipView', 'GridView', 'ItemsRepeater', 'ItemsView', 'ListView', 'RefreshContainer', 'RefreshVisualizer', 'TreeView', 'DatePicker', 'TimePicker', 'DateTimePickerFlyout', 'PickerColumn'
  // ItemsStackPanel is a structural ItemsPanel child. Collection controls
  // read its dependency properties from the VNode and resolve bindings on
  // each computed pass, so keep those expressions live as well.
  , 'ItemsStackPanel', 'Grid', 'Canvas', 'RelativePanel', 'Border', 'ColumnDefinition', 'RowDefinition', 'Slider.Header', 'StackPanel', 'VariableSizedWrapGrid', 'Viewbox'
  , 'PipsPager', 'ScrollView', 'ScrollPresenter', 'ScrollViewer', 'SemanticZoom', 'CollectionViewSource'
  , 'Line', 'Polyline', 'Path', 'Path.Data', 'GeometryGroup', 'GeometryGroup.Children', 'LineGeometry', 'EllipseGeometry', 'RectangleGeometry'
  , 'RadialGradientBrush', 'ImageBrush','BrushTransition', 'GradientStop', 'ThemeShadow'
  , 'SystemBackdropElement', 'MicaBackdrop', 'DesktopAcrylicBackdrop'
  , 'InfoBadge', 'InfoBar', 'InfoBarPanel', 'NavigationView', 'NavigationViewItem', 'Frame', 'Pivot', 'PivotItem'
  , 'SwipeControl', 'SwipeItems', 'SwipeItem'
  , 'TabView', 'TabViewItem'
  , 'AnimatedVisualPlayer', 'AnnotatedScrollBar', 'Case', 'Chart', 'ContentPresenter', 'InkCanvas', 'InkToolbar', 'ItemContainer',
    'ItemsRepeaterScrollHost', 'LayoutPanel', 'ListBox', 'PagerControl', 'ScrollBar', 'TableView', 'Window', 'WrapPanel',
    'TableViewTextColumn', 'TableViewTemplateColumn', 'TableView.Columns', 'TableViewTemplateColumn.CellTemplate',
    'ListBoxItem', 'ListViewItem', 'GridViewItem', 'FlipViewItem'
])

const componentName = (type: unknown) => {
  if (!type || typeof type !== 'object') return ''
  const value = type as { name?: string; __name?: string; __file?: string }
  return value.name || value.__name || value.__file?.split(/[\\/]/).pop()?.replace(/\.vue$/, '') || ''
}

// Vue's SFC compiler retains __name in both modes, while Vite removes __file
// from production bundles. Match the Gallery page/sample naming convention and
// its four other binding owners without adding control implementation state.
const galleryScopeNames = new Set([
  'GalleryItemsGrid', 'HomeHeaderTile', 'PageHeader', 'TabContentSampleControl'
])
const isGalleryScope = (type: ComponentInternalInstance['type']): boolean => {
  const name = (type as { __name?: string }).__name ?? ''
  return (name !== 'Page' && /Page\d*$/.test(name)) || galleryScopeNames.has(name)
}

const unwrap = (value: unknown): unknown => {
  if (isRef(value)) return value.value
  return value
}

/** Convert XAML's alpha-first 8-digit colors to the CSS rgba form. */
export const xamlColor = (value: unknown): unknown => {
  if (typeof value !== 'string') return value
  const match = value.trim().match(/^#([\da-f]{8})$/i)
  if (!match) return value
  const hex = match[1]
  const alpha = Number.parseInt(hex.slice(0, 2), 16) / 255
  const red = Number.parseInt(hex.slice(2, 4), 16)
  const green = Number.parseInt(hex.slice(4, 6), 16)
  const blue = Number.parseInt(hex.slice(6, 8), 16)
  return `rgba(${red}, ${green}, ${blue}, ${Number(alpha.toFixed(4))})`
}

const scopeFor = (instance: ComponentInternalInstance | null): Scope => {
  const scope: Scope = {}
  const merge = (source: Record<string, unknown> | undefined) => {
    if (!source) return
    let keys: string[] = []
    try {
      keys = Object.keys(source)
    } catch {
      return
    }
    for (const key of keys) {
      // The nearest component owns a name.  Do not let a parent setup scope
      // overwrite a child binding with the same identifier.
      if (key in scope) continue
      try {
        // Subscribe only to names actually used by this binding, rather than
        // every control registered by every repeated template.
        Object.defineProperty(scope, key, {
          configurable: true,
          enumerable: true,
          get: () => unwrap(source[key]),
          set: (value) => Object.defineProperty(scope, key, {
            configurable: true, enumerable: true, writable: true, value
          })
        })
      } catch {
        // Vue exposes a few internal context getters that are not safe to read
        // while a render is being evaluated. They are not XAML bindings.
      }
    }
  }
  // Bindings belong to the owning XAML page/view model. Starting at the
  // control itself would enumerate implementation computeds such as
  // ControlExample.propertyNodes and recursively evaluate the same VNodes.
  // A slot's lexical owner is the Vue component that declared the XAML,
  // not necessarily a Gallery *Page component or its visual parent. Vue
  // retains that owner on the VNode even through slot/template composition.
  const lexicalOwner = (instance?.vnode as (VNode & { ctx?: ComponentInternalInstance | null }) | undefined)?.ctx
  if (lexicalOwner && lexicalOwner !== instance) {
    merge(lexicalOwner.setupState)
    merge(lexicalOwner.data)
  }
  let cursor = instance?.parent ?? null
  while (cursor) {
    if (isGalleryScope(cursor.type)) {
      merge(cursor.setupState)
    }
    cursor = cursor.parent
  }

  // Control templates can contain child controls whose event attributes use
  // normal XAML handler names. Owners provide that small template scope
  // without exposing their entire implementation state to the evaluator.
  // A control provides template bindings for its children. Resolving the
  // control's own XAML properties against instance.provides would also read
  // the scope it just provided, which can recursively evaluate implementation
  // computeds and hide the owning parent control's handlers. The parent
  // provides object is the XAML namescope that owns this component.
  const providedScope = instance?.parent?.provides?.[xamlScopeKey] as Record<string, unknown> | undefined
  merge(providedScope)

  // XAML namescopes expose x:Name controls to sibling bindings such as
  // PlaceholderValue="{x:Bind slider.Value, Mode=TwoWay}".  The registry is
  // populated by normalizeXamlVNode when the named component is mounted.
  const providedNameScope = instance?.parent?.provides?.[xamlNameScopeKey] as Record<string, unknown> | undefined
  merge(providedNameScope)

  // Vue global properties are exposed through the component proxy, not the
  // internal setup/context objects.  XAML samples use the application
  // translator as `$t(...)`, so make that property explicit in the evaluator
  // scope instead of relying on proxy lookup.
  const globalProperties = instance?.appContext.config.globalProperties
  if (globalProperties) {
    let keys: string[] = []
    try {
      keys = Object.keys(globalProperties)
    } catch {
      keys = []
    }
    for (const key of keys) {
      if (key !== '$t' && key in scope) continue
      try {
        scope[key] = unwrap(globalProperties[key])
      } catch {
        // Ignore non-binding global getters.
      }
    }
    try {
      if (typeof globalProperties.$t === 'function') scope.$t = globalProperties.$t
    } catch {
      // Translation is optional for the runtime evaluator.
    }
  }

  // Generated sample strings use both the Vue-style `$t(...)` spelling and
  // the compact `t(...)` form inside XAML attribute values.
  if (typeof scope.$t === 'function' && !scope.t) scope.t = scope.$t

  return scope
}

const stripBinding = (value: string) => {
  return bindingDetails(value).expression
}

const resourceName = (value: string) => {
  const match = value.trim().match(/^\{\s*(?:ThemeResource|StaticResource)\s+([^\s}]+)\s*\}$/i)
  return match?.[1] ?? ''
}

// GridLength resources must stay numeric when consumed by RowDefinition or
// ColumnDefinition; a CSS var string is not a XAML GridLength.
const gridLengthResources: Readonly<Record<string, number>> = Object.freeze({
  ListViewItemMinWidth: 88,
  ListViewItemMinHeight: 40,
  TeachingTipTailShortSideLength: 8,
  TeachingTipTailMargin: 10
})

const resourceCssVariable = (name: string) => {
  if (!name) return ''
  const aliases: Record<string, string> = {
    OverlayCornerRadius: 'OverlayCornerRadius',
    SurfaceStrokeColorDefaultBrush: 'SurfaceStrokeColorDefaultBrush',
    SurfaceStrokeColorFlyoutBrush: 'SurfaceStrokeColorFlyoutBrush',
    LayerFillColorAltBrush: 'LayerFillColorAltBrush',
    SolidBackgroundFillColorBaseBrush: 'SolidBackgroundFillColorBaseBrush',
    SolidBackgroundFillColorTertiaryBrush: 'SolidBackgroundFillColorTertiaryBrush',
    SmokeFillColorDefaultBrush: 'SmokeFillColorDefaultBrush'
  }
  const key = aliases[name] ?? name
  return `var(--${key})`
}

const objectBindingMarker = Symbol('WinUIonWeb.objectBinding')
export type XamlObjectBinding = { readonly [objectBindingMarker]: true; readonly options: Record<string, unknown> }
export const createXamlObjectBinding = (options: Record<string, unknown>): XamlObjectBinding => ({ [objectBindingMarker]: true, options })
const isObjectBinding = (value: unknown): value is XamlObjectBinding => Boolean(value && typeof value === 'object' && objectBindingMarker in value)
export const sameXamlBindingInput = (a: unknown,b: unknown): boolean => {
  if (Object.is(a,b)) return true
  if (!isObjectBinding(a)||!isObjectBinding(b)) return false
  const keys=Object.keys(a.options)
  return keys.length===Object.keys(b.options).length&&keys.every(key=>Object.prototype.hasOwnProperty.call(b.options,key)&&Object.is(a.options[key],b.options[key]))
}
type BindingDetails = {isBinding:boolean;expression:string;twoWay:boolean;mode?:string;updateTrigger?:string;converter:unknown;converterParameter:unknown;fallbackValue:unknown;targetNullValue:unknown;runtimeBinding?:boolean;explicitElement?:string;relativeSource?:string;source?:unknown;bindBack?:string;objectElement?:boolean}
const bindingDetails = (input: unknown): BindingDetails => {
  if(isObjectBinding(input)) {
    const o=input.options,path=String(o.Path??''),element=o.ElementName==null?undefined:String(o.ElementName)
    return {isBinding:true,runtimeBinding:true,objectElement:true,explicitElement:element,relativeSource:o.RelativeSource==null?undefined:String(o.RelativeSource),source:o.Source,bindBack:o.BindBack==null?undefined:String(o.BindBack),expression:element?`${element}${path?'.'+path:''}`:path,twoWay:o.Mode==='TwoWay',mode:o.Mode==null?undefined:String(o.Mode),updateTrigger:o.UpdateSourceTrigger==null?undefined:String(o.UpdateSourceTrigger),converter:o.Converter,converterParameter:o.ConverterParameter,fallbackValue:o.FallbackValue,targetNullValue:o.TargetNullValue}
  }
  const value=typeof input==='string'?input:''
  const match = value.match(/^\{(?:x:Bind|Binding)(?:\s+([\s\S]*?))?\}$/)
  if (!match) return { isBinding: false, expression: value, twoWay: false, mode: undefined, updateTrigger: undefined, converter: '', converterParameter: '', fallbackValue: undefined, targetNullValue: undefined }
  const body = match[1] ?? ''
  // Binding options can follow Mode and contain nested markup extensions.
  // Split only commas outside braces, calls, indexers, and quoted strings.
  // Gallery's SplitView uses Mode=TwoWay, Converter={StaticResource ...}.
  const segments: string[] = []
  let start = 0
  let depth = 0
  let quote = ''
  for (let index = 0; index < body.length; index += 1) {
    const character = body[index]
    if (quote) {
      if (character === quote && body[index - 1] !== '\\') quote = ''
      continue
    }
    if (character === '"' || character === "'") quote = character
    else if ('{(['.includes(character)) depth += 1
    else if ('})]'.includes(character)) depth -= 1
    else if (character === ',' && depth === 0) {
      segments.push(body.slice(start, index).trim())
      start = index + 1
    }
  }
  segments.push(body.slice(start).trim())
  const options: Partial<Record<string, string>> = {}
  for (const segment of segments) {
    const option = segment.match(/^(Mode|Converter|ConverterParameter|ElementName|Path|FallbackValue|TargetNullValue|UpdateSourceTrigger|BindBack|RelativeSource|Source)\s*=\s*([\s\S]*)$/)
    if (option) options[option[1]] = option[2].trim()
  }
  const path = options.Path ?? (/^(?:Mode|Converter|ConverterParameter|ElementName|FallbackValue|TargetNullValue|UpdateSourceTrigger|BindBack|RelativeSource|Source)\s*=/.test(segments[0] ?? '') ? '' : (segments[0] ?? ''))
  return {
    isBinding: true,
    runtimeBinding: /^\{Binding(?:\s|\})/.test(value),
    explicitElement: options.ElementName,
    relativeSource: options.RelativeSource,
    source: options.Source,
    bindBack: options.BindBack,
    expression: options.ElementName ? `${options.ElementName}${path ? '.' + path : ''}` : path,
    twoWay: options.Mode === 'TwoWay',
    mode: options.Mode,
    updateTrigger: options.UpdateSourceTrigger,
    converter: options.Converter ?? '',
    converterParameter: options.ConverterParameter ?? '',
    fallbackValue: options.FallbackValue,
    targetNullValue: options.TargetNullValue
  }
}

type XamlDefaultBindMode = 'OneTime' | 'OneWay' | 'TwoWay'
const readDefaultBindMode = (props: Record<string, unknown> | null | undefined): XamlDefaultBindMode | undefined => {
  const key = Object.keys(props ?? {}).find(key => key.toLowerCase() === 'x:defaultbindmode')
  const mode = key ? props?.[key] : undefined
  return mode === 'OneTime' || mode === 'OneWay' || mode === 'TwoWay' ? mode : undefined
}
function declaredDefaultBindMode(instance: ComponentInternalInstance | null): XamlDefaultBindMode | undefined {
  const owner = (instance?.vnode as (VNode & {ctx?:ComponentInternalInstance}) | undefined)?.ctx
  // A control's private visual template is a separate lexical scope.
  const internalOwner = owner && isFrameworkElementComponent(owner.type) ? owner : undefined
  for (let i = instance; i; i = i.parent) {
    if (i === internalOwner) break
    const mode = readDefaultBindMode(i.vnode.props)
    if (mode) return mode
  }
  if (internalOwner) return undefined
  const provided = instance?.provides?.['winuiDefaultBindMode']
  return provided === 'OneTime' || provided === 'OneWay' || provided === 'TwoWay' ? provided : undefined
}
function effectiveBindingDetails(details: BindingDetails, instance: ComponentInternalInstance | null, declared?: XamlDefaultBindMode): BindingDetails {
  if (!details.isBinding || details.mode || details.runtimeBinding) return details
  const mode = declared ?? declaredDefaultBindMode(instance)
  if (mode) return {...details, mode, twoWay: mode === 'TwoWay'}
  const owner = (instance?.vnode as (VNode & {ctx?:ComponentInternalInstance}) | undefined)?.ctx
  return {...details, mode: owner && isFrameworkElementComponent(owner.type) ? 'OneWay' : 'OneTime'}
}
export const xamlBindingUpdateMode = (value: unknown, instance: ComponentInternalInstance | null = null) => {
  const binding = typeof value === 'string' || isObjectBinding(value) ? effectiveBindingDetails(bindingDetails(typeof value==='string'?value.trim():value), instance) : undefined
  return binding?.isBinding ? { twoWay: binding.twoWay, runtimeBinding: binding.runtimeBinding, trigger: binding.updateTrigger } : undefined
}
const convertBindingValue = (details: ReturnType<typeof bindingDetails>, value: unknown, instance: ComponentInternalInstance | null, convertBack = false): unknown => {
  if (!details.converter) return value
  const key = typeof details.converter==='string' ? resourceName(details.converter) || details.converter : ''
  const scope = scopeFor(instance)
  const converter = (key ? resolvePath(key, scope) : unwrap(details.converter)) as { Convert?: (...args: unknown[]) => unknown; ConvertBack?: (...args: unknown[]) => unknown } | undefined
  const operation = convertBack ? converter?.ConvertBack : converter?.Convert
  if (typeof operation === 'function') {
    const parameter = details.converterParameter !== undefined && details.converterParameter !== '' ? bindingOptionValue(details.converterParameter,instance,undefined,details.objectElement) : null
    return operation.call(converter, value, null, parameter, null)
  }
  // This converter is an application resource used by the official Gallery;
  // null maps to false in Convert and a bool maps to nullable bool in ConvertBack.
  if (key === 'nullableBooleanToBooleanConverter') return value === true
  return value
}

const splitPath = (value: string) => value
  .replace(/^\((?:x:Double|x:Int32|x:String)\)/, '')
  .replace(/\?\./g, '.')
  .split('.')
  .map((part) => part.trim())
  .filter(Boolean)

const resolvePath = (expression: string, scope: Scope): unknown => {
  let source = expression.trim()
  // x:Bind emits a typed access for an object-valued selection. The browser
  // keeps the same object without needing a C# cast, then reads its member.
  const objectCast = source.match(/^\(\s*\(\s*[A-Za-z_]\w*:[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*\s*\)\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\)([\s\S]*)$/)
  if (objectCast) source = `${objectCast[1]}${objectCast[2]}`
  const cast = source.match(/^\(\s*x:(Int32|Double|String)\s*\)\s*([\s\S]+)$/)
  if (cast) {
    const value = resolvePath(cast[2], scope)
    if (value === undefined || value === null) return value
    if (cast[1] === 'String') return String(value)
    const number = Number(value)
    return Number.isFinite(number) ? cast[1] === 'Int32' ? Math.trunc(number) : number : undefined
  }
  if (source === 'sys:DateTime.Now.TimeOfDay') {
    const now = new Date()
    return now.getHours() * 3600000 + now.getMinutes() * 60000 + now.getSeconds() * 1000 + now.getMilliseconds()
  }
  if (source === 'x:True' || source === 'True') return true
  if (source === 'x:False' || source === 'False') return false
  if (source === 'x:Null' || source === 'Null') return null
  // A namespace-qualified static type is supplied by the page's helper
  // scope, for example helper:FontHelper.Fonts in the official Gallery.
  const staticPath = source.match(/^([A-Za-z_]\w*):([A-Za-z_]\w*)(\.[\s\S]+)$/)
  if (staticPath) source = `${staticPath[1]}.${staticPath[2]}${staticPath[3]}`
  if (/^-?\d+(?:\.\d+)?$/.test(source)) return Number(source)
  if (/^'.*'$|^".*"$/.test(source)) return source.slice(1, -1)

  // Localized XAML samples frequently bind directly to the application
  // translator. Resolve this common call explicitly before the generic
  // evaluator so it also works when Vue stores global properties outside the
  // enumerable proxy keys.
  const translatorCall = source.match(/^\$?t\(\s*(['"])(.*?)\1\s*\)$/s)
  if (translatorCall && typeof (scope.$t ?? scope.t) === 'function') {
    return ((scope.$t ?? scope.t) as (key: string) => unknown)(translatorCall[2])
  }

  const equals = source.match(/^(.*)\.Equals\((x:)?(True|False|Null)\)$/)
  if (equals) {
    const left = resolvePath(equals[1], scope)
    const right = resolvePath(`${equals[2] ?? ''}${equals[3]}`, scope)
    return unwrap(left) === right
  }
  const toString = source.match(/^(.*)\.ToString\(\)$/)
  if (toString) return String(unwrap(resolvePath(toString[1], scope)) ?? '')
  if (source.startsWith('String(') && source.endsWith(')')) {
    return String(unwrap(resolvePath(source.slice(7, -1), scope)) ?? '')
  }

  // Ordinary x:Bind member paths must read only their own dependencies.
  // Enumerating the entire page scope also evaluates source presenters that
  // can read the control currently resolving this binding.
  if (/^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/.test(source)) {
    const [root, ...parts] = splitPath(source)
    let value: unknown = scope[root]
    for (const part of parts) {
      value = unwrap(value)
      if (value === null || value === undefined) return undefined
      if (part === 'Count' && Array.isArray(value)) { value = value.length; continue }
      if ((part === 'IsChecked' || part === 'Value') && ['boolean', 'number', 'string'].includes(typeof value)) continue
      value = (value as Record<string, unknown>)[part]
    }
    return unwrap(value)
  }

  // x:Bind permits method calls and conditional expressions. The gallery uses
  // these for localized labels and simple value projections, so evaluate the
  // expression against the component setup scope after handling XAML literals.
  if (/[$A-Za-z_(]/.test(source)) {
    try {
      const jsSource = source.replace(/\bx:(True|False|Null)\b/g, (_, literal: string) => literal === 'True' ? 'true' : literal === 'False' ? 'false' : 'null')
      const keys = Object.keys(scope).filter(key =>
        /^[A-Za-z_$][\w$]*$/.test(key) && !RESERVED_FUNCTION_PARAMETERS.has(key)
      )
      const lexical = Object.create(null) as Scope
      for (const key of keys) Object.defineProperty(lexical, key, { get: () => scope[key] })
      const evaluated = unwrap(Function('lexical', `with (lexical) { return (${jsSource}) }`)(lexical))
      // Nullable XAML values expose .Value even when their browser model is
      // already a primitive. Let the path resolver unwrap that segment.
      if (evaluated !== undefined) return evaluated
    } catch {
      // Fall through to path lookup for unresolved binding text.
    }
  }

  const rootMatch = source.match(/^([A-Za-z_$][\w$]*)/)
  if (!rootMatch) return undefined
  let value: unknown = scope[rootMatch[1]]
  source = source.slice(rootMatch[0].length)
  for (const part of splitPath(source)) {
    value = unwrap(value)
    if (value === null || value === undefined) return undefined
    if (part === 'Count' && Array.isArray(value)) { value = value.length; continue }
    // XAML bindings commonly spell a boolean ref as Foo.IsChecked.Value.
    // Vue setup refs expose the boolean directly, so these wrapper segments
    // are intentionally transparent at runtime.
    if ((part === 'IsChecked' || part === 'Value') && (typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string')) continue
    value = (value as Record<string, unknown>)[part]
  }
  return unwrap(value)
}

const isExpressionString = (value: string) => {
  const trimmed = value.trim()
  return /^\$t\s*\(/.test(trimmed)
    || /^t\s*\(/.test(trimmed)
    || /^\$\{\s*t\s*\(/.test(trimmed)
}

const bindingOptionValue = (value: unknown, instance: ComponentInternalInstance | null, extraScope?: Scope, objectElement=false): unknown => {
  if(typeof value!=='string')return unwrap(value)
  if(objectElement&&!value.startsWith('{'))return value
  // Quoted option values may include commas, braces, or whitespace.
  if (value.startsWith('"') && value.endsWith('"')) {
    try { return JSON.parse(value) } catch { /* XAML also accepts unescaped backslashes */ }
  }
  const quoted = value.match(/^(['"])([\s\S]*)\1$/)
  return quoted ? quoted[2] : resolveXamlValue(value, instance, extraScope)
}

type BindingSource = { found: false } | { found: true; value: unknown }

const bindingSource = (details: ReturnType<typeof bindingDetails>, instance: ComponentInternalInstance | null, extraScope?: Scope): BindingSource => {
  if (!details.runtimeBinding || details.explicitElement) return { found: false }
  if (details.source !== undefined) return { found: true, value: bindingOptionValue(details.source, instance, extraScope,details.objectElement) }
  if (details.relativeSource !== undefined) {
    const self = /^\{RelativeSource\s+(?:Mode\s*=\s*)?Self\s*\}$/.test(details.relativeSource)
    return { found: true, value: self ? instance?.exposed ?? instance?.proxy ?? instance?.props : undefined }
  }
  if (extraScope && Object.prototype.hasOwnProperty.call(extraScope, 'item')) return { found: true, value: unwrap(extraScope.item) }
  for (let owner = instance; owner; owner = owner.parent) {
    // Fallthrough attrs are tracked through Vue's public proxy. Raw VNode
    // props alone do not invalidate child bindings when a context is replaced.
    const attrs = owner.proxy?.$attrs
    const props = owner.props && Object.prototype.hasOwnProperty.call(owner.props, 'DataContext') ? owner.props
      : attrs && Object.prototype.hasOwnProperty.call(attrs, 'DataContext') ? attrs : owner.vnode.props
    if (hasFrameworkElementOverride(owner,'DataContext')) return { found:true,value:getFrameworkElementProperty(owner,'DataContext') }
    if (props && Object.prototype.hasOwnProperty.call(props, 'DataContext')) {
      const rawContext = unwrap(props.DataContext)
      // x:Bind is lexical to the declaring owner; {Binding} inherits the parent context.
      const contextOwner = typeof rawContext === 'string' && bindingDetails(rawContext).runtimeBinding ? owner.parent : owner
      return { found: true, value: resolveXamlValue(rawContext, contextOwner) }
    }
  }
  const provides = instance?.provides as Record<symbol, unknown> | undefined
  return provides && xamlItemContextKey in provides ? { found: true, value: unwrap(provides[xamlItemContextKey]) } : { found: false }
}

export const resolveXamlValue = (value: unknown, instance: ComponentInternalInstance | null, extraScope?: Scope, preserveColor = false): unknown => {
  if(isObjectBinding(value))return resolveBindingDetails(bindingDetails(value),instance,extraScope,preserveColor)
  if (typeof value !== 'string') return value
  if (value === 'True') return true
  if (value === 'False') return false
  const trimmed = value.trim()
  // "{}" protects literals such as DatePicker format tokens and resource text.
  if (value.startsWith('{}')) return value.slice(2)
  if (/^\{\s*x:Null\s*\}$/.test(trimmed)) return null
  const resource = resourceName(trimmed)
  if (resource) {
    const brush = resolveAcrylicResource(resource, instance)
    if (brush !== undefined) return brush
    if (/^\{\s*StaticResource\b/.test(trimmed)) {
      const names = instance?.parent?.provides?.[xamlNameScopeKey] as Scope | undefined
      if (names && Object.prototype.hasOwnProperty.call(names, resource)) return unwrap(names[resource])
    }
    const primitives = unwrap(instance?.provides?.[xamlPrimitiveResourceKey]) as Record<string, unknown> | undefined
    return primitives?.[resource] ?? resolveRevealResource(resource) ?? buttonResources[resource] ?? dropDownButtonResources[resource] ?? appBarResources[resource] ?? commandBarResources[resource] ?? navigationViewResources[resource] ?? breadcrumbBarResources[resource] ?? menuFlyoutResources[resource] ?? menuBarResources[resource] ?? pivotResources[resource] ?? selectorBarResources[resource] ?? tabViewResources[resource] ?? swipeControlResources[resource] ?? textControlResources[resource] ?? informationControlResources[resource] ?? gridLengthResources[resource] ?? resourceCssVariable(resource)
  }
  const details = bindingDetails(trimmed)
  const directExpression = isExpressionString(trimmed)
    ? trimmed.replace(/^\$\{\s*/, '').replace(/\s*\}$/, '')
    : details.expression
  if (!details.isBinding && !value.includes('{') && !isExpressionString(value)) return preserveColor ? value : xamlColor(value)
  let resolved: unknown
  try {
    const source = bindingSource(details, instance, extraScope)
    if (source.found) {
      const path = directExpression.trim()
      resolved = path ? resolvePath('source' + (path.startsWith('[') ? '' : '.') + path, { source: source.value }) : source.value
    } else if (!directExpression.trim() && details.isBinding
      && extraScope && Object.prototype.hasOwnProperty.call(extraScope, 'item')) {
      resolved = unwrap(extraScope.item)
    } else {
      const scope = scopeFor(instance)
      if (extraScope) {
        for (const [key, scopedValue] of Object.entries(extraScope)) scope[key] = unwrap(scopedValue)
      }
      resolved = resolvePath(directExpression, scope)
    }
    if (resolved !== undefined) resolved = convertBindingValue(details, resolved, instance)
  } catch {
    // An unavailable binding or converter uses FallbackValue when supplied.
    resolved = undefined
  }
  if (details.isBinding) {
    const replacement = resolved === undefined ? details.fallbackValue : resolved === null ? details.targetNullValue : undefined
    if (replacement !== undefined) resolved = bindingOptionValue(replacement, instance, extraScope)
    return preserveColor ? resolved : xamlColor(resolved)
  }
  if (resolved !== undefined) return preserveColor ? resolved : xamlColor(resolved)
  if (isExpressionString(value)) return undefined
  return preserveColor ? value : xamlColor(value)
}

function resolveBindingDetails(details:BindingDetails,instance:ComponentInternalInstance|null,extraScope?:Scope,preserveColor=false):unknown {
  let value:unknown
  try {
    const source=bindingSource(details,instance,extraScope)
    const path=details.expression.trim()
    if(source.found)value=path?resolvePath('source'+(path.startsWith('[')?'':'.')+path,{source:source.value}):source.value
    else {const scope=scopeFor(instance);if(extraScope)for(const [key,v] of Object.entries(extraScope))scope[key]=unwrap(v);value=resolvePath(path,scope)}
    if(value!==undefined)value=convertBindingValue(details,value,instance)
  } catch {value=undefined}
  const replacement=value===undefined?details.fallbackValue:value===null?details.targetNullValue:undefined
  if(replacement!==undefined)value=bindingOptionValue(replacement,instance,extraScope,details.objectElement)
  return preserveColor?value:xamlColor(value)
}

// Track the source separately from its value: different rows can start with
// identical text. A delayed edit must never follow a recycled editor to a new row.
export function bindingOwner(input: unknown, instance: ComponentInternalInstance | null) {
  if (!isObjectBinding(input)&&(typeof input !== 'string' || !input.startsWith('{'))) return undefined
  const details = bindingDetails(input)
  if (!details.isBinding) return undefined
  const source = bindingSource(details, instance)
  const parts = splitPath(details.expression)
  let owner: unknown = source.found ? source.value : undefined
  if (!source.found && parts.length > 1) owner = scopeFor(instance)
  for (const part of parts.slice(0,-1)) owner = unwrap((owner as Scope | undefined)?.[part])
  return owner
}

// Snapshot an explicit OneTime binding at its target, not while normalizing a
// shared VNode. Binding re-evaluates when its DataContext is replaced; x:Bind
// does not. Unavailable late names remain unresolved until initialized.
export const useXamlTargetValue = (read: () => unknown, instance: ComponentInternalInstance | null, preserveColor = false) => {
  let previous: unknown, previousSource: unknown, captured = false
  let snapshot: {value: unknown} | undefined
  // Keep the capture identity as well as the value: replacing DataContext
  // must reapply a OneTime value even when it equals the previous snapshot,
  // because an editable target may have changed locally in the meantime.
  const bindingState = computed<{value: unknown}>((old) => {
    const input = read()
    const details = typeof input === 'string' || isObjectBinding(input) ? effectiveBindingDetails(bindingDetails(typeof input==='string'?input.trim():input), instance) : undefined
    if (!details || !details.isBinding || details.mode !== 'OneTime') {
      const owner = details?.twoWay ? bindingOwner(input, instance) : undefined
      const changed = !sameXamlBindingInput(previous,input) || captured || previousSource !== owner
      previousSource = owner
      captured = false
      previous = input
      const value = resolveXamlValue(input, instance, undefined, preserveColor)
      return !changed && old && Object.is(old.value, value) ? old : {value}
    }
    const bindingContext = details.runtimeBinding ? bindingSource(details, instance) : undefined
    const source = bindingContext?.found ? bindingContext.value : undefined
    if (!sameXamlBindingInput(input,previous) || source !== previousSource) {
      captured = false
      snapshot = undefined
      previous = input
      previousSource = source
    }
    if (!captured) {
      const value = resolveXamlValue(input, instance, undefined, preserveColor)
      snapshot = {value}
      captured = value !== undefined
    }
    return snapshot!
  })
  return Object.assign(computed(() => bindingState.value.value), {bindingState})
}

/**
 * Materialize an XAML DataTemplate against the current item.  Vue's compiler
 * keeps property-element children as VNodes, so the collection controls can
 * render the same tree for every item while resolving `{x:Bind Property}` in
 * the item's data context.
 */
export const materializeXamlVNode = (node: unknown, item: unknown, instance: ComponentInternalInstance | null): unknown => {
  if (!node || typeof node !== 'object') return node
  if (Array.isArray(node)) return node.map((child) => materializeXamlVNode(child, item, instance))
  const vnode = node as VNode
  const propertyName = typeof vnode.type === 'string' ? vnode.type.split('.').pop()?.replace(/^[A-Z]/, (letter) => letter.toLowerCase()) : undefined
  const collectionProperty = (vnode.type as { __collectionProperty?: string; __controlExampleProperty?: string } | undefined)?.__collectionProperty
    ?? (vnode.type as { __controlExampleProperty?: string } | undefined)?.__controlExampleProperty
    ?? (vnode.type as { __swipeProperty?: string } | undefined)?.__swipeProperty
    ?? propertyName
  // normalizeXamlVNode may have visited a DataTemplate before the collection
  // control had an item context. Keep the original XAML values alongside the
  // normalized props so item bindings such as `{x:Bind MsgAlignment}` can be
  // resolved when the template is materialized for its actual item.
  const originalProps = xamlPropSources.get(vnode as object)
  const props = vnode.props
    ? { ...vnode.props }
    : originalProps ? { ...originalProps } : undefined
  if (props) {
    // Layout components are normalized before a collection item exists, so
    // their item bindings may have become undefined. Restore only those
    // binding-valued keys; normalized event listeners and static attributes
    // must remain intact.
    if (originalProps) {
      for (const [key, value] of Object.entries(originalProps)) {
        if (typeof value !== 'string' || (!value.includes('{') && !isExpressionString(value))) continue
        if (props[key] === undefined || props[key] === null) props[key] = value
      }
    }
    const itemScope: Scope = { item, Item: item }
    if (item && typeof item === 'object') Object.assign(itemScope, item as Record<string, unknown>)
    // The ListView messaging sample binds the template Grid's alignment to
    // `MsgAlignment`. A parent ControlExample can normalize that binding
    // before a collection item exists, leaving an undefined prop on the
    // cached VNode. Recover the official item-context value here so the Grid
    // keeps its left/right placement when the DataTemplate is materialized.
    if (componentName(vnode.type) === 'Grid'
      && props.HorizontalAlignment === undefined
      && item && typeof item === 'object'
      && 'MsgAlignment' in item) {
      props.HorizontalAlignment = (item as Record<string, unknown>).MsgAlignment
    }
    for (const [key, value] of Object.entries(props)) {
      if (key === 'key' || key === 'ref' || key.startsWith('on')) continue
      if (eventNames.has(key)) {
        props[`on${key}`] = resolveXamlHandler(value, instance, { item, Item: item, ...(item && typeof item === 'object' ? item as Record<string, unknown> : {}) })
        delete props[key]
        continue
      }
      if (typeof value === 'string' && (value.includes('{') || isExpressionString(value))) {
        const swipeObjectProperty = (componentName(vnode.type) === 'SwipeControl'
          && ['LeftItems', 'RightItems', 'TopItems', 'BottomItems', 'ContentTemplate'].includes(key))
          || (componentName(vnode.type) === 'SwipeItem' && ['IconSource', 'Background', 'Foreground'].includes(key))
        if (swipeObjectProperty && resourceName(value)) continue
        if (value.startsWith('{}') && reactiveComponentNames.has(componentName(vnode.type))) continue
        props[key] = resolveXamlValue(value, instance, itemScope, key === 'Text')
      }
    }
  }
  // A nested DataTemplate owns a new item data context. Resolve the nested
  // collection control itself against the current item, but leave the
  // ItemTemplate body untouched until that collection materializes its item.
  if (collectionProperty === 'itemTemplate' || collectionProperty === 'groupHeaderTemplate' || collectionProperty === 'ContentTemplate') {
    return cloneVNode(vnode, props, true)
  }
  let children = vnode.children
  if (Array.isArray(children)) children = children.map((child) => materializeXamlVNode(child, item, instance)) as VNode['children']
  else if (children && typeof children === 'object') {
    const slots = { ...(children as Record<string, unknown>) }
    for (const [name, slot] of Object.entries(slots)) {
      if (typeof slot !== 'function') continue
      slots[name] = (...args: unknown[]) => {
        const result = (slot as (...args: unknown[]) => unknown)(...args)
        return materializeXamlVNode(result, item, instance)
      }
    }
    children = slots
  }
  const clone = cloneVNode(vnode, props, true)
  clone.children = children
  return clone
}

// A DataTemplate has a reactive item context even when its visual root is a
// panel with cached slot nodes. Preserve control identity while updating data.
const XamlDataTemplateHost=defineComponent({
  name:'XamlDataTemplateHost',inheritAttrs:false,
  props:{Nodes:{type:Array as PropType<unknown[]>,required:true},Item:{type:null as unknown as PropType<any>,default:undefined},Owner:{type:Object as PropType<ComponentInternalInstance|null>,default:null}},
  setup(props){provide(xamlItemContextKey,computed(()=>props.Item));return ()=>h(Fragment,(materializeXamlVNode(props.Nodes,props.Item,props.Owner) as VNode[])??[])}
})
export const xamlTemplateComponent = (nodes: unknown[], item: unknown, instance: ComponentInternalInstance | null) =>
  h(XamlDataTemplateHost,{Nodes:nodes,Item:item,Owner:instance})

const assignPath = (expression: string, value: unknown, instance: ComponentInternalInstance | null) => {
  const parts = splitPath(expression)
  if (!parts.length) return
  let cursor = instance
  while (cursor) {
    if (Object.prototype.hasOwnProperty.call(cursor.setupState, parts[0])) {
      let target: unknown = cursor.setupState
      for (let index = 0; index < parts.length - 1; index += 1) {
        const part = parts[index]
        target = unwrap((target as Record<string, unknown>)[part])
        if (target === null || target === undefined) return
      }
      const finalPart = parts[parts.length - 1]
      const objectTarget = target as Record<string, unknown>
      // setupState is a shallow-unwrapped proxy: assigning its final key
      // normally updates a ref, but nested paths can still expose the ref
      // object itself. Preserve the ref in both cases so TwoWay bindings keep
      // their reactive identity.
      const current = objectTarget[finalPart]
      if (isRef(current)) current.value = value
      else if (isRef(objectTarget)) objectTarget.value = value
      else objectTarget[finalPart] = value
      return
    }
    cursor = cursor.parent
  }

  // TwoWay bindings may target a control registered through x:Name rather
  // than a page setup ref. Resolve the named component and assign its exposed
  // dependency-property-shaped value.
  cursor = instance
  while (cursor) {
    const names = cursor.provides?.[xamlNameScopeKey] as Record<string, unknown> | undefined
    if (names && Object.prototype.hasOwnProperty.call(names, parts[0])) {
      let target: unknown = unwrap(names[parts[0]])
      for (let index = 1; index < parts.length - 1; index += 1) {
        target = unwrap((target as Record<string, unknown> | undefined)?.[parts[index]])
        if (target === null || target === undefined) return
      }
      const finalPart = parts[parts.length - 1]
      const objectTarget = target as Record<string, unknown> | null
      if (!objectTarget) return
      const current = objectTarget[finalPart]
      if (isRef(current)) current.value = value
      else objectTarget[finalPart] = value
      return
    }
    cursor = cursor.parent
  }

  // Control templates and external view models provide their binding scope
  // without declaring page setup variables. Write through that same scope
  // used by resolveXamlValue so TwoWay bindings can complete the round trip.
  cursor = instance?.parent ?? null
  while (cursor) {
    const scope = cursor.provides?.[xamlScopeKey] as Record<string, unknown> | undefined
    if (scope && Object.prototype.hasOwnProperty.call(scope, parts[0])) {
      let target: unknown = scope
      for (let index = 0; index < parts.length - 1; index += 1) {
        target = unwrap((target as Record<string, unknown> | undefined)?.[parts[index]])
        if (target === null || target === undefined) return
      }
      const objectTarget = target as Record<string, unknown>
      const current = objectTarget[parts[parts.length - 1]]
      if (isRef(current)) current.value = value
      else objectTarget[parts[parts.length - 1]] = value
      return
    }
    cursor = cursor.parent
  }
}

/** Write a control value back to the source of a XAML TwoWay binding. */
export const updateXamlBinding = (binding: unknown, value: unknown, instance: ComponentInternalInstance | null) => {
  if (typeof binding !== 'string' && !isObjectBinding(binding)) return
  const details = effectiveBindingDetails(bindingDetails(binding), instance)
  if (!details.twoWay) return
  const next = convertBindingValue(details, value, instance, true)
  if (details.bindBack) {
    const handler = resolvePath(details.bindBack, scopeFor(instance))
    if (typeof handler === 'function') handler(next)
    return
  }
  const source = bindingSource(details, instance)
  if (source.found) {
    const parts = splitPath(details.expression)
    if (!parts.length) return
    let owner = source.value
    for (const part of parts.slice(0, -1)) owner = unwrap((owner as Scope | null | undefined)?.[part])
    if (owner == null || typeof owner !== 'object') return
    const key = parts[parts.length - 1]
    const previous = (owner as Scope)[key]
    if (isRef(previous)) previous.value = next
    else (owner as Scope)[key] = next
    return
  }
  assignPath(details.expression, next, instance)
}

const evaluateHandler = (expression: string, scope: Scope, event: unknown) => {
  const source = expression.trim()
  const direct = resolvePath(source, scope)
  if (typeof direct === 'function') return (...args: unknown[]) => direct(...args)
  const call = source.match(/^([A-Za-z_$][\w$]*)\((.*)\)$/s)
  if (!call || typeof scope[call[1]] !== 'function') return undefined
  const args = call[2].trim()
  try {
    const lexical = Object.create(null) as Scope
    for (const key of Object.keys(scope).filter(key => /^[A-Za-z_$][\w$]*$/.test(key) && !RESERVED_FUNCTION_PARAMETERS.has(key)))
      Object.defineProperty(lexical, key, { get: () => scope[key] })
    const values = args
      ? Function('lexical', '$event', `with (lexical) { return [${args}] }`)(lexical, event)
      : []
    return (...eventArgs: unknown[]) => (scope[call[1]] as (...args: unknown[]) => unknown)(...values, ...eventArgs)
  } catch {
    return (...eventArgs: unknown[]) => (scope[call[1]] as (...args: unknown[]) => unknown)(...eventArgs)
  }
}

export const resolveXamlHandler = (value: unknown, instance: ComponentInternalInstance | null, extraScope?: Scope) => {
  if (typeof value === 'function') return value
  if (typeof value !== 'string') return undefined
  const expression = stripBinding(value)
  const scope = scopeFor(instance)
  if (extraScope) Object.assign(scope, extraScope)
  const assignment = expression.match(/^([A-Za-z_$][\w$]*)\s*=\s*\$event(?:\.([A-Za-z_$][\w$]*))?(?:\s*(===|!==|==|!=)\s*(['"]?[^\s'"]+['"]?))?$/)
  if (assignment) {
    return (event: unknown) => {
      let next: unknown = event
      if (assignment[2]) next = (next as Record<string, unknown> | undefined)?.[assignment[2]]
      if (assignment[3]) {
        const right = assignment[4]?.replace(/^['"]|['"]$/g, '')
        const comparable = right === 'true' ? true : right === 'false' ? false : Number.isNaN(Number(right)) ? right : Number(right)
        next = assignment[3] === '===' ? next === comparable : assignment[3] === '!==' ? next !== comparable : assignment[3] === '==' ? next == comparable : next != comparable
      }
      assignPath(assignment[1], next, instance)
    }
  }
  const literalAssignment = expression.match(/^([A-Za-z_$][\w$]*)\s*=\s*(['"].*['"])$/s)
  if (literalAssignment) {
    return () => assignPath(literalAssignment[1], literalAssignment[2].slice(1, -1), instance)
  }
  return evaluateHandler(expression, scope, undefined)
}

export const normalizeXamlVNode = (node: VNode, instance: ComponentInternalInstance | null, inheritedDefault?: XamlDefaultBindMode, inheritedI18n?: I18n): VNode => {
  // DataTemplate children belong to the materialized item's own namescope.
  // Defer their bindings and x:Name registration until that item exists.
  if (['DataTemplate','Style','Setter'].includes(componentName(node.type))) return node
  // A local resource declaration must be materialized in the resource owner's scope, not an outer panel's.
  if((node.type as {__frameworkVisualProperty?:string})?.__frameworkVisualProperty==='Resources')return node
  // Fragments and structural wrapper nodes normally have no props. Their
  // children can still contain XAML bindings and event names, so do not stop
  // traversal at the wrapper.
  const props = { ...(node.props ?? {}) }
  const originalProps = xamlPropSources.get(node as object) ?? { ...props }
  const uid=xamlUid(originalProps)
  const locale=nodeI18n(originalProps,instance,inheritedI18n)
  // Compiler-hoisted VNodes can be reused on later locale changes. Clone an
  // x:Uid target and bail out of its static-props optimization; normalization
  // must not overwrite the original fallback markup or bind an old language.
  const previousStyleKeys=styleAppliedKeys.get(node)??[]
  for(const key of localizedAppliedKeys.get(node)??[]){if(key in originalProps)props[key]=originalProps[key];else delete props[key]}
  if(uid){node=cloneVNode(node);node.patchFlag=-2}
  xamlPropSources.set(node as object, originalProps)
  const sourceProps={...originalProps}
  const localized=uid?localizeXamlProps(node,uid,locale??xamlI18n(instance)):undefined
  const scopedDefault = readDefaultBindMode(sourceProps) ?? inheritedDefault ?? declaredDefaultBindMode(instance)
  for(const key of previousStyleKeys)if(!(key in originalProps))delete props[key]
  let styleResult:ReturnType<typeof resolveFrameworkStyle>
  if(isFrameworkElementComponent(node.type)){
    const styleKey=Object.keys(originalProps).find(key=>key.toLowerCase()==='style'&&key!=='style')
    styleResult=resolveFrameworkStyle(styleKey?originalProps[styleKey]:undefined,instance,componentName(node.type))
    const defaultUriKey=Object.keys(originalProps).find(key=>key.toLowerCase()==='defaultstyleresourceuri')
    const uriStyle=defaultUriKey?resolveDefaultStyleResource(originalProps[defaultUriKey],instance,componentName(node.type)):undefined
    if(uriStyle)styleResult={setters:{...uriStyle.setters,...styleResult?.setters},base:styleResult?.base??(styleKey&&!styleResult?String(originalProps[styleKey]):undefined)}

    if(styleResult){
      const explicit=new Set(Object.keys(sourceProps).map(key=>key.replace(/-/g,'').toLowerCase()))
      const keys:string[]=[]
      for(const [key,value] of Object.entries(styleResult.setters))if(!explicit.has(key.replace(/-/g,'').toLowerCase())){sourceProps[key]=value;props[key]=value;keys.push(key)}
      styleAppliedKeys.set(node,keys)
      if(styleKey){if(styleResult.base)props[styleKey]=styleResult.base;else delete props[styleKey]}
    }
  }
  if(localized){
    const localizedNames=new Set(Object.keys(localized).map(key=>key.toLowerCase()))
    for(const key of Object.keys(sourceProps))if(localizedNames.has(key.toLowerCase()))delete sourceProps[key]
  }
  const sharedDrag = isFrameworkElementComponent(node.type) && !['ListView','GridView','TreeView','TabView'].includes(componentName(node.type)) &&
    Object.keys(sourceProps).some(k=>['candrag','allowdrop'].includes(k.toLowerCase()))
  const gestureEvents=['Tapped','DoubleTapped','RightTapped','Holding']
  const sharedGesture=isFrameworkElementComponent(node.type)
  const dragEvents=['DragStarting','DragEnter','DragLeave','DragOver','Drop','DropCompleted']
  for (const [name, value] of Object.entries(sourceProps)) {
    if(sharedGesture&&gestureEvents.some(n=>('on'+n).toLowerCase()===name.toLowerCase())){
      const event=gestureEvents.find(n=>('on'+n).toLowerCase()===name.toLowerCase())
      props['onWinuiFramework'+event]=value;delete props[name];continue
    }
    if(sharedDrag&&dragEvents.some(n=>('on'+n).toLowerCase()===name.toLowerCase())){
      const event=dragEvents.find(n=>('on'+n).toLowerCase()===name.toLowerCase())
      props['onWinuiFramework'+event]=value;delete props[name];continue
    }
    if(styleResult&&name.toLowerCase()==='style'&&name!=='style')continue
    if (name.startsWith('on') || name === 'key' || name === 'class' || name === 'style') continue
    const frameworkName = name === 'Name' && isFrameworkElementComponent(node.type) && !sourceProps['x:Name'] && !sourceProps['x:name']
    if (name === 'ref' || /^x:name$/i.test(name) || frameworkName) {
      // Keep Vue's ref registration, and expose the XAML name on the DOM so
      // Target="{x:Bind testButton}" can still resolve after a slot is
      // teleported outside the page subtree.
      if (typeof value === 'string' && value.trim()) props['data-xaml-ref'] = value.trim()
      if ((/^x:name$/i.test(name) || frameworkName) && typeof value === 'string' && value.trim()) {
        const nameScope = instance?.provides?.[xamlNameScopeKey] as Record<string, unknown> | undefined
        if (nameScope) {
          const xamlName = value.trim()
          const register = (vnode: VNode) => {
            const component = vnode.component as {
              exposed?: Record<string, unknown> | null
              exposeProxy?: unknown
              proxy?: unknown
            } | null
            const exposed = component?.exposed
            if (exposed) {
              if ((exposed as Record<PropertyKey, unknown>)[xamlControlIdentityKey]) {
                if (nameScope[xamlName] !== exposed) nameScope[xamlName] = exposed
                return
              }
              // Keep a stable XAML namescope object around the component's
              // exposed refs. Vue's public expose proxy unwraps refs on read,
              // but assigning through it can miss a computed setter. XAML
              // TwoWay bindings need both operations to be dependency-property
              // shaped, so unwrap on get and write through the original ref.
              let exposedBindingProxy = xamlExposedBindingProxies.get(exposed)
              if (!exposedBindingProxy) {
                exposedBindingProxy = new Proxy(exposed, {
                  get(target, property, receiver) {
                    if (property === 'ClearValue' && !Reflect.has(target, property)) return (dependencyProperty: { ClearValue?: (target: unknown) => void }) => dependencyProperty?.ClearValue?.(exposedBindingProxy)
                    if (!Reflect.has(target, property) && isFrameworkElementProperty(property) && vnode.component) return getFrameworkElementProperty(vnode.component, String(property))
                    return unwrap(Reflect.get(target, property, receiver))
                  },
                  set(target, property, next, receiver) {
                    if (!Reflect.has(target, property) && isFrameworkElementProperty(property) && vnode.component) return setFrameworkElementProperty(vnode.component, String(property), next)
                    const current = Reflect.get(target, property, receiver)
                    if (isRef(current) && !isRef(next)) {
                      current.value = next
                      return true
                    }
                    return Reflect.set(target, property, next, receiver)
                  }
                })
                xamlExposedBindingProxies.set(exposed, exposedBindingProxy)
              }
              if (nameScope[xamlName] !== exposedBindingProxy) nameScope[xamlName] = exposedBindingProxy
              return
            }
            if (vnode.component && component?.proxy && typeof component.proxy === 'object') {
              let frameworkProxy=xamlFrameworkBindingProxies.get(vnode.component)
              if(!frameworkProxy){
                const owner=vnode.component
                frameworkProxy=new Proxy(component.proxy as object,{
                  get(target, property, receiver) {
                    if(isFrameworkElementProperty(property))return getFrameworkElementProperty(owner,String(property))
                    return Reflect.get(target,property,receiver)
                  },
                  set(target, property, next, receiver){
                    if(isFrameworkElementProperty(property))return setFrameworkElementProperty(owner,String(property),next)
                    return Reflect.set(target,property,next,receiver)
                  }
                })
                xamlFrameworkBindingProxies.set(owner,frameworkProxy)
              }
              if(nameScope[xamlName]!==frameworkProxy)nameScope[xamlName]=frameworkProxy
              return
            }
            nameScope[xamlName] = component?.exposeProxy ?? component?.proxy ?? vnode.el ?? undefined
          }
          const previousMounted = props.onVnodeMounted
          const previousUpdated = props.onVnodeUpdated
          const previousBeforeUnmount = props.onVnodeBeforeUnmount
          props.onVnodeMounted = (vnode: VNode) => {
            if (typeof previousMounted === 'function') previousMounted(vnode)
            register(vnode)
          }
          props.onVnodeUpdated = (vnode: VNode, previousVNode: VNode) => {
            if (typeof previousUpdated === 'function') previousUpdated(vnode, previousVNode)
            register(vnode)
          }
          props.onVnodeBeforeUnmount = (vnode: VNode) => {
            if (typeof previousBeforeUnmount === 'function') previousBeforeUnmount(vnode)
            delete nameScope[xamlName]
          }
        }
      }
      if (/^x:name$/i.test(name)) delete props[name]
      continue
    }
    if (eventNames.has(name)) {
      // Named controls are registered after the first template render. Resolve
      // a handler at dispatch time so Click="rc.RequestRefresh" can refer to
      // a sibling x:Name without losing the listener before it mounts.
      const layoutNativeEvents: Record<string, string> = {
        PointerMoved: 'onPointermove', PointerPressed: 'onPointerdown', PointerReleased: 'onPointerup',
        PointerEntered: 'onPointerenter', PointerExited: 'onPointerleave',
        PointerCanceled: 'onPointercancel', PointerCaptureLost: 'onLostpointercapture',
        GotFocus: 'onFocusin', LostFocus: 'onFocusout', KeyDown: 'onKeydown', KeyUp: 'onKeyup',
        PreviewKeyDown: 'onKeydownCapture', PreviewKeyUp: 'onKeyupCapture', PointerWheelChanged: 'onWheel'
      }
      const collectionFocus = ['GridView', 'ListView'].includes(componentName(node.type)) && ['GotFocus', 'LostFocus'].includes(name)
      const layoutHost = collectionFocus || typeof node.type === 'string' || ['Border', 'Grid', 'StackPanel', 'Line', 'Polyline', 'Path'].includes(componentName(node.type))
      // Button consumes XAML Click directly; Vue warns on its PascalCase name
      // when the same handler is represented as a native-style onClick prop.
      const directClick = name === 'Click' && componentName(node.type) === 'Button'
      const handlerProp = (sharedGesture&&gestureEvents.includes(name)||sharedDrag&&dragEvents.includes(name)) ? 'onWinuiFramework'+name : directClick ? name : layoutHost && layoutNativeEvents[name] ? layoutNativeEvents[name] : eventProp(name)
      props[handlerProp] = (...args: unknown[]) => {
        const handler = resolveXamlHandler(value, instance, instance?.provides?.[xamlNameScopeKey] as Scope | undefined)
        if (collectionFocus) return handler?.(node.component?.exposeProxy ?? node.component?.proxy, args[0])
        const names = instance?.provides?.[xamlNameScopeKey] as Scope | undefined
        const xamlName = String(sourceProps['x:Name'] ?? sourceProps['x:name'] ?? '')
        const sender = names?.[xamlName] ?? node.component?.exposeProxy ?? node.component?.proxy
        // DOM-hosted XAML events bubble/capture with the native event, but
        // the XAML callback receives a routed-event sender and args, not the
        // browser event in the sender position. Native Vue @pointerdown
        // listeners are intentionally unaffected.
        if(layoutHost && layoutNativeEvents[name] && typeof Event!=='undefined' && args[0] instanceof Event) {
          const event=args[0]
          const target=event.target instanceof Element?event.target:null
          const sourceName=target?.closest('[data-xaml-ref]')?.getAttribute('data-xaml-ref')
          const origin=sourceName&&names?.[sourceName]?names[sourceName]:event.target
          const host=sender??event.currentTarget
          const routed:Record<string,unknown>={OriginalSource:origin,OriginalEvent:event,Handled:false}
          if(typeof KeyboardEvent!=='undefined'&&event instanceof KeyboardEvent){
            const keys:Record<string,string>={' ':'Space',ArrowLeft:'Left',ArrowRight:'Right',ArrowUp:'Up',ArrowDown:'Down',Escape:'Escape'}
            routed.Key=keys[event.key]??event.key
            routed.OriginalKey=routed.Key
          }
          if(typeof MouseEvent!=='undefined'&&event instanceof MouseEvent&&name.startsWith('Pointer')){
            const pointer=event as PointerEvent
            const types:Record<string,string>={mouse:'Mouse',pen:'Pen',touch:'Touch'}
            const wheel=typeof WheelEvent!=='undefined'&&event instanceof WheelEvent?event:undefined
            routed.Pointer={PointerId:pointer.pointerId??0,PointerDeviceType:types[pointer.pointerType]??'Mouse'}
            routed.GetCurrentPoint=(relativeTo?:unknown)=>{
              const candidate=relativeTo as {Element?:Element;$el?:Element}|null
              const element=relativeTo instanceof Element?relativeTo:candidate?.Element??candidate?.$el
              const rect=element?.getBoundingClientRect?.()
              const properties={IsLeftButtonPressed:Boolean(event.buttons&1),IsRightButtonPressed:Boolean(event.buttons&2),IsMiddleButtonPressed:Boolean(event.buttons&4),MouseWheelDelta:wheel?-wheel.deltaY:0}
              return {Position:{X:event.clientX-(rect?.left??0),Y:event.clientY-(rect?.top??0)},IsInContact:event.buttons!==0,Properties:properties}
            }
          }
          const result=handler?.(host,routed)
          if(routed.Handled){event.preventDefault();event.stopPropagation()}
          return result
        }
        if (['TextBox', 'PasswordBox', 'AutoSuggestBox', 'RichEditBox', 'RichTextBlock'].includes(componentName(node.type)) && args.length < 2) {
          return handler?.(sender, args[0] ?? { OriginalSource: sender, Handled: false })
        }
        if (name === 'ValueChanged' && componentName(node.type) === 'NumberBox' && args.length === 1) {
          return handler?.(sender, args[0])
        }
        if (name === 'ValueChanged' && componentName(node.type) === 'Slider' && xamlName && names?.[xamlName] && args.length >= 2) {
          return handler?.(sender, ...args.slice(1))
        }
        if (name === 'SelectionChanged' && componentName(node.type) === 'ComboBox' && xamlName && names?.[xamlName] && args.length >= 2) {
          return handler?.(sender, ...args.slice(1))
        }
        return handler?.(...args)
      }
      if (!directClick) delete props[name]
      continue
    }
    if (typeof value === 'string' && value.startsWith('{')) {
      const parsed = bindingDetails(value)
      const lexicallyScoped = parsed.isBinding && !parsed.runtimeBinding && !parsed.mode && scopedDefault
      const expression = lexicallyScoped
        ? value.trimEnd().slice(0, -1).trimEnd() + (/^\{x:Bind\s*\}$/.test(value.trim()) ? ' Mode=' : ', Mode=') + scopedDefault + '}'
        : value
      const details = effectiveBindingDetails(bindingDetails(expression), instance, scopedDefault)
      let resolved = resolveXamlValue(expression, instance, instance?.provides?.[xamlNameScopeKey] as Scope | undefined)
      if (/^RelativePanel\./.test(name) && resolved && typeof resolved === 'object') {
        const element = (resolved as { $el?: Element }).$el ?? resolved as Element
        const targetName = typeof element.getAttribute === 'function' ? element.getAttribute('data-xaml-ref') : undefined
        if (targetName) resolved = targetName
      }
      // Vue component props keep the XAML expression so their computed
      // resolvers remain reactive to page state. Native nodes need the
      // current value, and resources are always materialized as CSS vars.
      // ItemTemplate and GroupHeaderTemplate use StaticResource as an object
      // lookup, not as a CSS brush. Preserve that XAML marker for collection
      // controls so `<GridView ItemTemplate="{StaticResource ImageTemplate}" />`
      // can resolve the actual DataTemplate from Page.Resources.
      const collectionTemplateResource = resourceName(value)
        && ['ItemTemplate', 'GroupHeaderTemplate', 'MenuItemTemplate', 'MenuItemTemplateSelector',
          'MenuItemContainerStyle', 'MenuItemContainerStyleSelector', 'HeaderTemplate', 'ContentTemplate', 'ItemInfo', 'PaneToggleButtonStyle', 'Command', 'Flyout', 'ItemContainerStyle'].includes(name)
      const settingsObjectResource = resourceName(value)
        && ['Card', 'Expander', 'ExpanderItemStyleSelector', 'SettingsCard', 'SettingsExpander', 'SettingsExpanderItemStyleSelector'].includes(componentName(node.type))
        && ['DefaultStyle', 'ClickableStyle', 'Header', 'Description', 'HeaderIcon', 'ActionIcon', 'Content', 'ContentTemplate', 'Items', 'ItemsSource', 'ItemsHeader', 'ItemsFooter', 'ItemTemplate', 'ItemContainerStyle', 'ItemContainerStyleSelector', 'Command'].includes(name)
      const paintResource = resourceName(value) && ['Background', 'PaneBackground', 'Fill', 'Stroke', 'Shadow'].includes(name)
        && reactiveComponentNames.has(componentName(node.type))
      const calendarTemplateResource = resourceName(value)
        && ['CalendarView', 'CalendarDatePicker', 'DatePicker', 'TimePicker'].includes(componentName(node.type))
        && ['Style', 'HeaderTemplate', 'CalendarViewStyle'].includes(name)
      const informationTemplateResource = resourceName(value)
        && ((componentName(node.type) === 'InfoBadge' && name === 'Style')
          || (componentName(node.type) === 'InfoBar' && name === 'CloseButtonStyle'))
      const flyoutTemplateResource = resourceName(value)
        && componentName(node.type) === 'Flyout' && name === 'FlyoutPresenterStyle'
      const scrollViewerTemplateResource = resourceName(value)
        && componentName(node.type) === 'ScrollViewer' && name === 'Template'
      const pivotTemplateResource = resourceName(value)
        && ['Pivot', 'PivotItem'].includes(componentName(node.type))
        && ['TitleTemplate', 'HeaderTemplate', 'LeftHeaderTemplate', 'RightHeaderTemplate', 'ContentTemplate', 'ItemTemplate'].includes(name)
      const tabViewTemplateResource = resourceName(value)
        && ['TabView', 'TabViewItem'].includes(componentName(node.type))
        && ['TabItemTemplate', 'TabItemTemplateSelector', 'TabStripHeaderTemplate', 'TabStripFooterTemplate', 'HeaderTemplate', 'ContentTemplate', 'IconSource', 'ContextFlyout', 'ToolTipService.ToolTip'].includes(name)
      const pipsPagerStyleResource = resourceName(value) && componentName(node.type) === 'PipsPager'
        && ['PreviousButtonStyle', 'NextButtonStyle', 'SelectedPipStyle', 'NormalPipStyle'].includes(name)
      const imageSourceResource = resourceName(value)
        && ((componentName(node.type) === 'Image' && name === 'Source')
          || (componentName(node.type) === 'PersonPicture' && ['ProfilePicture', 'BadgeImageSource'].includes(name))
          || (['BitmapImage', 'SvgImageSource'].includes(componentName(node.type)) && name === 'UriSource'))
      const swipeObjectResource = resourceName(value)
        && ((componentName(node.type) === 'SwipeControl' && ['LeftItems', 'RightItems', 'TopItems', 'BottomItems', 'ContentTemplate'].includes(name))
          || (componentName(node.type) === 'SwipeItem' && ['IconSource', 'Background', 'Foreground'].includes(name)))
      // Collection property elements are structural markers. Their values
      // are consumed by the owning collection control (for example
      // ItemsStackPanel.AreStickyGroupHeadersEnabled), so keep the original
      // binding expression instead of freezing it to the value seen while
      // the page's VNode tree is normalized. The control resolves it against
      // the live page scope on every computed pass.
      const collectionPropertyNode = Boolean((node.type as { __collectionProperty?: string; __navigationProperty?: string } | undefined)?.__collectionProperty
        || (node.type as { __navigationProperty?: string } | undefined)?.__navigationProperty
        || (node.type as { __tabViewProperty?: string } | undefined)?.__tabViewProperty
        || (node.type as { __swipeProperty?: string } | undefined)?.__swipeProperty
        || (node.type as { __settingsCardProperty?: string } | undefined)?.__settingsCardProperty
        || (node.type as { __settingsExpanderProperty?: string } | undefined)?.__settingsExpanderProperty)
      props[name] = settingsObjectResource || paintResource || collectionPropertyNode || calendarTemplateResource || informationTemplateResource || flyoutTemplateResource || scrollViewerTemplateResource || pivotTemplateResource || tabViewTemplateResource || pipsPagerStyleResource || imageSourceResource || swipeObjectResource
        ? expression
        : typeof node.type === 'string' || /^(Grid|Canvas|RelativePanel)\./.test(name)
          || (resourceName(value) && !collectionTemplateResource)
          || !reactiveComponentNames.has(componentName(node.type))
          ? resolved
          : expression
      if (details.twoWay && !name.includes('.') && !(componentName(node.type) === 'TextBox' && name === 'Text')) {
        props[`onUpdate:${name}`] = (next: unknown) => updateXamlBinding(expression, next, instance)
      }
    }
    if (typeof node.type === 'string' && (name === 'Background' || name === 'BorderBrush' || name === 'Foreground')) {
      const resolved = resolveXamlValue(value, instance)
      const style = typeof props.style === 'object' && props.style !== null ? { ...(props.style as Record<string, unknown>) } : {}
      if (name === 'Background') style.background = resolved
      if (name === 'BorderBrush') style.borderColor = resolved
      if (name === 'Foreground') style.color = resolved
      props.style = style
      delete props[name]
    }
    if (typeof node.type === 'string' && name === 'Source') {
      props.src = resolveXamlValue(value, instance)
      delete props[name]
    }
  }
  if(localized){
    localizedAppliedKeys.set(node,Object.keys(localized))
    for(const [key,value] of Object.entries(localized)){
      for(const existing of Object.keys(props))if(existing!==key&&existing.toLowerCase()===key.toLowerCase())delete props[existing]
      props[key]=value
    }
  }
  if (Array.isArray(node.children)) {
    node.children = node.children.map((child) => child && typeof child === 'object' && 'type' in child
      ? normalizeXamlVNode(child as VNode, instance, scopedDefault, locale)
      : child)
  }
  if (node.children && typeof node.children === 'object' && !Array.isArray(node.children)) {
    const children = { ...node.children } as Record<string, unknown>
    for (const [slotName, slot] of Object.entries(children)) {
      if (typeof slot !== 'function') continue
      children[slotName] = (...args: unknown[]) => {
        const result = (slot as (...args: unknown[]) => unknown)(...args)
        return Array.isArray(result)
          ? result.map((child) => child && typeof child === 'object' && 'type' in child ? normalizeXamlVNode(child as VNode, instance, scopedDefault, locale) : child)
          : result
      }
    }
    node.children = children
  }
  node.props = Object.keys(props).length || node.props ? props : node.props
  return node
}

/**
 * Resolve a bare XAML resource name against the owning page scope.  XAML lets a
 * `{StaticResource Key}` marker name an object that the code-behind provides
 * rather than one declared in `Page.Resources` — a DataTemplateSelector is the
 * common case.  `resolveXamlValue` cannot be used here because a bare identifier
 * is indistinguishable from a literal string, so look the name up directly.
 */
export const resolveXamlResourceObject = (name: unknown, instance: ComponentInternalInstance | null): unknown => {
  if (typeof name !== 'string' || !name.trim()) return undefined
  try {
    const scope = scopeFor(instance)
    const key = name.trim()
    return Object.prototype.hasOwnProperty.call(scope, key) ? scope[key] : undefined
  } catch {
    return undefined
  }
}

export const normalizeXamlNodes = (nodes: VNode[], instance = getCurrentInstance()) =>
  nodes.map((node) => normalizeXamlVNode(node, instance))

