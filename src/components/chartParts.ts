import { defineComponent } from 'vue'
import type { ComponentObjectPropsOptions, PropType } from 'vue'

export type ChartValue = string | number | Date | null | undefined
export type GridLines = 'None' | 'Major' | 'Minor'
export type ChartDash = 'Solid' | 'Dash' | 'Dot' | 'DashDot' | 'DashDotDot'
export type ChartMarker = 'Circle' | 'Square' | 'Diamond' | 'Triangle' | 'X' | 'Plus' | 'Asterisk' | 'ShortDash' | 'LongDash'
export interface ChartSample { ItemsSource: readonly ChartValue[] }
export interface ChartAxis {
  Type: 'Category' | 'Linear' | 'DateTime'
  Label?: string; Minimum?: number | Date | string; Maximum?: number | Date | string
  GridLines?: GridLines; IsVisible?: boolean; ShowTickLabels?: boolean; ShowTickMarks?: boolean
  TickBrush?: string; SortKey?: 'Index' | 'Value'; SortOrder?: 'Ascending' | 'Descending'
  Interval?: number; Spacing?: number | string; IntervalType?: 'Auto' | 'Day' | 'Week' | 'Month'; LabelFormat?: string
}
export interface ChartPointStyle { Label?: string; MarkerShape?: ChartMarker; MarkerFill?: string }
export interface ChartSeries {
  Type: 'Line' | 'Area' | 'Bar'
  Title?: string; XValues?: string | ChartSample | readonly ChartValue[]; YValues: string | ChartSample | readonly ChartValue[]
  XAxis?: string | ChartAxis; YAxis?: string | ChartAxis
  IsVisible?: boolean; Orientation?: 'Vertical' | 'Horizontal'; Fill?: string; Stroke?: string
  StrokeThickness?: number; DashStyle?: ChartDash; StrokeDashStyle?: ChartDash; MarkerShape?: ChartMarker; MarkerFill?: string; DataMarkerBrush?: string; DataLabelBrush?: string
  ShowMarkers?: boolean; ShowDataMarkers?: boolean; ShowDataLabels?: boolean
  PointStyles?: Readonly<Record<number, ChartPointStyle>>; DataLabelOverrides?: Readonly<Record<number, string | ChartPointStyle>>; DataMarkerOverrides?: Readonly<Record<number, ChartPointStyle>>
}

export type ChartData = Readonly<Record<string, ChartSample | readonly ChartValue[]>>
export type ChartAxes = Readonly<Record<string, ChartAxis>>
export const createCategoryAxis = (props: Omit<ChartAxis, 'Type'> = {}): ChartAxis => ({ ...props, Type: 'Category' })
export const createLinearAxis = (props: Omit<ChartAxis, 'Type'> = {}): ChartAxis => ({ ...props, Type: 'Linear' })
export const createDateTimeAxis = (props: Omit<ChartAxis, 'Type'> = {}): ChartAxis => ({ ...props, Type: 'DateTime' })

const bool = { type: Boolean, default: undefined }
const axisProps = {
  Label: String, Minimum: [Number, Date, String], Maximum: [Number, Date, String], GridLines: String,
  IsVisible: bool, ShowTickLabels: bool, ShowTickMarks: bool, TickBrush: String, SortKey: String,
  SortOrder: String, Interval: [Number, String], Spacing: [Number, String], IntervalType: String, LabelFormat: String,
}
const seriesProps = {
  Title: String, XValues: [String, Array, Object], YValues: [String, Array, Object], XAxis: [String, Object], YAxis: [String, Object],
  IsVisible: bool, Orientation: String, Fill: String, Stroke: String, StrokeThickness: [Number, String], DashStyle: String, StrokeDashStyle: String,
  MarkerShape: String, MarkerFill: String, DataMarkerBrush: String, DataLabelBrush: String, ShowMarkers: bool, ShowDataMarkers: bool, ShowDataLabels: bool,
  PointStyles: Object as PropType<ChartSeries['PointStyles']>, DataLabelOverrides: Object, DataMarkerOverrides: Object,
}
const part = (name: string, props: ComponentObjectPropsOptions) => defineComponent({
  name, props, setup: () => () => null,
})
export const CategoryAxis = part('CategoryAxis', axisProps)
export const LinearAxis = part('LinearAxis', axisProps)
export const DateTimeAxis = part('DateTimeAxis', axisProps)
export const LineSeries = part('LineSeries', seriesProps)
export const AreaSeries = part('AreaSeries', seriesProps)
export const BarSeries = part('BarSeries', seriesProps)
export const Samples = part('Samples', { ItemsSource: Array })



export const ChartDataProperty = part('Chart.Data', {})
export const ChartAxesProperty = part('Chart.Axes', {})


