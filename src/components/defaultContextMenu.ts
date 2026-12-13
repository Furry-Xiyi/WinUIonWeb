import { createApp, h, nextTick, shallowRef } from 'vue'
import MenuFlyout from './MenuFlyout.vue'
import { contextRequestPoint } from './pointerInput'
import { MenuFlyoutItem } from './MenuFlyoutItems'
import { createI18n } from './i18n'
import { writeClipboardText } from '../system/clipboard'

type Action = { key: string; value: string }
type Menu = { ShowAt: (target: HTMLElement, options: { ContextPoint: { X: number; Y: number } }) => void }

let installed = false
let sequence = 0
const actions = shallowRef<Action[]>([])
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

const getActions = (target: Element): Action[] => {
  const items: Action[] = []
  const selectedText = target.closest('input[type="password"]') ? '' : document.getSelection()?.toString() ?? ''
  if (selectedText) items.push({ key: 'text.copy', value: selectedText })
  const link = target.closest<HTMLAnchorElement>('a[href]')
  if (link) items.push({ key: 'context.copy-link', value: link.href })
  const image = target.closest<HTMLImageElement>('img')
  const imageUrl = image?.currentSrc || image?.src
  if (imageUrl) items.push({ key: 'context.copy-image-link', value: imageUrl })
  if (!items.length) items.push({ key: 'context.copy-page-link', value: location.href })
  return items
}

const showDefaultMenu = async (event: MouseEvent) => {
  const customHandled = event.defaultPrevented
  event.preventDefault()
  if (customHandled || !(event.target instanceof Element)) return
  if (!document.body || event.target.closest('.win-menu-flyout-presenter, .win-menu-flyout-dismiss-layer')) return
  const target = event.target instanceof HTMLElement ? event.target : event.target.closest<HTMLElement>('div, button, a') ?? document.body
  const id = ++sequence
  actions.value = getActions(event.target)
  if (!menu.value) {
    const host = document.createElement('div')
    host.className = 'win-default-context-menu'
    document.body.append(host)
    createApp({
      setup: () => () => {
        const { t } = createI18n(document.documentElement.lang || navigator.language)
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
