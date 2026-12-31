/** App-level Pointer Events manipulation recognizer; System keeps native scrolling. */
const values:Record<string,number>={None:0,TranslateX:1,TranslateY:2,TranslateRailsX:4,TranslateRailsY:8,Rotate:16,Scale:32,TranslateInertia:64,RotateInertia:128,ScaleInertia:256,All:65535,System:65536}
const maskOf=(v:unknown)=>typeof v==='number'?v:String(v??'System').split(/[ ,|]+/).reduce((mask,name)=>mask|(values[name]??0),0)
type Point={X:number;Y:number}
type Delta={Translation:Point;Rotation:number;Scale:number;Expansion:number}
type Sample={center:Point;angle:number;distance:number;time:number}
type Registration={mode:unknown;dispatch:(name:string,args:Record<string,unknown>)=>void}
const initial=():Delta=>({Translation:{X:0,Y:0},Rotation:0,Scale:1,Expansion:0})
const registrations=new WeakMap<HTMLElement,Controller>()
const custom=(mask:number)=>!!(mask&63)&&!(mask&65536)
class Controller{
 pointer=new Map<number,Point>();previous?:Sample;cumulative=initial();velocities={Linear:{X:0,Y:0},Angular:0,Expansion:0};frame=0;origin?:EventTarget|null;active=false;axis?:'X'|'Y';abort=new AbortController();oldTouchAction:string;mask=0
 constructor(readonly root:HTMLElement,public registration:Registration){
  this.oldTouchAction=root.style.touchAction
  this.update(registration)
  const signal=this.abort.signal,doc=root.ownerDocument
  root.addEventListener('pointerdown',this.down,{capture:true,signal})
  doc.addEventListener('pointermove',this.move,{capture:true,signal})
  doc.addEventListener('pointerup',this.up,{capture:true,signal})
  doc.addEventListener('pointercancel',this.cancel,{capture:true,signal})
  doc.defaultView!.addEventListener('blur',()=>this.complete(),{signal})
 }
 update(registration:Registration){
  this.registration=registration;const mask=maskOf(registration.mode)
  if(this.mask!==mask){this.complete();this.mask=mask}
  this.root.style.touchAction=custom(mask)?'none':this.oldTouchAction
 }
 sample(time:number):Sample{
  const points=[...this.pointer.values()],n=points.length||1
  const center=points.reduce((p,q)=>({X:p.X+q.X/n,Y:p.Y+q.Y/n}),{X:0,Y:0})
  const a=points[0],b=points[1],dx=b&&a?b.X-a.X:0,dy=b&&a?b.Y-a.Y:0
  return {center,angle:Math.atan2(dy,dx)*180/Math.PI,distance:Math.hypot(dx,dy),time}
 }
 event(name:string,delta:Delta=initial(),inertial=false){
  let stop=false;const rect=this.root.getBoundingClientRect(),center=this.previous?.center??{X:rect.left,Y:rect.top}
  const args={OriginalSource:this.origin??this.root,Handled:false,Position:{X:center.X-rect.left,Y:center.Y-rect.top},Delta:delta,Cumulative:this.cumulative,Velocities:this.velocities,IsInertial:inertial,Complete:()=>{stop=true}}
  this.registration.dispatch(name,args);return stop
 }
 down=(e:PointerEvent)=>{
  if(!custom(this.mask)||e.button!==0||this.root.closest('[inert],[aria-hidden=true],[aria-disabled=true]'))return
  for(let el=e.target instanceof HTMLElement?e.target:null;el&&el!==this.root;el=el.parentElement){const nested=registrations.get(el);if(nested&&custom(nested.mask))return}
  if(this.frame)this.complete()
  if(!this.pointer.size){this.active=true;this.origin=e.target;this.cumulative=initial();this.axis=undefined;this.velocities={Linear:{X:0,Y:0},Angular:0,Expansion:0}}
  this.pointer.set(e.pointerId,{X:e.clientX,Y:e.clientY});this.previous=this.sample(e.timeStamp)
  if(this.pointer.size===1){if(this.event('ManipulationStarting')||this.event('ManipulationStarted'))this.complete()}
 }
 move=(e:PointerEvent)=>{
  if(!this.pointer.has(e.pointerId)||!this.previous||!this.active)return
  const previous=this.previous
  this.pointer.set(e.pointerId,{X:e.clientX,Y:e.clientY});const next=this.sample(e.timeStamp),mask=this.mask
  let x=next.center.X-previous.center.X,y=next.center.Y-previous.center.Y
  if(mask&12&&!this.axis&&Math.hypot(x,y)>1)this.axis=Math.abs(x)>=Math.abs(y)?'X':'Y'
  if(!(mask&5)||this.axis==='Y')x=0
  if(!(mask&10)||this.axis==='X')y=0
  const both=this.pointer.size>1&&previous.distance>0&&next.distance>0
  const angle=((next.angle-previous.angle+540)%360)-180
  const delta:Delta={Translation:{X:x,Y:y},Rotation:both&&(mask&16)?angle:0,Scale:both&&(mask&32)?next.distance/previous.distance:1,Expansion:both&&(mask&32)?next.distance-previous.distance:0}
  const dt=Math.max(1,next.time-previous.time)
  this.velocities={Linear:{X:x/dt,Y:y/dt},Angular:delta.Rotation/dt,Expansion:delta.Expansion/dt};this.previous=next
  this.apply(delta)
 }
 apply(delta:Delta,inertial=false){
  this.cumulative={Translation:{X:this.cumulative.Translation.X+delta.Translation.X,Y:this.cumulative.Translation.Y+delta.Translation.Y},Rotation:this.cumulative.Rotation+delta.Rotation,Scale:this.cumulative.Scale*delta.Scale,Expansion:this.cumulative.Expansion+delta.Expansion}
  if(this.event('ManipulationDelta',delta,inertial))this.complete()
 }
 up=(e:PointerEvent)=>{
  if(!this.pointer.has(e.pointerId))return
  this.pointer.delete(e.pointerId)
  if(this.pointer.size){this.previous=this.sample(e.timeStamp);return}
  const v=this.velocities,mask=this.mask
  if(!(mask&448)||!this.previous||e.timeStamp-this.previous.time>100){this.complete();return}
  if(!(mask&64))v.Linear={X:0,Y:0};if(!(mask&128))v.Angular=0;if(!(mask&256))v.Expansion=0
  if(Math.hypot(v.Linear.X,v.Linear.Y,v.Angular,v.Expansion)<.02){this.complete();return}
  if(this.event('ManipulationInertiaStarting',initial(),true)){this.complete();return}
  const begin=performance.now();let last=begin
  const tick=(now:number)=>{
    if(!this.active)return
    const dt=Math.min(32,now-last), decay=Math.exp(-dt/110);last=now
    v.Linear.X*=decay;v.Linear.Y*=decay;v.Angular*=decay;v.Expansion*=decay
    const expansion=v.Expansion*dt,diameter=Math.max(1,(this.previous?.distance??1)+this.cumulative.Expansion)
    this.apply({Translation:{X:v.Linear.X*dt,Y:v.Linear.Y*dt},Rotation:v.Angular*dt,Scale:Math.max(.01,1+expansion/diameter),Expansion:expansion},true)
    if(!this.active)return
    if(now-begin>900||Math.hypot(v.Linear.X,v.Linear.Y,v.Angular,v.Expansion)<.01)this.complete()
    else this.frame=requestAnimationFrame(tick)
  };this.frame=requestAnimationFrame(tick)
 }
 cancel=(e:PointerEvent)=>{if(this.pointer.has(e.pointerId))this.complete()}
 complete(){if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;this.pointer.clear();if(this.active){this.active=false;this.event('ManipulationCompleted')}this.previous=undefined}
 dispose(){this.complete();this.abort.abort();this.root.style.touchAction=this.oldTouchAction}
}
export function syncFrameworkManipulations(root:Element,registration?:Registration){
 if(!(root instanceof HTMLElement))return
 const existing=registrations.get(root)
 if(!registration||!custom(maskOf(registration.mode))){existing?.dispose();registrations.delete(root);return}
 if(existing)existing.update(registration)
 else registrations.set(root,new Controller(root,registration))
}
