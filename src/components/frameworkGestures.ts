/** Pointer gestures are routed independently of Click, native control behavior and context requests. */
export const gestureNames=['Tapped','DoubleTapped','RightTapped','Holding'] as const
export type GestureName=typeof gestureNames[number]
type GestureArgs=Record<string,unknown>&{Handled:boolean}
type Registration={gates:Partial<Record<GestureName,boolean>>,dispatch:(name:GestureName,args:GestureArgs)=>void}
const roots=new WeakMap<Element,Registration>()
let installed=false
let lastPointer='mouse'
const route=(target:EventTarget|null):Element[]=>{
 const result:Element[]=[]
 let e=target instanceof Element?target:null
 while(e){if(roots.has(e))result.push(e);e=e.parentElement}
 return result
}
function dispatch(elements:Element[],name:GestureName,event:MouseEvent|PointerEvent,state?:string){
 const source=elements[0]
 if(!source||roots.get(source)?.gates[name]===false||source.closest('[inert],[data-winui-fe-collapsed],[aria-disabled=true]'))return
 const pointer=('pointerType'in event&&event.pointerType)||lastPointer
 const args:GestureArgs={OriginalSource:event.target,OriginalEvent:event,Handled:false,PointerDeviceType:pointer==='touch'?'Touch':pointer==='pen'?'Pen':'Mouse',HoldingState:state,GetPosition:(relative?:Element|{Element?:Element})=>{
  const target=relative instanceof Element?relative:relative?.Element
  const rect=target?.getBoundingClientRect();return {X:event.clientX-(rect?.left??0),Y:event.clientY-(rect?.top??0)}
 }}
 for(const root of elements){
  if(args.Handled)break
  roots.get(root)?.dispatch(name,args)
 }
 if(args.Handled&&name==='RightTapped')event.preventDefault()
}
type Hold={pointerId:number,event:PointerEvent,elements:Element[],timer:number,started:boolean}
let hold:Hold|undefined
const endHold=(event:PointerEvent,state:'Completed'|'Canceled')=>{
 const current=hold
 if(!current||event.pointerId!==current.pointerId)return
 clearTimeout(current.timer);hold=undefined
 if(current.started)dispatch(current.elements,'Holding',event,state)
}
function install(){
 if(installed||typeof document==='undefined')return
 installed=true
 document.addEventListener('pointerdown',event=>{
  lastPointer=event.pointerType
  if(!event.isPrimary||event.button!==0||!['touch','pen'].includes(event.pointerType))return
  const elements=route(event.target);if(!elements.length||roots.get(elements[0]!)?.gates.Holding===false)return
  if(!elements.some(e=>roots.get(e)?.gates.Holding!==undefined))return
  const current:Hold={pointerId:event.pointerId,event,elements,timer:0,started:false}
  if(hold)clearTimeout(hold.timer);hold=current
  current.timer=window.setTimeout(()=>{
   if(hold!==current||!elements[0]?.isConnected)return
   current.started=true;dispatch(elements,'Holding',event,'Started')
  },500)
 },true)
 document.addEventListener('pointermove',event=>{if(hold&&hold.pointerId===event.pointerId&&Math.hypot(event.clientX-hold.event.clientX,event.clientY-hold.event.clientY)>12)endHold(event,'Canceled')},true)
 for(const name of ['pointerup','pointercancel','lostpointercapture'] as const)document.addEventListener(name,event=>endHold(event,name==='pointerup'?'Completed':'Canceled'),true)
 document.addEventListener('click',event=>{
  if(event.detail===0)return
  const elements=route(event.target)
  if(event.detail>1&&roots.get(elements[0]!)?.gates.DoubleTapped!==false)return
  dispatch(elements,'Tapped',event)
 },true)
 document.addEventListener('dblclick',event=>dispatch(route(event.target),'DoubleTapped',event),true)
 document.addEventListener('contextmenu',event=>{
  // Keyboard menu invocation remains ContextRequested, not a right pointer tap.
  if(event.button!==2&&!(event instanceof PointerEvent&&event.pointerType))return
  dispatch(route(event.target),'RightTapped',event)
 },true)
}
export function syncFrameworkGestures(root:Element,registration?:Registration){
 if(!registration){roots.delete(root);return}
 roots.set(root,registration);install()
}
