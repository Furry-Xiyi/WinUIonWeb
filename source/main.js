import { createApp, h, onMounted, ref } from 'vue'
import { Button, ContentDialog, StackPanel, TextBlock } from 'winuionweb'
import 'winuionweb/style.css'
import './migration.css'

const destination = 'https://furry-xiyi.github.io/WinUIonWeb-Gallery/'
const chinese = (navigator.languages?.[0] || navigator.language || 'en').toLowerCase().startsWith('zh')
const copy = chinese
  ? { title: '此页面已迁移', message: 'WinUI on Web 示例库已迁移到新地址。请更新你的书签。', open: '前往新版示例库' }
  : { title: 'This page has moved', message: 'WinUI on Web Gallery has moved to a new address. Please update your bookmark.', open: 'Open the new Gallery' }
document.documentElement.lang = chinese ? 'zh-CN' : 'en'
document.title = copy.title + ' | WinUI on Web'

const themePreference = matchMedia('(prefers-color-scheme: dark)')
const theme = ref(themePreference.matches ? 'Dark' : 'Light')
function applyTheme() {
  theme.value = themePreference.matches ? 'Dark' : 'Light'
  document.documentElement.dataset.theme = theme.value.toLowerCase()
}
themePreference.addEventListener('change', applyTheme)
applyTheme()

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
        RequestedTheme: theme.value,
        PrimaryButtonText: copy.open,
        DefaultButton: 'Primary',
        onPrimaryButtonClick: openGallery,
      }, { default: () => h(TextBlock, { Text: copy.message, TextWrapping: 'Wrap' }) }),
    ]
  },
}).mount('#app')