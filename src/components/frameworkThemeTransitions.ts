/** Real DOM entrance and reposition animations for UIElement.Transitions.
 * No compositor snapshots or fake deletion animations are created. */
type Descriptor={Kind?:string;Type?:string;Children?:unknown[];FromHorizontalOffset?:unknown;FromVerticalOffset?:unknown;IsStaggeringEnabled?:unknown}
const descriptions=(v:unknown):Descriptor[]=>Array.isArray(v)?v.flatMap(descriptions):v&&typeof v==='object'?((v as Descriptor).Kind==='TransitionCollection'||(v as Descriptor).Type==='TransitionCollection')?descriptions((v as Descriptor).Children):[v as Descriptor]:[]
const kind=(v:Descriptor)=>v.Kind??v.Type
const numeric=(v:unknown,def:number)=>v!==undefined&&Number.isFinite(Number(v))?Number(v):def
const states=new WeakMap<HTMLElement|SVGElement,State>()
type Location={x:number;y:number;parent:Element|null}
const position=(el:HTMLElement|SVGElement):Location=>{
 if(el instanceof HTMLElement)return {x:el.offsetLeft,y:el.offsetTop,parent:el.offsetParent}
 const rect=el.getBoundingClientRect(),parent=el.parentElement,anchor=parent?.getBoundingClientRect()
 return {x:rect.x-(anchor?.x??0),y:rect.y-(anchor?.y??0),parent}
}
class State {
 observer?:MutationObserver; resize?:ResizeObserver; frame=0; move?:Animation; entrance?:Animation; fade?:Animation; last:Location; visible:boolean; signature=''; items:Descriptor[]=[]
 constructor(readonly root:HTMLElement|SVGElement){this.last=position(root);this.visible=root.getClientRects().length>0}
 update(items:Descriptor[]){
  const signature=JSON.stringify(items);if(signature===this.signature)return
  this.signature=signature;this.items=items
  this.observer?.disconnect();this.resize?.disconnect()
  this.observer=undefined;this.resize=undefined
  if(!items.length)return
  const parent=this.root.parentElement
  if(parent){this.observer=new MutationObserver(this.schedule);this.observer.observe(parent,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class','hidden','data-winui-fe-collapsed']});this.resize=new ResizeObserver(this.schedule);this.resize.observe(parent);this.resize.observe(this.root)}
  if(this.visible&&!this.entrance)this.startEntrance()
 }
 get reduced(){return this.root.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches}
 startEntrance(){
  const desc=this.items.find(d=>kind(d)==='EntranceThemeTransition')
  if(!desc||this.reduced||!this.root.animate)return
  this.entrance?.cancel();this.fade?.cancel()
  // XAML offsets are DIPs; preserve the existing transform via additive animation.
  const x=numeric(desc.FromHorizontalOffset,40),y=numeric(desc.FromVerticalOffset,0)
  const opacity=Number(getComputedStyle(this.root).opacity)
  this.entrance=this.root.animate([{transform:`translate(${x}px,${y}px)`,composite:'add'},{transform:'translate(0px,0px)',composite:'add'}],{duration:300,easing:'cubic-bezier(.1,.9,.2,1)'})
  this.fade=this.root.animate(this.root.hasAttribute('data-winui-fe-opacity')?[{'--winui-fe-theme-transition-alpha':0},{'--winui-fe-theme-transition-alpha':1}]:[{opacity:0},{opacity:Number.isFinite(opacity)?opacity:1}],{duration:300,easing:'cubic-bezier(.1,.9,.2,1)'})
 }
 schedule=()=>{if(this.frame)return;this.frame=requestAnimationFrame(()=>{this.frame=0;this.measure()})}
 measure(){
  const root=this.root;if(!root.isConnected)return
  const visible=root.getClientRects().length>0
  const next=position(root),previous=this.last;this.last=next
  if(visible&&!this.visible){this.startEntrance()}
  const reposition=this.items.find(d=>kind(d)==='RepositionThemeTransition')
  if(visible&&this.visible&&reposition&&!this.reduced&&root.animate&&previous.parent===next.parent&&(Math.abs(previous.x-next.x)>.5||Math.abs(previous.y-next.y)>.5)){
   this.move?.cancel()
   this.move=root.animate([{transform:`translate(${previous.x-next.x}px,${previous.y-next.y}px)`,composite:'add'},{transform:'translate(0px,0px)',composite:'add'}],{duration:250,easing:'cubic-bezier(.1,.9,.2,1)'})
  }
  this.visible=visible
 }
 dispose(){if(this.frame)cancelAnimationFrame(this.frame);this.observer?.disconnect();this.resize?.disconnect();this.entrance?.cancel();this.fade?.cancel();this.move?.cancel()}
}
export function syncFrameworkThemeTransitions(root:Element,value:unknown){
 if(!(root instanceof HTMLElement)&&!(root instanceof SVGElement))return
 const items=descriptions(value).filter(d=>['EntranceThemeTransition','RepositionThemeTransition'].includes(kind(d)??''))
 let state=states.get(root)
 if(!items.length){state?.dispose();states.delete(root);return}
 if(!state){state=new State(root);states.set(root,state)}
 state.update(items);state.schedule()
}
