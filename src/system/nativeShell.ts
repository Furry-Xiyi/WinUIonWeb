import { BadgeNotificationManager, ShowAppNotificationAsync, GetWebNotificationFeatures, TakeWebNotificationActionAsync, SubscribeWebNotificationAction, type AppNotificationOptions, type AppNotificationResult, type AppNotificationActionResult } from './shellNotifications'

export const BadgeNotificationGlyph = Object.freeze({
  None: 'None', Activity: 'Activity', Alarm: 'Alarm', Alert: 'Alert', Attention: 'Attention',
  Available: 'Available', Away: 'Away', Busy: 'Busy', Error: 'Error', NewMessage: 'NewMessage',
  Paused: 'Paused', Playing: 'Playing', Unavailable: 'Unavailable',
} as const)
export type BadgeNotificationGlyph = typeof BadgeNotificationGlyph[keyof typeof BadgeNotificationGlyph]

export interface NativeNotificationFeatures {
  HeroImage: boolean
  Sound: boolean
  Progress: boolean
  IndeterminateProgress?: boolean
  Controls: boolean
  Actions?: boolean
  TextInput?: boolean
  SelectionInput?: boolean
  ContextMenu?: boolean
  MaxActions?: number
}

export interface NativeNotificationSurvey {
  Rating: number
  Comment: string
}

export type NativeNotificationInput =
  | { Id: string; Type: 'Text'; Title?: string; Placeholder?: string; DefaultValue?: string }
  | { Id: string; Type: 'Selection'; Title?: string; Items: { Id: string; Text: string }[]; DefaultValue?: string }
export type NativeNotificationActionResult = AppNotificationActionResult

export interface NativeAppNotificationOptions extends AppNotificationOptions {
  Inputs?: NativeNotificationInput[]
  Sound?: 'Default' | 'IM' | 'Reminder' | 'SMS' | 'Alarm' | 'Call'
  CircularLogo?: boolean
  Attribution?: string
  Survey?: { Placeholder: string; Submit: string; Ratings: string[] }
  Progress?: { Title: string; Status: string; Value: number | 'Indeterminate'; ValueText?: string }
}

export interface ShellJumpListItem {
  Title: string
  Description?: string
  /** Application-relative target interpreted and validated by the native host. */
  Route: string
}

export interface ShellCapabilities {
  Notifications: boolean
  NotificationFeatures?: NativeNotificationFeatures
  Badges: boolean
  BadgeDot?: boolean
  BadgeGlyphs?: boolean
  JumpList: boolean
  JumpListKind?: 'WindowsJumpList'|'MacDockMenu'
}

/** Host-provided operations. The host must enforce its own process and origin checks. */
export interface NativeShellHost {
  GetCapabilities(): Promise<ShellCapabilities>
  ShowNotification?(options: NativeAppNotificationOptions): Promise<boolean>
  TakeNotificationAction?(): Promise<NativeNotificationActionResult | null>
  SubscribeNotificationAction?(listener: () => void): () => void
  TakeNotificationSurvey?(): Promise<NativeNotificationSurvey | null>
  SubscribeNotificationSurvey?(listener: () => void): () => void
  SetBadge?(count?: number): Promise<boolean>
  ClearBadge?(): Promise<boolean>
  SetBadgeGlyph?(glyph: BadgeNotificationGlyph): Promise<boolean>
  SetJumpList?(items: ShellJumpListItem[]): Promise<boolean>
}

export type ShellAppNotificationResult = AppNotificationResult | 'DesktopFailed' | 'DesktopUnsupported'

/**
 * Creates an application-scoped shell API. Passing a native host selects native
 * behavior; never silently substitute browser behavior for missing native features.
 */
export function createShellApi(host?: NativeShellHost) {
  const browserBadge = BadgeNotificationManager.Current
  async function GetCapabilitiesAsync(): Promise<ShellCapabilities> {
    if (!host) {
      const badges = browserBadge.IsSupported()
      return {
        Notifications: typeof Notification !== 'undefined' && Boolean(globalThis.isSecureContext) &&
          typeof globalThis.navigator?.serviceWorker?.register === 'function',
        NotificationFeatures: GetWebNotificationFeatures(),
        Badges: badges, BadgeDot: badges, BadgeGlyphs: false, JumpList: false,
      }
    }
    const caps = await host.GetCapabilities()
    const notifications = caps.Notifications && typeof host.ShowNotification === 'function'
    const badges = caps.Badges && typeof host.SetBadge === 'function' && typeof host.ClearBadge === 'function'
    return {
      Notifications: notifications,
      NotificationFeatures: notifications ? caps.NotificationFeatures : undefined,
      Badges: badges,
      BadgeDot: badges && caps.BadgeDot === true,
      BadgeGlyphs: badges && caps.BadgeGlyphs === true && typeof host.SetBadgeGlyph === 'function',
      JumpList: caps.JumpList && typeof host.SetJumpList === 'function',
      ...(caps.JumpList && typeof host.SetJumpList==='function' && caps.JumpListKind ? {JumpListKind:caps.JumpListKind} : {}),
    }
  }
  async function ClearBadge(): Promise<boolean> {
    if (!host) return browserBadge.ClearBadge()
    return (await GetCapabilitiesAsync()).Badges ? await host.ClearBadge!() : false
  }
  return {
    GetCapabilitiesAsync,
    async ShowAppNotificationAsync(
      options: NativeAppNotificationOptions,
      getRegistration?: () => Promise<ServiceWorkerRegistration>,
    ): Promise<ShellAppNotificationResult> {
      if (!host) {
        if (options.Inputs?.length || options.Progress || options.Survey || options.Sound) return 'Unsupported'
        return getRegistration ? ShowAppNotificationAsync(options, getRegistration) : 'Unsupported'
      }
      const caps = await GetCapabilitiesAsync()
      const features = caps.NotificationFeatures
      if (!caps.Notifications ||
        (options.Image && !features?.HeroImage) ||
        (options.Sound && !features?.Sound) ||
        (options.Progress && (!features?.Progress ||
          (options.Progress.Value === 'Indeterminate' && !features.IndeterminateProgress))) ||
        (options.Survey && !features?.Controls) ||
        (options.Actions?.length && (!features?.Actions ||
          (features.MaxActions !== undefined && options.Actions.length > features.MaxActions) ||
          options.Actions.some(action => action.Placement === 'ContextMenu' && !features.ContextMenu))) ||
        (options.Inputs?.some(input => input.Type === 'Text' ? !features?.TextInput : !features?.SelectionInput))) return 'DesktopUnsupported'
      return await host.ShowNotification!(options) ? 'Shown' : 'DesktopFailed'
    },
    async TakeNotificationActionAsync(): Promise<NativeNotificationActionResult | null> {
      return host ? await host.TakeNotificationAction?.() ?? null : await TakeWebNotificationActionAsync()
    },
    SubscribeNotificationAction(listener: () => void): () => void {
      return host ? host.SubscribeNotificationAction?.(listener) ?? (() => {}) : SubscribeWebNotificationAction(listener)
    },
    async TakeNotificationSurveyAsync(): Promise<NativeNotificationSurvey | null> {
      return await host?.TakeNotificationSurvey?.() ?? null
    },
    SubscribeNotificationSurvey(listener: () => void): () => void {
      return host?.SubscribeNotificationSurvey?.(listener) ?? (() => {})
    },
    async SetBadgeAsCount(count: number): Promise<boolean> {
      if (!Number.isInteger(count) || count < 0 || count > 0xffffffff) {
        throw new RangeError('Expected an unsigned 32-bit badge count.')
      }
      if (!count) return ClearBadge()
      if (!host) return browserBadge.SetBadgeAsCount(count)
      return (await GetCapabilitiesAsync()).Badges ? await host.SetBadge!(count) : false
    },
    async SetBadgeAsGlyph(glyph: BadgeNotificationGlyph): Promise<boolean> {
      if (!Object.hasOwn(BadgeNotificationGlyph, glyph)) throw new RangeError('Unknown badge glyph.')
      if (!host || !(await GetCapabilitiesAsync()).BadgeGlyphs) return false
      return glyph === BadgeNotificationGlyph.None ? await host.ClearBadge!() : await host.SetBadgeGlyph!(glyph)
    },
    async SetBadgeAsDot(): Promise<boolean> {
      if (!host) return browserBadge.SetBadgeAsDot()
      return (await GetCapabilitiesAsync()).BadgeDot ? await host.SetBadge!() : false
    },
    ClearBadge,
    /** Replaces the application's task list. Pass an empty array to clear it. */
    async SetJumpListAsync(items: ShellJumpListItem[]): Promise<boolean> {
      if (!host || !(await GetCapabilitiesAsync()).JumpList) return false
      return host.SetJumpList!(items)
    },
  }
}
