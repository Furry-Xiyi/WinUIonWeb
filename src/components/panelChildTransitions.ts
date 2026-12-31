/** Panel.ChildrenTransitions / Border.ChildTransitions. Shared observer per
 * actual panel (not one observer per item), real WAAPI additive motion and
 * insertion/reflow. Native compositor removal snapshots are not emulated. */
type ChildDescriptor={Kind?:string;Type?:string;Children?:unknown[];FromHorizontalOffset?:unknown;FromVerticalOffset?:unknown;IsStaggeringEnabled?:unknown}
const list=(v:unknown):ChildDescriptor[]=>Array.isArray(v)?v.flatMap(list):v&&typeof v==='object'?((v as ChildDescriptor).Kind==='TransitionCollection'||(v as ChildDescriptor).Type==='TransitionCollection')?list((v as ChildDescriptor).Children):[v as ChildDescriptor]:[]
const kind=(d:ChildDescriptor)=>d.Kind??d.Type
const number=(v:unknown,d:number)=>v!==undefined&&Number.isFinite(Number(v))?Number(v):d
const stagger=(d:ChildDescriptor,i:number)=>d.IsStaggeringEnabled===false||String(d.IsStaggeringEnabled).toLowerCase()==='false'?0:Math.min(150,i*30)
type Location={x:number;y:number;parent:Element|null;visible:boolean}
type Child={location:Location;entry?:Animation;fade?:Animation;move?:Animation}
const states=new WeakMap<HTMLElement,PanelState>()
const panelClasses='.win-stack-panel,.win-grid,.win-canvas,.win-relative-panel,.win-variable-sized-wrap-grid,.win-wrap-panel,.win-infobar-panel,.win-layout-panel,.win-pivot-item-presenter'
const getHost=(root:HTMLElement)=>root.matches('.win-border,.win-layout-panel')?root.querySelector(':scope > .win-border-content,:scope > .win-layout-panel-content')??root:root
const children=(root:HTMLElement)=>Array.from(getHost(root).children).filter(el=>!el.matches('.win-theme-shadow-visual,.win-radial-gradient-visual,.win-acrylic-visual,[data-winui-framework-decoration]'))
const location=(el:Element,host:Element):Location=>{
 if(el instanceof HTMLElement)return {x:el.offsetLeft,y:el.offsetTop,parent:el.offsetParent,visible:el.getClientRects().length>0}
 const r=el.getBoundingClientRect(),h=host.getBoundingClientRect()
 return {x:r.x-h.x,y:r.y-h.y,parent:host,visible:el.getClientRects().length>0}
}
function stop(c:Child){c.entry?.cancel();c.fade?.cancel();c.move?.cancel()}
class PanelState{
 children=new Map<Element,Child>();observer?:MutationObserver;resize?:ResizeObserver;frame=0;items:ChildDescriptor[]=[];signature=''
 constructor(readonly root:HTMLElement){}
 get reduced(){return this.root.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches}
 update(items:ChildDescriptor[]){
  const sig=JSON.stringify(items);if(sig===this.signature)return
  this.signature=sig;this.items=items
  if(!this.observer){
   this.observer=new MutationObserver(this.schedule);this.observer.observe(this.root,{subtree:true,childList:true,attributes:true,attributeFilter:['style','class','hidden','data-winui-fe-collapsed']})
   this.resize=new ResizeObserver(this.schedule);this.resize.observe(this.root)
  }
  this.schedule()
 }
 schedule=()=>{if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.measure()})}
 entrance(el:Element,record:Child,desc:ChildDescriptor,index:number){
  if(this.reduced||!el.animate)return
  record.entry?.cancel();record.fade?.cancel()
  const options={duration:300,delay:stagger(desc,index),fill:'backwards' as FillMode,easing:'cubic-bezier(.1,.9,.2,1)'}
  const x=number(desc.FromHorizontalOffset,40),y=number(desc.FromVerticalOffset,0),alpha=Number(getComputedStyle(el).opacity)
  record.entry=el.animate([{transform:`translate(${x}px,${y}px)`,composite:'add'},{transform:'translate(0px,0px)',composite:'add'}],options)
  record.fade=el.animate(el.hasAttribute('data-winui-fe-opacity')?[{'--winui-fe-theme-transition-alpha':0},{'--winui-fe-theme-transition-alpha':1}]:[{opacity:0},{opacity:Number.isFinite(alpha)?alpha:1}],options)
 }
 measure(){
  if(!this.root.isConnected)return
  const host=getHost(this.root),current=children(this.root),set=new Set(current)
  for(const [el,record] of this.children)if(!set.has(el)){stop(record);this.resize?.unobserve(el);this.children.delete(el)}
  const entrance=this.items.find(d=>kind(d)==='EntranceThemeTransition'),reposition=this.items.find(d=>kind(d)==='RepositionThemeTransition')
  let additions=0,moves=0
  for(const el of current){
   const next=location(el,host),old=this.children.get(el)
   if(!old){const record={location:next};this.children.set(el,record);this.resize?.observe(el);if(next.visible&&entrance)this.entrance(el,record,entrance,additions++);continue}
   const previous=old.location;old.location=next
   if(next.visible&&!previous.visible&&entrance)this.entrance(el,old,entrance,additions++)
   if(!this.reduced&&el.animate&&reposition&&previous.visible&&next.visible&&previous.parent===next.parent&&(Math.abs(previous.x-next.x)>.5||Math.abs(previous.y-next.y)>.5)){
    old.move?.cancel();old.move=el.animate([{transform:`translate(${previous.x-next.x}px,${previous.y-next.y}px)`,composite:'add'},{transform:'translate(0px,0px)',composite:'add'}],{duration:250,delay:stagger(reposition,moves++),fill:'backwards',easing:'cubic-bezier(.1,.9,.2,1)'})
   }
  }
 }
 dispose(){this.observer?.disconnect();this.resize?.disconnect();if(this.frame)cancelAnimationFrame(this.frame);for(const c of this.children.values())stop(c);this.children.clear()}
}
export function syncPanelChildTransitions(root:Element,panel:unknown,border:unknown){
 if(!(root instanceof HTMLElement))return
 const value=root.matches('.win-border')?border:root.matches(panelClasses)?panel:undefined
 const items=list(value).filter(d=>['EntranceThemeTransition','RepositionThemeTransition'].includes(kind(d)??''))
 let state=states.get(root)
 if(!items.length){state?.dispose();states.delete(root);return}
 if(!state){state=new PanelState(root);states.set(root,state)}
 state.update(items)
}
