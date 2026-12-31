import {resolveFrameworkDirectionalTarget,type XYDirection} from './frameworkFocus'
import {focusWithKeyboardVisual} from './focusVisualRuntime'
import {beginDeviceFocusInput} from './focusInput'
type Options={enabled?:boolean;engaged?:boolean;pointer?:string;change?:(engaged:boolean)=>void}
const documents=new WeakMap<Document,Gamepads>()
const focusable='button,input:not([type=hidden]),textarea,select,[tabindex],a[href],[contenteditable=true]'
const eligible=(element:HTMLElement)=>element.isConnected&&element.getClientRects().length>0&&!element.closest('[inert],[aria-hidden=true],[data-winui-fe-collapsed]')&&!element.matches(':disabled,[aria-disabled=true]')
const gamepadPoint=(n:number)=>Math.abs(n)>.2?n:0
class Gamepads{
 entries=new Map<HTMLElement,Options>();win:Window;abort=new AbortController();frame=0;engaged?:HTMLElement;cursor?:HTMLSpanElement;position={x:0,y:0};last=0;held=new Set<number>();direction?:XYDirection;repeatAt=0;pressTarget?:HTMLElement
 constructor(readonly doc:Document){
  this.win=doc.defaultView!
  const signal=this.abort.signal
  this.win.addEventListener('gamepadconnected',()=>this.schedule(),{signal})
  this.win.addEventListener('focus',()=>this.schedule(),{signal})
  this.win.addEventListener('gamepaddisconnected',()=>{this.held.clear();this.clearCursor()},{signal})
  this.win.addEventListener('blur',()=>{this.held.clear();this.clearCursor();this.change(undefined)},{signal})
  doc.addEventListener('pointerdown',event=>{if(!event.isTrusted&&event.pointerId===0x7ffffffe)return;this.clearCursor();this.change(undefined)},{capture:true,signal})
  this.schedule()
 }
 schedule(){if(!this.frame&&this.entries.size)this.frame=this.win.requestAnimationFrame(this.tick)}
 change(next:HTMLElement|undefined){
  if(next===this.engaged)return
  const old=this.engaged;this.engaged=next
  if(old){old.removeAttribute('data-winui-gamepad-engaged');this.entries.get(old)?.change?.(false)}
  if(next){next.setAttribute('data-winui-gamepad-engaged','');this.entries.get(next)?.change?.(true)}
 }
 focused(){const active=this.doc.activeElement;return active instanceof HTMLElement?active:undefined}
 owner(focused:HTMLElement|undefined,predicate:(o:Options)=>boolean){for(let el=focused;el;el=el.parentElement??undefined){const opt=this.entries.get(el);if(opt&&predicate(opt))return el}}
 sync(root:HTMLElement,opt:Options){this.entries.set(root,opt);if(opt.enabled===false&&this.engaged===root)this.change(undefined);if(opt.engaged===true&&opt.enabled&&root.contains(this.focused()??null))this.change(root);else if(opt.engaged===false&&this.engaged===root)this.change(undefined);this.schedule()}
 remove(root:HTMLElement){if(this.engaged===root)this.change(undefined);this.entries.delete(root)}
 clearCursor(){if(this.pressTarget){this.emitPointer(this.pressTarget,'pointercancel',0);this.pressTarget=undefined}this.cursor?.remove();this.cursor=undefined}
 emitPointer(el:HTMLElement,type:string,buttons:number){
    return el.dispatchEvent(new PointerEvent(type,{pointerId:0x7ffffffe,pointerType:'mouse',isPrimary:true,button:type==='pointermove'?-1:0,buttons,bubbles:true,cancelable:true,clientX:this.position.x,clientY:this.position.y}))
 }
 pointerMode(focused:HTMLElement|undefined){return this.owner(focused,o=>o.pointer==='WhenFocused')??(this.engaged&&this.entries.get(this.engaged)?.pointer==='WhenEngaged'?this.engaged:undefined)}
 tick=(now:number)=>{
  this.frame=0;let pad:Gamepad|undefined
  try{pad=Array.from(this.win.navigator.getGamepads?.()??[]).find(p=>p?.connected&&p.mapping==='standard')??undefined}catch{}
  if(!pad||!this.doc.hasFocus()){this.held.clear();this.clearCursor();return}
  const elapsed=Math.min(50,now-this.last||16);this.last=now
  const focused=this.focused(),pressed=new Set(pad.buttons.flatMap((b,i)=>b.pressed?[i]:[])),newPress=(n:number)=>pressed.has(n)&&!this.held.has(n)
  if(this.engaged&&(!eligible(this.engaged)||!this.engaged.contains(focused??null)))this.change(undefined)
  if(newPress(1)){this.clearCursor();this.change(undefined)}
  else if(newPress(0)){
   const owner=this.owner(focused,o=>o.enabled===true)
   if(owner&&this.engaged!==owner){beginDeviceFocusInput('keyboard',this.doc);this.change(owner)}
   else if(this.cursor){beginDeviceFocusInput('pointer',this.doc);const el=this.doc.elementFromPoint(this.position.x,this.position.y);if(el instanceof HTMLElement&&this.pointerMode(focused)?.contains(el)){this.pressTarget=el;this.emitPointer(el,'pointerdown',1)}}
   else if(focused&&eligible(focused)&&focused.matches(focusable)){beginDeviceFocusInput('keyboard',this.doc);focused.click()}
  }
  const ax=gamepadPoint(pad.axes[0]??0),ay=gamepadPoint(pad.axes[1]??0)
  const pointer=this.pointerMode(this.focused())
  if(pointer&&eligible(pointer)){
   const r=pointer.getBoundingClientRect()
   if(!this.cursor){this.cursor=this.doc.createElement('span');this.cursor.className='win-gamepad-cursor';this.cursor.setAttribute('aria-hidden','true');this.doc.body.append(this.cursor);this.position={x:(r.left+r.right)/2,y:(r.top+r.bottom)/2}}
   this.position.x=Math.max(r.left,Math.min(r.right-1,this.position.x+ax*elapsed*.55));this.position.y=Math.max(r.top,Math.min(r.bottom-1,this.position.y+ay*elapsed*.55))
   this.cursor.style.left=this.position.x+'px';this.cursor.style.top=this.position.y+'px'
   const hit=this.doc.elementFromPoint(this.position.x,this.position.y)
   if(hit instanceof HTMLElement&&pointer.contains(hit)&&(ax||ay))this.emitPointer(this.pressTarget??hit,'pointermove',this.pressTarget?1:0)
   if(this.pressTarget&&!pressed.has(0)&&this.held.has(0)){beginDeviceFocusInput('pointer',this.doc);const target=this.pressTarget;this.pressTarget=undefined;this.emitPointer(target,'pointerup',0);if(hit instanceof HTMLElement&&target.contains(hit))target.click()}
  }else{
   this.clearCursor()
   const dir:XYDirection|undefined=pressed.has(12)||ay<-.55?'Up':pressed.has(13)||ay>.55?'Down':pressed.has(14)||ax<-.55?'Left':pressed.has(15)||ax>.55?'Right':undefined
   if(dir&&(this.direction!==dir||now>=this.repeatAt)){
    this.repeatAt=now+(this.direction===dir?100:350);this.direction=dir
    const from=this.focused()
    beginDeviceFocusInput('keyboard',this.doc)
    if(from&&this.engaged){
     // Engaged interactive controls retain arrow navigation. Synthetic events
     // are app-level only, so browser/OS trusted native actions remain limited.
     from.dispatchEvent(new KeyboardEvent('keydown',{key:'Arrow'+dir,bubbles:true,cancelable:true}))
    }else if(from){
     const scope=from.closest('[data-winui-fe-xy="enabled"]')??this.doc.body
     const next=resolveFrameworkDirectionalTarget(from,scope,dir,scope!==this.doc.body);if(next)focusWithKeyboardVisual(next)
    }else {const next=Array.from(this.doc.querySelectorAll<HTMLElement>(focusable)).find(eligible);if(next)focusWithKeyboardVisual(next)}
   }else if(!dir)this.direction=undefined
  }
  this.held=pressed;this.schedule()
 }
 dispose(){this.abort.abort();if(this.frame)this.win.cancelAnimationFrame(this.frame);this.change(undefined);this.clearCursor()}
}
export function syncFrameworkGamepad(root:Element,options?:Options){
 if(!(root instanceof HTMLElement))return
 let service=documents.get(root.ownerDocument)
 if(options){if(!service){service=new Gamepads(root.ownerDocument);documents.set(root.ownerDocument,service)}service.sync(root,options)}
 else if(service){service.remove(root);if(!service.entries.size){service.dispose();documents.delete(root.ownerDocument)}}
}


