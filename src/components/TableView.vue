<script setup lang="ts">
import { useInteractionSound } from './useInteractionSound'
const soundFocus = useInteractionSound().focus
import { h, nextTick, toRaw, computed, ref, shallowRef, watch, getCurrentInstance, type FunctionalComponent } from 'vue'
import { TableViewSource } from './TableViewSource'
import TextBox from './TextBox.vue'
import TextBlock from './TextBlock.vue'
import FontIcon from './FontIcon.vue'
import ScrollViewer from './ScrollViewer.vue'
import { pixelRoundingEnabled, vPixelSnap } from './pixelRounding'
import { resolveXamlValue } from './xamlRuntime'
import type { TableItem, TableColumn } from './tableViewColumns'

// Microsoft.WindowsAppSDK.WinUI 2.6.6-experimental, Microsoft.UI.Xaml.Controls.Tabular
// https://learn.microsoft.com/windows/apps/develop/ui/controls/table-view
const props = withDefaults(defineProps<{
  ItemsSource: readonly TableItem[] | Pick<TableViewSource, "view">
  Columns: readonly TableColumn[]
  UseLayoutRounding?: boolean | string
  Height?: number
  MaxWidth?: number
  RowBackground?: string
  IsReadOnly?: boolean
  CanUserResizeColumns?: boolean
  CanUserSortColumns?: boolean
  SelectionMode?: 'Single' | 'None'
  Density?: 'Compact' | 'Standard' | 'Comfortable'
  GridLinesVisibility?: 'All' | 'Horizontal' | 'Vertical' | 'None'
  AlternatingRowBackground?: string
}>(), { Height: 280, UseLayoutRounding: true, IsReadOnly: true, CanUserResizeColumns: true, CanUserSortColumns: true,
  SelectionMode: 'Single', Density: 'Standard', GridLinesVisibility: 'All' })
const emit = defineEmits(['SelectionChanged','Sorted','BeginningEdit','CellEditEnding'])
const instance = getCurrentInstance()
const useLayoutRounding = computed(() => pixelRoundingEnabled(resolveXamlValue(props.UseLayoutRounding, instance)))
const rowPixelSnap = computed(() => useLayoutRounding.value && props.GridLinesVisibility !== 'None' && 'cell')
const headerPixelSnap = computed(() => useLayoutRounding.value &&
  ['All', 'Vertical'].includes(props.GridLinesVisibility) && 'cell')
const viewer = ref<InstanceType<typeof ScrollViewer>>()
const offset = ref(0)
const horizontalOffset = ref(0)
function updateOffsets() {
  const viewport = viewer.value?.scrollViewerRef
  offset.value = viewport?.scrollTop ?? 0
  horizontalOffset.value = viewport?.scrollLeft ?? 0
}
const selected = shallowRef<TableItem>()
const sortIndex = ref(-1)
const direction = ref(0)
const widths = ref<Record<number,number>>({})
// Microsoft.UI.Xaml.Controls.Tabular.pri (2.6.6-experimental): TableViewRowMinHeight,
// TableViewRowExpanderSize (24), TableViewRowIndentSize (16), 12 px chevron.
const minimum = computed(() => ({Compact:30,Standard:40,Comfortable:48})[props.Density])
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
const source = computed(() => props.ItemsSource instanceof TableViewSource ? props.ItemsSource.view.value : undefined)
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
watch(() => props.ItemsSource, () => {
  CollapseAllRows()
  ExpandAllGroups()
  templateHeight.value = 0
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
  if (event.key===' ' && props.SelectionMode!=='None' && !hierarchy.value.groups.has(item)) {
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
    const index = Number(current.getAttribute('aria-rowindex')) - 2
    const direction = ['ArrowDown', 'PageDown', 'End'].includes(event.key) ? 1 : -1
    let next = index + direction
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = rows.value.length - 1
    if (event.key.startsWith('Page')) {
      const page = Math.max(1, viewport.clientHeight - minimum.value)
      const goal = offsets.value[index]! + direction * page
      while (next > 0 && next < rows.value.length - 1 && (offsets.value[next]! - goal) * direction < 0) next += direction
    }
    next = Math.max(0, Math.min(rows.value.length - 1, next))
    if (offsets.value[next]! < viewport.scrollTop) viewport.scrollTop = offsets.value[next]!
    else if (offsets.value[next + 1]! > viewport.scrollTop + viewport.clientHeight - minimum.value) {
      viewport.scrollTop = offsets.value[next + 1]! - viewport.clientHeight + minimum.value
    }
    updateOffsets()
    const nextItem = rows.value[next]
    if (nextItem && !hierarchy.value.groups.has(nextItem) && !event.ctrlKey && !event.metaKey && props.SelectionMode !== 'None') {
      select(nextItem)
    }
    void nextTick(() => {
      const row = grid.querySelector(`:scope [aria-rowindex="${next + 2}"]`)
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
  const roots = 'view' in props.ItemsSource ? props.ItemsSource.view.value.roots : props.ItemsSource
  const column = props.Columns[sortIndex.value]
  const key = column && (column.SortMemberPath ?? ('Binding' in column ? column.Binding : undefined))
  const collator = new Intl.Collator(undefined,{numeric:true})
  function sorted(items: readonly TableItem[]) {
    if (!key || !direction.value) return items
    const read = (item:TableItem) => (view?.live===false ? toRaw(item) : item)[key]
    return [...items].sort((a,b) => {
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
  return Math.max(0,lo-2)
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
  const limit = Math.ceil(props.Height / Math.min(rowHeight.value,32)) + 5
  return rows.value.slice(first.value, first.value+limit).map((item,n)=>({
    item, index:first.value+n, group:hierarchy.value.groups.get(item)
  }))
})
const sizes = computed(() => props.Columns.map((column,i)=>widths.value[i] ?? (column.Width === '*' ? column.MinWidth ?? 20 : column.Width ?? 120)))
const tracks = computed(() => sizes.value.map((width,i) =>
  props.Columns[i]?.Width === '*' && widths.value[i] === undefined ? 'minmax('+width+'px,1fr)' : width+'px'
).join(' '))
function sort(column:TableColumn,i:number) {
  if (!props.CanUserSortColumns || column.CanSort===false || !('Binding' in column || column.SortMemberPath)) return
  const start = column.SortCycle==='DescendingAscendingNone' ? -1 : 1
  const next = i!==sortIndex.value || !direction.value ? start : direction.value===start ? -start : 0
  SortByColumn(column,next===1?'Ascending':next===-1?'Descending':'None')
}
function SortByColumn(column:TableColumn,order:'Ascending'|'Descending'|'None') {
  const i=props.Columns.indexOf(column)
  if (i<0) return
  sortIndex.value=i
  direction.value=order==='Ascending'?1:order==='Descending'?-1:0
  emit('Sorted',instance?.exposed,{Column:column,Direction:direction.value===1?'Ascending':direction.value===-1?'Descending':'None'})
}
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
  if (selected.value===item || (item && props.SelectionMode==='None')) return
  const previous=selected.value
  selected.value=item
  emit('SelectionChanged',instance?.exposed,{RemovedItems:previous?[previous]:[],AddedItems:item?[item]:[]})
}
watch(()=>props.SelectionMode,mode=>{if(mode==='None') select()})
watch(()=>props.IsReadOnly,locked=>{if(locked) end(false)})
watch(rows,items=>{if(selected.value && !items.includes(selected.value)) select()})
const editing=shallowRef<{item:TableItem,key:string,column:TableColumn}>()
const draft=ref('')
function edit(item:TableItem,column:TableColumn) {
  if (props.IsReadOnly || column.IsReadOnly || !('Binding' in column)) return
  if (editing.value) return
  const args = {Item:item,Column:column,Cancel:false}
  emit('BeginningEdit',instance?.exposed,args)
  if (args.Cancel) return
  editing.value={item,key:column.Binding,column}
  draft.value=String(item[column.Binding] ?? '')
}
const editor=ref<InstanceType<typeof TextBox>>()
function bindEditor(value:unknown) {
  if (!value || editor.value===value) return
  editor.value=value as InstanceType<typeof TextBox>
  nextTick(()=>editor.value?.Focus())
}
function end(commit:boolean) {
  const cell=editing.value
  if (!cell) return
  const args={Item:cell.item,Column:cell.column,Cancel:false,EditAction:commit?'Commit':'Cancel'}
  emit('CellEditEnding',instance?.exposed,args)
  if (args.Cancel) return
  if(commit) {
    cell.item[cell.key]=draft.value
    // A validating setter may reject the proposed edit and retain its value.
    if (String(cell.item[cell.key] ?? '')!==draft.value) {
      nextTick(()=>editor.value?.Focus())
      return
    }
  }
  editing.value=undefined
  editor.value=undefined
}
const Cell:FunctionalComponent<{item:TableItem,column:TableColumn}> = ({item,column}) =>
  'Binding' in column ? h(TextBlock, { Text: String(item[column.Binding] ?? ''), TextTrimming: 'CharacterEllipsis' }) : column.CellTemplate(item)
function frozen(column:TableColumn,i:number) {
  if(column.FrozenEdge==='Leading') return {
    position:'sticky' as const,left:sizes.value.slice(0,i).reduce((a,b)=>a+b,0)+'px',zIndex:1,
    backgroundColor:'var(--surface)'
  }
}
defineExpose({ExpandAllRows, CollapseAllRows, ExpandAllGroups, CollapseAllGroups, SortByColumn,
  get Columns(){return props.Columns}, get IsEditing(){return !!editing.value}, get SelectedItem(){return selected.value}})
</script>
<template>
  <ScrollViewer ref="viewer" class="tv-frame"
    BorderThickness="1" BorderBrush="{ThemeResource ControlStrokeColorDefaultBrush}"
    CornerRadius="4" Background="{ThemeResource SolidBackgroundFillColorBaseBrush}"
    :Height="Height" :MaxWidth="MaxWidth" :style="{width:'100%',marginRight:'auto'}" HorizontalScrollBarVisibility="Auto" HorizontalScrollMode="Enabled"
    VerticalScrollBarVisibility="Auto" @ViewChanged="updateOffsets">
    <div class="tv" @focus.capture="soundFocus" :role="source?.hierarchical?'treegrid':'grid'" :aria-rowcount="rows.length+1" :aria-colcount="Columns.length"
      :class="[GridLinesVisibility,Density,{ 'pixel-aligned': useLayoutRounding }]" :style="{'--tracks':tracks,'--indicator-left':horizontalOffset+2+'px','--header-height':minimum+'px',width:sizes.reduce((a,b)=>a+b,0)+'px'}">
      <div class="tv-header" role="row">
        <div v-for="(column,i) in Columns" :key="i" role="columnheader" v-pixel-snap="headerPixelSnap" tabindex="0" :style="frozen(column,i)"
          :title="column.HeaderToolTip" :class="{sortable:CanUserSortColumns && column.CanSort!==false}"
          @keydown.enter.prevent="sort(column,i)" @keydown.space.prevent="sort(column,i)"
          :aria-sort="sortIndex===i && direction ? direction===1?'ascending':'descending':'none'" @click="sort(column,i)">
          <TextBlock Foreground="inherit" :Text="column.Header" FontWeight="SemiBold" TextTrimming="CharacterEllipsis" />
          <FontIcon v-if="sortIndex===i && direction" :Glyph="direction===1?'\uE70E':'\uE70D'" FontSize="12" Margin="8,0,0,0" />
          <span v-if="CanUserResizeColumns && column.CanResize!==false" role="separator"
            @pointerdown.stop.prevent="resize($event,column,i)" @click.stop />
        </div>
      </div>
      <div v-if="!rows.length" class="empty-content" :style="{height:Height-minimum-2+'px'}">
        <slot name="EmptyTemplate" />
      </div>
      <div :style="{height:offsets[rows.length]!+'px',position:'relative'}">
        <div :style="{position:'absolute',top:offsets[first]!+'px',width:'100%'}">
          <template v-for="{item,index,group} in visible" :key="identity(item)">
          <div v-if="group" role="row" :aria-rowindex="index+2" :aria-expanded="!collapsedGroups.has(group.key)">
            <div class="group-header" role="gridcell" tabindex="0" :aria-colspan="Columns.length"
              @keydown="onRowKey($event,item)" @click="toggleGroup(group.key)" @keydown.enter.prevent="toggleGroup(group.key)"
              @keydown.space.prevent="toggleGroup(group.key)">
              <span class="group-chevron"><FontIcon :Glyph="collapsedGroups.has(group.key)?'\uE76C':'\uE70D'" FontSize="12" /></span>
              <TextBlock :Text="String(group.key ?? '')" FontWeight="SemiBold" />
              <TextBlock class="group-count" :Text="'('+group.count+')'" Margin="8,0,0,0" />
            </div>
          </div>
          <div v-else role="row" class="data-row" :aria-rowindex="index+2"
            :aria-selected="SelectionMode==='None'?undefined:selected===item" :style="{height:rowHeight+'px','--band':index%2 && AlternatingRowBackground ? AlternatingRowBackground : RowBackground}"
            :aria-level="source?.hierarchical ? (hierarchy.levels.get(item) ?? 0)+1 : undefined"
            :aria-expanded="source?.children.has(item) ? isOpen(item) : undefined"
            @keydown="onRowKey($event,item)" @click="select(item)">
            <div v-for="(column,i) in Columns" :key="i" role="gridcell" v-pixel-snap="rowPixelSnap" tabindex="0" :style="frozen(column,i)"
              :class="{templated:'CellTemplate' in column}" :title="column.CellToolTipBinding?String(item[column.CellToolTipBinding]):undefined"
              @keydown.f2.self.prevent="edit(item,column)" @keydown.enter.self="edit(item,column)" @dblclick="edit(item,column)">
              <div v-if="i===0 && source?.hierarchical" class="row-gutter"
                :style="{marginInlineStart:16*(hierarchy.levels.get(item) ?? 0)+'px'}">
                <div v-if="source.children.has(item)" class="row-expander" role="button" tabindex="-1"
                  :aria-label="String('Binding' in column ? item[column.Binding] : column.Header)"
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
  left:var(--indicator-left);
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
