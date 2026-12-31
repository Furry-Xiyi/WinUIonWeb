/** Web adapters for system notifications and installed-app badges. */
export type AppNotificationResult = 'Shown' | 'Denied' | 'PermissionRequired' | 'Unsupported'

export interface AppNotificationAction {
  Id: string
  Text: string
  InputId?: string
  Placement?: 'Button' | 'ContextMenu'
  Style?: 'Default' | 'Success' | 'Critical'
  Icon?: string
}

export interface AppNotificationActionResult {
  ActionId: string
  Inputs: Record<string, string>
  Tag?: string
}

export interface AppNotificationOptions {
  Title: string
  Body?: string
  Icon?: string
  Image?: string
  Tag?: string
  LaunchUrl?: string
  Actions?: AppNotificationAction[]
}

type BrowserNotificationOptions = NotificationOptions & {
  image?: string
  actions?: Array<{ action: string; title: string; icon?: string }>
}

const actionReadyMessage = 'WinUI.NotificationActionReady'
const takeActionMessage = 'WinUI.TakeNotificationAction'

function webNotificationsAvailable(): boolean {
  return typeof Notification !== 'undefined' && Boolean(globalThis.isSecureContext) &&
    typeof globalThis.navigator?.serviceWorker?.register === 'function'
}

/** Web/PWA supports native service-worker action buttons, not custom native form controls. */
export function GetWebNotificationFeatures() {
  const available = webNotificationsAvailable()
  // The standard also defines actions on browsers where maxActions is zero.
  // Respect that number; don't advertise controls based on the OS or UA string.
  const reported = available ? (Notification as typeof Notification & { maxActions?: number }).maxActions : 0
  const maxActions = available && Notification.permission !== 'denied' &&
    Number.isSafeInteger(reported) && reported! > 0 ? Math.min(reported!, 5) : 0
  return {
    HeroImage: available, // image is part of the Web API; the UA may omit it from presentation
    Sound: false, Progress: false, Controls: false,
    Actions: maxActions > 0, MaxActions: maxActions,
    TextInput: false, SelectionInput: false, ContextMenu: false,
  }
}

function validActionId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(value) && !['__proto__', 'prototype', 'constructor'].includes(value)
}

function toWebActions(actions: AppNotificationAction[] | undefined, maximum: number): BrowserNotificationOptions['actions'] | null {
  if (actions === undefined) return undefined
  if (!Array.isArray(actions) || actions.length > maximum) return null
  const ids = new Set<string>()
  const result: NonNullable<BrowserNotificationOptions['actions']> = []
  for (const item of actions) {
    if (!item || !validActionId(item.Id) || ids.has(item.Id) || typeof item.Text !== 'string' ||
      !item.Text.trim() || item.Text.length > 256 || item.InputId !== undefined ||
      (item.Placement !== undefined && item.Placement !== 'Button') ||
      (item.Style !== undefined && item.Style !== 'Default') ||
      (item.Icon !== undefined && (typeof item.Icon !== 'string' || !item.Icon.trim()))) return null
    ids.add(item.Id)
    result.push({ action: item.Id, title: item.Text, ...(item.Icon ? { icon: item.Icon } : {}) })
  }
  return result
}

/** Call from a user gesture. The host supplies its own notification service worker. */
export async function ShowAppNotificationAsync(
  notification: AppNotificationOptions,
  getRegistration: () => Promise<ServiceWorkerRegistration>,
): Promise<AppNotificationResult> {
  if (!webNotificationsAvailable()) return 'Unsupported'
  if (Notification.permission === 'denied') return 'Denied'
  const actions = toWebActions(notification.Actions, GetWebNotificationFeatures().MaxActions)
  if (actions === null) return 'Unsupported'
  const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
  if (permission !== 'granted') return permission === 'denied' ? 'Denied' : 'PermissionRequired'
  const registration = await getRegistration()
  const options: BrowserNotificationOptions = {
    body: notification.Body,
    icon: notification.Icon,
    image: notification.Image,
    tag: notification.Tag,
    ...(actions?.length ? { actions } : {}),
    data: notification.LaunchUrl || actions?.length ? {
      ...(notification.LaunchUrl ? { LaunchUrl: notification.LaunchUrl } : {}),
      ...(actions?.length ? { WinUIActionIds: actions.map(action => action.action) } : {}),
    } : undefined,
  }
  await registration.showNotification(notification.Title, options)
  return 'Shown'
}

/** A host service worker may implement the documented action-result protocol.
 * No worker is installed by this call; a missing or non-participating worker returns null. */
export async function TakeWebNotificationActionAsync(): Promise<AppNotificationActionResult | null> {
  if (!webNotificationsAvailable() || typeof MessageChannel === 'undefined') return null
  try {
    const registration = await navigator.serviceWorker.getRegistration(location.href)
    const worker = registration?.active
    if (!worker) return null
    return await new Promise<AppNotificationActionResult | null>(resolve => {
      const channel = new MessageChannel()
      const finish = (result: AppNotificationActionResult | null) => {
        clearTimeout(timeout)
        channel.port1.close()
        channel.port2.close()
        resolve(result)
      }
      const timeout = setTimeout(() => finish(null), 2500)
      channel.port1.onmessage = ({ data }: MessageEvent) => {
        if (!data || !validActionId(data.ActionId) ||
          (data.Tag !== undefined && typeof data.Tag !== 'string')) return finish(null)
        // The standard Web Notifications API only transfers which action was selected.
        finish({ ActionId: data.ActionId, Inputs: {}, ...(data.Tag ? { Tag: data.Tag } : {}) })
      }
      try {
        worker.postMessage({ Type: takeActionMessage, ClientUrl: location.href }, [channel.port2])
      } catch { finish(null) }
    })
  } catch { return null }
}

/** Signals that the worker has stored a notification action. Read it with TakeWebNotificationActionAsync. */
export function SubscribeWebNotificationAction(listener: () => void): () => void {
  if (!webNotificationsAvailable()) return () => {}
  let disposed = false
  const handle = async (event: MessageEvent) => {
    if (!event.data || event.data.Type !== actionReadyMessage || !event.source ||
      (event.origin && event.origin !== location.origin)) return
    try {
      const registration = await navigator.serviceWorker.getRegistration(location.href)
      if (!disposed && registration?.active === event.source) listener()
    } catch { /* No registered notification worker. */ }
  }
  navigator.serviceWorker.addEventListener('message', handle)
  return () => {
    disposed = true
    navigator.serviceWorker.removeEventListener('message', handle)
  }
}
type BadgeNavigator = Navigator & {
  setAppBadge?: (count?: number) => Promise<void>
  clearAppBadge?: () => Promise<void>
}

const getBadgeNavigator = (): BadgeNavigator | undefined => {
  if (typeof navigator === 'undefined' || !globalThis.isSecureContext) return undefined
  const browser = navigator as BadgeNavigator
  return typeof browser.setAppBadge === 'function' && typeof browser.clearAppBadge === 'function' ? browser : undefined
}

export class BadgeNotificationManager {
  static readonly Current = new BadgeNotificationManager()

  IsSupported(): boolean { return getBadgeNavigator() !== undefined }

  async SetBadgeAsCount(count: number): Promise<boolean> {
    if (!Number.isSafeInteger(count) || count < 0) throw new RangeError('Expected a non-negative integer badge count.')
    const browser = getBadgeNavigator()
    if (!browser) return false
    if (count === 0) return this.ClearBadge()
    await browser.setAppBadge!(count)
    return true
  }

  /** A browser-managed indicator, not a Windows BadgeNotificationGlyph. */
  async SetBadgeAsDot(): Promise<boolean> {
    const browser = getBadgeNavigator()
    if (!browser) return false
    await browser.setAppBadge!()
    return true
  }

  async ClearBadge(): Promise<boolean> {
    const browser = getBadgeNavigator()
    if (!browser) return false
    await browser.clearAppBadge!()
    return true
  }
}
