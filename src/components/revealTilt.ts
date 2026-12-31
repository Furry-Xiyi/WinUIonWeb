// PointerDown/PointerUpThemeAnimation: Microsoft UI XAML 3c5c965,
// ThemeAnimations.cpp, PointerAnimationUsingKeyFrames.cpp, PlaneProjection.h.
// XAML projection is right-handed; invert its X/Y rotation signs for CSS.
import { contactContains, pressBounds, setPressBounds, clearPressBounds, registerPressContact } from './pressContact'
type Point = {x:number;y:number;width:number;height:number}
export const revealPressBounds = pressBounds
export const revealPressContains = (root:HTMLElement|null|undefined,x:number,y:number):boolean|undefined=>
  pressBounds(root) ? contactContains(root,x,y) : undefined
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const maxAngle=(size:number)=>size>925?0:Math.max(0,-.00000007*size**3+.00015904*size**2-.12506463*size+35.27311191)
export function revealTiltValues(x:number,y:number,width:number,height:number){
  const dx=clamp(x)-.5,dy=clamp(y)-.5
  return {rx:-maxAngle(height)*dy,ry:maxAngle(width)*dx,scale:1-.03*(1-Math.abs(dx)-Math.abs(dy))}
}
const identity='perspective(999px) rotateY(0deg) rotateX(0deg) scale(1)'
const transform=(p:Point)=>{
  const {rx,ry,scale}=revealTiltValues(p.x,p.y,p.width,p.height)
  return `perspective(999px) rotateY(${ry}deg) rotateX(${rx}deg) scale(${scale})`
}
export function connectRevealTilt(root:HTMLElement){
  const abort=new AbortController()
  const unregisterContact=registerPressContact(root)
  let pointer:number|undefined
  let inside=false
  let point:Point|undefined
  let effect:Animation|undefined
  let visual=identity
  let active=false
  let enabled=false
  let endedPointer=false
  let rejectedPointer=false
  const reduced=root.ownerDocument.defaultView!.matchMedia('(prefers-reduced-motion: reduce)')
  function cancel(){effect?.cancel();effect=undefined;visual=identity;active=false;clearPressBounds(root)}
  const onDown=(e:PointerEvent)=>{
    if(e.button!==0||!e.isPrimary||root.matches(':disabled,[aria-disabled=true]'))return
    // Neither overflow decorations nor a still-returning projection may
    // enlarge the logical click rectangle. Only a genuine inside hit starts.
    const prior=pressBounds(root)??root.getBoundingClientRect()
    rejectedPointer=e.clientX<prior.left||e.clientX>prior.right||e.clientY<prior.top||e.clientY>prior.bottom
    if(rejectedPointer){e.preventDefault();e.stopImmediatePropagation();return}
    cancel();endedPointer=false
    const r=root.getBoundingClientRect()
    if(r.width<=0||r.height<=0)return
    // Freeze the physical hit region and press origin before the visual tilts.
    setPressBounds(root,{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height})
    pointer=e.pointerId;inside=true;point={x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height),width:root.offsetWidth,height:root.offsetHeight}
    // Capture on every Reveal button so visual-only hit-test changes cannot
    // redirect the held pointer. Components may already have captured it.
    queueMicrotask(()=>{if(pointer===e.pointerId&&!root.hasPointerCapture(e.pointerId)){try{root.setPointerCapture(e.pointerId)}catch{}}})
  }
  const onMove=(e:PointerEvent)=>{
    if(pointer!==e.pointerId)return
    const rect=pressBounds(root)
    if(!rect)return
    const nextInside=contactContains(root,e.clientX,e.clientY)
    if(nextInside&&!inside)point={x:clamp((e.clientX-rect.left)/(rect.right-rect.left)),y:clamp((e.clientY-rect.top)/(rect.bottom-rect.top)),width:root.offsetWidth,height:root.offsetHeight}
    inside=nextInside
    if(enabled&&!reduced.matches) setActive(inside)
  }
  const onEnd=(e:PointerEvent)=>{
    if(pointer!==e.pointerId)return
    pointer=undefined;inside=false;point=undefined;endedPointer=true
    // Pointer-up can update a component's Vue state before its bubbling
    // handler reaches the document (or stop propagation entirely). End the
    // actual press here, independently of the reactive visual-state update.
    setActive(false)
    if(!effect)clearPressBounds(root)
  }
  const guardBoundary=(e:PointerEvent)=>{
    if(!e.isPrimary)return
    const r=pressBounds(root)??root.getBoundingClientRect()
    const hit=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
    if(pointer!==e.pointerId){
      if(pointer!==undefined){e.stopImmediatePropagation();return}
      if(e.type==='pointerenter'&&!hit)e.stopImmediatePropagation()
      return
    }
    // Ignore native boundary events produced by a transformed silhouette,
    // not by real movement across the untransformed hit rectangle.
    if((e.type==='pointerleave'&&hit===true)||(e.type==='pointerenter'&&hit===false))e.stopImmediatePropagation()
  }
  root.addEventListener('pointerleave',guardBoundary,{capture:true,signal:abort.signal})
  root.addEventListener('pointerenter',guardBoundary,{capture:true,signal:abort.signal})
  root.addEventListener('pointerdown',onDown,{capture:true,signal:abort.signal})
  root.addEventListener('click',e=>{if(rejectedPointer&&e.detail>0){rejectedPointer=false;e.preventDefault();e.stopImmediatePropagation()}},{capture:true,signal:abort.signal})
  root.ownerDocument.addEventListener('pointermove',onMove,{capture:true,passive:true,signal:abort.signal})
  root.ownerDocument.addEventListener('pointerup',onEnd,{capture:true,passive:true,signal:abort.signal})
  root.ownerDocument.addEventListener('pointercancel',onEnd,{capture:true,passive:true,signal:abort.signal})
  root.addEventListener('lostpointercapture',e=>{if(e.target===root)onEnd(e)},{signal:abort.signal})
  root.addEventListener('keydown',()=>{endedPointer=false},{capture:true,signal:abort.signal})
  root.ownerDocument.defaultView!.addEventListener('blur',()=>{pointer=undefined;inside=false;point=undefined;cancel()},{signal:abort.signal})
  const onMotion=()=>{if(reduced.matches)cancel()}
  reduced.addEventListener('change',onMotion)
  function startOnTimeline(animation:Animation){
    // Web Animations normally leaves startTime pending until the browser
    // presents a frame. On a busy renderer this can add an entire frame (or
    // more) on top of the prescribed hold/release duration. Anchor the
    // animation to the current document timeline at the input event.
    const time=root.ownerDocument.timeline.currentTime
    if(typeof time==='number' && Number.isFinite(time))animation.startTime=time
    return animation
  }
  function setActive(pressed:boolean){
      if(pressed===active)return
      const old=visual
      effect?.cancel();effect=undefined
      active=pressed
      if(pressed){
        const r=root.getBoundingClientRect()
        if(!pressBounds(root))setPressBounds(root,{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height})
        // Keyboard and non-pointer input use centered 97% scale.
        visual=transform(point??{x:.5,y:.5,width:root.offsetWidth,height:root.offsetHeight})
        effect=startOnTimeline(root.animate([{transform:visual,composite:'add'},{transform:visual,composite:'add'}],{delay:10,duration:1,fill:'forwards'}))
      }else{
        visual=identity
        // Native release holds for 150ms then eases back over 200ms.
        effect=startOnTimeline(root.animate([{transform:old,offset:0,easing:'linear',composite:'add'},{transform:old,offset:150/350,easing:'cubic-bezier(.1,.25,.75,.9)',composite:'add'},{transform:identity,offset:1,composite:'add'}],{duration:350,fill:'forwards'}))
        const release=effect
        release.onfinish=()=>{if(effect===release&&!active){release.cancel();effect=undefined;if(pointer===undefined)clearPressBounds(root)}}
      }
  }
  return {
    update(pressed:boolean,allow:boolean){
      enabled=allow
      if(!enabled||reduced.matches||!root.animate){cancel();return}
      // Ignore stale Pressed state until the release is observed by Vue.
      if(endedPointer){if(pressed)return;endedPointer=false}
      // Ignore false exits from the tilted silhouette while held inside.
      if(pointer!==undefined)pressed=inside
      setActive(pressed)
    },
    dispose(){unregisterContact();abort.abort();reduced.removeEventListener('change',onMotion);cancel()}
  }
}
