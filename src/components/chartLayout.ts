import type { ChartAxes, ChartAxis, ChartData, ChartSeries, ChartValue } from './chartParts'

export const chartDashes = { Solid: '', Dash: '8 4', Dot: '1 4', DashDot: '8 4 1 4', DashDotDot: '8 4 1 4 1 4' }
export const chartPalette = ['var(--AccentFillColorDefaultBrush, #0067c0)', '#107c10', '#c239b3', '#d83b01', '#008575', '#6264a7']

export function chartSamples(value: ChartSeries['XValues'], data: ChartData): readonly ChartValue[] {
  const source = typeof value === 'string' ? data[value] : value
  return source && 'ItemsSource' in source ? source.ItemsSource ?? [] : Array.isArray(source) ? source : []
}

export function chartAxis(key: ChartSeries['XAxis'], axes: ChartAxes, fallback: ChartAxis): ChartAxis {
  return (typeof key === 'string' ? axes[key] : key) ?? fallback
}

export function chartNumber(input: ChartValue, date = false): number {
  if (typeof input === 'number') return Number.isFinite(input) ? input : NaN
  if (input instanceof Date) return input.getTime()
  if (typeof input !== 'string' || !input.trim()) return NaN
  const result = date ? Date.parse(input) : Number(input)
  return Number.isFinite(result) ? result : NaN
}

export function chartDomain(values: readonly number[], axis: ChartAxis, includesZero = false): [number, number] {
  let low = includesZero ? 0 : Infinity, high = includesZero ? 0 : -Infinity
  for (const value of values) if (Number.isFinite(value)) { low = Math.min(low, value); high = Math.max(high, value) }
  if (!Number.isFinite(low)) { low = 0; high = 1 }
  const start = chartNumber(axis.Minimum, axis.Type === 'DateTime')
  const end = chartNumber(axis.Maximum, axis.Type === 'DateTime')
  if (Number.isFinite(start)) low = start
  if (Number.isFinite(end)) high = end
  if (high <= low) {
    const delta = axis.Type === 'DateTime' ? 86400000 : Math.max(Math.abs(low) / 10, 1)
    if (Number.isFinite(end) && !Number.isFinite(start)) low = high - delta
    else high = low + delta
  }
  return [low, high]
}

export function chartTicks([low, high]: [number, number], axis: ChartAxis, count: number): number[] {
  const day = 86400000
  const unit = axis.IntervalType ?? 'Auto'
  const interval = Number(axis.Spacing ?? axis.Interval)
  const isDate = axis.Type === 'DateTime'
  const amount = Number.isFinite(interval) && interval > 0 ? interval : 1
  if (isDate && unit === 'Month') {
    const origin = new Date(low)
    const step = Math.max(1, Math.floor(amount))
    const values: number[] = []
    for (let i = 0; i < 64; i++) {
      const value = Date.UTC(origin.getUTCFullYear(), origin.getUTCMonth() + i * step, 1)
      if (value > high || !Number.isFinite(value)) break
      if (value >= low) values.push(value)
    }
    return values
  }
  const raw = (high - low) / Math.max(count, 1)
  const base = Math.pow(10, Math.floor(Math.log10(raw)))
  const mantissa = raw / base
  const auto = (mantissa < 1.5 ? 1 : mantissa < 3 ? 2 : mantissa < 7 ? 5 : 10) * base
  const step = isDate ? (unit === 'Week' ? 7 * day * amount : unit === 'Day' ? day * amount : Math.max(day, Math.round(auto / day) * day)) : (interval > 0 ? interval : auto)
  if (!Number.isFinite(step) || step <= 0) return [low, high]
  const origin = isDate && unit === 'Week' ? 4 * day : 0
  const first = Math.ceil((low - origin) / step - 1e-9)
  const countActual = Math.min(64, Math.max(0, Math.floor((high - origin) / step - first + 1e-9) + 1))
  return Array.from({ length: countActual }, (_, index) => Number((origin + (first + index) * step).toPrecision(14)))
}

export function chartFormat(value: number, axis: ChartAxis, locale?: string): string {
  if (axis.Type !== 'DateTime') return new Intl.NumberFormat(locale, { maximumFractionDigits: 6 }).format(value)
  const options: Intl.DateTimeFormatOptions = axis.LabelFormat === 'shortdate'
    ? { dateStyle: 'short' }
    : { month: axis.LabelFormat === 'month day' ? 'long' : 'short', day: 'numeric' }
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(value))
}



