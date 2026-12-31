import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch, type Ref } from 'vue'
import { resolvePopupElement } from './popupRuntime'

export interface AnchorRequestedEventArgs { Anchor: unknown; readonly AnchorCandidates: readonly Element[] }
type Snapshot={element:Element|null;x:number;y:number;left:number;top:number;maxX:number;maxY:number;ratioX:number;ratioY:number}

/** Registered DOM scroll anchors: keep the selected point on the screen across layout changes. */
export function useScrollViewerAnchoring(port:Readonly<Ref<HTMLElement|null|undefined>>, content:Readonly<Ref<HTMLElement|null|undefined>>, ratios:()=>[number,number], isMoving:()=>boolean, request:(args:AnchorRequestedEventArgs)=>void,hasHandler:()=>boolean) {
 const candidates=new Set<Element>(),count=ref(0),CurrentAnchor=shallowRef<Element|null>(null)
 const managed=computed(()=>count.value>0||ratios().some(n=>n!==0)||hasHandler())
 let snapshot:Snapshot|undefined,observer:ResizeObserver|undefined,mutations:MutationObserver|undefined,frame=0,disposed=false,connectPending=false
 const choose=()=>{
  const view=port.value,host=content.value;if(!view||!host||!managed.value){CurrentAnchor.value=null;snapshot=undefined;return}
  const r=view.getBoundingClientRect(),[ratioX,ratioY]=ratios(),x=r.left+r.width*ratioX,y=r.top+r.height*ratioY
  const valid=[...candidates].filter(e=>e.isConnected&&host.contains(e)&&e.getClientRects().length>0)
  let element:Element|null=null,distance=Infinity
  for(const e of valid){const b=e.getBoundingClientRect();if(b.right<=r.left||b.left>=r.right||b.bottom<=r.top||b.top>=r.bottom)continue;const dx=Math.max(b.left-x,0,x-b.right),dy=Math.max(b.top-y,0,y-b.bottom),d=dx*dx+dy*dy;if(d<distance){distance=d;element=e}}
  const args:AnchorRequestedEventArgs={Anchor:null,AnchorCandidates:valid};request(args)
  const selected=args.Anchor instanceof Element?args.Anchor:resolvePopupElement(args.Anchor)
  if(selected?.isConnected&&host.contains(selected)&&selected.getClientRects().length)element=selected
  const maxX=Math.max(0,view.scrollWidth-view.clientWidth),maxY=Math.max(0,view.scrollHeight-view.clientHeight)
  const sx=ratioX===0&&Math.abs(view.scrollLeft)<1||ratioX===1&&Math.abs(view.scrollLeft-maxX)<1
  const sy=ratioY===0&&Math.abs(view.scrollTop)<1||ratioY===1&&Math.abs(view.scrollTop-maxY)<1
  CurrentAnchor.value=sx&&sy?null:element
  const b=element?.getBoundingClientRect()
  snapshot={element,x:b?b.left-r.left:0,y:b?b.top-r.top:0,left:view.scrollLeft,top:view.scrollTop,maxX,maxY,ratioX,ratioY}
 }
 const layout=()=>{
  frame=0;const view=port.value,host=content.value,old=snapshot;if(!view||!host||!old||!managed.value||isMoving()){choose();return}
  const r=view.getBoundingClientRect(),b=old.element?.isConnected&&host.contains(old.element)?old.element.getBoundingClientRect():null
  const maxX=Math.max(0,view.scrollWidth-view.clientWidth),maxY=Math.max(0,view.scrollHeight-view.clientHeight)
  const nextX=old.ratioX===0&&Math.abs(old.left)<1?0:old.ratioX===1&&Math.abs(old.left-old.maxX)<1?maxX:b?view.scrollLeft+b.left-r.left-old.x:view.scrollLeft
  const nextY=old.ratioY===0&&Math.abs(old.top)<1?0:old.ratioY===1&&Math.abs(old.top-old.maxY)<1?maxY:b?view.scrollTop+b.top-r.top-old.y:view.scrollTop
  // The DOM applies the real scroll offsets and clamps to the new extent.
  if(Math.abs(nextX-view.scrollLeft)>.5||Math.abs(nextY-view.scrollTop)>.5)view.scrollTo({left:Math.max(0,Math.min(maxX,nextX)),top:Math.max(0,Math.min(maxY,nextY)),behavior:'instant'})
  choose()
 }
 const schedule=()=>{if(!disposed&&managed.value&&!frame)frame=requestAnimationFrame(layout)}
 const disconnect=()=>{observer?.disconnect();mutations?.disconnect();observer=undefined;mutations=undefined;if(frame)cancelAnimationFrame(frame);frame=0}
 const connect=()=>{
  disconnect();if(disposed||!managed.value||!port.value||!content.value)return
  observer=new ResizeObserver(schedule);observer.observe(port.value);observer.observe(content.value);for(const e of candidates)observer.observe(e)
  mutations=new MutationObserver(schedule);mutations.observe(content.value,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','hidden']})
  choose()
 }
 const scheduleConnect=()=>{if(connectPending||disposed)return;connectPending=true;void nextTick(()=>{connectPending=false;connect()})}
 const resolveElement=(value:unknown)=>value instanceof Element?value:resolvePopupElement(value)
 const RegisterAnchorCandidate=(value:unknown)=>{const element=resolveElement(value);if(!element||candidates.has(element))return;candidates.add(element);count.value=candidates.size;scheduleConnect()}
 const UnregisterAnchorCandidate=(value:unknown)=>{const element=resolveElement(value);if(!element||!candidates.delete(element))return;count.value=candidates.size;scheduleConnect();if(!managed.value){snapshot=undefined;CurrentAnchor.value=null;disconnect()}}
 onMounted(connect);watch(managed,connect,{flush:'post'});watch(()=>ratios(),choose,{flush:'post'});onBeforeUnmount(()=>{disposed=true;disconnect();candidates.clear()})
 return {managed,CurrentAnchor,RegisterAnchorCandidate,UnregisterAnchorCandidate,choose,schedule}
}
