import type { ComponentInternalInstance, VNode } from 'vue'
import { createI18n, findI18nResource, i18nKey, resolveScopedI18n, type I18n } from './i18n'
import { isFrameworkElementComponent, isFrameworkElementProperty } from './frameworkElementBase'
import { resolveXamlValue } from './xamlRuntime'

// WinUI .resw: x:Uid is a property prefix. Values override markup defaults;
// bare resource IDs remain programmatic strings. Only presentation properties
// are accepted: translations must never supply commands, event handlers,
// resource references, control identity, paths, or navigation destinations.
const localizable = new Set([
  'Text','Content','Header','Title','Subtitle','Description','Message',
  'PlaceholderText','Label','Caption','Prefix','Suffix','Footer','PaneTitle',
  'PrimaryButtonText','SecondaryButtonText','CloseButtonText','ActionButtonContent',
  'OpenPaneButtonText','ClosePaneButtonText','OnContent','OffContent',
  'AccessKey','KeyboardAcceleratorTextOverride','ToolTip',
  'Width','Height','MinWidth','MinHeight','MaxWidth','MaxHeight','Margin','Padding',
  'FlowDirection','HorizontalAlignment','VerticalAlignment','HorizontalContentAlignment','VerticalContentAlignment',
  'FontSize','FontFamily','FontWeight','FontStyle','CharacterSpacing','TextAlignment','TextWrapping',
  'AutomationProperties.Name','AutomationProperties.HelpText','AutomationProperties.FullDescription',
  'AutomationProperties.AcceleratorKey'
]);
const attached = /^AutomationProperties\.(?:Name|HelpText|FullDescription|AcceleratorKey)$/;
const uidKey = (key:string) => /^x:uid$/i.test(key)
export function xamlUid(props:Record<string,unknown>):string|undefined {
  const key=Object.keys(props).find(uidKey)
  const value=key&&props[key]
  return typeof value==='string'&&value.trim()&&!value.startsWith('{')?value.trim():undefined
}
let defaultI18n:I18n|undefined
export function xamlI18n(instance:ComponentInternalInstance|null):I18n {
  const base=instance?.provides?.[i18nKey] as I18n|undefined ?? instance?.appContext.provides[i18nKey] as I18n|undefined ?? (defaultI18n??=createI18n())
  return resolveScopedI18n(instance,base)
}
export function nodeI18n(props:Record<string,unknown>,instance:ComponentInternalInstance|null,parent:I18n|undefined):I18n|undefined {
  const property=Object.keys(props).find(key=>/^(language|lang)$/i.test(key))
  if(!property)return parent
  const value=resolveXamlValue(props[property],instance)
  if(typeof value!=='string'||!value.trim()||value.startsWith('{'))return parent
  const base=parent??xamlI18n(instance)
  return base.forLocale?.(value)??createI18n(value)
}
const declaredByType=new WeakMap<object,Set<string>>()
export function localizeXamlProps(node:VNode,uid:string,i18n:I18n):Record<string,string> {
  if(!node.type||typeof node.type!=='object')return {}
  const type=node.type as {name?:string;__name?:string;props?:Record<string,unknown>|string[]}
  const name=type.name??type.__name??''
  // Structural and primitive XAML nodes are not ordinary localized controls.
  if(name.includes('.')||name.includes(':')||!type.props&&!isFrameworkElementComponent(type))return {}
  let available=declaredByType.get(type)
  if(!available){available=new Set(Array.isArray(type.props)?type.props:Object.keys(type.props??{}));declaredByType.set(type,available)}
  const props:Record<string,string>={}
  for(const property of localizable){
    if(!available.has(property)&&!(isFrameworkElementComponent(type)&&isFrameworkElementProperty(property))&&!(attached.test(property)&&available.has('Text')))continue
    const key=uid+'.'+property
    const value=attached.test(property)
      ?findI18nResource(i18n,uid+'.[using:Microsoft.UI.Xaml.Automation]'+property)??findI18nResource(i18n,uid+'.[using:Windows.UI.Xaml.Automation]'+property)??findI18nResource(i18n,key)
      :findI18nResource(i18n,key)
    // The runtime escape sequence prevents resource text that starts with a
    // brace from accidentally becoming a XAML markup extension.
    if(value!==undefined)props[property]=value.startsWith('{')?'{}'+value:value
  }
  return props
}
