import { defineComponent, Fragment, shallowReactive, type VNode, type ComponentInternalInstance } from 'vue'
import { getVNodeChildren } from './CollectionProperties'
import { originalXamlProps, resolveXamlValue, xamlTemplateComponent } from './xamlRuntime'
import type { TableColumn, TableViewColumn, TableItem } from './tableViewColumns'
const marker = (name: string, kind: string) => defineComponent({name, __tableViewProperty: kind, setup: () => () => null})
export const TableViewColumns = marker('TableView.Columns', 'columns')
export const TableViewTemplateCellTemplate = marker('TableViewTemplateColumn.CellTemplate', 'cellTemplate')
export const TableViewTextColumnElement = marker('TableViewTextColumn', 'text')
export const TableViewTemplateColumnElement = Object.assign(marker('TableViewTemplateColumn', 'template'), { CellTemplate: TableViewTemplateCellTemplate })
export const TableViewEmptyTemplate = marker('TableView.EmptyTemplate', 'emptyTemplate')
export const TableViewGroupHeaderTemplate = marker('TableView.GroupHeaderTemplate', 'groupHeaderTemplate')
export function tableTemplate(nodes: VNode[], name: 'emptyTemplate'|'groupHeaderTemplate') {
  const node = nodes.flatMap(n => n.type === Fragment ? getVNodeChildren(n) : [n]).find(n => kindOf(n) === name)
  return node && getVNodeChildren(node)[0]
}
const kindOf = (node: VNode) => (node.type as { __tableViewProperty?: string }).__tableViewProperty
const flattenColumns = (nodes: VNode[]): VNode[] => nodes.flatMap(node => node.type === Fragment || kindOf(node) === 'columns' ? flattenColumns(getVNodeChildren(node)) : [node])
const bindingPath = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined
  const path = value.match(/^\{Binding\s+(?:Path\s*=\s*)?([\w$.]+)(?:\s*,[^}]*)?\s*\}$/)?.[1] ?? value
  return /^[\w$]+(?:\.[\w$]+)*$/.test(path) ? path : undefined
}
export const getTableCell = (item: TableItem, path: string): unknown => path.split('.').reduce<unknown>((value, part) => (value as TableItem | undefined)?.[part], item)
export const setTableCell = (item: TableItem, path: string, value: unknown): void => {
  const parts = path.split('.'), key = parts.pop()!
  const owner = parts.length ? getTableCell(item, parts.join('.')) : item
  if (owner && typeof owner === 'object') (owner as TableItem)[key] = value
}
export const tableColumnName = Symbol('WinUIonWeb.TableColumnName')
export function readTableColumns(nodes: VNode[], instance: ComponentInternalInstance | null): TableColumn[] {
  const result: TableColumn[] = []
  for (const node of flattenColumns(nodes)) {
    const kind = kindOf(node)
    if (kind !== 'text' && kind !== 'template') continue
    const values = originalXamlProps(node)
    const read = (name: string) => resolveXamlValue(values[name], instance)
    const column: TableViewColumn = { Header: String(read('Header') ?? '') }
    const name = values['x:Name'] ?? values['x:name'] ?? values['data-xaml-ref']
    if (typeof name === 'string' && name) Object.assign(column,{[tableColumnName]:name})
    const comparer = read('CustomSortComparer')
    if (comparer && typeof (comparer as {Compare?:unknown}).Compare === 'function') column.CustomSortComparer = comparer as TableViewColumn['CustomSortComparer']
    for (const name of ['HeaderToolTip','SortMemberPath','SortCycle','FrozenEdge'] as const) {
      const value = read(name); if (value !== undefined && value !== null) Object.assign(column, {[name]: String(value)})
    }
    for (const name of ['Width','MinWidth','MaxWidth'] as const) {
      const value = read(name); if (name === 'Width' && value === '*') column.Width = '*'
      else if (value !== undefined && Number.isFinite(Number(value))) Object.assign(column, {[name]: Number(value)})
    }
    for (const name of ['CanSort','CanResize','IsReadOnly'] as const) {
      const value = read(name); if (value !== undefined) Object.assign(column, {[name]: value === true || String(value).toLowerCase() === 'true'})
    }
    const tooltip = bindingPath(values.CellToolTipBinding)
    if (tooltip) column.CellToolTipBinding = tooltip
    if (kind === 'text') {
      const Binding = bindingPath(values.Binding)
      if (Binding) result.push(shallowReactive({...column, Binding}))
    } else {
      const template = getVNodeChildren(node).find(child => kindOf(child) === 'cellTemplate')
      if (template) result.push(shallowReactive({...column, CellTemplate: item => xamlTemplateComponent(getVNodeChildren(template), item, instance)}))
    }
  }
  return result
}
