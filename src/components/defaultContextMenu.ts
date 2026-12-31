import { createApp, h, nextTick, shallowRef } from 'vue'
import MenuFlyout from './MenuFlyout.vue'
import { contextRequestPoint, getInteractionInput } from './pointerInput'
import { MenuFlyoutItem } from './MenuFlyoutItems'
import { createI18n, i18nKey, type I18n } from './i18n'
import { writeClipboardText } from '../system/clipboard'

type Action = { key: string; value: string }
type Menu = { Hide: (restoreFocus?: boolean) => void; ShowAt: (target: HTMLElement, options: { ContextPoint: { X: number; Y: number } }) => void }

let installed = false
let sequence = 0
const actions = shallowRef<Action[]>([])
const menuI18n = shallowRef<I18n>()
const menu = shallowRef<Menu | null>(null)

const copy = (text: string) => {
  if (typeof navigator.clipboard?.writeText === 'function') {
    // Do not read the clipboard merely to show a context menu.
    void writeClipboardText(text).catch(() => {})
    return
  }
  const onCopy = (event: ClipboardEvent) => {
    if (!event.clipboardData) return
    event.preventDefault()
    event.clipboardData.setData('text/plain', text)
  }
  document.addEventListener('copy', onCopy, true)
  try { document.execCommand('copy') } finally { document.removeEventListener('copy', onCopy, true) }
}

// A contextual Copy action belongs to the text under the user's request,
// not to an unrelated selection elsewhere in the document.
const selectedTextAtTarget = (event: MouseEvent, target: Element) => {
  if (target.closest('input, textarea, select, button, [role="button"], [contenteditable="true"]')) return ''
  const selection = target.ownerDocument.getSelection()
  if (!selection || selection.isCollapsed || !selection.rangeCount) return ''
  const point = getInteractionInput() === 'pointer' ? contextRequestPoint(event, target) : null
  for (let i = 0; i < selection.rangeCount; i++) {
    const range = selection.getRangeAt(i)
    if (!range.intersectsNode(target)) continue
    if (point && !Array.from(range.getClientRects()).some(rect =>
      rect.width > 0 && rect.height > 0 && point.X >= rect.left && point.X <= rect.right && point.Y >= rect.top && point.Y <= rect.bottom)) continue
    // A keyboard context request must originate in the selection, rather
    // than an ancestor layout panel that happens to contain it.
    if (!point && !target.contains(selection.anchorNode) && !target.contains(selection.focusNode)) continue
    return selection.toString()
  }
  return ''
}

const getActions = (event: MouseEvent, target: Element): Action[] => {
  const items: Action[] = []
  const selectedText = selectedTextAtTarget(event, target)
  if (selectedText) items.push({ key: 'text.copy', value: selectedText })
  const link = target.closest<HTMLAnchorElement>('a[href]')
  if (link) items.push({ key: 'context.copy-link', value: link.href })
  const image = target.closest<HTMLImageElement>('img')
  // Decorative assets in a control are not standalone context targets.
  if (image && !image.closest('button, [role="button"], [aria-hidden="true"], [role="presentation"], [role="none"]') && image.getAttribute('alt') !== '') {
    const imageUrl = image.currentSrc || image.src
    if (imageUrl) items.push({ key: 'context.copy-image-link', value: imageUrl })
  }
  return items
}

const showDefaultMenu = async (event: MouseEvent) => {
  const customHandled = event.defaultPrevented
  event.preventDefault()
  if (customHandled || !(event.target instanceof Element)) return
  if (!document.body || event.target.closest('.win-menu-flyout-presenter, .win-menu-flyout-dismiss-layer')) return
  const target = event.target instanceof HTMLElement ? event.target : event.target.closest<HTMLElement>('div, button, a') ?? document.body
  const id = ++sequence
  const nextActions = getActions(event, event.target)
  if (!nextActions.length) { menu.value?.Hide(false); return }
  const appRoot=target.closest('[data-v-app]') as (HTMLElement & {__vue_app__?:{_context?:{provides?:Record<PropertyKey,unknown>}}})|null
  const appI18n=appRoot?.__vue_app__?._context?.provides?.[i18nKey] as I18n|undefined
  const scope=target.closest('[lang]')
  const language=scope&&scope!==document.documentElement?scope.getAttribute('lang'):undefined
  menuI18n.value=language?(appI18n?.forLocale?.(language)??createI18n(language)):appI18n??createI18n()
  actions.value = nextActions
  if (!menu.value) {
    const host = document.createElement('div')
    host.className = 'win-default-context-menu'
    document.body.append(host)
    createApp({
      setup: () => () => {
        const { t } = menuI18n.value??createI18n()
        return h(MenuFlyout, { ref: menu }, {
          default: () => actions.value.map(action => h(MenuFlyoutItem, {
            key: action.key, Text: t(action.key), Icon: 'Copy', onClick: () => copy(action.value),
          })),
        })
      },
    }).mount(host)
  }
  await nextTick()
  if (id !== sequence || !target.isConnected) return
  menu.value?.ShowAt(target, { ContextPoint: contextRequestPoint(event, target) })
}

export const installDefaultContextMenu = () => {
  if (installed || typeof document === 'undefined') return
  installed = true
  document.addEventListener('contextmenu', event => { void showDefaultMenu(event) })
}
