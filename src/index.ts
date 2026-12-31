import type { App } from 'vue'
import { registerWinUIComponents } from './components/register'
import { installPointerInput } from './components/pointerInput'
import { installFocusVisuals } from './components/focusVisualRuntime'
import { installAppPageZoomPolicy } from './components/appPageZoomPolicy'
import { appSurfaceFor, createNativeAppSurfaceId, installNativeAppSurface, nativeAppSurfaceKey } from './components/nativeAppInteraction'
import { createI18n, i18nKey, type I18n } from './components/i18n'
import { beginPwaStartupSplash, getPwaStartupSplash, type StartupSplashOptions } from './startupSplash'
import './styles/theme.css'
import './styles/accentText.css'
import './styles/buttonResources.css'
import './styles/dropDownButtonResources.css'
import './styles/pivot.css'
import './styles/swipe.css'
import './styles/animations.css'
import './styles/icons.css'
import './styles/startupSplash.css'

// Named component imports need the same input policy as the global plugin.
installPointerInput()
installFocusVisuals()

export interface WinUIOnWebOptions {
  locale?: string
  i18n?: I18n
  /** Opt in for desktop-like app browser interaction (not embedded websites). */
  nativeAppInteraction?: boolean
  /** Installed PWA only; false opts out. Lazy routers can set manualReady. */
  startupSplash?: StartupSplashOptions | false
}

export const WinUIOnWeb = {
  install(app: App, options: WinUIOnWebOptions = {}): void {
    registerWinUIComponents(app)
    const locale = options.locale
    const i18n = options.i18n ?? createI18n(locale)
    app.provide(i18nKey, i18n)
    app.config.globalProperties.$t = i18n.t
    if(options.nativeAppInteraction){
      const id=createNativeAppSurfaceId(),mount=app.mount,unmount=app.unmount
      let dispose:(()=>void)|undefined
      app.provide(nativeAppSurfaceKey,id)
      app.mount=((...args:Parameters<App['mount']>)=>{
        const target=typeof args[0]==='string'&&typeof document!=='undefined'?document.querySelector(args[0]):args[0]
        if(target&&typeof target==='object'&&(target as HTMLElement).nodeType===1){
          dispose?.();const root=target as HTMLElement
          const removeSurface=installNativeAppSurface(root,id)
          const removeZoom=installAppPageZoomPolicy(root,{inSurface:node=>appSurfaceFor(node)===root,suppressTouchPinch:true})
          dispose=()=>{removeZoom();removeSurface()}
        }
        try{return mount.apply(app,args)}catch(error){dispose?.();dispose=undefined;throw error}
      }) as App['mount']
      app.unmount=(()=>{try{return unmount.call(app)}finally{dispose?.();dispose=undefined}}) as App['unmount']
    }
    if (options.startupSplash === false) getPwaStartupSplash()?.dismiss()
    else {
      const splash = beginPwaStartupSplash(options.startupSplash)
      if (splash?.active && !options.startupSplash?.manualReady) {
        // Only wrap mount for installed PWAs, never add per-component lifecycle
        // cost to the browser or Gallery route transitions.
        const mount = app.mount
        app.mount = ((...args: Parameters<App['mount']>) => {
          const instance = mount.apply(app, args)
          void splash.ready()
          return instance
        }) as App['mount']
      }
    }
  }
}

export default WinUIOnWeb
export { registerWinUIComponents }
export { beginPwaStartupSplash, getPwaStartupSplash, completePwaStartupSplash, type StartupSplashOptions, type StartupSplashController } from './startupSplash'
export { typographyStyles, typographyRole, spacingScale, type TypographyStyleName } from './components/typography'
export { default as DesignResourceTable } from './components/DesignResourceTable.vue'
export { createI18n, i18nKey, normalizeLocale, useI18n, getSystemLanguage, getDefaultLanguage, getSupportedLocales } from './components/i18n'
export type { I18n, Locale, ResourceBundle, ResourceMap } from './components/i18n'
export { xamlNameScopeKey, xamlScopeKey } from './components/xamlRuntime'
export { loadWinUIIconFont } from './components/iconFont'
export type { WinUIIconFontSource } from './components/iconFont'
export { connectSystemAccentColorHost, createBrowserSystemAccentColorHostAdapter } from './systemAccentColor'
export type { SystemAccentColorHostAdapter, SystemAccentColorHostTarget, SystemAccentColorPalette } from './systemAccentColor'

// Named exports support local registration and TypeScript-aware imports.
export { default as AnimatedIcon } from './components/AnimatedIcon.vue'
export { default as CopyFeedbackIcon } from './components/CopyFeedbackIcon.vue'
export { copyFeedbackLottie, createAnimatedCopyVisualSource } from './components/copyFeedbackAnimation'
export { createGalleryLottieLogoSource } from './components/galleryLottieLogo'
export { default as AnimatedVisualPlayer } from './components/AnimatedVisualPlayer.vue'
export { default as AnnotatedScrollBar } from './components/AnnotatedScrollBar.vue'
export { default as AppBarButton } from './components/AppBarButton.vue'
export { default as AppBarSeparator } from './components/AppBarSeparator.vue'
export { default as AppBarToggleButton } from './components/AppBarToggleButton.vue'
export { default as AutoSuggestBox } from './components/AutoSuggestBox.vue'
export { default as BitmapIcon } from './components/BitmapIcon.vue'
export { default as BitmapImage } from './components/BitmapImage.vue'
export { default as Border } from './components/Border.vue'
export { default as BreadcrumbBar } from './components/BreadcrumbBar.vue'
export { default as BreadcrumbBarItem } from './components/BreadcrumbBarItem.vue'
export { default as Button } from './components/Button.vue'
export { default as CalendarDatePicker } from './components/CalendarDatePicker.vue'
export { default as CalendarView } from './components/CalendarView.vue'
export { default as Canvas } from './components/Canvas.vue'
export { default as CaptureElement } from './components/CaptureElement.vue'
export { default as Case } from './components/Case.vue'
export { default as CheckBox } from './components/CheckBox.vue'
export { default as ColorPicker } from './components/ColorPicker.vue'
export { default as ColumnDefinition } from './components/ColumnDefinition.vue'
export { default as ComboBox } from './components/ComboBox.vue'
export { default as CommandBar } from './components/CommandBar.vue'

// Additional controls available as named Vue imports.
export { default as CommandBarFlyout } from './components/CommandBarFlyout.vue'
export { default as ContentDialog } from './components/ContentDialog.vue'
export { default as ContentPresenter } from './components/ContentPresenter.vue'
export { default as DatePicker } from './components/DatePicker.vue'
export { default as DropDownButton } from './components/DropDownButton.vue'
export { default as Ellipse } from './components/Ellipse.vue'
export { Polygon } from './components/Shapes'
export { default as Expander } from './components/Expander.vue'
export { default as FlipView } from './components/FlipView.vue'
export { default as Flyout } from './components/Flyout.vue'
export { default as FontIcon } from './components/FontIcon.vue'
export { default as Frame } from './components/Frame.vue'
export { default as Grid } from './components/Grid.vue'
export { default as GridView } from './components/GridView.vue'
export { default as HyperlinkButton } from './components/HyperlinkButton.vue'
export { default as Image } from './components/Image.vue'
export { default as ImageIcon } from './components/ImageIcon.vue'
export { default as InfoBadge } from './components/InfoBadge.vue'
export { default as InfoBar } from './components/InfoBar.vue'
export { default as ItemContainer } from './components/ItemContainer.vue'
export { default as ItemsControl } from './components/ItemsControl.vue'
export { default as ItemsRepeater } from './components/ItemsRepeater.vue'
export { default as ItemsRepeaterScrollHost } from './components/ItemsRepeaterScrollHost.vue'
export { default as ItemsView } from './components/ItemsView.vue'
export { default as ListBox } from './components/ListBox.vue'
export { default as ListView } from './components/ListView.vue'
export { default as MediaPlayerElement } from './components/MediaPlayerElement.vue'
export { default as MenuBar } from './components/MenuBar.vue'
export { default as MenuBarItem } from './components/MenuBarItem.vue'
export { default as MenuFlyout } from './components/MenuFlyout.vue'
export { default as NavigationView } from './components/NavigationView.vue'
export { default as NumberBox } from './components/NumberBox.vue'
export { default as Page } from './components/Page.vue'
export { default as ParallaxView } from './components/ParallaxView.vue'
export { default as PasswordBox } from './components/PasswordBox.vue'
export { default as PathIcon } from './components/PathIcon.vue'
export { default as PersonPicture } from './components/PersonPicture.vue'
export { default as PipsPager } from './components/PipsPager.vue'
export { default as Pivot } from './components/Pivot.vue'
export { default as PivotItem } from './components/PivotItem.vue'
export { default as Popup } from './components/Popup.vue'
export { default as ProgressBar } from './components/ProgressBar.vue'
export { default as ProgressRing } from './components/ProgressRing.vue'
export { default as ImageBrush, createImageBrush, type ImageBrushValue } from './components/ImageBrush'
export { default as LinearGradientBrush, createLinearGradientBrush, type LinearGradientBrushValue } from './components/LinearGradientBrush'
export { default as RadialGradientBrush } from './components/RadialGradientBrush.vue'
export { default as RadioButton } from './components/RadioButton.vue'
export { default as RadioButtons } from './components/RadioButtons.vue'
export { default as Rating, default as RatingControl } from './components/Rating.vue'
export { default as Rectangle } from './components/Rectangle.vue'
export { default as RefreshContainer } from './components/RefreshContainer.vue'
export { default as RefreshVisualizer } from './components/RefreshVisualizer.vue'
export { default as RelativePanel } from './components/RelativePanel.vue'
export { default as RepeatButton } from './components/RepeatButton.vue'
export { default as RichEditBox } from './components/RichEditBox.vue'
export { default as RichTextBlock } from './components/RichTextBlock.vue'
export { default as RichTextBlockOverflow } from './components/RichTextBlockOverflow.vue'
export { default as RowDefinition } from './components/RowDefinition.vue'
export { default as ScrollBar } from './components/ScrollBar.vue'
export { default as ScrollView } from './components/ScrollView.vue'
export { default as ScrollViewer } from './components/ScrollViewer.vue'
export { default as SelectorBar } from './components/SelectorBar.vue'
export { default as SelectorBarItem } from './components/SelectorBarItem.vue'
export { default as SemanticZoom } from './components/SemanticZoom.vue'
export { default as Card, default as SettingsCard } from './components/SettingsCard.vue'
export { default as SettingsExpander } from './components/SettingsExpander.vue'
export { SettingsExpanderItemStyleSelector as ExpanderItemStyleSelector, SettingsExpanderItemStyleSelector } from './components/SettingsExpanderProperties'
export { default as Slider } from './components/Slider.vue'
export { default as SplitButton } from './components/SplitButton.vue'
export { default as SplitView } from './components/SplitView.vue'
export { default as StackPanel } from './components/StackPanel.vue'
export { default as SvgImageSource } from './components/SvgImageSource.vue'
export { default as SwipeControl } from './components/SwipeControl.vue'
export { default as SwitchPresenter } from './components/SwitchPresenter.vue'
export { default as SymbolIcon } from './components/SymbolIcon.vue'
export { default as SystemBackdropElement } from './components/SystemBackdropElement.vue'
export { default as TabView } from './components/TabView.vue'
export { default as TabViewItem } from './components/TabViewItem.vue'
export { default as TeachingTip } from './components/TeachingTip.vue'
export { default as TextBlock } from './components/TextBlock.vue'
export { Binding } from './components/xamlTextProperty'
import TextBoxComponent from './components/TextBox.vue'
export const TextBox = Object.assign(TextBoxComponent, { TextProperty: 'Text' as const })
export { default as ThemeShadow } from './components/ThemeShadow.vue'
export { default as TimePicker } from './components/TimePicker.vue'
export { default as TitleBar } from './components/TitleBar.vue'
export { default as ToggleButton } from './components/ToggleButton.vue'
export { default as ToggleSplitButton } from './components/ToggleSplitButton.vue'
export { default as ToggleSwitch } from './components/ToggleSwitch.vue'
export { default as ToolTip } from './components/ToolTip.vue'
export { default as ToolTipService } from './components/ToolTipService.vue'
export { default as TreeView } from './components/TreeView.vue'
export { default as VariableSizedWrapGrid } from './components/VariableSizedWrapGrid.vue'
export { default as Viewbox } from './components/Viewbox.vue'
export { default as VirtualizingUniformGrid } from './components/VirtualizingUniformGrid.vue'

export * from './api'

export { default as TableView } from './components/TableView.vue'
export { TableViewColumns, TableViewTextColumnElement, TableViewTemplateColumnElement, TableViewTemplateCellTemplate } from './components/TableViewProperties'
export { ListBoxItem, ListViewItem, GridViewItem, FlipViewItem } from './components/CollectionInlineItems'
export type * from './components/tableViewColumns'
export { TableViewSource } from './components/TableViewSource'
export { default as WrapPanel, WrapPanelItemsStretch } from './components/WrapPanel.vue'
export { default as Chart } from './components/Chart.vue'
export { CategoryAxis, LinearAxis, DateTimeAxis, LineSeries, AreaSeries, BarSeries, Samples } from './components/chartParts'
export type { ChartAxis, ChartSeries, ChartSample, ChartData, ChartAxes, ChartValue, ChartMarker, ChartDash, GridLines } from './components/chartParts'
export { default as InkCanvas } from './components/InkCanvas.vue'
export { default as InkToolbar } from './components/InkToolbar.vue'
export { InkToolbarBallpointPenButton, InkToolbarFountainPenButton, InkToolbarPencilButton, InkToolbarHighlighterButton, InkToolbarEraserButton, InkToolbarChildren } from './components/inkToolbarTools'
export type { InkToolbarTool, InkToolSettings } from './components/inkToolbarTools'


export * from './components/annotatedScrollBarRuntime'

export { default as PagerControl } from './components/PagerControl.vue'
export * from './components/pagerControlRuntime'
export { default as LayoutPanel } from './components/LayoutPanel.vue'

export type { LayoutPanelLayout } from './components/layoutPanelLayouts'

export { createWallpaperMicaHostAdapter, composeMicaWallpaper, resolveMicaWallpaperViewport, type MicaWallpaperFrame, type MicaWallpaperSource, type MicaWallpaperViewportGeometry, type MicaWallpaperViewport } from './components/micaWallpaper'

export { default as Window } from './components/Window.vue'
export { WindowSystemBackdrop } from './components/systemBackdropXaml'

export type { FrameworkElementProperties } from './components/frameworkElementBase'

export { PlaneProjection, Matrix3DProjection, CompositeTransform3D, PerspectiveTransform3D, ScalarTransition, Vector3Transition, TranslateTransform, RotateTransform, ScaleTransform, SkewTransform, MatrixTransform, CompositeTransform, TransformGroup } from './components/frameworkVisual'

export {default as BrushTransition,createBrushTransition} from './components/BrushTransition'

export {RatingItemFontInfo,RatingItemImageInfo,createRatingItemFontInfo,createRatingItemImageInfo} from './components/ratingItemInfo'

export { Application, FocusVisualKind } from './components/focusVisualRuntime'
