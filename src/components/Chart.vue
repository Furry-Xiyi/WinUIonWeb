<script lang="ts">
import { ChartDataProperty, ChartAxesProperty } from './chartParts'
export default { Data: ChartDataProperty, Axes: ChartAxesProperty }
</script>

<script setup lang="ts">
import { Fragment, getCurrentInstance, onBeforeUnmount, onMounted, ref, useId, useSlots } from 'vue'
import type { VNode } from 'vue'
import { resolveXamlValue } from './xamlRuntime'
import type { ChartAxes, ChartAxis, ChartData, ChartSeries, ChartValue, ChartMarker, ChartPointStyle } from './chartParts'
import { chartAxis, chartDashes, chartDomain, chartFormat, chartNumber, chartPalette, chartSamples, chartTicks } from './chartLayout'

const props = withDefaults(defineProps<{
  Data?: ChartData | string
  Axes?: ChartAxes | string
  Series?: readonly ChartSeries[] | string
  Height?: number | string
  ShowLegend?: boolean | string
  LegendTitle?: string
  Locale?: string
  AccessibleName?: string
  AccessibleDescription?: string
}>(), { Height: 320, ShowLegend: false })
const slots = useSlots()
const instance = getCurrentInstance()
const resolve = (value: unknown) => resolveXamlValue(value, instance)
const clipId = useId()
const host = ref<HTMLElement>()
const width = ref(600), height = ref(320)
let observer: ResizeObserver | undefined
onMounted(() => {
  if (!host.value) return
  observer = new ResizeObserver(([entry]) => {
    width.value = Math.max(1, Math.round(entry.contentRect.width))
    height.value = Math.max(1, Math.round(entry.contentRect.height))
  })
  observer.observe(host.value)
})
onBeforeUnmount(() => observer?.disconnect())
const fallbackX: ChartAxis = { Type: 'Linear' }
const fallbackY: ChartAxis = { Type: 'Linear', GridLines: 'Major' }
const axisTypes = { CategoryAxis: 'Category', LinearAxis: 'Linear', DateTimeAxis: 'DateTime' } as const
const seriesTypes = { LineSeries: 'Line', AreaSeries: 'Area', BarSeries: 'Bar' } as const
const partName = (node: VNode) => typeof node.type === 'string' ? node.type : (node.type as { name?: string }).name ?? ''
const isOn = (value: unknown) => value !== false && value !== 'False' && value !== 'false'
function partList(nodes: VNode[]): VNode[] {
  return nodes.flatMap(node => {
    if (node.type === Fragment && Array.isArray(node.children)) return partList(node.children as VNode[])
    if (partName(node) === 'Chart.Data' || partName(node) === 'Chart.Axes') {
      const children = node.children as { default?: () => VNode[] } | VNode[] | null
      return partList(Array.isArray(children) ? children : children?.default?.() ?? [])
    }
    return [node]
  })
}
function model() {
  const data: Record<string, ChartData[string]> = { ...(resolve(props.Data) as ChartData | undefined) }
  const axes: Record<string, ChartAxis> = { ...(resolve(props.Axes) as ChartAxes | undefined) }
  const series = [...((resolve(props.Series) ?? []) as readonly ChartSeries[])]
  for (const node of partList([...(slots.data?.() ?? []), ...(slots.axes?.() ?? []), ...(slots.default?.() ?? [])])) {
    const kind = partName(node)
    const { Name, name, ['x:Name']: xName, ['data-xaml-ref']: scopeName, ...rawConfig } = node.props ?? {}
    const key = String(Name ?? name ?? xName ?? scopeName ?? node.key ?? '')
    const config = Object.fromEntries(Object.entries(rawConfig).map(([key, value]) => {
      const named = typeof value === 'string' ? value.match(/^\{x:Bind\s+([\w]+)(?:\s*,[^}]*)?\}$/)?.[1] : undefined
      if (named && (key === 'XAxis' || key === 'YAxis' || key === 'XValues' || key === 'YValues')) return [key, named]
      const resolved = resolveXamlValue(value, instance)
      // XAML brush literals use #AARRGGBB, unlike CSS #RRGGBBAA.
      if (typeof resolved === 'string' && /^(Fill|Stroke|.*Brush|MarkerFill)$/.test(key) && /^#[0-9a-f]{8}$/i.test(resolved))
        return [key, '#' + resolved.slice(3) + resolved.slice(1,3)]
      return [key, resolved]
    }))
    for (const p of ['IsVisible', 'ShowTickLabels', 'ShowTickMarks', 'ShowDataMarkers', 'ShowDataLabels', 'ShowMarkers'])
      if (p in config) config[p] = config[p] !== false && config[p] !== 'False' && config[p] !== 'false'
    if (kind === 'Samples' && key) data[key] = { ItemsSource: config.ItemsSource as readonly ChartValue[] ?? [] }
    else if (kind in axisTypes && key) axes[key] = { ...config, Type: axisTypes[kind as keyof typeof axisTypes] }
    else if (kind in seriesTypes && config.YValues != null) series.push({ ...config, Type: seriesTypes[kind as keyof typeof seriesTypes], YValues: config.YValues as ChartSeries['YValues'] })
  }
  const hasLegend = isOn(resolveXamlValue(props.ShowLegend, instance)) && series.some(s => s.Title)
  const display = series.map((s, index) => ({
    s, index,
    xa: chartAxis(s.XAxis, axes, fallbackX),
    ya: chartAxis(s.YAxis, axes, fallbackY),
    x: chartSamples(s.XValues, data), y: chartSamples(s.YValues, data),
    color: chartPalette[index % chartPalette.length],
  })).filter(row => row.s.IsVisible !== false)
  const primary = display[0]
  const xaxis = primary?.xa ?? fallbackX
  const yaxis = primary?.ya ?? fallbackY
  const horizontal = display.length > 0 && display.every(row => row.s.Type === 'Bar' && row.s.Orientation === 'Horizontal')
  const categories = new Map<ChartAxis, string[]>()
  const categoryValues = new Map<ChartAxis, Map<string, number>>()
  for (const row of display) if (row.xa.Type === 'Category') {
    const keys = categories.get(row.xa) ?? []
    const unique = new Set(keys)
    const values = categoryValues.get(row.xa) ?? new Map()
    row.y.forEach((value, i) => {
      const key = String(row.x[i] ?? i + 1)
      if (!unique.has(key)) { keys.push(key); unique.add(key) }
      const number = chartNumber(value)
      if (Number.isFinite(number)) values.set(key, (values.get(key) ?? 0) + number)
    })
    categories.set(row.xa, keys)
    categoryValues.set(row.xa, values)
  }
  const categoryIndexes = new Map<ChartAxis, Map<string, number>>()
  for (const [axis, keys] of categories) {
    if (axis.SortKey === 'Value') keys.sort((a, b) => (categoryValues.get(axis)?.get(a) ?? 0) - (categoryValues.get(axis)?.get(b) ?? 0))
    if (axis.SortOrder === 'Descending') keys.reverse()
    categoryIndexes.set(axis, new Map(keys.map((key, i) => [key, i])))
  }
  const points = display.map(row => ({
    ...row, points: row.y.map((value, i) => ({
      x: row.xa.Type === 'Category' ? categoryIndexes.get(row.xa)?.get(String(row.x[i] ?? i + 1)) ?? NaN : chartNumber(row.x[i] ?? (row.x.length ? null : i + 1), row.xa.Type === 'DateTime'),
      y: chartNumber(value, row.ya.Type === 'DateTime'), i, style: {
        ...row.s.PointStyles?.[i],
        ...row.s.DataMarkerOverrides?.[i],
        ...(typeof row.s.DataLabelOverrides?.[i] === 'string' ? { Label: row.s.DataLabelOverrides[i] as string } : row.s.DataLabelOverrides?.[i] as ChartPointStyle | undefined),
      },
    })),
  }))
  const domains = new Map<string, Map<ChartAxis, [number, number]>>()
  function domain(axis: ChartAxis, property: 'x' | 'y'): [number, number] {
    const cached = domains.get(property) ?? new Map()
    domains.set(property, cached)
    const current = cached.get(axis)
    if (current) return current
    const relevant = points.filter(row => (property === 'x' ? row.xa : row.ya) === axis)
    const bars = relevant.some(row => row.s.Type === 'Bar')
    let result: [number, number]
    if (axis.Type === 'Category') {
      const max = Math.max(0, (categories.get(axis)?.length ?? 1) - 1)
      result = bars || max === 0 ? [-.5, max + .5] : [0, max]
    } else result = chartDomain(relevant.flatMap(row => row.points.map(p => p[property])), axis, property === 'y' && relevant.some(row => row.s.Type !== 'Line'))
    cached.set(axis, result)
    return result
  }
  const w = width.value, h = height.value
  const leftAxis = horizontal ? xaxis : yaxis, bottomAxis = horizontal ? yaxis : xaxis
  const left = Math.min(w / 3, leftAxis.IsVisible === false ? 10 : leftAxis.Type === 'Category' ? 96 : 64)
  const top = 18, right = Math.max(left + 1, w - 18)
  const bottom = Math.max(top + 1, h - (bottomAxis.IsVisible === false ? 12 : bottomAxis.Label ? 56 : 39))
  const scale = (number: number, [a, b]: [number, number]) => (number - a) / (b - a)
  function pos(x: number, y: number, xa: ChartAxis, ya: ChartAxis) {
    const sx = scale(x, domain(xa, 'x')), sy = scale(y, domain(ya, 'y'))
    return horizontal ? { x: left + sy * (right - left), y: top + sx * (bottom - top) }
      : { x: left + sx * (right - left), y: bottom - sy * (bottom - top) }
  }
  function ticks(axis: ChartAxis, prop: 'x' | 'y') {
    const d = domain(axis, prop)
    const span = (prop === 'x') !== horizontal ? right - left : bottom - top
    let values: number[]
    if (axis.Type === 'Category') {
      const count = categories.get(axis)?.length ?? 0
      const skip = Math.max(1, Math.ceil(count / Math.max(1, span / ((prop === 'x') !== horizontal ? 58 : 22))))
      values = Array.from({ length: Math.ceil(count / skip) }, (_, i) => i * skip)
    } else values = chartTicks(d, axis, Math.max(2, Math.floor(span / 65)))
    return values.map(value => ({
      value,
      label: axis.Type === 'Category' ? categories.get(axis)?.[value] ?? '' : chartFormat(value, axis, resolve(props.Locale) as string | undefined),
      ...pos(prop === 'x' ? value : domain(xaxis, 'x')[0], prop === 'y' ? value : domain(yaxis, 'y')[0], xaxis, yaxis),
    }))
  }
  const xTicks = ticks(xaxis, 'x'), yTicks = ticks(yaxis, 'y')
  const vTicks = horizontal ? xTicks : yTicks, hTicks = horizontal ? yTicks : xTicks
  type Tick = typeof xTicks[number]
  const gridTicks = (t: Tick[], axis: ChartAxis, key: 'x' | 'y') => axis.IsVisible === false || !axis.GridLines || axis.GridLines === 'None' ? []
    : axis.GridLines === 'Minor' && axis.Type !== 'Category' ? t.flatMap((p, i) => i + 1 < t.length ? [p, { ...p, [key]: (p[key] + t[i + 1][key]) / 2 }] : [p]) : t
  const plotted = points.map(row => {
    const baseline = Math.max(domain(row.ya, 'y')[0], Math.min(0, domain(row.ya, 'y')[1]))
    const runs: { x: number; y: number; base: { x:number; y:number } }[][] = []
    let previous = false
    const dots = row.points.flatMap(p => {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) { previous = false; return [] }
      const result = { ...p, value: p.y, ...pos(p.x, p.y, row.xa, row.ya), base: pos(p.x, baseline, row.xa, row.ya) }
      if (!previous) runs.push([])
      runs.at(-1)?.push(result)
      previous = true
      return [result]
    })
    const line = runs.map(run => run.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ')).join(' ')
    const area = runs.map(run => `M${run[0].base.x},${run[0].base.y} ${run.map(p => `L${p.x},${p.y}`).join(' ')} L${run.at(-1)?.base.x},${run.at(-1)?.base.y}Z`).join(' ')
    const barGroup = points.filter(p => p.s.Type === 'Bar' && p.xa === row.xa)
    const count = Math.max(1, categories.get(row.xa)?.length ?? row.points.length)
    const band = ((horizontal ? bottom - top : right - left) / count) * .72 / Math.max(1, barGroup.length)
    const offset = (barGroup.findIndex(p => p.index === row.index) - barGroup.length * .5) * band
    return { ...row, dots, line, area, band, offset }
  })
  return { w, h, top, left, bottom, right, leftAxis, bottomAxis, vTicks, hTicks, plotted, horizontal,
    vGrid: gridTicks(vTicks, leftAxis, 'y'), hGrid: gridTicks(hTicks, bottomAxis, 'x'),
    legend: hasLegend ? series.map((s, index) => ({ ...s, color: s.Stroke ?? s.Fill ?? chartPalette[index % chartPalette.length] })).filter(s => s.Title) : [],
  }
}
function marker(shape: ChartMarker, r: number) {
  switch (shape) {
    case 'Square': return `M${-r},${-r}H${r}V${r}H${-r}Z`
    case 'Diamond': return `M0,${-r}L${r},0 0,${r} ${-r},0Z`
    case 'Triangle': return `M0,${-r}L${r},${r} ${-r},${r}Z`
    case 'X': return `M${-r},${-r}L${r},${r}M${-r},${r}L${r},${-r}`
    case 'Plus': return `M${-r},0H${r}M0,${-r}V${r}`
    case 'Asterisk': return `M${-r},${-r}L${r},${r}M${-r},${r}L${r},${-r}M0,${-r}V${r}`
    case 'ShortDash': return `M${-r/2},0H${r/2}`
    case 'LongDash': return `M${-r*1.5},0H${r*1.5}`
    default: return `M${-r},0a${r},${r} 0 1 0 ${r*2},0a${r},${r} 0 1 0 ${-r*2},0Z`
  }
}
</script>

<template>
  <figure class="winui-chart" :aria-label="String(resolve(AccessibleName) ?? '')">
    <template v-for="m in [model()]" :key="clipId">
      <div :ref="el => host = el as HTMLElement" class="winui-chart-plot" :style="{ height: /^\d+(\.\d+)?$/.test(String(resolve(Height))) ? String(resolve(Height)) + 'px' : String(resolve(Height)) }">
        <svg :viewBox="`0 0 ${m.w} ${m.h}`" role="img" :aria-label="AccessibleName" :aria-description="String(resolve(AccessibleDescription) ?? '')">
          <defs><clipPath :id="clipId"><rect :x="m.left" :y="m.top" :width="m.right-m.left" :height="m.bottom-m.top" /></clipPath></defs>
          <g class="chart-grid">
            <path v-for="t in m.vGrid" :key="t.y" :d="`M${m.left},${t.y}H${m.right}`" />
            <path v-for="t in m.hGrid" :key="t.x" :d="`M${t.x},${m.top}V${m.bottom}`" />
          </g>
          <g v-if="m.leftAxis.IsVisible !== false" class="chart-axis">
            <path :d="`M${m.left},${m.top}V${m.bottom}`" :style="{stroke:m.leftAxis.TickBrush}" />
            <g v-for="t in m.vTicks" :key="t.value">
              <path v-if="m.leftAxis.ShowTickMarks !== false" :d="`M${m.left-4},${t.y}h4`" :style="{stroke:m.leftAxis.TickBrush}" />
              <text v-if="m.leftAxis.ShowTickLabels !== false" :x="m.left-7" :y="t.y" text-anchor="end" dominant-baseline="middle">{{ t.label }}</text>
            </g>
            <text v-if="m.leftAxis.Label" :transform="`translate(13,${(m.top+m.bottom)/2}) rotate(-90)`" text-anchor="middle">{{ m.leftAxis.Label }}</text>
          </g>
          <g v-if="m.bottomAxis.IsVisible !== false" class="chart-axis">
            <path :d="`M${m.left},${m.bottom}H${m.right}`" :style="{stroke:m.bottomAxis.TickBrush}" />
            <g v-for="t in m.hTicks" :key="t.value">
              <path v-if="m.bottomAxis.ShowTickMarks !== false" :d="`M${t.x},${m.bottom}v4`" :style="{stroke:m.bottomAxis.TickBrush}" />
              <text v-if="m.bottomAxis.ShowTickLabels !== false" :x="t.x" :y="m.bottom+17" text-anchor="middle">{{ t.label }}</text>
            </g>
            <text v-if="m.bottomAxis.Label" :x="(m.left+m.right)/2" :y="m.bottom+41" text-anchor="middle">{{ m.bottomAxis.Label }}</text>
          </g>
          <g :clip-path="`url(#${clipId})`">
            <g v-for="row in m.plotted" :key="row.index">
              <template v-if="row.s.Type==='Bar'">
                <rect v-for="p in row.dots" :key="p.i" :x="m.horizontal ? Math.min(p.x,p.base.x) : p.x + row.offset" :y="m.horizontal ? p.y + row.offset : Math.min(p.y,p.base.y)" :width="m.horizontal ? Math.abs(p.x-p.base.x) : row.band" :height="m.horizontal ? row.band : Math.abs(p.y-p.base.y)" :fill="row.s.Fill ?? row.color" />
              </template>
              <template v-else>
                <path v-if="row.s.Type==='Area'" :d="row.area" :fill="row.s.Fill ?? row.color" :fill-opacity="row.s.Fill ? 1 : .32" />
                <path :d="row.line" fill="none" :stroke="row.s.Stroke ?? row.color" :stroke-width="row.s.StrokeThickness ?? 2" :stroke-dasharray="chartDashes[row.s.StrokeDashStyle ?? row.s.DashStyle ?? 'Solid']" />
              </template>
            </g>
          </g>
          <g v-for="row in m.plotted" :key="row.index">
            <template v-for="p in row.dots" :key="p.i">
              <template v-if="p.x >= m.left-.01 && p.x <= m.right+.01 && p.y >= m.top-.01 && p.y <= m.bottom+.01">
                <path v-if="row.s.Type!=='Bar' && (row.s.ShowDataMarkers ?? row.s.ShowMarkers ?? p.style?.MarkerShape)" :d="marker(p.style?.MarkerShape ?? row.s.MarkerShape ?? 'Circle',4)" :transform="`translate(${p.x},${p.y})`" :fill="p.style?.MarkerFill ?? row.s.DataMarkerBrush ?? row.s.MarkerFill ?? row.s.Stroke ?? row.color" :stroke="p.style?.MarkerFill ?? row.s.DataMarkerBrush ?? row.s.MarkerFill ?? row.s.Stroke ?? row.color" stroke-width="1.5" />
                <text v-if="row.s.ShowDataLabels" class="chart-label" :style="{fill:row.s.DataLabelBrush}" :x="p.x + (m.horizontal ? 5 : row.s.Type==='Bar' ? row.offset+row.band/2 : 0)" :y="p.y + (m.horizontal ? row.offset+row.band/2+4 : -9)" :text-anchor="m.horizontal ? 'start' : 'middle'">{{ p.style?.Label ?? chartFormat(p.value, row.ya, Locale) }}</text>
              </template>
            </template>
          </g>
        </svg>
      </div>
      <figcaption v-if="m.legend.length" class="chart-legend">
        <strong v-if="resolve(LegendTitle)">{{ resolve(LegendTitle) }}</strong>
        <span v-for="(item, i) in m.legend" :key="i" :class="{ 'chart-legend-hidden': item.IsVisible === false }"><i :style="{ background: item.color }" />{{ item.Title }}</span>
      </figcaption>
    </template>
  </figure>
</template>

<style scoped>
.winui-chart { margin: 0; width:100%; min-width:0; color:var(--TextFillColorPrimaryBrush, currentColor); font-size:12px; }
.winui-chart-plot { width:100%; min-width:0; }
.winui-chart svg { display:block; width:100%; height:100%; overflow:hidden; }
.chart-grid path { fill:none; stroke:var(--DividerStrokeColorDefaultBrush, #80808060); }
.chart-axis path { fill:none; stroke:var(--TextFillColorSecondaryBrush, currentColor); }
.chart-axis text { fill:var(--TextFillColorSecondaryBrush, currentColor); }
.chart-label { fill:var(--TextFillColorPrimaryBrush, currentColor); }
.chart-legend { display:flex; flex-wrap:wrap; gap:12px; justify-content:center; align-items:center; }
.chart-legend span { display:inline-flex; gap:5px; align-items:center; }
.chart-legend i { width:10px; height:10px; border-radius:2px; }
.chart-legend-hidden { opacity:.55; }
</style>






