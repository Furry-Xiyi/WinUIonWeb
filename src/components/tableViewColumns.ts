import type { VNodeChild } from 'vue'

export type TableItem = Record<string, unknown>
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
  SortCycle?: 'DescendingAscendingNone' | 'AscendingDescendingNone'
  FrozenEdge?: 'Leading' | 'None'
  IsReadOnly?: boolean
}
export interface TableViewTextColumn extends TableViewColumn { Binding: string }
export interface TableViewTemplateColumn extends TableViewColumn { CellTemplate: (item: TableItem) => VNodeChild }
export type TableColumn = TableViewTextColumn | TableViewTemplateColumn
