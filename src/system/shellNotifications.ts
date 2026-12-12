/** Web adapters for system notifications and installed-app badges. */
export type AppNotificationResult = 'Shown' | 'Denied' | 'PermissionRequired' | 'Unsupported'

export interface AppNotificationOptions {
  Title: string
  Body?: string
  Icon?: string
  Image?: string
  Tag?: string
  LaunchUrl?: string
}

type BrowserNotificationOptions = NotificationOptions & { image?: string }

/** Call from a user gesture. The host supplies its own notification service worker. */
export async function ShowAppNotificationAsync(
  notification: AppNotificationOptions,
  getRegistration: () => Promise<ServiceWorkerRegistration>,
): Promise<AppNotificationResult> {
  if (typeof Notification === 'undefined' || !globalThis.isSecureContext ||
      typeof navigator.serviceWorker?.register !== 'function') return 'Unsupported'
  const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
  if (permission !== 'granted') return permission === 'denied' ? 'Denied' : 'PermissionRequired'
  const registration = await getRegistration()
  const options: BrowserNotificationOptions = {
    body: notification.Body,
    icon: notification.Icon,
    image: notification.Image,
    tag: notification.Tag,
    data: notification.LaunchUrl ? { LaunchUrl: notification.LaunchUrl } : undefined,
  }
  await registration.showNotification(notification.Title, options)
  return 'Shown'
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
