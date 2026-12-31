export type AppWindowSampleMode = 'custom' | 'center' | 'overlapped' | 'limits' | 'modal' | 'fullscreen' | 'compact'
export type AppWindowTitleBarSampleMode = 'titlebar-colors' | 'titlebar-extend' | 'titlebar-theme'
export type AppWindowTitleBarColors = Record<
  'BackgroundColor' | 'ForegroundColor' | 'ButtonBackgroundColor' | 'ButtonForegroundColor' |
  'ButtonHoverBackgroundColor' | 'ButtonHoverForegroundColor' | 'InactiveBackgroundColor' | 'InactiveForegroundColor' |
  'ButtonInactiveBackgroundColor' | 'ButtonInactiveForegroundColor' | 'ButtonPressedBackgroundColor' | 'ButtonPressedForegroundColor', string
>
type AppWindowSampleBase = { Title: string; Body: string; Close: string; Locale: 'zh-CN' | 'en-US' }
export type AppWindowSampleOptions = AppWindowSampleBase & (
  | { Mode: 'custom'; Width: number; Height: number; X: number; Y: number }
  | { Mode: 'overlapped'; AlwaysOnTop: boolean; Maximizable: boolean; Minimizable: boolean; Resizable: boolean; Border: boolean; TitleBar: boolean }
  | { Mode: 'limits'; MinWidth: number; MinHeight: number; MaxWidth: number; MaxHeight: number }
  | { Mode: 'compact'; Size: 'Small' | 'Medium' | 'Large' }
  | { Mode: 'titlebar-colors'; Colors: AppWindowTitleBarColors }
  | { Mode: 'titlebar-extend'; ExtendsContentIntoTitleBar: boolean; PreferredHeightOption: 'Standard' | 'Tall' | 'Collapsed' }
  | { Mode: 'titlebar-theme'; PreferredTheme: 'Legacy' | 'UseDefaultAppMode' | 'Light' | 'Dark' }
  | { Mode: 'center' | 'modal' | 'fullscreen' }
)
export interface AppWindowSampleHost {
  GetAppWindowModes?(): Promise<AppWindowSampleMode[]>
  ShowAppWindow?(options: AppWindowSampleOptions): Promise<boolean>
  SubscribeAppWindowClosed?(listener: (mode: AppWindowSampleMode | AppWindowTitleBarSampleMode) => void): () => void
  UpdateAppWindows?(options: AppWindowSampleOptions): Promise<boolean>
}
/** Host-backed AppWindow demonstrations. Browsers intentionally have no native fallback. */
export function createAppWindowApi(host?: AppWindowSampleHost) {
  return {
    IsSupported: () => typeof host?.ShowAppWindow === 'function',
    GetSupportedModesAsync: async (): Promise<AppWindowSampleMode[]> => typeof host?.ShowAppWindow !== 'function' ? [] : host.GetAppWindowModes ? await host.GetAppWindowModes() : ['custom','center','overlapped','limits','modal','fullscreen','compact'],
    UpdateAsync: async (options: AppWindowSampleOptions): Promise<boolean> => await host?.UpdateAppWindows?.(options) ?? false,
    ShowAsync: async (options: AppWindowSampleOptions): Promise<boolean> => await host?.ShowAppWindow?.(options) ?? false,
  }
}

