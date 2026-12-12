<script setup lang="ts">
import { useInteractionSound } from './useInteractionSound'
const soundFocus = useInteractionSound().focus
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import Border from './Border.vue'
import Button from './Button.vue'
import ComboBox from './ComboBox.vue'
import FontIcon from './FontIcon.vue'
import NumberBox from './NumberBox.vue'
import StackPanel from './StackPanel.vue'
import TextBlock from './TextBlock.vue'
import { boolValue } from './layout'
import { resolveXamlHandler, resolveXamlValue, updateXamlBinding } from './xamlRuntime'
import { frameworkLayoutStyle } from './frameworkLayout'
import { useI18n } from './i18n'
import { PagerControlSelectedIndexChangedEventArgs, PagerControlTemplateSettings, getPagerControlPanelItems, type PagerControlDisplayMode, type PagerControlButtonVisibility } from './pagerControlRuntime'

defineOptions({ name: 'PagerControl' })
const props = withDefaults(defineProps<{
  DisplayMode?: PagerControlDisplayMode | string
  NumberOfPages?: number | string
  SelectedPageIndex?: number | string
  FirstButtonVisibility?: PagerControlButtonVisibility | string
  PreviousButtonVisibility?: PagerControlButtonVisibility | string
  NextButtonVisibility?: PagerControlButtonVisibility | string
  LastButtonVisibility?: PagerControlButtonVisibility | string
  FirstButtonCommand?: object | string; PreviousButtonCommand?: object | string
  NextButtonCommand?: object | string; LastButtonCommand?: object | string; PagerInputCommand?: object | string
  FirstButtonStyle?: string; PreviousButtonStyle?: string
  NextButtonStyle?: string; LastButtonStyle?: string
  ButtonPanelAlwaysShowFirstLastPageIndex?: boolean | string
  PrefixText?: string; SuffixText?: string; SelectedIndexChanged?: string
  Margin?: string | number; Width?: string | number; Height?: string | number
  MinWidth?: string | number; MaxWidth?: string | number; MinHeight?: string | number; MaxHeight?: string | number
  HorizontalAlignment?: string; VerticalAlignment?: string; Visibility?: string; IsEnabled?: boolean | string
}>(), {
  DisplayMode: 'Auto', NumberOfPages: 0, SelectedPageIndex: 0,
  FirstButtonVisibility: 'Visible', PreviousButtonVisibility: 'Visible', NextButtonVisibility: 'Visible', LastButtonVisibility: 'Visible',
  ButtonPanelAlwaysShowFirstLastPageIndex: true, IsEnabled: true,
})
const emit = defineEmits<{
  'update:SelectedPageIndex': [value: number]
  SelectedIndexChanged: [sender: object, args: PagerControlSelectedIndexChangedEventArgs]
}>()
const instance = getCurrentInstance()
const resolve = (value: unknown) => resolveXamlValue(value, instance)
const { locale } = useI18n()
const tr = (en: string, zh: string) => locale === 'zh-CN' ? zh : en
const layout = computed(() => frameworkLayoutStyle(props, instance))
const integer = (value: unknown) => Number.isFinite(Number(value)) ? Math.trunc(Number(value)) : 0
const count = computed(() => Math.min(2147483647, Math.max(-1, integer(resolve(props.NumberOfPages)))))
const enabled = computed(() => boolValue(resolve(props.IsEnabled)) && count.value !== 0)
const mode = computed(() => {
  const value = resolve(props.DisplayMode)
  return value === 'Auto' ? count.value >= 0 && count.value < 10 ? 'ComboBox' : 'NumberBox' : value
})
const index = ref(0)
const boundedIndex = (value: number) => Math.max(0, Math.min(value, count.value === -1 ? 2147483646 : Math.max(0, count.value - 1)))
watch(() => integer(resolve(props.SelectedPageIndex)), value => { index.value = boundedIndex(value) }, { immediate: true })
watch(count, () => { change(index.value) })
const pages = computed(() => mode.value === 'ComboBox'
  ? Array.from({ length: Math.min(10000, count.value < 0 ? Math.ceil((index.value + 1) / 100) * 100 : count.value) }, (_, i) => i + 1) : [])
const panel = computed(() => getPagerControlPanelItems(count.value, index.value, boolValue(resolve(props.ButtonPanelAlwaysShowFirstLastPageIndex))))
const settings = computed(() => new PagerControlTemplateSettings(pages.value, panel.value))
const root = ref<HTMLElement>()
const indicator = shallowRef<{ X: number; Width: number }>()
const sender = { get SelectedPageIndex() { return index.value }, set SelectedPageIndex(value: number) { change(value) },
  get NumberOfPages() { return count.value }, get TemplateSettings() { return settings.value } }
defineExpose(sender)
function change(raw: number) {
  if (!Number.isFinite(raw)) return
  const target = boundedIndex(Math.trunc(raw))
  if (target === index.value) return
  const old = index.value
  index.value = target
  updateXamlBinding(props.SelectedPageIndex, target, instance)
  emit('update:SelectedPageIndex', target)
  const args = new PagerControlSelectedIndexChangedEventArgs(old, target)
  emit('SelectedIndexChanged', sender, args)
  resolveXamlHandler(props.SelectedIndexChanged, instance)?.(sender, args)
}
type Direction = 'First' | 'Previous' | 'Next' | 'Last'
const navigation = computed(() => [
  { Key: 'First' as const, Name: tr('First page', '第一页'), Glyph: '\uE892' },
  { Key: 'Previous' as const, Name: tr('Previous page', '上一页'), Glyph: '\uE76B' },
  { Key: 'Next' as const, Name: tr('Next page', '下一页'), Glyph: '\uE76C' },
  { Key: 'Last' as const, Name: tr('Last page', '最后一页'), Glyph: '\uE893' },
])
function edge(key: Direction) { return (key === 'First' || key === 'Previous') ? index.value === 0 : count.value >= 0 && index.value >= count.value - 1 }
function visibility(key: Direction) {
  const setting = resolve(props[`${key}ButtonVisibility`])
  if (setting === 'Hidden' || (key === 'Last' && count.value < 0)) return 'Collapsed'
  return setting === 'HiddenOnEdge' && edge(key) ? 'Hidden' : 'Visible'
}
const buttonStyle = (key: Direction) => props[`${key}ButtonStyle`] ?? '{StaticResource SubtleButtonStyle}'
function execute(input: unknown, parameter: unknown) {
  const command = resolve(input) as { CanExecute?: (parameter: unknown) => boolean; Execute?: (parameter: unknown) => void } | ((parameter: unknown) => void) | undefined
  if (typeof command === 'function') command(parameter)
  else if (command?.CanExecute?.(parameter) !== false) command?.Execute?.(parameter)
}
function navigate(key: Direction) {
  if (!enabled.value || edge(key)) return
  change(key === 'First' ? 0 : key === 'Last' ? count.value - 1 : index.value + (key === 'Next' ? 1 : -1))
  execute(props[`${key}ButtonCommand`], null)
}
function input(value: number) {
  if (!enabled.value || !Number.isFinite(value) || value === index.value) return
  change(value)
  execute(props.PagerInputCommand, index.value)
}
function measureIndicator() {
  const wrapper = root.value?.querySelector<HTMLElement>('.pager-number-panel')
  const selection = wrapper?.querySelector<HTMLElement>('[aria-current="page"]')
  indicator.value = wrapper && selection ? { X: selection.offsetLeft, Width: selection.offsetWidth } : undefined
}
let observer: ResizeObserver | undefined
onMounted(() => { observer = new ResizeObserver(measureIndicator); if (root.value) observer.observe(root.value); measureIndicator() })
watch([index, panel, mode], measureIndicator, { flush: 'post' })
onBeforeUnmount(() => observer?.disconnect())
function keyDown(event: KeyboardEvent) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' || !(event.target instanceof HTMLElement)) return
  if (event.target.matches('input,[role="combobox"]')) return
  const buttons = Array.from(root.value?.querySelectorAll<HTMLElement>('button:not(:disabled):not([aria-hidden=true])') ?? [])
    .filter(element => element.getClientRects().length > 0)
    .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
  const index = buttons.indexOf(event.target.closest('button') as HTMLElement)
  const next = buttons[index + (event.key === 'ArrowLeft' ? -1 : 1)]
  if (index >= 0 && next) { next.focus(); event.preventDefault() }
}
</script>

<template>
  <div ref="root" :style="layout" @focus.capture="soundFocus" class="win-pager-control" role="navigation" :data-display-mode="mode"
    :aria-label="String($attrs['AutomationProperties.Name'] ?? $attrs['aria-label'] ?? tr('Page selector', '页码选择器'))"
    :data-automation-id="$attrs['AutomationProperties.AutomationId']" @keydown="keyDown">
    <StackPanel Orientation="Horizontal" class="pager-nav pager-nav-start">
      <Button v-for="entry in navigation.slice(0, 2)" :key="entry.Key" class="pager-nav-button" :Style="buttonStyle(entry.Key)"
        :Width="FirstButtonStyle && entry.Key === 'First' || PreviousButtonStyle && entry.Key === 'Previous' ? undefined : 40"
        :Height="FirstButtonStyle && entry.Key === 'First' || PreviousButtonStyle && entry.Key === 'Previous' ? undefined : 40"
        Padding="0" :style="{ visibility: visibility(entry.Key) === 'Hidden' ? 'hidden' : undefined }" :Visibility="visibility(entry.Key)" :IsEnabled="enabled && !edge(entry.Key)" :aria-hidden="visibility(entry.Key) !== 'Visible' || undefined"
        :aria-label="entry.Name" v-bind="{ 'ToolTipService.ToolTip': entry.Name }" @Click="navigate(entry.Key)">
        <FontIcon :Glyph="entry.Glyph" FontSize="14" MirroredWhenRightToLeft="True" />
      </Button>
    </StackPanel>
    <div v-if="mode === 'ButtonPanel'" class="pager-number-panel">
      <StackPanel Orientation="Horizontal" Spacing="5">
        <template v-for="(page, position) in panel" :key="typeof page === 'number' ? page : 'gap' + position">
          <Button v-if="typeof page === 'number'" class="pager-page-button" Style="{StaticResource SubtleButtonStyle}"
            MinWidth="32" MinHeight="20" Padding="6,4" :Content="page" :aria-label="tr('Page', '第') + ' ' + page + tr('', ' 页')"
            :aria-current="page === index + 1 ? 'page' : undefined" :IsEnabled="enabled" @Click="change(page - 1)" />
          <FontIcon v-else Glyph="&#xE712;" FontSize="16" VerticalAlignment="Center" aria-hidden="true" />
        </template>
      </StackPanel>
      <Border v-if="indicator" class="pager-current-indicator" Height="2" CornerRadius="1"
        :Width="indicator.Width" :style="{ left: indicator.X + 'px' }"
        aria-hidden="true" />
    </div>
    <StackPanel v-else Orientation="Horizontal" VerticalAlignment="Center" class="pager-box-panel">
      <TextBlock Margin="5,0,5,0" VerticalAlignment="Center" TextWrapping="NoWrap" :Text="String(resolve(PrefixText) || tr('Page', '页码'))" />
      <NumberBox v-if="mode === 'NumberBox'" class="pager-number-box" VerticalAlignment="Center" MinWidth="64" Width="76"
        :Value="index + 1" :Minimum="1" :Maximum="count < 0 ? Number.POSITIVE_INFINITY : Math.max(1, count)" :IsEnabled="enabled"
        SmallChange="1" LargeChange="5" v-bind="{ 'AutomationProperties.Name': tr('Page', '页码') }" @update:Value="value => input(value - 1)" />
      <ComboBox v-else VerticalAlignment="Center" :ItemsSource="pages" :SelectedIndex="count === 0 ? -1 : index" :IsEnabled="enabled"
        :aria-label="tr('Page', '页码')" @SelectionChanged="(sender: { SelectedIndex: number }) => input(sender.SelectedIndex)" />
      <TextBlock v-if="count >= 0" Margin="5,0,0,0" VerticalAlignment="Center" TextWrapping="NoWrap" :Text="String(resolve(SuffixText) || tr('of', '共'))" />
      <TextBlock v-if="count >= 0" Margin="5,0,5,0" VerticalAlignment="Center" :Text="String(count)" />
    </StackPanel>
    <StackPanel Orientation="Horizontal" class="pager-nav pager-nav-end">
      <Button v-for="entry in navigation.slice(2)" :key="entry.Key" class="pager-nav-button" :Style="buttonStyle(entry.Key)"
        :Width="NextButtonStyle && entry.Key === 'Next' || LastButtonStyle && entry.Key === 'Last' ? undefined : 40"
        :Height="NextButtonStyle && entry.Key === 'Next' || LastButtonStyle && entry.Key === 'Last' ? undefined : 40"
        Padding="0" :style="{ visibility: visibility(entry.Key) === 'Hidden' ? 'hidden' : undefined }" :Visibility="visibility(entry.Key)" :IsEnabled="enabled && !edge(entry.Key)" :aria-hidden="visibility(entry.Key) !== 'Visible' || undefined"
        :aria-label="entry.Name" v-bind="{ 'ToolTipService.ToolTip': entry.Name }" @Click="navigate(entry.Key)">
        <FontIcon :Glyph="entry.Glyph" FontSize="14" MirroredWhenRightToLeft="True" />
      </Button>
    </StackPanel>
  </div>
</template>

<style scoped>
.win-pager-control { display: grid; grid-template-columns: minmax(min-content, 1fr) auto minmax(min-content, 1fr); align-items: center; max-width: 100%; }
.pager-nav-start { justify-content: flex-end; }
.pager-nav-end { justify-content: flex-start; }
.pager-number-panel { position: relative; }
.pager-current-indicator { position: absolute; inset: auto auto 0 0; background: var(--PagerControlSelectionIndicatorForeground, var(--AccentFillColorDefaultBrush)); transition: left 167ms cubic-bezier(.1,.9,.2,1), width 167ms cubic-bezier(.1,.9,.2,1); pointer-events: none; }
@media (prefers-reduced-motion: reduce) { .pager-current-indicator { transition: none; } }
@media (forced-colors: active) { .pager-current-indicator { background: Highlight !important; forced-color-adjust: none; } }
</style>
