export type ContentDialogResult = 'None' | 'Primary' | 'Secondary'
export type ContentDialogPlacement = 'Popup' | 'InPlace' | 'UnconstrainedPopup'

const activeDialogs = new Map<object, Map<object | null, { owner: object; element?: object }>>()

export const acquireContentDialog = (root: object, owner: object, parent: object | null = null, element?: object) => {
  let dialogs = activeDialogs.get(root)
  if (!dialogs) {
    dialogs = new Map()
    activeDialogs.set(root, dialogs)
  }
  const ancestor = parent as { contains?: (element: object) => boolean } | null
  const hasOpenDialog = parent === null ? dialogs.has(null) : dialogs.has(parent) || Array.from(dialogs).some(([existingParent, entry]) => existingParent !== null && entry.element && ancestor?.contains?.(entry.element))
  if (hasOpenDialog) {
    throw new Error('Only one ContentDialog may be open in a XamlRoot at a time.')
  }
  dialogs.set(parent, { owner, element })
  return () => {
    if (dialogs?.get(parent)?.owner === owner) dialogs.delete(parent)
    if (!dialogs?.size) activeDialogs.delete(root)
  }
}

export const createContentDialogEventArgs = (result?: ContentDialogResult) => {
  let deferrals = 0
  let dispatching = true
  let disconnected = false
  let resolve!: () => void
  const completed = new Promise<void>((finish) => { resolve = finish })
  const continueIfReady = () => {
    if (!dispatching && deferrals === 0) resolve()
  }
  const args = {
    Cancel: false,
    ...(result === undefined ? {} : { Result: result }),
    GetDeferral() {
      if (!dispatching || disconnected) throw new Error('GetDeferral must be called while the ContentDialog event is being raised.')
      deferrals += 1
      let complete = false
      return {
        Complete() {
          if (complete || disconnected) return
          complete = true
          deferrals -= 1
          continueIfReady()
        }
      }
    }
  }
  return {
    args,
    completed,
    finishDispatch() {
      dispatching = false
      continueIfReady()
    },
    disconnect() {
      disconnected = true
      dispatching = false
      deferrals = 0
      resolve()
    }
  }
}

const focusableSelector = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex], [contenteditable="true"]'

export const contentDialogFocusableElements = (root: HTMLElement | null): HTMLElement[] => {
  if (!root) return []
  return Array.from(root.querySelectorAll<HTMLElement>(focusableSelector)).filter((element) =>
    element.tabIndex >= 0 && !element.closest('[inert], [hidden], [aria-hidden="true"]') && element.getClientRects().length > 0
  )
}

// WinUI treats Escape and the system Back command as window-level Cancel actions.
// Keep one listener per window; child controls may consume the event first, and
// only the most recently shown dialog may respond when focus is outside it.
const dialogCancelStacks = new WeakMap<Window, { handlers: Array<() => void>; listener: (event: KeyboardEvent) => void }>()

export const registerContentDialogCancel = (view: Window | null, cancel: () => void): (() => void) => {
  if (!view) return () => {}
  let stack = dialogCancelStacks.get(view)
  if (!stack) {
    const handlers: Array<() => void> = []
    const listener = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return
      const isCancel = ['Escape', 'Esc', 'BrowserBack', 'GoBack', 'Cancel'].includes(event.key)
        || (event.key === 'ArrowLeft' && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey)
      if (!isCancel || !handlers.length) return
      event.preventDefault()
      event.stopImmediatePropagation()
      // Holding a key must not dismiss an underlying dialog after the top one closes.
      if (!event.repeat) handlers.at(-1)?.()
    }
    stack = { handlers, listener }
    dialogCancelStacks.set(view, stack)
    view.addEventListener('keydown', listener)
  }
  const entry = () => cancel()
  stack.handlers.push(entry)
  return () => {
    const index = stack.handlers.indexOf(entry)
    if (index >= 0) stack.handlers.splice(index, 1)
    if (stack.handlers.length === 0 && dialogCancelStacks.get(view) === stack) {
      view.removeEventListener('keydown', stack.listener)
      dialogCancelStacks.delete(view)
    }
  }
}
