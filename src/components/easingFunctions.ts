export type EasingMode = 'EaseIn' | 'EaseOut' | 'EaseInOut'
export const XamlEasingFunctions = [
  'BackEase', 'BounceEase', 'CircleEase', 'CubicEase', 'ElasticEase', 'ExponentialEase',
  'PowerEase', 'QuadraticEase', 'QuarticEase', 'QuinticEase', 'SineEase'
] as const
export type XamlEasingFunction = typeof XamlEasingFunctions[number]

function easeIn(name: XamlEasingFunction, t: number, exponent?: number): number {
  switch (name) {
    case 'BackEase': return t ** 3 - t * Math.sin(Math.PI * t)
    case 'BounceEase': {
      const b = 2, count = 3
      const pow = b ** count
      const distance = (1 - pow) / (1 - b) + pow / 2
      const bounce = Math.floor(Math.log(1 - distance * t * (1 - b)) / Math.log(b))
      const start = (1 - b ** bounce) / ((1 - b) * distance)
      const end = (1 - b ** (bounce + 1)) / ((1 - b) * distance)
      const half = (end - start) / 2
      return (1 - ((t - (start + half)) / half) ** 2) / b ** (count - bounce)
    }
    case 'CircleEase': return 1 - Math.sqrt(1 - t * t)
    case 'CubicEase': return t ** 3
    case 'ElasticEase': return (Math.expm1(3 * t) / Math.expm1(3)) * Math.sin(13 * Math.PI / 2 * t)
    case 'ExponentialEase': {
      const e = Number.isFinite(exponent) ? Math.min(700, Math.max(-700, exponent!)) : 2
      return Math.abs(e) < 1e-8 ? t : Math.expm1(e * t) / Math.expm1(e)
    }
    case 'PowerEase': return t ** 2
    case 'QuadraticEase': return t ** 2
    case 'QuarticEase': return t ** 4
    case 'QuinticEase': return t ** 5
    case 'SineEase': return 1 - Math.cos(Math.PI / 2 * t)
  }
}

export function evaluateXamlEasing(name: XamlEasingFunction, mode: EasingMode, time: number, exponent?: number): number {
  const t = Math.max(0, Math.min(1, time))
  if (t === 0 || t === 1) return t
  if (mode === 'EaseOut') return 1 - easeIn(name, 1 - t, exponent)
  if (mode === 'EaseInOut') return t < .5 ? easeIn(name, t * 2, exponent) / 2 : 1 - easeIn(name, (1 - t) * 2, exponent) / 2
  return easeIn(name, t, exponent)
}

