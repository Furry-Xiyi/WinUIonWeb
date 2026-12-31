import './focusVisualRuntime.css'
import { focusElementWithInput, installFocusInput, isKeyboardFocusVisible } from './focusInput'

/** Native UWP/WinUI FocusVisualKind values; the web host defaults to HighVisibility. */
export enum FocusVisualKind { DottedLine = 0, HighVisibility = 1, Reveal = 2 }
type Quad = [number,number,number,number]
const quad=(value:string,fallback:number):Quad=>{
  const n=value.trim().split(/\s+/).map(v=>parseFloat(v)).filter(Number.isFinite)
  if(n.length===4)return n as Quad
  if(n.length===3)return [n[0],n[1],n[2],n[1]]
  if(n.length===2)return [n[0],n[1],n[0],n[1]]
  const v=n.length===1?n[0]:fallback;return [v,v,v,v]
}
const px=(q:Quad)=>q.map(v=>v+'px').join(' ')
const managers=new WeakMap<Document,ReturnType<typeof makeManager>>()
let kind=FocusVisualKind.HighVisibility
const isHtml=(e:Element|null):e is HTMLElement=>!!e&&e.namespaceURI==='http://www.w3.org/1999/xhtml'
const focusOwner=(e:HTMLElement)=>{
  // A compound control (ComboBox/Rating/Slider) owns its explicitly configured
  // focus visual even when its actual tab stop is an inner input.
  const candidate=e.closest<HTMLElement>('[data-winui-fe-focus-kind],[data-winui-fe-customfocus],[data-winui-fe-systemfocus="off"]')
  // A layout is not a focus scope: merely placing buttons in a marked panel
  // must not opt those children in. Compound input roots still own their tab stop.
  return candidate&&(candidate===e||!candidate.matches('.win-grid,.win-stack-panel,.win-border,.win-page,.win-scroll-viewer,.win-canvas,.win-relative-panel,.win-wrap-panel'))?candidate:e
}
function makeManager(doc:Document){
  const win=doc.defaultView!
  let layer:HTMLElement|undefined, inner:HTMLElement|undefined, halo:HTMLElement|undefined, beam:HTMLElement|undefined
  let owner:HTMLElement|undefined,target:HTMLElement|undefined
  let sweep:Animation|undefined, sweepIntensity:Animation|undefined, pulse:Animation|undefined
  let frame=0,prior:{x:number;y:number}|undefined,lastFocused:HTMLElement|undefined
  const forced=win.matchMedia('(forced-colors: active)')
  const reduced=win.matchMedia('(prefers-reduced-motion: reduce)')
  const resize=new ResizeObserver(schedule)
  let observations:MutationObserver|undefined
  function removeMarks(){
    target?.removeAttribute('data-winui-focus-overlay-target')
    owner?.removeAttribute('data-winui-focus-overlay-owner')
    if(owner)resize.unobserve(owner)
    observations?.disconnect();observations=undefined
    target=owner=undefined
  }
  function stopLighting(){sweep?.cancel();sweepIntensity?.cancel();pulse?.cancel();sweep=sweepIntensity=pulse=undefined;if(beam)beam.hidden=true}
  function hide(){
    stopLighting()
    removeMarks()
    if(layer)layer.hidden=true
  }
  function ensure(){
    if(layer)return
    layer=doc.createElement('div');layer.className='win-system-reveal-focus';layer.setAttribute('aria-hidden','true')
    halo=doc.createElement('span');halo.className='win-system-reveal-focus-glow'
    beam=doc.createElement('span');beam.className='win-system-reveal-focus-travel';beam.hidden=true
    inner=doc.createElement('span');inner.className='win-system-reveal-focus-secondary'
    layer.append(halo,beam,inner);doc.body.append(layer)
  }
  function schedule(){if(!frame)frame=win.requestAnimationFrame(update)}
  function update(){
    frame=0
    const active=doc.activeElement
    if(!isHtml(active)||!active.isConnected||active===doc.body||doc.hidden||forced.matches||!doc.hasFocus()||
       !active.closest('[data-winui-fe-focus-registered], [class*=win-]')||
       !isKeyboardFocusVisible(active)){hide();return}
    const host=focusOwner(active)
    const rect=host.getBoundingClientRect()
    const center={x:rect.left+rect.width/2,y:rect.top+rect.height/2}
    const previous=lastFocused!==active?prior:undefined
    prior=center;lastFocused=active
    const localKind=host.getAttribute('data-winui-fe-focus-kind')
    const mode=(localKind&&FocusVisualKind[localKind as keyof typeof FocusVisualKind]!==undefined)?FocusVisualKind[localKind as keyof typeof FocusVisualKind] as FocusVisualKind:kind
    if(host.closest('[inert],[data-winui-fe-systemfocus="off"]')||active.matches(':disabled')||
      (mode===FocusVisualKind.HighVisibility&&!host.hasAttribute('data-winui-fe-customfocus'))){hide();return}
    if(rect.width<=0||rect.height<=0||rect.right<=0||rect.bottom<=0||rect.top>=win.innerHeight||rect.left>=win.innerWidth){hide();return}
    ensure()
    if(!layer||!inner||!halo||!beam)return
    const st=win.getComputedStyle(host)
    const get=(name:string)=>st.getPropertyValue(name).trim()
    const primary=quad(get('--winui-fe-focus-primary-width'),2).map(n=>Math.max(0,n)) as Quad
    const secondary=quad(get('--winui-fe-focus-secondary-width'),1).map(n=>Math.max(0,n)) as Quad
    const margins=quad(get('--winui-fe-focus-insets'),-3)
    const isReveal=mode===FocusVisualKind.Reveal
    const primaryColor=get('--winui-fe-focus-primary')||(isReveal?get('--SystemControlRevealFocusVisualBrush'):get('--SystemControlFocusVisualPrimaryBrush'))||(isReveal?'#0078d4':'#000')
    const secondaryColor=get('--winui-fe-focus-secondary')||get('--SystemControlFocusVisualSecondaryBrush')||'#fff'
    const glowColor=primaryColor==='transparent'||primaryColor==='rgba(0, 0, 0, 0)'?get('--SystemControlRevealFocusVisualBrush')||st.color:primaryColor
    const x=rect.left+margins[3],y=rect.top+margins[0],w=Math.max(0,rect.width-margins[1]-margins[3]),h=Math.max(0,rect.height-margins[0]-margins[2])
    if(w<=0||h<=0){hide();return}
    const r=quad(st.borderRadius,0).map((v,i)=>Math.max(0,v-(margins[i]+margins[(i+3)%4])/2)) as Quad
    const changed=target!==active||owner!==host
    if(changed){
      removeMarks()
      target=active;owner=host
      active.setAttribute('data-winui-focus-overlay-target','')
      host.setAttribute('data-winui-focus-overlay-owner','')
      resize.observe(host)
      observations=new MutationObserver(schedule)
      observations.observe(host,{attributes:true,attributeFilter:['style','class','data-winui-fe-customfocus','data-winui-fe-systemfocus','data-winui-fe-focus-kind']})
    }
    const enteredReveal=isReveal&&(changed||layer.dataset.kind!=='Reveal')
    if(changed||!isReveal||enteredReveal||reduced.matches)stopLighting()
    layer.hidden=false
    layer.dataset.kind=FocusVisualKind[mode]
    Object.assign(layer.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px',borderRadius:px(r),borderWidth:px(primary),borderColor:primaryColor})
    inner.style.borderWidth=px(secondary);inner.style.borderColor=secondaryColor
    const innerRadius=r.map((v,i)=>Math.max(0,v-Math.max(primary[i],primary[(i+3)%4]))) as Quad
    inner.style.borderRadius=px(innerRadius)
    layer.style.setProperty('--win-focus-glow-color',glowColor)
    layer.style.setProperty('--win-focus-glow-width',Math.max(...primary)*3+'px')
    halo.hidden=!isReveal||Math.max(...primary)===0
    if(!halo.hidden&&!reduced.matches){
      // WinUI uses a once-only directional light when focus moves, and ambient
      // intensity breathing while resting. Do not animate a perimeter angle:
      // removing that effect snapped back to the underlying angle every time.
      if(!pulse)pulse=halo.animate([{opacity:.3},{opacity:.65},{opacity:.3}],{delay:2000,duration:6000,easing:'ease-in-out',iterations:Infinity,fill:'backwards'})
      if(enteredReveal&&previous){
        const dx=center.x-previous.x,dy=center.y-previous.y
        const horizontal=Math.abs(dx)>Math.abs(dy),length=Math.max(rect.width,rect.height)*2
        const distance=horizontal?rect.width:rect.height
        if((dx!==0||dy!==0)&&distance>70){
          const startX=w/2-(horizontal?Math.sign(dx)*(length+w/2):0)
          const startY=h/2-(!horizontal?Math.sign(dy)*(length+h/2):0)
          beam.hidden=false
          const duration=distance/700*1000
          // The projected highlight comes in from the prior control and ends
          // at the target's center. Fade it into the ambient glow, rather than
          // removing a visible spotlight and resetting its position.
          beam.style.setProperty('--win-focus-travel-radius',Math.max(w,h)*.8+'px')
          const animation=beam.animate([
            {'--win-focus-travel-x':startX+'px','--win-focus-travel-y':startY+'px'},
            {'--win-focus-travel-x':w/2+'px','--win-focus-travel-y':h/2+'px'},
          ],{duration:Math.max(duration,80),easing:'cubic-bezier(.17,.8,.33,.99)',fill:'both'})
          sweep=animation
          // Native spotlight intensity rises independently of position; finish
          // by dissolving into the persistent ambient light without a jump.
          const intensity=beam.animate([{opacity:.3,offset:0},{opacity:.6,offset:.1245},{opacity:.3,offset:.6225},{opacity:0,offset:1}],{duration:Math.max(duration,80),fill:'both'})
          sweepIntensity=intensity
          animation.onfinish=()=>{if(sweep===animation&&beam){beam.hidden=true;sweep=sweepIntensity=undefined;intensity.cancel();animation.cancel()}}
        }
      }
    }else stopLighting()
    inner.hidden=mode===FocusVisualKind.DottedLine||Math.max(...secondary)===0
  }
  doc.addEventListener('keydown',schedule,true)
  doc.addEventListener('pointerdown',()=>{prior=undefined;lastFocused=undefined;schedule()},true)
  doc.addEventListener('winui-focus-input-changed',schedule)
  doc.addEventListener('focusin',schedule,true)
  doc.addEventListener('focusout',schedule,true)
  win.addEventListener('blur',()=>{prior=undefined;lastFocused=undefined;hide()})
  win.addEventListener('focus',schedule)
  win.addEventListener('scroll',schedule,{capture:true,passive:true})
  win.addEventListener('resize',schedule)
  forced.addEventListener('change',schedule)
  reduced.addEventListener('change',schedule)
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden){prior=undefined;lastFocused=undefined;hide()}else schedule()})
  return {schedule,refresh(root:HTMLElement){if(root===owner||root.contains(doc.activeElement))schedule()}}
}
function manager(doc:Document){
  let m=managers.get(doc)
  if(!m){m=makeManager(doc);managers.set(doc,m)}
  return m
}
export function installFocusVisuals(doc=typeof document==='undefined'?undefined:document){if(doc?.defaultView){installFocusInput(doc);manager(doc)}}
export function refreshFrameworkFocusVisual(root:HTMLElement,registered:boolean){
  root.toggleAttribute('data-winui-fe-focus-registered',registered)
  managers.get(root.ownerDocument)?.refresh(root)
}
export function focusWithKeyboardVisual(element:HTMLElement){
  installFocusVisuals(element.ownerDocument)
  focusElementWithInput(element,'keyboard',false)
  manager(element.ownerDocument).schedule()
}
/** The same app-level opt-in as Application.Current.FocusVisualKind. */
export class Application {
  static readonly Current=new Application()
  get FocusVisualKind(){return kind}
  set FocusVisualKind(value:FocusVisualKind|string){
    const next=typeof value==='string'?FocusVisualKind[value as keyof typeof FocusVisualKind]:value
    if(typeof next!=='number'||!(next in FocusVisualKind))return
    kind=next
    if(typeof document!=='undefined'){installFocusVisuals(document);manager(document).schedule()}
  }
}

