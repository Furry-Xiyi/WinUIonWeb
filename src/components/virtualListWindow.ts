import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch, type Ref } from 'vue';

type Entry<T> = { kind: 'row'; index: number; item: T; key: string } | { kind: 'gap'; index: number; item: undefined; key: string; size: number };

/** Estimated prefix sums with sparse measured-height corrections. */
class RowHeights {
  readonly tree: Float64Array;
  readonly measured = new Map<number, number>();
  constructor(readonly count: number, readonly estimate: number) { this.tree = new Float64Array(count + 1); }
  offset(index: number) { let value = index * this.estimate; for (let i=index;i>0;i-=i&-i) value += this.tree[i]; return value; }
  set(index: number, height: number) {
    if (index<0 || index>=this.count || height<=0) return false;
    const delta = height - (this.measured.get(index) ?? this.estimate);
    if (Math.abs(delta)<0.1) return false;
    this.measured.set(index,height);
    for(let i=index+1;i<=this.count;i+=i&-i) this.tree[i]+=delta;
    return true;
  }
  indexAt(offset: number) {
    let lo=0,hi=this.count;
    while(lo<hi) { const m=(lo+hi+1)>>1; if(this.offset(m)<=offset)lo=m;else hi=m-1; }
    return Math.min(Math.max(0,this.count-1),lo);
  }
}

export const isBoundedListLength = (value: unknown) =>
  /^(?:\d+(?:\.\d+)?|\.\d+)(?:px)?$/i.test(String(value ?? '').trim()) && parseFloat(String(value))>0;
export const listZeroThickness = (value: unknown) =>
  value == null || String(value).trim() === '' || String(value).trim().split(/[,\s]+/).every(part=>/^0(?:\.0+)?(?:px)?$/i.test(part));

/** Render only a bounded window, plus the keyboard tab-stop/focused row.
 * Spacer elements retain the true logical scroll range. All real rows keep
 * their normal-flow layout, container lifecycle, and original logical indices.
 */
export function useVirtualListWindow<T>(host: Ref<HTMLElement | undefined | null>, source: () => readonly T[], enabled: () => boolean, estimate: () => number, pin: () => number) {
  const active = computed(()=>enabled() && source().length>=128);
  let model = new RowHeights(source().length, estimate());
  const revision=ref(0), range=shallowRef({start:0,end:Math.min(30,source().length)});
  let viewport: HTMLElement | null=null, observer: ResizeObserver | undefined, frame=0;
  let observed=new Set<HTMLElement>();
  const updateRange=()=>{
    if(!active.value)return;
    const top=viewport?.scrollTop ?? 0, height=viewport?.clientHeight || 400;
    const overscan=Math.max(height*0.75,model.estimate*5);
    const start=model.indexAt(Math.max(0,top-overscan)), end=Math.min(model.count,model.indexAt(top+height+overscan)+1);
    if(start!==range.value.start || end!==range.value.end)range.value={start,end};
  };
  const queueRange=()=>{if(frame)return;frame=requestAnimationFrame(()=>{frame=0;updateRange();});};
  const entries=computed<Entry<T>[]>(()=>{
    const items=source();
    if(!active.value)return items.map((item,index)=>({kind:'row',item,index,key:'r'+index}));
    void revision.value;
    const {start,end}=range.value, extra=pin(), indices:number[]=[];
    for(let i=start;i<Math.min(items.length,end);i++)indices.push(i);
    if(extra>=0 && extra<items.length && (extra<start || extra>=end))indices.push(extra);
    indices.sort((a,b)=>a-b);
    const result:Entry<T>[]=[];
    let cursor=0;
    const gap=(to:number)=>{if(to>cursor)result.push({kind:'gap',index:cursor,item:undefined,key:'g'+cursor,size:model.offset(to)-model.offset(cursor)});};
    for(const index of indices){gap(index);result.push({kind:'row',item:items[index],index,key:'r'+index});cursor=index+1;}
    gap(items.length);
    return result;
  });
  const refreshRows=()=>{
    if(!observer || !host.value || !active.value)return;
    const next=new Set(Array.from(host.value.children).filter((el):el is HTMLElement=>el instanceof HTMLElement && el.hasAttribute('data-virtual-index')));
    for(const row of observed)if(!next.has(row))observer.unobserve(row);
    for(const row of next)if(!observed.has(row))observer.observe(row);
    observed=next;
  };
  const detach=()=>{
    viewport?.removeEventListener('scroll',queueRange);
    observer?.disconnect();observer=undefined;viewport=null;observed.clear();
    if(frame){cancelAnimationFrame(frame);frame=0;}
  };
  const attach=()=>{
    detach();
    if(!active.value || !host.value)return;
    viewport=host.value.closest<HTMLElement>('.win-scroll-viewer-viewport');
    if(!viewport)return;
    viewport.addEventListener('scroll',queueRange,{passive:true});
    observer=new ResizeObserver(records=>{
      if(!viewport || !active.value)return;
      const anchor=model.indexAt(viewport.scrollTop), before=model.offset(anchor);
      let changed=false;
      for(const record of records){
        const el=record.target as HTMLElement;
        if(el===viewport || !observed.has(el))continue;
        changed=model.set(Number(el.dataset.virtualIndex),record.borderBoxSize?.[0]?.blockSize ?? el.offsetHeight)||changed;
      }
      if(changed){
        const correction=model.offset(anchor)-before;
        revision.value++;
        if(Math.abs(correction)>0.1)viewport.scrollTop+=correction;
      }
      updateRange();
    });
    observer.observe(viewport);refreshRows();updateRange();
  };
  watch(()=>[source().slice(),estimate()],()=>{
    model=new RowHeights(source().length,estimate());
    revision.value++;updateRange();
    // The viewport can be clamped after replacing the source.
    void nextTick(()=>{for(const row of observed)observer?.unobserve(row);observed.clear();refreshRows();updateRange();});
  },{flush:'sync'});
  watch([active,host],attach,{flush:'post'});
  let stopRows: (()=>void) | undefined;
  onMounted(()=>{ attach(); stopRows=watch(entries,refreshRows,{flush:'post'}); });
  onBeforeUnmount(()=>{stopRows?.();detach();});
  const ensureVisible=(index:number, alignStart=false)=>{
    if(!active.value || !viewport || index<0 || index>=model.count)return;
    const top=model.offset(index), bottom=model.offset(index+1);
    if(alignStart || top<viewport.scrollTop)viewport.scrollTop=top;
    else if(bottom>viewport.scrollTop+viewport.clientHeight)viewport.scrollTop=bottom-viewport.clientHeight;
    updateRange();
  };
  return {active,entries,ensureVisible};
}
