import type { App } from 'vue'
import { registerWinUIComponents } from './components/register'
import { installPointerInput } from './components/pointerInput'
import { createI18n, i18nKey, type I18n } from './components/i18n'
import './styles/theme.css'
import './styles/accentText.css'
import './styles/buttonResources.css'
import './styles/dropDownButtonResources.css'
import './styles/pivot.css'
import './styles/swipe.css'
import './styles/animations.css'
import './styles/icons.css'

// Named component imports need the same input policy as the global plugin.
installPointerInput()

export interface WinUIOnWebOptions {
  locale?: string
  i18n?: I18n
}

export const WinUIOnWeb = {
  install(app: App, options: WinUIOnWebOptions = {}): void {
    registerWinUIComponents(app)
    const locale = options.locale ?? (typeof navigator === 'undefined' ? 'en-US' : navigator.language)
    const i18n = options.i18n ?? createI18n(locale)
    app.provide(i18nKey, i18n)
    app.config.globalProperties.$t = i18n.t
  }
}

export default WinUIOnWeb
export { registerWinUIComponents }
export { createI18n, i18nKey, normalizeLocale, useI18n } from './components/i18n'
export type { I18n, Locale, ResourceBundle, ResourceMap } from './components/i18n'
export { xamlNameScopeKey, xamlScopeKey } from './components/xamlRuntime'
export { loadWinUIIconFont } from './components/iconFont'
export type { WinUIIconFontSource } from './components/iconFont'
export { connectSystemAccentColorHost, createBrowserSystemAccentColorHostAdapter } from './systemAccentColor'
export type { SystemAccentColorHostAdapter, SystemAccentColorHostTarget, SystemAccentColorPalette } from './systemAccentColor'

// Named exports support local registration and TypeScript-aware imports.
export { default as AnimatedIcon } from './components/AnimatedIcon.vue'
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
