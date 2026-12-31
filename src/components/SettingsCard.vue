<template>
  <div
    ref="root"
    v-bind="rootAttrs"
    class="win-settings-card"
    :class="{ clickable, disabled: !enabled, 'content-left': cardAlignment === 'Left', 'content-vertical': cardAlignment === 'Vertical', 'has-header-content': hasHeaderContent(), 'custom-wrap': customWrap, 'wrap-content': wrapContent, 'custom-icon': customIcon, 'hide-icon': hideIcon }"
    :style="rootStyle"
    :role="clickable ? 'button' : 'group'"
    :tabindex="clickable && enabled && boolValue(value('IsTabStop')) ? value('TabIndex') : undefined"
    :aria-disabled="!enabled || undefined"
    @click="handleClick" @keydown="handleKeyDown" @keyup="handleKeyUp" @blur="pressed = false"
    @pointerenter="handlePointerEnter" @pointerdown="handlePointerDown" @pointerleave="pressed = false" @pointercancel="pressed = false">
    <div class="win-settings-card-surface" :style="indentStyle" :class="{ 'key-pressed': pressed }">
      <div v-if="cardAlignment !== 'Left' && hasHeaderContent()" class="win-settings-card-header" :inert="!enabled || undefined">
        <span v-if="hasProperty('HeaderIcon')" class="win-settings-card-icon icon" aria-hidden="true">
          <PropertyOutlet property="HeaderIcon" />
        </span>
        <div class="win-settings-card-text">
          <PropertyOutlet property="Header" />
          <PropertyOutlet property="Description" />
        </div>
      </div>
      <div ref="contentRoot" class="win-settings-card-content" :style="contentStyle" :inert="!enabled || undefined">
        <PropertyOutlet property="Content" />
      </div>
      <span v-if="clickable && boolValue(value('IsActionIconVisible'))" class="win-settings-card-action-icon icon"
        :title="value('ActionIconToolTip') || undefined" aria-hidden="true">
        <PropertyOutlet property="ActionIcon" />
      </span>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
const cardProperty = (name: string) => defineComponent({
  name: 'SettingsCard.' + name,
  __settingsCardProperty: name,
  setup() { return () => null }
})
export const SettingsCardHeader = cardProperty('Header')
export const SettingsCardDescription = cardProperty('Description')
export const SettingsCardHeaderIcon = cardProperty('HeaderIcon')
export const SettingsCardContent = cardProperty('Content')
export const SettingsCardActionIcon = cardProperty('ActionIcon')
export const SettingsCardResources = cardProperty('Resources')
export const SettingsCardContentTemplate = cardProperty('ContentTemplate')
export default { name: 'SettingsCard', Header: SettingsCardHeader, Description: SettingsCardDescription, HeaderIcon: SettingsCardHeaderIcon,
  Content: SettingsCardContent, ActionIcon: SettingsCardActionIcon, ContentTemplate: SettingsCardContentTemplate, Resources: SettingsCardResources }
</script>

<script setup lang="ts">
import { Comment, Fragment, Text, computed, getCurrentInstance, h, inject, provide, isVNode, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, shallowReactive, useAttrs, useSlots, watch, watchPostEffect, type PropType, type VNode } from 'vue'
import TextBlock from './TextBlock.vue'
import { getVNodeChildren } from './CollectionProperties'
import { frameworkLayoutStyle } from './frameworkLayout'
import { normalizeXamlNodes, xamlEventSender, useXamlTargetValue, resolveXamlHandler, resolveXamlResourceObject, resolveXamlValue, updateXamlBinding, xamlTemplateComponent } from './xamlRuntime'
import { useUICommand } from './uiCommandRuntime'
import { primitiveResourceScope, xamlPrimitiveResourceKey } from './xamlPrimitives'
import { mapPanelLeaves } from './panelFragments'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  Header: { type: null as unknown as PropType<unknown>, default: '' },
  Description: { type: null as unknown as PropType<unknown>, default: '' },
  HeaderIcon: { type: null as unknown as PropType<unknown>, default: '' },
  ActionIcon: { type: null as unknown as PropType<unknown>, default: '\uE974' },
  Content: { type: null as unknown as PropType<unknown>, default: undefined },
  ContentTemplate: { type: null as unknown as PropType<unknown>, default: undefined },
  ActionIconToolTip: { type: String, default: '' },
  IsClickEnabled: { type: [Boolean, String], default: false },
  ContentAlignment: { type: String, default: 'Right' },
  IsActionIconVisible: { type: [Boolean, String], default: true },
  IsEnabled: { type: [Boolean, String], default: true },
  IsTabStop: { type: [Boolean, String], default: true },
  TabIndex: { type: [Number, String], default: 0 },
  Command: { type: [Object, String], default: undefined },
  CommandParameter: { type: null as unknown as PropType<unknown>, default: undefined },
  ClickMode: { type: String, default: 'Release' },
  HorizontalContentAlignment: { type: String, default: 'Left' },
  VerticalContentAlignment: { type: String, default: 'Center' },
  Width: { type: [String, Number], default: '' },
  Height: { type: [String, Number], default: '' },
  MinWidth: { type: [String, Number], default: '' },
  MaxWidth: { type: [String, Number], default: '' },
  MinHeight: { type: [String, Number], default: '' },
  MaxHeight: { type: [String, Number], default: '' },
  Margin: { type: [String, Number], default: '' },
  Padding: { type: [String, Number], default: '' },
  CornerRadius: { type: [String, Number], default: '' },
  BorderThickness: { type: [String, Number], default: '' },
  BorderBrush: { type: [String, Object], default: '' },
  Background: { type: [String, Object], default: '' },
  HorizontalAlignment: { type: String, default: '' },
  VerticalAlignment: { type: String, default: '' },
  Visibility: { type: String, default: 'Visible' },
  Opacity: { type: [Number, String], default: 1 }
})
const emit = defineEmits(['Click', 'Loaded'])
const attrs = useAttrs()
const slots = useSlots()
const instance = getCurrentInstance()
const root = ref<HTMLElement>()
const contentRoot = ref<HTMLElement>()
const resources = primitiveResourceScope(() => slots.default?.() ?? [], inject(xamlPrimitiveResourceKey, null))
provide(xamlPrimitiveResourceKey, resources)
const indentStyle = computed(() => {
  const indent = (resources.value.CardLeftIndention ?? resources.value.SettingsCardLeftIndention)
  return typeof indent === 'number' ? { paddingLeft: indent + 'px' } : undefined
})

// The standard breakpoints remain CSS container queries. Only cards with
// numeric resource overrides need to observe their actual available width.
const customWrap = computed(() => typeof (resources.value.CardWrapThreshold ?? resources.value.SettingsCardWrapThreshold) === 'number')
const customIcon = computed(() => typeof (resources.value.CardWrapNoIconThreshold ?? resources.value.SettingsCardWrapNoIconThreshold) === 'number')
const cardWidth = ref(Infinity)
const wrapContent = computed(() => cardWidth.value <= Number((resources.value.CardWrapThreshold ?? resources.value.SettingsCardWrapThreshold)))
const hideIcon = computed(() => cardWidth.value <= Number((resources.value.CardWrapNoIconThreshold ?? resources.value.SettingsCardWrapNoIconThreshold)))
watchPostEffect(onCleanup => {
  const element = root.value
  if (!element || (!customWrap.value && !customIcon.value)) return
  const observer = new ResizeObserver(([entry]) => { if (entry) cardWidth.value = entry.contentRect.width })
  observer.observe(element)
  onCleanup(() => observer.disconnect())
})
const pressed = ref(false)
const ownPropertyNames = ['Header', 'Description', 'HeaderIcon', 'Content', 'ContentTemplate', 'ActionIcon', 'ActionIconToolTip', 'IsClickEnabled', 'ContentAlignment', 'IsActionIconVisible', 'IsEnabled'] as const
type OwnProperty = typeof ownPropertyNames[number]
const assigned = shallowReactive<Partial<Record<OwnProperty, unknown>>>({})
const hasAssignment = (name: keyof typeof props) => name in assigned
const assign = (name: OwnProperty, next: unknown) => {
  assigned[name] = next
  updateXamlBinding(props[name], next, instance)
}
const targetValues = new Map(ownPropertyNames.map(name => [name, useXamlTargetValue(() => props[name], instance)] as const))
for (const [name,target] of targetValues) watch(target.bindingState, () => { delete assigned[name] })
const value = (name: keyof typeof props): any => {
  const source = hasAssignment(name) ? assigned[name as OwnProperty] : props[name]
  const resource = typeof source === 'string' ? /^\{StaticResource\s+([^}]+)\}$/.exec(source.trim()) : null
  if (resource) return resolveXamlResourceObject(resource[1], instance) ?? resolveXamlValue(source, instance)
  const target = targetValues.get(name as OwnProperty)
  return target && !hasAssignment(name) ? target.value : resolveXamlValue(source, instance)
}
const boolValue = (input: unknown) => input !== false && input !== 'False' && input !== 'false' && input != null
const cardAlignment = computed(() => value('ContentAlignment'))
const clickable = computed(() => boolValue(value('IsClickEnabled')))
const command = useUICommand(() => value('Command'))
const enabled = computed(() => boolValue(value('IsEnabled')) && (command.value?.CanExecute?.(value('CommandParameter')) ?? true))
watch([enabled, clickable], () => { pressed.value = false })
const rootStyle = computed(() => {
  const style = frameworkLayoutStyle({ ...props, Padding: '', Height: '' }, instance)
  if (props.Height !== '') style.minHeight = frameworkLayoutStyle({ Height: props.Height }, instance).height
  if (props.Padding !== '') style['--settings-card-padding' as keyof typeof style] = (frameworkLayoutStyle({ Padding: props.Padding }, instance).padding as any)
  return style
})
const alignment = (v: string) => ({ Left: 'flex-start', Right: 'flex-end', Center: 'center', Top: 'flex-start', Bottom: 'flex-end', Stretch: 'stretch' }[v] || 'flex-start')
const contentStyle = computed(() => ({
  alignItems: alignment(value('VerticalContentAlignment')),
  justifyContent: alignment(value('HorizontalContentAlignment')),
  ...(value('HorizontalContentAlignment') === 'Stretch' ? { flexGrow: 1 } : {})
}))
type PropertyKey = 'Header' | 'Description' | 'HeaderIcon' | 'Content' | 'ActionIcon' | 'ContentTemplate'
const gather = () => {
  const data: Partial<Record<PropertyKey, VNode[]>> = {}
  const content = mapPanelLeaves(slots.default?.() ?? [], node => {
    if (node.type === Comment || (node.type === Text && !String(node.children ?? '').trim())) return null
    const marker = (node.type as { __settingsCardProperty?: PropertyKey | 'Resources' })?.__settingsCardProperty
    if (marker === 'Resources') return null
    if (marker) {
      const children = node.children as { default?: () => VNode[] } | VNode[] | null
      data[marker] = Array.isArray(children) ? children : children?.default?.() ?? []
      return null
    }
    return node
  })
  if (!data.Content && content.length) data.Content = content
  return data
}
const propertyNodes = (name: PropertyKey) => hasAssignment(name) ? undefined : slots[name]?.() ?? gather()[name]
const hasProperty = (name: PropertyKey) => {
  const nodes = propertyNodes(name)
  const v = value(name)
  return Boolean(nodes?.length) || (v !== null && v !== undefined && v !== '')
}
const hasHeaderContent = () => hasProperty('Header') || hasProperty('Description') || hasProperty('HeaderIcon')
let contentSourceExplicitName = false
const PropertyOutlet = defineComponent({
  props: { property: { type: String as PropType<PropertyKey>, required: true } },
  setup(outlet) { return () => {
    const name = outlet.property
    const nodes = propertyNodes(name)
    if (name === 'Content') {
      const input = nodes ?? (isVNode(value('Content')) ? [value('Content')] : [])
      contentSourceExplicitName = input.some(node => {
        const p = node.props || {}
        return ['aria-label', 'aria-labelledby', 'AutomationProperties.Name', 'automationproperties.name', 'Header', 'header'].some(key => {
          const resolved = resolveXamlValue(p[key], instance)
          return resolved != null && resolved !== ''
        })
      })
    }
    if (nodes?.length) return h(Fragment, normalizeXamlNodes(nodes, instance))
    const v = value(name)
    if (name === 'Content') {
      const template = propertyNodes('ContentTemplate')?.[0] ?? value('ContentTemplate')
      if (isVNode(template)) return xamlTemplateComponent((template.type as { name?: string; __name?: string })?.name === 'DataTemplate' || (template.type as { __name?: string })?.__name === 'DataTemplate' ? getVNodeChildren(template) : [template], v, instance)
      if (typeof template === 'function') return template(v)
    }
    if (isVNode(v)) return h(Fragment, normalizeXamlNodes([v], instance))
    if (Array.isArray(v)) return h(Fragment, normalizeXamlNodes(v.filter(isVNode), instance))
    if (v === null || v === undefined || v === '') return null
    if (name === 'Header') return h(TextBlock, { Text: String(v), class: 'win-settings-card-title', FontSize: '14', LineHeight: '20', TextWrapping: 'Wrap' })
    if (name === 'Description') return h(TextBlock, { Text: String(v), class: 'win-settings-card-desc', FontSize: 'var(--SettingsCardDescriptionFontSize, 12px)', LineHeight: '16', Foreground: '{ThemeResource TextFillColorSecondaryBrush}', TextWrapping: 'Wrap' })
    if ((name === 'HeaderIcon' || name === 'ActionIcon') && typeof v === 'string' && v.trim().startsWith('<')) return h('span', { innerHTML: v })
    return String(v)
  } }
})
const rootAttrs = computed(() => {
  const rest = { ...attrs }
  delete rest.Click
  delete rest.Loaded
  delete rest['AutomationProperties.Name']
  delete rest['automationproperties.name']
  const label = resolveXamlValue(attrs['AutomationProperties.Name'] ?? attrs['automationproperties.name'], instance)
  if (label) rest['aria-label'] = String(label)
  else if (!rest['aria-label'] && clickable.value && typeof value('Header') === 'string' && value('Header')) rest['aria-label'] = value('Header')
  return rest
})
const childInteractive = (event: Event) => {
  const target = event.target as Element | null
  const child = target?.closest?.('button, a[href], input, select, textarea, [contenteditable="true"], [role="button"], [role="checkbox"], [role="switch"], [role="slider"], [role="combobox"], [role="radio"], [tabindex]:not([tabindex="-1"])')
  return child && child !== root.value && root.value?.contains(child)
}
const objectValue = (name: PropertyKey) => propertyNodes(name)?.[0] ?? value(name)
const publicApi = {
  get Element() { return root.value },
  get Header() { return objectValue('Header') }, set Header(next: unknown) { assign('Header', next) },
  get Description() { return objectValue('Description') }, set Description(next: unknown) { assign('Description', next) },
  get HeaderIcon() { return objectValue('HeaderIcon') }, set HeaderIcon(next: unknown) { assign('HeaderIcon', next) },
  get Content() { return objectValue('Content') }, set Content(next: unknown) { assign('Content', next) },
  get ContentTemplate() { return objectValue('ContentTemplate') }, set ContentTemplate(next: unknown) { assign('ContentTemplate', next) },
  get ActionIcon() { return objectValue('ActionIcon') }, set ActionIcon(next: unknown) { assign('ActionIcon', next) },
  get ActionIconToolTip() { return value('ActionIconToolTip') }, set ActionIconToolTip(next: string) { assign('ActionIconToolTip', next) },
  get IsClickEnabled() { return clickable.value }, set IsClickEnabled(next: boolean) { assign('IsClickEnabled', next) },
  get ContentAlignment() { return cardAlignment.value }, set ContentAlignment(next: string) { assign('ContentAlignment', next) },
  get IsActionIconVisible() { return boolValue(value('IsActionIconVisible')) }, set IsActionIconVisible(next: boolean) { assign('IsActionIconVisible', next) },
  get IsEnabled() { return enabled.value }, set IsEnabled(next: boolean) { assign('IsEnabled', next) },
  Focus: () => { root.value?.focus(); return enabled.value && clickable.value }
}
defineExpose(publicApi)
const invoke = (event: Event) => {
  if (!enabled.value || !clickable.value || childInteractive(event)) return
  const sender = xamlEventSender(instance, publicApi)
  const eventArgs = { OriginalSource: sender, OriginalEvent: event, Handled: false }
  const listener = instance?.vnode.props?.onClick
  for (const callback of Array.isArray(listener) ? listener : [listener]) {
    if (typeof callback === 'function') callback(sender, eventArgs)
  }
  if (!listener) resolveXamlHandler(attrs.Click, instance)?.(sender, eventArgs)
  command.value?.Execute(value('CommandParameter'))
}
const mode = () => value('ClickMode')
const handleClick = (event: MouseEvent) => { if (mode() === 'Release' || event.detail === 0) invoke(event) }
const handlePointerEnter = (event: PointerEvent) => { if (mode() === 'Hover') invoke(event) }
const handlePointerDown = (event: PointerEvent) => { if (mode() === 'Press' && event.button === 0) invoke(event) }
const isPressKey = (event: KeyboardEvent) => event.key === 'Enter' || event.key === ' '
const handleKeyDown = (event: KeyboardEvent) => {
  if (!isPressKey(event) || event.target !== root.value || !enabled.value || !clickable.value || mode() === 'Hover') return
  event.preventDefault(); event.stopPropagation()
  if (!event.repeat) { pressed.value = true; if (event.key === 'Enter' || mode() === 'Press') invoke(event) }
}
const handleKeyUp = (event: KeyboardEvent) => {
  if (!isPressKey(event)) return
  event.stopPropagation()
  if (event.target !== root.value || !pressed.value) return
  event.preventDefault()
  pressed.value = false
  if (event.key === ' ' && mode() === 'Release') invoke(event)
}
let autoNamed: HTMLElement | undefined
let autoName = ''
let autoLabelObserver: MutationObserver | undefined
// The toolkit assigns a string header to the content UIElement only when it has
// no AutomationProperties.Name. Web controls may wrap their semantic element.
const accessibleContentSelector = 'input:not([type="hidden"]):not([type="button"]):not([type="submit"]), select, textarea, [role="switch"], [role="checkbox"], [role="slider"], [role="combobox"], [role="radio"], [role="spinbutton"], [role="listbox"], [role="radiogroup"]'
const reconcileAccessibleContent = () => {
  const label = value('Header')
  const host = contentRoot.value
  const candidates = host ? Array.from(host.querySelectorAll<HTMLElement>(accessibleContentSelector)).filter(el => {
    const parent = el.parentElement?.closest(accessibleContentSelector)
    return !parent || !host.contains(parent)
  }) : []
  const candidate = candidates.length === 1 ? candidates[0] : undefined
  const oldNameStillOurs = autoNamed?.getAttribute('aria-label') === autoName
  if (autoNamed && (!candidate || candidate !== autoNamed || typeof label !== 'string' || !label)) {
    if (oldNameStillOurs) autoNamed.removeAttribute('aria-label')
    autoNamed = undefined; autoName = ''
  }
  if (!candidate || typeof label !== 'string' || !label || !host) return
  const candidateHasLabel = candidate.getAttribute('aria-labelledby') || (candidate as HTMLInputElement).labels?.length || candidate.getAttribute('title')
  const existingLabel = candidate.getAttribute('aria-label')
  const contentIsToggleSwitch = host.children.length === 1 && host.firstElementChild?.classList.contains('win-switch-root')
  if (candidateHasLabel || contentSourceExplicitName || (existingLabel && !(candidate === autoNamed && oldNameStillOurs) && !contentIsToggleSwitch)) return
  if (existingLabel !== label) candidate.setAttribute('aria-label', label)
  autoNamed = candidate; autoName = label
}
onUpdated(reconcileAccessibleContent)
onBeforeUnmount(() => autoLabelObserver?.disconnect())
onMounted(async () => {
  await nextTick()
  reconcileAccessibleContent()
  if (contentRoot.value) {
    autoLabelObserver = new MutationObserver(reconcileAccessibleContent)
    autoLabelObserver.observe(contentRoot.value, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-label', 'aria-labelledby', 'title'] })
  }
  emit('Loaded', xamlEventSender(instance, publicApi), { OriginalSource: root.value })
  resolveXamlHandler(attrs.Loaded, instance)?.(publicApi, { OriginalSource: root.value })
})
</script>
<style>
  .win-settings-card {
    width: 100%;
    border: 1px solid var(--CardStrokeColorDefaultBrush);
    border-radius: 4px;
    margin-bottom: 4px;
    padding: 0;
    /* Keep the surface flush with the inner border even for a single line. */
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    min-height: 68px;
    background: transparent;
    color: var(--TextFillColorPrimaryBrush);
    font: inherit;
    text-align: left;
    --settings-card-fill: var(--CardBackgroundFillColorDefaultBrush);
  }

  .win-settings-card-surface {
    position: relative;
    isolation: isolate;
    width: 100%;
    background: transparent;
    border-radius: inherit;
    padding: var(--settings-card-padding, 16px);
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    color: var(--TextFillColorPrimaryBrush);
    font: inherit;
    text-align: left;
  }

  .win-settings-card-surface::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    border-radius: inherit;
    background: var(--settings-card-fill);
    transition: background var(--faster-duration, 83ms) linear;
  }

  .win-settings-card.clickable {
    cursor: pointer;
  }

  .win-settings-card.clickable .win-settings-card-surface {
    cursor: pointer;
  }

  .win-settings-card.clickable:not(.disabled):hover:not(:active) {
    color: var(--TextFillColorPrimaryBrush);
    --settings-card-fill: var(--ControlFillColorSecondaryBrush);
  }

  .win-settings-card.clickable:not(.disabled):hover:not(:active) {
    border-color: var(--ControlStrokeColorDefaultBrush);
  }

  .win-settings-card.clickable:not(.disabled):active {
    color: var(--TextFillColorSecondaryBrush);
    --settings-card-fill: var(--ControlFillColorTertiaryBrush);
  }

  .win-settings-card.clickable:not(.disabled):active {
    border-color: var(--ControlStrokeColorDefaultBrush);
  }

  .win-settings-card.clickable:not(.disabled):active .win-settings-card-icon,
  .win-settings-card.clickable:not(.disabled):active .win-settings-card-title,
  .win-settings-card.clickable:not(.disabled):active .win-settings-card-desc {
    color: var(--TextFillColorSecondaryBrush);
  }

  html.theme-light .win-settings-card.clickable:not(.disabled):hover:not(:active),
  html[data-theme='light'] .win-settings-card.clickable:not(.disabled):hover:not(:active) {
    border-bottom-color: var(--ControlStrokeColorSecondaryBrush);
  }

  html.theme-dark .win-settings-card.clickable:not(.disabled):hover:not(:active),
  html[data-theme='dark'] .win-settings-card.clickable:not(.disabled):hover:not(:active) {
    border-top-color: var(--ControlStrokeColorSecondaryBrush);
  }

  @media (prefers-color-scheme: light) {
    html:not(.theme-dark):not([data-theme='dark']) .win-settings-card.clickable:not(.disabled):hover:not(:active) {
      border-bottom-color: var(--ControlStrokeColorSecondaryBrush);
    }
  }

  @media (prefers-color-scheme: dark) {
    html:not(.theme-light):not([data-theme='light']) .win-settings-card.clickable:not(.disabled):hover:not(:active) {
      border-top-color: var(--ControlStrokeColorSecondaryBrush);
    }
  }

  .win-settings-card.content-left .win-settings-card-surface {
    justify-content: flex-start;
    align-items: center;
  }

  .win-settings-card.content-left .win-settings-card-content {
    flex: 1;
    justify-content: flex-start;
  }

  .win-settings-card.content-vertical .win-settings-card-surface {
    flex-direction: column;
    align-items: stretch;
  }

  .win-settings-card.content-vertical .win-settings-card-content {
    width: 100%;
    justify-content: flex-start;
  }

  .win-settings-card-header {
    display: flex;
    align-items: center;
    gap: 0;
    min-width: 0;
    flex: 1;
  }

  .win-settings-card-icon {
    width: 20px;
    height: 20px;
    max-width: 20px;
    max-height: 20px;
    margin: 0 20px 0 2px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--TextFillColorSecondaryBrush);
    flex-shrink: 0;
    font-size: 20px;
    line-height: 20px;
  }

  .win-settings-card-text {
    display: flex;
    flex-direction: column;
    gap: 0;
    min-width: 0;
  }

  .win-settings-card-title {
    font-size: var(--winui-font-Body-size);
    color: var(--TextFillColorPrimaryBrush);
    line-height: var(--winui-font-Body-line);
  }

  .win-settings-card-desc {
    font-size: var(--SettingsCardDescriptionFontSize, 12px);
    color: var(--TextFillColorSecondaryBrush);
    margin-top: 0;
    line-height: 16px;
  }

  .win-settings-card-content {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  /* A header-only card has no second row or row gap at narrow widths. */
  .win-settings-card-content:empty { display: none; }

  /* Match CommunityToolkit's RightAlignedCompactToggleSwitchStyle without changing standalone switches. */
  .win-settings-card-content > .win-switch-root {
    min-width: 0;
    align-items: flex-end;
  }

  .win-settings-card-content > .win-switch-root > .win-switch-wrap {
    min-height: 36px;
    justify-content: flex-end;
  }

  .win-settings-card-content > .win-switch-root > .win-switch-wrap > .win-switch-label {
    order: -1;
    min-width: 0;
    text-align: end;
  }

  .win-settings-card-action-icon {
    margin-left: -2px;
    color: var(--TextFillColorSecondaryBrush);
    font-size: 13px;
    flex-shrink: 0;
  }

  .win-settings-card {
    container-type: inline-size;
    box-sizing: border-box;
    min-width: 0;
  }
  .win-settings-card-surface { box-sizing: border-box; }
  .win-settings-card.clickable:focus-visible { outline: 2px solid var(--FocusStrokeColorOuterBrush, currentColor); outline-offset: -2px; }
  .win-settings-card.clickable.disabled, .win-settings-card.clickable.disabled .win-settings-card-surface { cursor: default; }
  .win-settings-card.disabled .win-settings-card-header,
  .win-settings-card.disabled .win-settings-card-action-icon { opacity: .4; }
  .win-settings-card.disabled .win-settings-card-content { opacity: .4; }
  .win-settings-card-surface.key-pressed { --settings-card-fill: var(--ControlFillColorTertiaryBrush); }
  @container (max-width: 476px) {
    .win-settings-card.has-header-content:not(.custom-wrap, .content-left, .content-vertical) > .win-settings-card-surface {
      display: grid;
    }
  }
  .win-settings-card.has-header-content.wrap-content:not(.content-left, .content-vertical) > .win-settings-card-surface {
    display: grid;
  }
  /* Grid placement has no effect on the normal flex layout. */
  .win-settings-card-surface { grid-template-columns: minmax(0, 1fr) auto; }
  .win-settings-card-content { grid-row: 2; grid-column: 1 / -1; min-width: 0; }
  .win-settings-card-action-icon { grid-column: 2; grid-row: 1; }
  @container (max-width: 286px) {
    .win-settings-card:not(.custom-icon):not(.content-left):not(.content-vertical) > .win-settings-card-surface > .win-settings-card-header > .win-settings-card-icon { display: none; }
  }
  .win-settings-card.hide-icon > .win-settings-card-surface > .win-settings-card-header > .win-settings-card-icon { display: none; }
</style>
