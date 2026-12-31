import {computed,nextTick,onBeforeUnmount,ref,shallowRef,watch,type ComponentInternalInstance,type Ref} from 'vue'
import {resolveXamlValue,updateXamlBinding} from './xamlRuntime'
type LoadingSource={HasMoreItems?:boolean|(()=>boolean);LoadMoreItemsAsync?:(count:number)=>Promise<{Count:number}|number|void>|{Count:number}|number|void;Count?:number;Size?:number;length?:number;GetAt?:(i:number)=>unknown;[Symbol.iterator]?:()=>Iterator<unknown>;addEventListener?:(name:string,cb:()=>void)=>void;removeEventListener?:(name:string,cb:()=>void)=>void}
export function incrementalCollectionItems(source:unknown):unknown[]|undefined{
 if(Array.isArray(source))return source
 if(!source||typeof source!=='object')return undefined
 const value=source as LoadingSource
 if(typeof value[Symbol.iterator]==='function')return Array.from(value as Iterable<unknown>)
 const n=Number(value.Count??value.Size??value.length)
 if(!Number.isFinite(n)||n<0)return undefined
 return Array.from({length:Math.floor(n)},(_,i)=>value.GetAt?value.GetAt(i):(value as unknown as Record<number,unknown>)[i])
}
const countOf=(source:unknown)=>{
 if(Array.isArray(source))return source.length
 const s=source as LoadingSource|null,n=Number(s?.Count??s?.Size??s?.length)
 return Number.isFinite(n)&&n>=0?Math.floor(n):incrementalCollectionItems(source)?.length??0
}
const hasMore=(s:LoadingSource|null)=>!!s&&typeof s.LoadMoreItemsAsync==='function'&&(typeof s.HasMoreItems==='function'?s.HasMoreItems():s.HasMoreItems)===true
export function useIncrementalLoading(props:Record<string,unknown>,source:()=>unknown,root:Ref<HTMLElement|null|undefined>,itemSelector:string,owner:ComponentInternalInstance|null,enabled:()=>boolean=()=>true){
 const revision=ref(0),isLoading=ref(false),overrides=shallowRef<Record<string,unknown>>({})
 const writable=(key:string,parse:(v:unknown)=>unknown)=>{
  const input=()=>resolveXamlValue(props[key],owner)
  watch(input,()=>{const copy={...overrides.value};delete copy[key];overrides.value=copy})
  return computed({get:()=>parse(key in overrides.value?overrides.value[key]:input()),set:v=>{overrides.value={...overrides.value,[key]:parse(v)};updateXamlBinding(props[key],v,owner)}})
 }
 const nonnegative=(v:unknown,fallback:number)=>Number.isFinite(Number(v))?Math.max(0,Number(v)):fallback
 const DataFetchSize=writable('DataFetchSize',v=>nonnegative(v,1)),IncrementalLoadingThreshold=writable('IncrementalLoadingThreshold',v=>nonnegative(v,0)),IncrementalLoadingTrigger=writable('IncrementalLoadingTrigger',v=>v===0||v==='0'||String(v).toLowerCase()==='none'?'None':'Edge')
 let viewport:HTMLElement|null=null,resize:ResizeObserver|null=null,mutation:MutationObserver|null=null,frame=0,generation=0,disposed=false,blocked=false
 let pending:Promise<{Count:number}>|null=null
 const current=()=>source() as LoadingSource|null
 const valid=()=>!!current()&&typeof current()?.LoadMoreItemsAsync==='function'
 const metrics=(measureRows=true)=>{
  const vp=viewport??root.value?.querySelector<HTMLElement>('.win-scroll-viewer-viewport')
  if(!vp)return {extent:0,remaining:0,pagesize:1}
  const dx=Math.max(0,vp.scrollWidth-vp.clientWidth),dy=Math.max(0,vp.scrollHeight-vp.clientHeight)
  const horizontal=dx/Math.max(1,vp.clientWidth)>dy/Math.max(1,vp.clientHeight)&&dx>0
  const extent=horizontal?vp.clientWidth:vp.clientHeight,content=horizontal?vp.scrollWidth:vp.scrollHeight
  const remaining=Math.max(0,content-extent-(horizontal?Math.abs(vp.scrollLeft):vp.scrollTop))
  if(!measureRows)return{extent,remaining,pagesize:1}
  const rows=Array.from(vp.querySelectorAll<HTMLElement>(itemSelector)).filter(e=>e.getClientRects().length&&e.closest('.win-scroll-viewer-viewport')===vp)
  const visible=rows.filter(e=>{const r=e.getBoundingClientRect(),b=vp.getBoundingClientRect();return horizontal?r.right>b.left&&r.left<b.right:r.bottom>b.top&&r.top<b.bottom}).length
  const estimated=Math.ceil(rows.length*Math.max(1,extent)/Math.max(1,content))
  return{extent,remaining,pagesize:Math.max(1,visible,estimated)}
 }
 const schedule=()=>{if(!disposed&&!frame&&valid())frame=requestAnimationFrame(()=>{frame=0;maybeLoad()})}
 const LoadMoreItemsAsync=():Promise<{Count:number}>=>{
  if(pending)return pending
  const s=current()
  if(disposed||!hasMore(s))return Promise.resolve({Count:0})
  const activeSource=s!,token=generation,before=countOf(activeSource)
  const requested=Math.max(1,Math.ceil(Number(DataFetchSize.value)*metrics().pagesize))
  isLoading.value=true
  let task:Promise<{Count:number}>
  task=Promise.resolve().then(()=>activeSource.LoadMoreItemsAsync!(requested)).then(result=>{
   const after=countOf(activeSource),reported=typeof result==='number'?result:result?.Count
   const count=Number.isFinite(Number(reported))?Math.max(0,Number(reported)):Math.max(0,after-before)
   if(!disposed&&generation===token&&current()===activeSource){revision.value++;blocked=after<=before;void nextTick(schedule)}
   return {Count:count}
  }).finally(()=>{if(pending===task){pending=null;isLoading.value=false;if(!blocked)void nextTick(schedule)}})
  pending=task;return task
 }
 const maybeLoad=()=>{
  if(disposed||blocked||pending||IncrementalLoadingTrigger.value!=='Edge'||!enabled()||!hasMore(current()))return
  const m=metrics(false)
  if(m.extent>0&&m.remaining<=Number(IncrementalLoadingThreshold.value)*m.extent+1)void LoadMoreItemsAsync().catch(()=>{blocked=true})
 }
 const interaction=()=>{blocked=false;schedule()}
 let detachSource=()=>{}
 watch(source,collection=>{
  generation++;pending=null;isLoading.value=false;blocked=false;detachSource()
  const s=collection as LoadingSource|null
  const changed=()=>{revision.value++;blocked=false;schedule()}
  for(const name of ['CollectionChanged','VectorChanged'])s?.addEventListener?.(name,changed)
  detachSource=()=>{for(const name of ['CollectionChanged','VectorChanged'])s?.removeEventListener?.(name,changed)}
  schedule()
 },{immediate:true,flush:'sync'})
 const disconnect=()=>{viewport?.removeEventListener('scroll',interaction);resize?.disconnect();mutation?.disconnect();viewport=null;resize=null;mutation=null}
 watch([root,()=>valid()],([el,active])=>{
  disconnect()
  if(!el||!active)return
  viewport=el.querySelector<HTMLElement>('.win-scroll-viewer-viewport')
  if(!viewport)return
  viewport.addEventListener('scroll',interaction,{passive:true})
  if(typeof ResizeObserver!=='undefined'){resize=new ResizeObserver(schedule);resize.observe(viewport)}
  mutation=new MutationObserver(schedule);mutation.observe(viewport,{childList:true,subtree:true})
  schedule()
 },{flush:'post',immediate:true})
 watch([DataFetchSize,IncrementalLoadingThreshold,IncrementalLoadingTrigger,enabled],()=>{blocked=false;schedule()})
 onBeforeUnmount(()=>{disposed=true;generation++;detachSource();disconnect();if(frame)cancelAnimationFrame(frame)})
 return{DataFetchSize,IncrementalLoadingThreshold,IncrementalLoadingTrigger,LoadMoreItemsAsync,revision,isLoading}
}
