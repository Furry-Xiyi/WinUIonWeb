import { getCurrentInstance, inject, computed, shallowRef, onUpdated, type ComponentInternalInstance } from 'vue';
import { resolveXamlValue } from '../xamlRuntime';
import enUS from '../Strings/en-US/Resources';
import zhCN from '../Strings/zh-CN/Resources';

export type Locale = 'en-US' | 'zh-CN';
export type I18nValues = Record<string, string | number | boolean | null | undefined>;
export type ResourceMap = Record<string, string>;
export type ResourceBundle = Record<Locale, ResourceMap>;

export interface I18n {
  locale: Locale;
  t: (key: string, values?: I18nValues) => string;
  forLocale?: (locale:string)=>I18n;
}

export const i18nKey = Symbol.for('WinUIonWeb.i18n');

export const componentResources: ResourceBundle = {
  'en-US': enUS,
  'zh-CN': zhCN
};

export const normalizeLocale = (locale?: string): Locale => {
  const normalized = (locale || 'en-US').toLowerCase();
  if (normalized.startsWith('zh')) return 'zh-CN';
  return 'en-US';
};

const format = (value: string, values?: I18nValues) => {
  if (!values) return value;
  return value.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''));
};

/** Packaged hosts inject the OS preferred UI language, not the region format.
 * Browsers can expose only their own preferred languages. */
export function getSystemLanguage():string {
  const host=typeof document!=='undefined'?document.querySelector<HTMLMetaElement>('meta[name="winui-system-language"]')?.content:''
  if(host)return host
  const preferences=typeof navigator!=='undefined'?navigator.languages??[navigator.language]:[]
  return preferences.find(value=>/^(zh|en)(?:[-_]|$)/i.test(value))??preferences[0]??'en-US'
}
export function getDefaultLanguage():string {
  return (typeof document!=='undefined'?document.documentElement.lang:'')||getSystemLanguage()
}
export const createI18n = (locale?:string, extraResources?: Partial<ResourceBundle>): I18n => {
  const currentLocale = normalizeLocale(locale||getDefaultLanguage());
  const currentResources = {
    ...componentResources[currentLocale],
    ...extraResources?.[currentLocale]
  };
  const fallbackResources = {
    ...componentResources['en-US'],
    ...extraResources?.['en-US']
  };

  const t = (key: string, values?: I18nValues) => {
    const value = currentResources[key] ?? fallbackResources[key] ?? key;
    return format(value, values);
  };

  return {
    locale: currentLocale,
    t,
    forLocale: (next:string)=>createI18n(next,extraResources)
  };
};

// Respect an explicit XAML/HTML language on the control or an ancestor.
// Default application resources remain shared; custom page resource bundles
// are retained when selecting another supported language.
const languageScopes=new WeakMap<ComponentInternalInstance,ReturnType<typeof shallowRef<unknown>>>()
export const resolveScopedI18n = (owner:ComponentInternalInstance|null,base:I18n):I18n => {
  let key:string|undefined
  while(owner){
    key=Object.keys(owner.vnode.props??{}).find(k=>['language','lang'].includes(k.toLowerCase()))
    if(key)break
    owner=owner.parent
  }
  if(!owner||!key)return base
  const element=owner,property=key
  const read=()=>(element.props as Record<string,unknown>)[property]??element.attrs[property]??element.vnode.props?.[property]
  let live=languageScopes.get(element)
  if(!live){
    live=shallowRef(read())
    languageScopes.set(element,live)
    const ref=live
    onUpdated(()=>{ref.value=read()},element)
  }
  const current=live
  const scoped=computed(()=>{
    const raw=current.value
    const value=resolveXamlValue(raw,element)
    const locale=typeof value==='string'&&value.trim()&&!value.startsWith('{')?normalizeLocale(value):base.locale
    return locale===base.locale?base:base.forLocale?.(locale)??createI18n(locale)
  })
  return {get locale(){return scoped.value.locale},t:(key,values)=>scoped.value.t(key,values),forLocale:base.forLocale}
};

export const useI18n = ():I18n => resolveScopedI18n(getCurrentInstance(),inject<I18n|undefined>(i18nKey,undefined)??createI18n())
