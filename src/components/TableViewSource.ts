import { computed, markRaw, shallowRef, toRaw, triggerRef } from 'vue'
import type { TableItem, TableSortDirection } from './tableViewColumns'

type Selector<T> = (item: T) => unknown
type Relation<T> = { key: Selector<T>, parent: Selector<T> }
type SortKey<T> = { selector: string | Selector<T>, direction: Exclude<TableSortDirection,'None'>, withinGroup: boolean }
const readPath=(item:unknown,path:string):unknown=>path.split('.').reduce<unknown>((value,key)=>value!=null&&(typeof value==='object'||typeof value==='function')?(value as Record<string,unknown>)[key]:undefined,item)
const collator=new Intl.Collator(undefined,{numeric:true})
const compareKeys=(a:unknown,b:unknown)=>typeof a==='number'&&typeof b==='number'?a-b:a instanceof Date&&b instanceof Date?a.getTime()-b.getTime():collator.compare(String(a??''),String(b??''))

// Microsoft.UI.Xaml.Controls.Tabular, Microsoft.WindowsAppSDK.WinUI 2.6.6-experimental.
// Keep the original item identities for selection and edits across filtering.
export class TableViewSource<T extends TableItem = TableItem> {
  private readonly relation = shallowRef<Relation<T>>()
  private readonly predicate = shallowRef<(item:T) => boolean>()

  private readonly grouping = shallowRef<Selector<T>>()
  private readonly sorts = shallowRef<readonly SortKey<T>[]>([])
  private readonly live = shallowRef(false)

  get IsLiveShaping() { return this.live.value }
  set IsLiveShaping(value:boolean) { this.live.value = value }
  GroupBy(selector:Selector<T>) { if(this.grouping.value===selector)triggerRef(this.grouping);else this.grouping.value = selector; if(this.sorts.value.some(sort=>sort.withinGroup))this.sorts.value=this.sorts.value.map(sort=>({...sort,withinGroup:false})); return this }
  ClearGroupBy() { this.grouping.value = undefined; return this }
  Sort(selector:string|Selector<T>,direction:TableSortDirection) {
    if((typeof selector!=='string'&&typeof selector!=='function')||(typeof selector==='string'&&!selector.trim())||!['Ascending','Descending','None'].includes(direction))return this
    const next=[...this.sorts.value],index=next.findIndex(sort=>sort.selector===selector)
    if(direction==='None'){if(index!==-1)next.splice(index,1);else return this}
    else if(index!==-1){const previous=next[index]!;next[index]={...previous,direction}}
    else next.push({selector,direction,withinGroup:!!this.grouping.value})
    this.sorts.value=next
    return this
  }
  ClearSort(){if(this.sorts.value.length)this.sorts.value=[];return this}

  private constructor(private readonly items: readonly T[]) {}

  static From<T extends TableItem>(items: readonly T[]) {
    return markRaw(new TableViewSource(items))
  }

  ParentBy(key: Selector<T>, parent: Selector<T>) {
    this.relation.value = { key, parent }; return this
  }

  ClearParentBy() { this.relation.value = undefined; return this }
  Filter(predicate: (item:T) => boolean) { if(this.predicate.value===predicate)triggerRef(this.predicate);else this.predicate.value = predicate; return this }
  ClearFilter() { this.predicate.value = undefined; return this }

  readonly view = computed(() => {
    // Paused shaping still displays the reactive items. Only the selectors read
    // untracked values, so a tick cannot move rows until shaping resumes.
    const live = this.live.value
    const value = (item:T) => live ? item : toRaw(item)
    const filter = this.predicate.value
    const match = filter ? (item:T) => {try{return Boolean(filter(value(item)))}catch{return false}} : undefined
    const group = this.grouping.value
    const groups = group ? new Map<TableItem, unknown>() : undefined
    if (group && groups) {
      for (const item of this.items) groups.set(item, group(value(item)))
    }
    const sorts=this.sorts.value
    const sortDescriptors:readonly SortKey<never>[]=sorts
    const compare=(criteria:readonly SortKey<T>[],a:T,b:T)=>{
      for(const sort of criteria){try{const read=(item:T)=>typeof sort.selector==='string'?readPath(value(item),sort.selector):sort.selector(value(item));const result=compareKeys(read(a),read(b));if(Number.isFinite(result)&&result!==0)return sort.direction==='Ascending'?result:-result}catch{}}
      return 0
    }
    const ordered=(input:readonly T[]):readonly T[]=>{
      if(!sorts.length)return input
      if(!groups)return [...input].sort((a,b)=>compare(sorts,a,b))
      const before=sorts.filter(sort=>!sort.withinGroup),after=sorts.filter(sort=>sort.withinGroup)
      const buckets=new Map<unknown,T[]>()
      for(const item of [...input].sort((a,b)=>compare(before,a,b))){const key=groups.get(item);const bucket=buckets.get(key)??[];bucket.push(item);buckets.set(key,bucket)}
      return [...buckets.values()].flatMap(bucket=>bucket.sort((a,b)=>compare(after,a,b)))
    }
    const relation = this.relation.value
    const children = new Map<TableItem, TableItem[]>()
    const roots: TableItem[] = []
    if (!relation) return { roots: ordered(match ? this.items.filter(match) : this.items), children, groups, sorts:sortDescriptors, live, hierarchical:false, filtering:!!match }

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
    for(const [parent,items] of children)children.set(parent,[...ordered(items as T[])])
    return { roots:ordered(roots as T[]), children, groups, sorts:sortDescriptors, live, hierarchical:true, filtering:!!match }
  })
}
