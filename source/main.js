import { createApp, h, onMounted, ref } from 'vue'
import { Button, ContentDialog, StackPanel, TextBlock } from 'winuionweb'
import { xamlThemeKey } from 'winuionweb/runtime'
import { connectSystemAccentColorHost, createBrowserSystemAccentColorHostAdapter } from 'winuionweb/system-accent-color'
import 'winuionweb/style.css'
import './migration.css'

function preventPageGesture(event) {
  if (event.cancelable) event.preventDefault()
}

window.addEventListener('contextmenu', event => {
  preventPageGesture(event)
  event.stopImmediatePropagation()
}, { capture: true })
window.addEventListener('wheel', event => {
  if (event.ctrlKey || event.metaKey) preventPageGesture(event)
}, { capture: true, passive: false })
window.addEventListener('keydown', event => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return
  if (['+', '=', '-', '_'].includes(event.key) || ['NumpadAdd', 'NumpadSubtract'].includes(event.code)) {
    preventPageGesture(event)
  }
}, { capture: true })
for (const type of ['gesturestart', 'gesturechange']) {
  window.addEventListener(type, preventPageGesture, { capture: true, passive: false })
}

const destination = 'https://furry-xiyi.github.io/WinUIonWeb-Gallery/'
const chinese = (navigator.languages?.[0] || navigator.language || 'en').toLowerCase().startsWith('zh')
const copy = chinese
  ? { title: '此页面已迁移', message: 'WinUI on Web 示例库已迁移到新地址。请更新你的书签。', open: '前往新版示例库' }
  : { title: 'This page has moved', message: 'WinUI on Web Gallery has moved to a new address. Please update your bookmark.', open: 'Open the new Gallery' }
document.documentElement.lang = chinese ? 'zh-CN' : 'en'
document.title = copy.title + ' | WinUI on Web'

const themePreference = matchMedia('(prefers-color-scheme: dark)')
const theme = ref(themePreference.matches ? 'dark' : 'light')
function applyTheme() {
  theme.value = themePreference.matches ? 'dark' : 'light'
  const root = document.documentElement
  root.classList.toggle('theme-light', theme.value === 'light')
  root.classList.toggle('theme-dark', theme.value === 'dark')
  root.style.colorScheme = theme.value
}
themePreference.addEventListener('change', applyTheme)
applyTheme()

const disconnectAccent = connectSystemAccentColorHost(createBrowserSystemAccentColorHostAdapter())
window.addEventListener('pagehide', event => {
  if (!event.persisted) disconnectAccent()
})

function openGallery() {
  location.assign(destination)
}

createApp({
  setup() {
    const dialog = ref(null)
    onMounted(() => { void dialog.value?.ShowAsync() })
    return () => [
      h('main', { class: 'migration-root' }, [
        h(StackPanel, { Spacing: 12, HorizontalAlignment: 'Center' }, {
          default: () => [
            h(TextBlock, { Text: copy.title, FontSize: 26, FontWeight: 'SemiBold' }),
            h(Button, { Content: copy.open, onClick: openGallery }),
          ],
        }),
      ]),
      h(ContentDialog, {
        ref: dialog,
        Title: copy.title,
        RequestedTheme: theme.value === 'dark' ? 'Dark' : 'Light',
        PrimaryButtonText: copy.open,
        DefaultButton: 'Primary',
        onPrimaryButtonClick: openGallery,
      }, { default: () => h(TextBlock, { Text: copy.message, TextWrapping: 'Wrap' }) }),
    ]
  },
}).provide(xamlThemeKey, theme).provide('winuiTheme', theme).mount('#app')