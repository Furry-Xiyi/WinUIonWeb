import { computed, ref, watch, type ComponentInternalInstance } from 'vue'
import { resolveXamlValue, updateXamlBinding } from './xamlRuntime'

export enum ListViewReorderMode { Disabled = 0, Enabled = 1 }
export const useListInteractionSettings = (
  props: { ReorderMode?: unknown; IsSwipeEnabled?: unknown },
  instance: ComponentInternalInstance | null,
  update: (name: 'ReorderMode' | 'IsSwipeEnabled', value: unknown) => void,
) => {
  const reorderOverride = ref<'Enabled'|'Disabled'>()
  const swipeOverride = ref<boolean>()
  const normalizeReorder = (value: unknown) => value === 1 || value === '1' || String(value).toLowerCase() === 'enabled' ? 'Enabled' as const : 'Disabled' as const
  const normalizeSwipe = (value: unknown) => value !== false && String(value).toLowerCase() !== 'false'
  watch(() => resolveXamlValue(props.ReorderMode,instance),()=>{reorderOverride.value=undefined})
  watch(() => resolveXamlValue(props.IsSwipeEnabled,instance),()=>{swipeOverride.value=undefined})
  const ReorderMode = computed({
    get:()=>reorderOverride.value ?? normalizeReorder(resolveXamlValue(props.ReorderMode,instance)),
    set:(value:unknown)=>{const next=normalizeReorder(value);reorderOverride.value=next;updateXamlBinding(props.ReorderMode,next,instance);update('ReorderMode',next)}
  })
  const IsSwipeEnabled = computed({
    get:()=>swipeOverride.value ?? normalizeSwipe(resolveXamlValue(props.IsSwipeEnabled,instance)),
    set:(value:unknown)=>{const next=normalizeSwipe(value);swipeOverride.value=next;updateXamlBinding(props.IsSwipeEnabled,next,instance);update('IsSwipeEnabled',next)}
  })
  return { ReorderMode, IsSwipeEnabled, reorderEnabled:computed(()=>ReorderMode.value==='Enabled') }
}

// Cross-axis discrete touch gestures must not take over the scroll axis or a
// nested SwipeControl. When dragging/reordering is enabled the existing drag
// session owns the gesture. A mouse pointer is never treated as a swipe.
export const createTouchSelectionSwipe = () => {
  let session: {id:number; x:number;y:number; item:unknown; vertical:boolean; active:boolean}|null=null
  const begin = (event:PointerEvent,item:unknown,vertical=false) => {
    if(event.pointerType!=='touch'||!event.isPrimary||event.button!==0||!(event.target instanceof Element)
      ||event.target.closest('.win-swipe-control,button,input,textarea,select,[contenteditable=true]'))return false
    session={id:event.pointerId,x:event.clientX,y:event.clientY,item,vertical,active:false}
    return true
  }
  const move=(event:PointerEvent)=>{
    if(!session||event.pointerId!==session.id)return false
    const x=Math.abs(event.clientX-session.x),y=Math.abs(event.clientY-session.y)
    const cross=session.vertical?y:x, main=session.vertical?x:y
    if(!session.active&&main>12&&main>cross*1.25){session=null;return false}
    if(cross>=36&&cross>=main*1.25)session.active=true
    if(session.active&&event.cancelable)event.preventDefault()
    return session.active
  }
  const finish=(event:PointerEvent)=>{
    if(!session||event.pointerId!==session.id)return null
    move(event)
    const result=session?.active?{item:session.item}:null
    session=null
    return result
  }
  const cancel=(event?:PointerEvent)=>{if(!event||session?.id===event.pointerId)session=null}
  return {begin,move,finish,cancel,has:(id:number)=>session?.id===id}
}
