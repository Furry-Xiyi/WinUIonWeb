<script lang="ts">
import { TableViewColumns, TableViewEmptyTemplate, TableViewGroupHeaderTemplate } from './TableViewProperties'
export default { name: 'TableView', Columns: TableViewColumns, EmptyTemplate: TableViewEmptyTemplate, GroupHeaderTemplate: TableViewGroupHeaderTemplate }
</script>
<script setup lang="ts">
import { useInteractionSound } from './useInteractionSound'
const soundFocus = useInteractionSound().focus
import { h, nextTick, toRaw, computed, ref, shallowRef, watch, getCurrentInstance, useSlots, onBeforeUnmount, type FunctionalComponent } from 'vue'
import { TableViewSource } from './TableViewSource'
import TextBox from './TextBox.vue'
import ContentPresenter from './ContentPresenter.vue'
import TextBlock from './TextBlock.vue'
import FontIcon from './FontIcon.vue'
import ScrollViewer from './ScrollViewer.vue'
import { pixelRoundingEnabled, vPixelSnap } from './pixelRounding'
import { dispatchXamlControlEvent, updateXamlBinding, resolveXamlValue, xamlEventSender, xamlNameScopeKey } from './xamlRuntime'
import type { TableItem, TableColumn, TableSortDirection } from './tableViewColumns'
import { tableTemplate, readTableColumns, getTableCell, setTableCell, tableColumnName } from './TableViewProperties'
import { boolValue } from './layout'

// Microsoft.WindowsAppSDK.WinUI 2.6.6-experimental, Microsoft.UI.Xaml.Controls.Tabular
// https://learn.microsoft.com/windows/apps/develop/ui/controls/table-view
const props = withDefaults(defineProps<{
  ItemsSource?: readonly TableItem[] | Pick<TableViewSource, "view"> | string
  HeadersVisibility?: string
  EmptyTemplate?: unknown
  GroupHeaderTemplate?: unknown
  Columns?: readonly TableColumn[] | string
  UseLayoutRounding?: boolean | string
  Height?: number | string
  MaxWidth?: number | string
  RowBackground?: string
  IsReadOnly?: boolean | string
  CanUserResizeColumns?: boolean | string
  CanUserSortColumns?: boolean | string
  SelectionMode?: 'Single' | 'None' | string
  Density?: 'Compact' | 'Standard' | 'Comfortable' | string
  GridLinesVisibility?: 'All' | 'Horizontal' | 'Vertical' | 'None' | string
  AlternatingRowBackground?: string
}>(), { Height: 280, UseLayoutRounding: true, IsReadOnly: true, CanUserResizeColumns: true, CanUserSortColumns: true,
  HeadersVisibility: 'Column', SelectionMode: 'Single', Density: 'Standard', GridLinesVisibility: 'All' })
const emit = defineEmits(['SelectionChanged','Sorting','Sorted','BeginningEdit','CellEditEnding'])
const instance = getCurrentInstance()
const slots = useSlots()
const resolve = (value: unknown) => resolveXamlValue(value, instance)
// Keep the scope and the XAML identity of each writable property. A new
// value supplied by the owner takes precedence over a previous local write.
function property(key: keyof typeof props) {
  const unset = Symbol()
  const local = shallowRef<unknown>(unset)
  const bound = computed(() => resolve(props[key]))
  watch(bound, () => { local.value = unset })
  return computed({
    get: () => {
      if (local.value !== unset) return local.value
      if (key === 'EmptyTemplate' || key === 'GroupHeaderTemplate') {
        const inline = tableTemplate(slots.default?.() ?? [], key === 'EmptyTemplate' ? 'emptyTemplate' : 'groupHeaderTemplate')
        if (inline) return inline
      }
      return bound.value
    },
    set: value => { local.value = value; updateXamlBinding(props[key],value,instance) }
  })
}
const ItemsSource = property('ItemsSource')
const IsReadOnly = property('IsReadOnly')
const CanUserResizeColumns = property('CanUserResizeColumns')
const CanUserSortColumns = property('CanUserSortColumns')
const SelectionMode = property('SelectionMode')
const Density = property('Density')
const GridLinesVisibility = property('GridLinesVisibility')
const RowBackground = property('RowBackground')
const AlternatingRowBackground = property('AlternatingRowBackground')
const HeadersVisibility = property('HeadersVisibility')
const EmptyTemplate = property('EmptyTemplate')
const GroupHeaderTemplate = property('GroupHeaderTemplate')
const showHeaders = computed(() => HeadersVisibility.value !== 'None')
const itemsSource = computed(() => {
  const value = ItemsSource.value
  return Array.isArray(value) || (value && typeof value === 'object' && 'view' in value) ? value as readonly TableItem[] | Pick<TableViewSource, 'view'> : []
})
let previousParsed:TableColumn[]=[]
const columns = computed(() => {
  const value = resolve(props.Columns)
  if(Array.isArray(value))return value as readonly TableColumn[]
  const parsed=readTableColumns(slots.default?.() ?? [], instance)
  // Name publication changes the reactive namescope used by markup resolution.
  // Reuse unchanged structural columns so publishing them cannot invalidate
  // its own computation, and the name continues to identify the same column.
  const next=parsed.map((column,i)=>{
    const prior=previousParsed[i]
    if(!prior)return column
    const keys=Reflect.ownKeys(column)
    if(keys.length===Reflect.ownKeys(prior).length && keys.every(key=>key!=='CellTemplate'&&Object.is(Reflect.get(prior,key),Reflect.get(column,key))))return prior
    return column
  })
  if(next.length===previousParsed.length&&next.every((column,i)=>column===previousParsed[i]))return previousParsed
  previousParsed=next
  return next
})
const table = computed(() => ({
  Height: Number(resolve(props.Height)) || 280, MaxWidth: resolve(props.MaxWidth) as number | string | undefined,
  RowBackground: RowBackground.value as string | undefined, AlternatingRowBackground: AlternatingRowBackground.value as string | undefined,
  IsReadOnly: boolValue(IsReadOnly.value), CanUserResizeColumns: boolValue(CanUserResizeColumns.value), CanUserSortColumns: boolValue(CanUserSortColumns.value),
  SelectionMode: String(SelectionMode.value), Density: String(Density.value) as 'Compact' | 'Standard' | 'Comfortable', GridLinesVisibility: String(GridLinesVisibility.value)
}))
const useLayoutRounding = computed(() => pixelRoundingEnabled(resolveXamlValue(props.UseLayoutRounding, instance)))
const rowPixelSnap = computed(() => useLayoutRounding.value && table.value.GridLinesVisibility !== 'None' && 'cell')
const headerPixelSnap = computed(() => useLayoutRounding.value &&
  ['All', 'Vertical'].includes(table.value.GridLinesVisibility) && 'cell')
const viewer = ref<InstanceType<typeof ScrollViewer>>()
const offset = ref(0)
const tableRoot = ref<HTMLElement>()
function updateOffsets() {
  const viewport = viewer.value?.scrollViewerRef
  offset.value = viewport?.scrollTop ?? 0
  // Horizontal motion only moves the sticky selection indicator, not every cell.
  tableRoot.value?.style.setProperty('--indicator-left', (viewport?.scrollLeft ?? 0)+2+'px')
}
const selected = shallowRef<TableItem>()
const sortIndex = ref(-1)
const direction = ref(0)
const directionName = (value:number):TableSortDirection => value===1?'Ascending':value===-1?'Descending':'None'
const columnProxies = new WeakMap<TableColumn,TableColumn>()
const columnTargets = new WeakMap<TableColumn,TableColumn>()
function columnIndex(column: TableColumn) {
  const target=columnTargets.get(column)??column
  return columns.value.findIndex(candidate=>toRaw(candidate)===toRaw(target))
}
type PublicColumnHolder={column:TableColumn;proxy:TableColumn}
const namedPublicColumns=new Map<string,PublicColumnHolder>()
function columnName(column:TableColumn){return (column as TableColumn & {[tableColumnName]?:string})[tableColumnName]}
function publicColumn(column:TableColumn):TableColumn {
  const existing=columnProxies.get(column)
  if(existing)return existing
  const name=columnName(column)
  const named=name?namedPublicColumns.get(name):undefined
  if(named){
    named.column=column;columnTargets.set(named.proxy,column);columnProxies.set(column,named.proxy)
    return named.proxy
  }
  const holder={column} as PublicColumnHolder
  const proxy=new Proxy({} as TableColumn,{
    get(_target,property) {
      if(property==='SortDirection')return indicatorIndex.value===columnIndex(holder.column)?directionName(indicatorDirection.value):'None'
      return Reflect.get(holder.column,property)
    },
    set(_target,property,value){
      if(property==='SortDirection')return false
      return Reflect.set(holder.column,property,value)
    },
    has(_target,property){return property==='SortDirection'||Reflect.has(holder.column,property)},
    ownKeys(){return [...new Set([...Reflect.ownKeys(holder.column),'SortDirection'])]},
    getOwnPropertyDescriptor(_target,property){
      if(property==='SortDirection')return {enumerable:true,configurable:true,get:()=>proxy.SortDirection}
      const descriptor=Reflect.getOwnPropertyDescriptor(holder.column,property)
      return descriptor?{...descriptor,configurable:true}:undefined
    }
  })
  holder.proxy=proxy
  if(name)namedPublicColumns.set(name,holder)
  columnProxies.set(column,proxy);columnTargets.set(proxy,column)
  return proxy
}
const names=instance?.provides?.[xamlNameScopeKey] as Record<string,unknown>|undefined
const published=new Map<string,TableColumn>()
function publishColumns() {
  if(!names)return
  const next=new Map<string,TableColumn>()
  for(const column of columns.value){
    const name=columnName(column)
    if(name){
      const value=publicColumn(column)
      next.set(name,value)
      if(names[name]!==value)names[name]=value
    }
  }
  for(const [name,value] of published)if(!next.has(name)){if(names[name]===value)delete names[name];namedPublicColumns.delete(name)}
  published.clear()
  next.forEach((value,name)=>published.set(name,value))
}
watch(columns,publishColumns,{immediate:true,flush:'post'})
onBeforeUnmount(()=>{for(const [name,value] of published)if(names?.[name]===value)delete names[name]})
const tableEvent=(name:string,args:unknown)=>dispatchXamlControlEvent(instance,name,xamlEventSender(instance),args)
const canSortColumn=(column:TableColumn)=>column.CanSort!==false && !!(column.CustomSortComparer?.Compare || column.SortMemberPath || 'Binding' in column)

const widths = ref<Record<number,number>>({})
// Microsoft.UI.Xaml.Controls.Tabular.pri (2.6.6-experimental): TableViewRowMinHeight,
// TableViewRowExpanderSize (24), TableViewRowIndentSize (16), 12 px chevron.
const minimum = computed(() => ({Compact:30,Standard:40,Comfortable:48})[table.value.Density])
const headerHeight = computed(() => showHeaders.value ? minimum.value : 0)
const templateHeight = ref(0)
const rowHeight = computed(() => Math.max(minimum.value, templateHeight.value))
// A template can request more space than the density minimum. Measure the
// realized content only, keeping header and data row sizes independent.
const vMeasure = {
  mounted(el:HTMLElement) {
    const observer = new ResizeObserver(entries => {
      const height = entries[0]?.borderBoxSize[0]?.blockSize ?? el.offsetHeight
      if (height > templateHeight.value) templateHeight.value = Math.ceil(height)
    })
    observers.set(el, observer)
    observer.observe(el)
  },
  unmounted(el:HTMLElement) { observers.get(el)?.disconnect() }
}
const observers = new WeakMap<HTMLElement,ResizeObserver>()
const source = computed(() => itemsSource.value instanceof TableViewSource ? itemsSource.value.view.value : undefined)
const sourcePrimary=computed(()=>source.value?.sorts[0])
const sourceColumnIndex=computed(()=>typeof sourcePrimary.value?.selector==='string'?columns.value.findIndex(column=>(column.SortMemberPath??('Binding' in column?column.Binding:undefined))===sourcePrimary.value?.selector):-1)
const indicatorIndex=computed(()=>sourcePrimary.value?sourceColumnIndex.value:sortIndex.value)
const indicatorDirection=computed(()=>sourcePrimary.value?(sourceColumnIndex.value<0?0:sourcePrimary.value.direction==='Ascending'?1:-1):direction.value)
let headerOwnsSort=false
watch([()=>itemsSource.value,()=>source.value?.sorts],([current,next],[prior,previous])=>{
  if(current!==prior||headerOwnsSort||next===previous||(!next?.length&&!previous?.length))return
  sortIndex.value=-1;direction.value=0
  const index=sourceColumnIndex.value
  tableEvent('Sorted',{Column:index>=0?publicColumn(columns.value[index]!):null,Direction:index>=0?sourcePrimary.value!.direction:'None'})
},{flush:'sync'})
const expanded = shallowRef(new Set<TableItem>())
const collapsedGroups = shallowRef(new Set<unknown>())
function ExpandAllGroups() { collapsedGroups.value = new Set() }
function CollapseAllGroups() { collapsedGroups.value = new Set(source.value?.groups?.values()) }
function toggleGroup(key:unknown) {
  const next = new Set(collapsedGroups.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  collapsedGroups.value = next
}
watch(() => itemsSource.value, () => {
  CollapseAllRows()
  ExpandAllGroups()
  templateHeight.value = 0
  sortIndex.value=-1
  direction.value=0
  select()
})
function ExpandAllRows() {
  expanded.value = new Set(source.value?.children.keys())
}
function CollapseAllRows() {
  expanded.value = new Set()
}
function isOpen(item:TableItem) {
  return !!source.value?.filtering || expanded.value.has(item)
}
function expand(item:TableItem, open:boolean, recursive=false) {
  const view = source.value
  if (!view || view.filtering || !view.children.has(item)) return
  const next = new Set(expanded.value)
  function visit(row:TableItem) {
    if (open) next.add(row)
    else next.delete(row)
    if (recursive) view?.children.get(row)?.forEach(visit)
  }
  visit(item)
  expanded.value = next
}
function onRowKey(event:KeyboardEvent,item:TableItem) {
  if (editing.value || event.defaultPrevented || event.altKey || event.metaKey) return
  if (event.key===' ' && table.value.SelectionMode!=='None' && !hierarchy.value.groups.has(item)) {
    event.preventDefault()
    select(item)
    return
  }
  if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'].includes(event.key)) {
    const target = event.target as HTMLElement
    const current = target.closest<HTMLElement>('[aria-rowindex]')
    const grid = current?.closest<HTMLElement>('.tv')
    const viewport = viewer.value?.scrollViewerRef
    const column = Array.from(current?.children ?? []).indexOf(target)
    if (!current || !grid || !viewport || column < 0 || !target.matches('[role=gridcell]')) return
    event.preventDefault()
    event.stopPropagation()
    const index = Number(current.getAttribute('aria-rowindex')) - (showHeaders.value?2:1)
    const direction = ['ArrowDown', 'PageDown', 'End'].includes(event.key) ? 1 : -1
    let next = index + direction
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = rows.value.length - 1
    if (event.key.startsWith('Page')) {
      const page = Math.max(1, viewport.clientHeight - headerHeight.value)
      const goal = offsets.value[index]! + direction * page
      while (next > 0 && next < rows.value.length - 1 && (offsets.value[next]! - goal) * direction < 0) next += direction
    }
    next = Math.max(0, Math.min(rows.value.length - 1, next))
    if (offsets.value[next]! < viewport.scrollTop) viewport.scrollTop = offsets.value[next]!
    else if (offsets.value[next + 1]! > viewport.scrollTop + viewport.clientHeight - headerHeight.value) {
      viewport.scrollTop = offsets.value[next + 1]! - viewport.clientHeight + headerHeight.value
    }
    updateOffsets()
    const nextItem = rows.value[next]
    if (nextItem && !hierarchy.value.groups.has(nextItem) && !event.ctrlKey && !event.metaKey && table.value.SelectionMode !== 'None') {
      select(nextItem)
    }
    void nextTick(() => {
      const row = grid.querySelector(`:scope [aria-rowindex="${next + (showHeaders.value?2:1)}"]`)
      const cell = row?.querySelectorAll<HTMLElement>(':scope > [role=gridcell]')[column]
        ?? row?.querySelector<HTMLElement>(':scope > [role=gridcell]')
      cell?.focus({preventScroll:true})
    })
    return
  }
  if (!source.value?.hierarchical || !['ArrowLeft','ArrowRight','*'].includes(event.key)) return
  event.preventDefault()
  event.stopPropagation()
  expand(item,event.key!=='ArrowLeft',event.key==='*')
}
const hierarchy = computed(() => {
  const view = source.value
  const levels = new Map<TableItem,number>()
  const groups = new Map<TableItem,{key:unknown,count:number}>()
  const roots = 'view' in itemsSource.value ? itemsSource.value.view.value.roots : itemsSource.value
  const column = columns.value[sortIndex.value]
  const key = column && (column.SortMemberPath ?? ('Binding' in column ? column.Binding : undefined))
  const collator = new Intl.Collator(undefined,{numeric:true})
  function sorted(items: readonly TableItem[]) {
    if ((!key && !column?.CustomSortComparer) || !direction.value) return items
    const read = (item:TableItem) => key?getTableCell(view?.live===false ? toRaw(item) : item,key):undefined
    return [...items].sort((a,b) => {
      if(column?.CustomSortComparer){
        try{const result=Number(column.CustomSortComparer.Compare(a,b));return Number.isFinite(result)?direction.value*result:0}catch{return 0}
      }
      const x=read(a), y=read(b)
      return direction.value * (typeof x==='number' && typeof y==='number'
        ? x-y : collator.compare(String(x ?? ''),String(y ?? '')))
    })
  }
  const items:TableItem[] = []
  function visit(item:TableItem, level:number) {
    if (levels.has(item)) return
    levels.set(item,level)
    items.push(item)
    const children = view?.children.get(item)
    if (children && isOpen(item)) sorted(children).forEach(child => visit(child,level+1))
  }
  if (view?.groups) {
    const buckets = new Map<unknown,TableItem[]>()
    for (const item of roots) {
      const group = view.groups.get(item)
      const bucket = buckets.get(group) ?? []
      bucket.push(item)
      buckets.set(group,bucket)
    }
    for (const [key,bucket] of buckets) {
      const header = {}
      groups.set(header,{key,count:bucket.length})
      items.push(header)
      if (!collapsedGroups.value.has(key)) sorted(bucket).forEach(item=>visit(item,0))
    }
  } else if (view?.hierarchical) sorted(roots).forEach(item=>visit(item,0))
  else return { items:sorted(roots), groups, levels }
  return { items, groups, levels }
})
const rows = computed(() => hierarchy.value.items)
// Group headers use 20px line height + 6px padding on each side. A prefix
// sum keeps window lookup logarithmic even when several groups collapse.
const offsets = computed(() => {
  const result = [0]
  for (const item of rows.value) result.push(result[result.length-1]! + (hierarchy.value.groups.has(item) ? 32 : rowHeight.value))
  return result
})
const first = computed(() => {
  let lo=0, hi=rows.value.length
  while (lo<hi) {
    const mid=(lo+hi)>>>1
    if (offsets.value[mid+1]! <= offset.value) lo=mid+1
    else hi=mid
  }
  // Shift the buffered window in blocks instead of rebuilding on every row.
  return Math.max(0,Math.floor(lo/8)*8-4)
})
// Preserve template instances and focus when sorting or regrouping moves a
// realized item. Rows outside the window are still unmounted.
const identities = new WeakMap<TableItem,number>()
let lastIdentity = 0
function identity(item:TableItem) {
  if (!identities.has(item)) identities.set(item,++lastIdentity)
  return identities.get(item)!
}
const visible = computed(() => {
  const limit = Math.ceil(table.value.Height / Math.min(rowHeight.value,32)) + 16
  return rows.value.slice(first.value, first.value+limit).map((item,n)=>({
    item, index:first.value+n, group:hierarchy.value.groups.get(item)
  }))
})
const sizes = computed(() => columns.value.map((column,i)=>widths.value[i] ?? (column.Width === '*' ? column.MinWidth ?? 20 : column.Width ?? 120)))
const tracks = computed(() => sizes.value.map((width,i) =>
  columns.value[i]?.Width === '*' && widths.value[i] === undefined ? 'minmax('+width+'px,1fr)' : width+'px'
).join(' '))
function sort(column:TableColumn) {
  if (table.value.CanUserSortColumns) ToggleSortDirection(column)
}
function ToggleSortDirection(column:TableColumn):boolean {
  const i=columnIndex(column)
  if(i<0 || !canSortColumn(columns.value[i]!))return false
  const cycle=columns.value[i]!.SortCycle??'AscendingDescending'
  const start=cycle.startsWith('Descending')?-1:1
  const next=i!==indicatorIndex.value||!indicatorDirection.value?start:indicatorDirection.value===start?-start:cycle.endsWith('None')?0:start
  return SortByColumn(column,directionName(next))
}
function applySort(column:TableColumn|null,order:TableSortDirection):boolean {
  const i=column?columnIndex(column):-1
  if(column && (i<0 || !canSortColumn(columns.value[i]!)))return false
  if(!['Ascending','Descending','None'].includes(order))return false
  const next=order==='Ascending'?1:order==='Descending'?-1:0
  if(!sourcePrimary.value&&((next===0 && direction.value===0)||(i===sortIndex.value&&next===direction.value)))return false
  const args={Column:column?publicColumn(columns.value[i]!):null,Direction:order,Cancel:false}
  tableEvent('Sorting',args)
  if(args.Cancel)return false
  headerOwnsSort=true
  try{if(itemsSource.value instanceof TableViewSource)itemsSource.value.ClearSort()}finally{headerOwnsSort=false}
  sortIndex.value=next===0?-1:i
  direction.value=next
  tableEvent('Sorted',{Column:args.Column,Direction:order})
  return true
}
function SortByColumn(column:TableColumn,order:TableSortDirection):boolean {return applySort(column,order)}
function ClearSort():boolean {return applySort(null,'None')}
function resize(event:PointerEvent,column:TableColumn,i:number) {
  const handle=event.currentTarget as HTMLElement
  const start=event.clientX
  const width=handle.parentElement?.getBoundingClientRect().width ?? 120
  handle.setPointerCapture(event.pointerId)
  handle.onpointermove = move => {
    widths.value[i]=Math.min(column.MaxWidth ?? Infinity,Math.max(column.MinWidth ?? 20,width+move.clientX-start))
  }
  handle.onlostpointercapture = () => { handle.onpointermove=null }
}
function select(item?:TableItem) {
  if (selected.value===item || (item && table.value.SelectionMode==='None')) return
  const previous=selected.value
  selected.value=item
  tableEvent('SelectionChanged',{RemovedItems:previous?[previous]:[],AddedItems:item?[item]:[]})
}
const SelectedIndex = computed(() => selected.value ? rows.value.indexOf(selected.value) : -1)
function Select(index: number) {
  const item = Number.isInteger(index) && rows.value[index]
  if (item && !hierarchy.value.groups.has(item)) select(item)
}
function IsSelected(index: number) { return index >= 0 && SelectedIndex.value === index }
function Deselect(index: number) { if (IsSelected(index)) select() }
function DeselectAll() { select() }
watch(()=>table.value.SelectionMode,mode=>{if(mode==='None') select()})
watch(()=>table.value.IsReadOnly,locked=>{if(locked) end(false)})
watch(rows,items=>{if(selected.value && !items.includes(selected.value)) select()})
const editing=shallowRef<{item:TableItem,key:string,column:TableColumn}>()
const draft=ref('')
function edit(item:TableItem,column:TableColumn) {
  if (table.value.IsReadOnly || column.IsReadOnly || !('Binding' in column)) return
  if (editing.value) return
  const args = {Item:item,Column:column,Cancel:false}
  tableEvent('BeginningEdit',args)
  if (args.Cancel) return
  editing.value={item,key:column.Binding,column}
  draft.value=String(getTableCell(item,column.Binding) ?? '')
}
const editor=ref<InstanceType<typeof TextBox>>()
function bindEditor(value:unknown) {
  if (!value || editor.value===value) return
  editor.value=value as InstanceType<typeof TextBox>
  nextTick(()=>editor.value?.Focus())
}
function end(commit:boolean):boolean {
  const cell=editing.value
  if (!cell) return false
  const args={Item:cell.item,Column:cell.column,Cancel:false,EditAction:commit?'Commit':'Cancel'}
  tableEvent('CellEditEnding',args)
  if (args.Cancel || editing.value !== cell) return false
  if(commit) {
    setTableCell(cell.item,cell.key,draft.value)
    // A validating setter may reject the proposed edit and retain its value.
    if (String(getTableCell(cell.item,cell.key) ?? '')!==draft.value) {
      nextTick(()=>editor.value?.Focus())
      return false
    }
  }
  editing.value=undefined
  editor.value=undefined
  return true
}
function CommitEdit() { return end(true) }
function CancelEdit() { return end(false) }
// A removed row cannot accept a deferred editor commit.
watch(rows, items => {
  if (editing.value && !items.includes(editing.value.item)) {
    editing.value = undefined
    editor.value = undefined
  }
})
const Cell:FunctionalComponent<{item:TableItem,column:TableColumn}> = ({item,column}) =>
  'Binding' in column ? h(TextBlock, { Text: String(getTableCell(item,column.Binding) ?? ''), TextTrimming: 'CharacterEllipsis' }) : column.CellTemplate(item)
function frozen(column:TableColumn,i:number) {
  if(column.FrozenEdge==='Leading') return {
    position:'sticky' as const,left:sizes.value.slice(0,i).reduce((a,b)=>a+b,0)+'px',zIndex:1,
    backgroundColor:'var(--surface)'
  }
}
defineExpose({
  HeadersVisibility, EmptyTemplate, GroupHeaderTemplate,
  ItemsSource, IsReadOnly, CanUserResizeColumns, CanUserSortColumns, SelectionMode, Density, GridLinesVisibility, RowBackground, AlternatingRowBackground,
  SelectedIndex, Select, IsSelected, Deselect, DeselectAll, CommitEdit, CancelEdit,
  ExpandAllRows, CollapseAllRows, ExpandAllGroups, CollapseAllGroups, SortByColumn, ToggleSortDirection, ClearSort,
  get Columns(){return columns.value.map(publicColumn)}, get IsEditing(){return !!editing.value}, get SelectedItem(){return selected.value}})
</script>
<template>
  <ScrollViewer ref="viewer" class="tv-frame"
    BorderThickness="1" BorderBrush="{ThemeResource ControlStrokeColorDefaultBrush}"
    CornerRadius="4" Background="{ThemeResource SolidBackgroundFillColorBaseBrush}"
    :Height="table.Height" :MaxWidth="table.MaxWidth" :style="{width:'100%',marginRight:'auto'}" HorizontalScrollBarVisibility="Auto" HorizontalScrollMode="Enabled"
    VerticalScrollBarVisibility="Auto" @ViewChanged="updateOffsets">
    <div ref="tableRoot" class="tv" @focus.capture="soundFocus" :role="source?.hierarchical?'treegrid':'grid'" :aria-rowcount="rows.length+(showHeaders?1:0)" :aria-colcount="columns.length"
      :class="[table.GridLinesVisibility,table.Density,{ 'pixel-aligned': useLayoutRounding }]" :style="{'--tracks':tracks,'--header-height':minimum+'px',width:sizes.reduce((a,b)=>a+b,0)+'px'}">
      <div v-if="showHeaders" class="tv-header" role="row">
        <div v-for="(column,i) in columns" :key="i" role="columnheader" v-pixel-snap="headerPixelSnap" tabindex="0" :style="frozen(column,i)"
          :title="column.HeaderToolTip" :class="{sortable:table.CanUserSortColumns && canSortColumn(column)}"
          @keydown.enter.prevent="sort(column)" @keydown.space.prevent="sort(column)"
          :aria-sort="indicatorIndex===i && indicatorDirection ? indicatorDirection===1?'ascending':'descending':'none'" @click="sort(column)">
          <TextBlock Foreground="inherit" :Text="column.Header" FontWeight="SemiBold" TextTrimming="CharacterEllipsis" />
          <FontIcon v-if="indicatorIndex===i && indicatorDirection" :Glyph="indicatorDirection===1?'\uE70E':'\uE70D'" FontSize="12" Margin="8,0,0,0" />
          <span v-if="table.CanUserResizeColumns && column.CanResize!==false" role="separator"
            @pointerdown.stop.prevent="resize($event,column,i)" @click.stop />
        </div>
      </div>
      <div v-if="!rows.length" class="empty-content" :style="{height:table.Height-headerHeight-2+'px'}">
        <slot name="EmptyTemplate"><ContentPresenter v-if="EmptyTemplate" :ContentTemplate="EmptyTemplate" :Content="null" /></slot>
      </div>
      <div :style="{height:offsets[rows.length]!+'px',position:'relative'}">
        <div :style="{position:'absolute',top:offsets[first]!+'px',width:'100%'}">
          <template v-for="{item,index,group} in visible" :key="identity(item)">
          <div v-if="group" role="row" :aria-rowindex="index+(showHeaders?2:1)" :aria-expanded="!collapsedGroups.has(group.key)">
            <div class="group-header" role="gridcell" tabindex="0" :aria-colspan="columns.length"
              @keydown="onRowKey($event,item)" @click="toggleGroup(group.key)" @keydown.enter.prevent="toggleGroup(group.key)"
              @keydown.space.prevent="toggleGroup(group.key)">
              <span class="group-chevron"><FontIcon :Glyph="collapsedGroups.has(group.key)?'\uE76C':'\uE70D'" FontSize="12" /></span>
              <ContentPresenter v-if="GroupHeaderTemplate" :Content="{Key:group.key,KeyText:String(group.key??''),Count:group.count,ItemCount:group.count,ItemCountText:' ('+group.count+')'}" :ContentTemplate="GroupHeaderTemplate" />
              <TextBlock v-else :Text="String(group.key ?? '')" FontWeight="SemiBold" />
              <TextBlock v-if="!GroupHeaderTemplate" class="group-count" :Text="'('+group.count+')'" Margin="8,0,0,0" />
            </div>
          </div>
          <div v-else role="row" class="data-row" :aria-rowindex="index+(showHeaders?2:1)"
            :aria-selected="table.SelectionMode==='None'?undefined:selected===item" :style="{height:rowHeight+'px','--band':index%2 && table.AlternatingRowBackground ? table.AlternatingRowBackground : table.RowBackground}"
            :aria-level="source?.hierarchical ? (hierarchy.levels.get(item) ?? 0)+1 : undefined"
            :aria-expanded="source?.children.has(item) ? isOpen(item) : undefined"
            @keydown="onRowKey($event,item)" @click="select(item)">
            <div v-for="(column,i) in columns" :key="i" role="gridcell" v-pixel-snap="rowPixelSnap" tabindex="0" :style="frozen(column,i)"
              :class="{templated:'CellTemplate' in column}" :title="column.CellToolTipBinding?String(getTableCell(item,column.CellToolTipBinding)):undefined"
              @keydown.f2.self.prevent="edit(item,column)" @keydown.enter.self="edit(item,column)" @dblclick="edit(item,column)">
              <div v-if="i===0 && source?.hierarchical" class="row-gutter"
                :style="{marginInlineStart:16*(hierarchy.levels.get(item) ?? 0)+'px'}">
                <div v-if="source.children.has(item)" class="row-expander" role="button" tabindex="-1"
                  :aria-label="String('Binding' in column ? getTableCell(item,column.Binding) : column.Header)"
                  :aria-expanded="isOpen(item)" :aria-disabled="source.filtering"
                  @mousedown.prevent @click.stop="expand(item,!isOpen(item))">
                  <FontIcon :Glyph="isOpen(item)?'\uE70D':'\uE76C'" FontSize="12" />
                </div>
              </div>
              <div v-if="editing?.item===item && 'Binding' in column && editing.key===column.Binding"
                class="cell-editor" @keydown.enter.stop="!$event.isComposing && end(true)"
                @keydown.esc.stop="end(false)" @focusout="end(true)">
                <TextBox v-model:Text="draft" :ref="bindEditor" />
              </div>
              <div v-else-if="'CellTemplate' in column" class="template-content" v-measure>
                <Cell :item="item" :column="column" />
              </div>
              <Cell v-else :item="item" :column="column" />
            </div>
          </div>
          </template>
        </div>
      </div>
    </div>
  </ScrollViewer>
</template>
<style>
/* Microsoft.UI.Xaml.Controls.Tabular.pri 2.6.6-experimental, Default/Light
   theme dictionaries. Keep these defaults below app-level brush overrides. */
@layer winui-tabular {
  :root, .theme-light, [data-theme="light"] {
    --TabularSurfaceHeaderBackgroundBrush: #00000026;
    --TabularSurfaceGroupHeaderBackgroundBrush: #00000014;
    --TabularSurfaceGridLineBrush: #00000029;
  }
  .theme-dark, [data-theme="dark"] {
    --TabularSurfaceHeaderBackgroundBrush: #ffffff26;
    --TabularSurfaceGroupHeaderBackgroundBrush: #3a3a3a4c;
    --TabularSurfaceGridLineBrush: #ffffff29;
  }
}
</style>
<style scoped>
.tv-frame {
  container-type:inline-size;
  box-sizing:border-box;
  overflow:hidden;
}
.tv {
  --surface:var(--SolidBackgroundFillColorBaseBrush,Canvas);
  --padding:4px 8px;
  --over:var(--SubtleFillColorSecondaryBrush);
  --pressed:var(--SubtleFillColorTertiaryBrush);
  min-width:100%;
  color:var(--TabularSurfaceRowForegroundBrush,var(--TextFillColorPrimaryBrush));
  font-size:var(--winui-font-Body-size);
  user-select:none;
}
.tv.Compact { --padding:2px 8px }
.tv.Comfortable { --padding:8px }
.tv [role=row] { display:grid; grid-template-columns:var(--tracks) minmax(0,auto) }
.tv-header::after,.data-row::before {
  content:'';
  grid-column:-2;
  grid-row:1;
  background:var(--fill);
}
.tv:is(.All,.Horizontal) .data-row::before { border-bottom:1px solid var(--DividerStrokeColorDefaultBrush) }
.tv-header {
  position:sticky;
  top:0;
  z-index:3;
  height:var(--header-height);
  background:var(--surface);
  --fill:var(--TabularSurfaceHeaderBackgroundBrush);
  color:var(--TabularSurfaceHeaderForegroundBrush,var(--TextFillColorSecondaryBrush));
}
.tv [role=columnheader],.tv [role=gridcell] {
  position:relative;
  display:flex;
  align-items:center;
  box-sizing:border-box;
  min-width:0;
  min-height:0;
  padding:var(--padding);
  overflow:hidden;
  white-space:nowrap;
  background-image:linear-gradient(var(--fill),var(--fill));
}
.tv [role=columnheader] { font-weight:600 }
.tv .sortable:hover {
  --fill:var(--TabularSurfaceHeaderBackgroundPointerOverBrush,var(--over));
  color:var(--TabularSurfaceHeaderForegroundPointerOverBrush,var(--TextFillColorPrimaryBrush));
}
.tv .sortable:active {
  --fill:var(--TabularSurfaceHeaderBackgroundPressedBrush,var(--pressed));
  color:var(--TabularSurfaceHeaderForegroundPressedBrush,var(--TextFillColorPrimaryBrush));
}
.tv [role=separator] {
  position:absolute;
  inset:0 0 0 auto;
  width:8px;
  cursor:col-resize;
  touch-action:none;
}
.tv [role=separator]:is(:hover,:active) {
  border-inline-end:2px solid var(--ResizeGripperSeparatorBrush,var(--AccentFillColorDefaultBrush));
}
.data-row { --fill:var(--band,var(--TabularSurfaceRowBackgroundBrush,transparent)) }
.data-row:hover { --fill:var(--TabularSurfaceRowBackgroundPointerOverBrush,var(--over)) }
.data-row:active { --fill:var(--TabularSurfaceRowBackgroundPressedBrush,var(--pressed)) }
.data-row[aria-selected=true] {
  --fill:var(--TabularSurfaceRowBackgroundSelectedBrush,var(--over));
  position:relative;
}
.data-row[aria-selected=true]:hover { --fill:var(--TabularSurfaceRowBackgroundSelectedPointerOverBrush,var(--pressed)) }
.data-row[aria-selected=true]:active { --fill:var(--TabularSurfaceRowBackgroundSelectedPressedBrush,var(--over)) }
.data-row[aria-selected=true]::after {
  content:'';
  position:absolute;
  left:var(--indicator-left,2px);
  top:50%;
  transform:translateY(-50%);
  width:3px;
  height:16px;
  z-index:2;
  border-radius:1.5px;
  background:var(--TabularSurfaceSelectionIndicatorBrush,var(--SystemAccentColor,#0078d4));
  pointer-events:none;
}
.tv:is(.All,.Vertical) [role=columnheader] {
  border-inline-end:1px solid var(--TabularSurfaceHeaderSeparatorBrush,var(--ControlStrokeColorDefaultBrush));
}
.tv:is(.All,.Vertical) .data-row>[role=gridcell] { border-inline-end:1px solid var(--TabularSurfaceGridLineBrush) }
.tv:is(.All,.Horizontal) .data-row>[role=gridcell] { border-bottom:1px solid var(--DividerStrokeColorDefaultBrush) }
/* Keep the original border geometry for layout. Only the painted strokes
   move to pixel-aligned background layers inside the same cells. */
.tv.pixel-aligned :is([role=columnheader],.data-row>[role=gridcell]) {
  --table-line-inline: transparent;
  --table-line-block: transparent;
  background-origin: border-box;
  background-clip: border-box;
  background-repeat: no-repeat;
  background-image: linear-gradient(var(--table-line-inline),var(--table-line-inline)),
    linear-gradient(var(--table-line-block),var(--table-line-block)), linear-gradient(var(--fill),var(--fill));
  background-size: var(--win-pixel-stroke,1px) 100%, 100% var(--win-pixel-stroke,1px), 100% 100%;
  background-position: var(--win-pixel-inline-offset,right) top, left var(--win-pixel-block-offset,bottom), left top;
}
.tv.pixel-aligned :dir(rtl):is([role=columnheader],.data-row>[role=gridcell]) {
  background-position: var(--win-pixel-inline-offset,left) top, left var(--win-pixel-block-offset,bottom), left top;
}
.tv.pixel-aligned:is(.All,.Vertical) [role=columnheader] {
  --table-line-inline: var(--TabularSurfaceHeaderSeparatorBrush,var(--ControlStrokeColorDefaultBrush));
  border-inline-end-color: transparent;
}
.tv.pixel-aligned:is(.All,.Vertical) .data-row>[role=gridcell] {
  --table-line-inline: var(--TabularSurfaceGridLineBrush);
  border-inline-end-color: transparent;
}
.tv.pixel-aligned:is(.All,.Horizontal) .data-row>[role=gridcell] {
  --table-line-block: var(--DividerStrokeColorDefaultBrush);
  border-bottom-color: transparent;
}
.tv [role=gridcell].group-header {
  --fill:var(--TabularSurfaceGroupHeaderBackgroundBrush);
  grid-column:1 / -1;
  padding:6px 16px 6px 8px;
  height:32px;
  color:var(--TabularSurfaceGroupHeaderForegroundBrush,var(--TextFillColorPrimaryBrush));
}
.group-chevron,.row-gutter { flex:0 0 24px; display:grid; place-items:center }
.group-count { opacity:var(--TabularSurfaceGroupHeaderCountOpacity,.7) }
.row-expander { display:grid; place-items:center; width:24px; height:24px }
.tv [role=gridcell].templated { padding:0 }
.template-content { display:flex; align-items:center; width:100%; min-width:0 }
.empty-content { display:grid; place-items:center; position:sticky; left:0; width:min(100%,100cqw) }
.tv [role=gridcell]:has(.cell-editor) { padding:0 2px }
.cell-editor { width:100%; min-width:0; user-select:text }
.tv :is([role=gridcell],[role=columnheader]):focus-visible {
  outline:2px solid var(--FocusStrokeColorOuterBrush);
  outline-offset:-2px;
}
</style>

