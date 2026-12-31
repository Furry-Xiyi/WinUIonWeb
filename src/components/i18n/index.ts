import { getCurrentInstance, inject, computed, shallowRef, onUpdated, type ComponentInternalInstance } from 'vue';
import { resolveXamlValue } from '../xamlRuntime';
import resources from '../Strings';
import legacyAliases from '../Strings/LegacyResourceAliases';

/** BCP-47 language tag; built-in and app-provided resource locales are accepted. */
export type Locale = string;
export type I18nValues = Record<string, string | number | boolean | null | undefined>;
export type ResourceMap = Record<string, string>;
export type ResourceBundle = Record<Locale, ResourceMap>;

export interface I18n {
  locale: Locale;
  t: (key: string, values?: I18nValues) => string;
  forLocale?: (locale:string)=>I18n;
  /** Literal resource lookup; undefined distinguishes an absent .resw key from an empty translation. */
  findResource?: (key:string)=>string|undefined;
}

export const i18nKey = Symbol.for('WinUIonWeb.i18n');

export const componentResources: ResourceBundle = resources;

const tag=(value:string)=>value.trim().replace(/_/g,'-').toLowerCase();
export const getSupportedLocales=(extraResources?: Partial<ResourceBundle>): Locale[] => {
  const seen=new Set<string>();return [...Object.keys(componentResources),...Object.keys(extraResources??{})].filter(locale=>{const id=tag(locale);if(!id||seen.has(id))return false;seen.add(id);return true});
};
export const normalizeLocale = (locale?: string, supported:readonly string[]=getSupportedLocales()): Locale => {
  const normalized=tag(locale||'en-US');
  const exact=supported.find(candidate=>tag(candidate)===normalized);if(exact)return exact;
  const language=normalized.split('-')[0];
  return supported.find(candidate=>tag(candidate)===language)??supported.find(candidate=>tag(candidate).split('-')[0]===language)??'en-US';
};
const canonicalResourceKey = (key:string)=>Object.prototype.hasOwnProperty.call(legacyAliases,key)?legacyAliases[key]:key;
const canonicalOverrides=(map:ResourceMap|undefined):ResourceMap=>{
  const result:ResourceMap=Object.create(null);if(!map)return result;
  for(const [key,value] of Object.entries(map))if(canonicalResourceKey(key)!==key)result[canonicalResourceKey(key)]=value;
  for(const [key,value] of Object.entries(map))if(canonicalResourceKey(key)===key)result[key]=value;
  return result;
};

const format = (value: string, values?: I18nValues) => {
  if (!values) return value;
  return value.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''));
};

/** Packaged hosts inject the OS preferred UI language, not the region format.
 * Browsers can expose only their own preferred languages. */
export function getSystemLanguage(supported:readonly string[]=getSupportedLocales()):string {
  const host=typeof document!=='undefined'?document.querySelector<HTMLMetaElement>('meta[name="winui-system-language"]')?.content:''
  if(host)return host
  const preferences=typeof navigator!=='undefined'?navigator.languages??[navigator.language]:[]
  return preferences.find(value=>supported.some(candidate=>tag(candidate).split('-')[0]===tag(value).split('-')[0]))??preferences[0]??'en-US'
}
export function getDefaultLanguage(supported:readonly string[]=getSupportedLocales()):string {
  return (typeof document!=='undefined'?document.documentElement.lang:'')||getSystemLanguage(supported)
}
export const createI18n = (locale?:string, extraResources?: Partial<ResourceBundle>): I18n => {
  const supported=getSupportedLocales(extraResources);
  const currentLocale = normalizeLocale(locale||getDefaultLanguage(supported),supported);
  const extraFor=(lang:string)=>canonicalOverrides(extraResources?.[lang]??extraResources?.[Object.keys(extraResources??{}).find(candidate=>tag(candidate)===tag(lang))??'']);
  const currentResources = {
    ...componentResources[currentLocale],
    ...extraFor(currentLocale)
  };
  const fallbackResources = {
    ...componentResources['en-US'],
    ...extraFor('en-US')
  };

  const findResource = (key:string) => {const normalized=canonicalResourceKey(key);return Object.prototype.hasOwnProperty.call(currentResources,normalized) ? currentResources[normalized] : Object.prototype.hasOwnProperty.call(fallbackResources,normalized) ? fallbackResources[normalized] : undefined;};
  const t = (key: string, values?: I18nValues) => {
    const value = findResource(key) ?? key;
    return format(value, values);
  };

  const scopes=new Map<Locale,I18n>();
  const result:I18n={
    locale: currentLocale,
    t,
    findResource,
    forLocale: (next:string)=>{
      const locale=normalizeLocale(next,supported)
      let scoped=scopes.get(locale)
      if(!scoped){scoped=createI18n(locale,extraResources);scopes.set(locale,scoped)}
      return scoped
    }
  };
  scopes.set(currentLocale,result);
  return result;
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
    if(typeof value!=='string'||!value.trim()||value.startsWith('{'))return base
    return tag(value)===tag(base.locale)?base:base.forLocale?.(value)??createI18n(value)
  })
  return {get locale(){return scoped.value.locale},t:(key,values)=>scoped.value.t(key,values),findResource:key=>findI18nResource(scoped.value,key),forLocale:base.forLocale}
};

export const useI18n = ():I18n => resolveScopedI18n(getCurrentInstance(),inject<I18n|undefined>(i18nKey,undefined)??createI18n())

/** Legacy custom I18n providers returning the key for misses remain usable. */
export function findI18nResource(i18n:I18n,key:string):string|undefined {
  if(i18n.findResource)return i18n.findResource(key)
  const value=i18n.t(key)
  return value===key?undefined:value
}
