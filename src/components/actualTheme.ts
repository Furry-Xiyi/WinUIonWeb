import { computed, inject, shallowRef, unref, watch, type Ref } from 'vue'
import { xamlThemeKey } from './brushCore'

export type WinUIActualTheme = 'light' | 'dark'
export const normalizeWinUITheme = (value: unknown): WinUIActualTheme | undefined => {
  const normalized = typeof value === 'string' ? value.toLowerCase() : ''
  return normalized === 'light' || normalized === 'dark' ? normalized : undefined
}
const classTheme = (value: string | null): WinUIActualTheme | undefined =>
  value?.split(/\s+/).includes('theme-dark') ? 'dark' : value?.split(/\s+/).includes('theme-light') ? 'light' : undefined

// Decorative .win-theme-scope wrappers without a theme don't stop inheritance.
export function themeAt(element: Element | null | undefined): WinUIActualTheme | undefined {
  for (let cursor = element; cursor; cursor = cursor.parentElement) {
    const theme = normalizeWinUITheme(cursor.getAttribute('data-theme')) ?? classTheme(cursor.getAttribute('class'))
    if (theme) return theme
  }
  return undefined
}

type Observer = { references: number; revision: Ref<number>; mutation?: MutationObserver }
const observers = new WeakMap<Document, Observer>()
function retain(document: Document) {
  let entry = observers.get(document)
  if (!entry) {
    const revision = shallowRef(0)
    const ObserverType = document.defaultView?.MutationObserver
    const mutation = ObserverType ? new ObserverType(records => {
      // Most class changes are interaction states. Ignore them unless they
      // change an actual theme token, and use one observer per document.
      if (records.some(record => (record.attributeName === 'class' ? classTheme : normalizeWinUITheme)(record.oldValue)
        !== (record.attributeName === 'class' ? classTheme : normalizeWinUITheme)((record.target as Element).getAttribute(record.attributeName!)))) revision.value++
    }) : undefined
    mutation?.observe(document.documentElement, { subtree:true, attributes:true, attributeOldValue:true, attributeFilter:['class','data-theme'] })
    entry = { references:0, revision, mutation }
    observers.set(document, entry)
  }
  entry.references++
  return entry
}
export function useThemeAt(anchor: () => Element | null | undefined) {
  const tracker = shallowRef<Observer>()
  watch(() => anchor()?.ownerDocument, (document, _, cleanup) => {
    if (!document) { tracker.value = undefined; return }
    const entry = retain(document)
    tracker.value = entry
    cleanup(() => {
      if (--entry.references === 0) { entry.mutation?.disconnect(); observers.delete(document) }
    })
  }, { immediate:true, flush:'post' })
  return computed(() => { void tracker.value?.revision.value; return themeAt(anchor()) })
}

export function useScopedPopupTheme(anchor: () => Element | null | undefined, requested?: () => unknown, inheritedWins = false) {
  const provided = inject<unknown>(xamlThemeKey, null)
  const legacy = inject<unknown>('winuiTheme', null)
  const dom = useThemeAt(anchor)
  return computed(() => {
    const inherited = normalizeWinUITheme(unref(provided)) ?? normalizeWinUITheme(unref(legacy))
    return normalizeWinUITheme(requested?.()) ?? (inheritedWins ? inherited ?? dom.value : dom.value ?? inherited) ?? ''
  })
}
