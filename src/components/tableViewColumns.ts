import type { VNodeChild } from 'vue'

export type TableItem = Record<string, unknown>
export type TableSortDirection = 'Ascending' | 'Descending' | 'None'
export interface TableViewColumn {
  Header: string
  HeaderToolTip?: string
  CellToolTipBinding?: string
  Width?: number | '*'
  MinWidth?: number
  MaxWidth?: number
  CanSort?: boolean
  CanResize?: boolean
  SortMemberPath?: string
  SortCycle?: 'AscendingDescending' | 'AscendingDescendingNone' | 'DescendingAscending' | 'DescendingAscendingNone'
  readonly SortDirection?: TableSortDirection
  CustomSortComparer?: { Compare: (left: TableItem, right: TableItem) => number }
  FrozenEdge?: 'Leading' | 'None'
  IsReadOnly?: boolean
}
export interface TableViewTextColumn extends TableViewColumn { Binding: string }
export interface TableViewTemplateColumn extends TableViewColumn { CellTemplate: (item: TableItem) => VNodeChild }
export type TableColumn = TableViewTextColumn | TableViewTemplateColumn
