/** WinUI typography scale (effective pixels). */
export const typographyStyles = {
  "CaptionTextBlockStyle": {
    "fontSize": 12,
    "lineHeight": 16,
    "fontWeight": 400,
    "opticalSize": "Small"
  },
  "BodyTextBlockStyle": {
    "fontSize": 14,
    "lineHeight": 20,
    "fontWeight": 400,
    "opticalSize": "Text"
  },
  "BodyStrongTextBlockStyle": {
    "fontSize": 14,
    "lineHeight": 20,
    "fontWeight": 600,
    "opticalSize": "Text"
  },
  "BodyLargeTextBlockStyle": {
    "fontSize": 18,
    "lineHeight": 24,
    "fontWeight": 400,
    "opticalSize": "Text"
  },
  "BodyLargeStrongTextBlockStyle": {
    "fontSize": 18,
    "lineHeight": 24,
    "fontWeight": 600,
    "opticalSize": "Text"
  },
  "SubtitleTextBlockStyle": {
    "fontSize": 20,
    "lineHeight": 28,
    "fontWeight": 600,
    "opticalSize": "Display"
  },
  "TitleTextBlockStyle": {
    "fontSize": 28,
    "lineHeight": 36,
    "fontWeight": 600,
    "opticalSize": "Display"
  },
  "TitleLargeTextBlockStyle": {
    "fontSize": 40,
    "lineHeight": 52,
    "fontWeight": 600,
    "opticalSize": "Display"
  },
  "DisplayTextBlockStyle": {
    "fontSize": 68,
    "lineHeight": 92,
    "fontWeight": 600,
    "opticalSize": "Display"
  }
} as const

export type TypographyStyleName = keyof typeof typographyStyles

/** WinUI spacing ramp in effective pixels. */
export const spacingScale = [4, 8, 12, 16, 24, 36, 48] as const
export function typographyRole(key: string) { return key.replace('TextBlockStyle','') }
