import { computed, markRaw, shallowRef, toRaw } from 'vue'
import type { TableItem } from './tableViewColumns'

type Selector<T> = (item: T) => unknown
type Relation<T> = { key: Selector<T>, parent: Selector<T> }

// Microsoft.UI.Xaml.Controls.Tabular, Microsoft.WindowsAppSDK.WinUI 2.6.6-experimental.
// Keep the original item identities for selection and edits across filtering.
export class TableViewSource<T extends TableItem = TableItem> {
  private readonly relation = shallowRef<Relation<T>>()
  private readonly predicate = shallowRef<(item:T) => boolean>()

  private readonly grouping = shallowRef<Selector<T>>()
  private readonly live = shallowRef(false)

  get IsLiveShaping() { return this.live.value }
  set IsLiveShaping(value:boolean) { this.live.value = value }
  GroupBy(selector:Selector<T>) { this.grouping.value = selector }
  ClearGroupBy() { this.grouping.value = undefined }

  private constructor(private readonly items: readonly T[]) {}

  static From<T extends TableItem>(items: readonly T[]) {
    return markRaw(new TableViewSource(items))
  }

  ParentBy(key: Selector<T>, parent: Selector<T>) {
    this.relation.value = { key, parent }
  }

  ClearParentBy() { this.relation.value = undefined }
  Filter(predicate: (item:T) => boolean) { this.predicate.value = predicate }
  ClearFilter() { this.predicate.value = undefined }

  readonly view = computed(() => {
    // Paused shaping still displays the reactive items. Only the selectors read
    // untracked values, so a tick cannot move rows until shaping resumes.
    const live = this.live.value
    const value = (item:T) => live ? item : toRaw(item)
    const filter = this.predicate.value
    const match = filter ? (item:T) => filter(value(item)) : undefined
    const group = this.grouping.value
    const groups = group ? new Map<TableItem, unknown>() : undefined
    if (group && groups) {
      for (const item of this.items) groups.set(item, group(value(item)))
    }
    const relation = this.relation.value
    const children = new Map<TableItem, TableItem[]>()
    const roots: TableItem[] = []
    if (!relation) return { roots: match ? this.items.filter(match) : this.items, children, groups, live, hierarchical:false, filtering:!!match }

    const byKey = new Map(this.items.map(item => [relation.key(value(item)), item]))
    const included = new Set<T>()
    if (match) {
      for (const item of this.items) {
        if (!match(item)) continue
        let current: T | undefined = item
        while (current && !included.has(current)) {
          included.add(current)
          current = byKey.get(relation.parent(value(current)))
        }
      }
    }
    for (const item of this.items) {
      if (match && !included.has(item)) continue
      const parent = byKey.get(relation.parent(value(item)))
      if (!parent) roots.push(item)
      else {
        const siblings = children.get(parent) ?? []
        siblings.push(item)
        children.set(parent, siblings)
      }
    }
    return { roots, children, groups, live, hierarchical:true, filtering:!!match }
  })
}
