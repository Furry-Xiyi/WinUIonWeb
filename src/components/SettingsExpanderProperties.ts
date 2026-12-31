import { defineComponent, Fragment, h, type VNode } from 'vue'

export type SettingsExpanderPropertyName = 'Header' | 'Description' | 'HeaderIcon' | 'Content' | 'Items' | 'ItemsHeader' | 'ItemsFooter' | 'ItemTemplate' | 'ItemContainerStyle' | 'ItemContainerStyleSelector' | 'Resources'

const property = (name: SettingsExpanderPropertyName) => defineComponent({
  name: `SettingsExpander.${name}`,
  __settingsExpanderProperty: name,
  setup(_, { slots }) { return () => h(Fragment, slots.default?.()) }
})
export const SettingsExpanderHeader = property('Header')
export const SettingsExpanderDescription = property('Description')
export const SettingsExpanderHeaderIcon = property('HeaderIcon')
export const SettingsExpanderContent = property('Content')
export const SettingsExpanderItems = property('Items')
export const SettingsExpanderItemsHeader = property('ItemsHeader')
export const SettingsExpanderItemsFooter = property('ItemsFooter')
export const SettingsExpanderItemTemplate = property('ItemTemplate')
export const SettingsExpanderItemContainerStyle = property('ItemContainerStyle')
export const SettingsExpanderItemContainerStyleSelector = property('ItemContainerStyleSelector')
export const SettingsExpanderResources = property('Resources')

export const getSettingsExpanderProperty = (node: VNode): SettingsExpanderPropertyName | undefined =>
  (node.type as { __settingsExpanderProperty?: SettingsExpanderPropertyName }).__settingsExpanderProperty
    ?? (typeof node.type === 'string' && node.type.startsWith('SettingsExpander.') ? node.type.split('.')[1] as SettingsExpanderPropertyName : undefined)
/** Object element for the Toolkit's default/clickable style selector. */
export const SettingsExpanderItemStyleSelector = defineComponent({
  name: 'SettingsExpanderItemStyleSelector',
  props: { DefaultStyle: { type: null, default: null }, ClickableStyle: { type: null, default: null } },
  setup() { return () => null }
})
