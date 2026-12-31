/** Document-scoped access-key display; native OS/menu accelerators remain host-owned. */
type Options={key?:string;scope?:boolean;exit?:boolean;placement?:string;horizontal?:number;vertical?:number;scopeOwner?:()=>unknown;target?:()=>unknown;invoke?:(args:Record<string,unknown>)=>void}
type Entry={root:HTMLElement;options:Options}
const documents=new WeakMap<Document,AccessKeys>()
const focusable='button,input:not([type=hidden]),textarea,select,a[href],[role=button],[role=menuitem],[tabindex],[contenteditable=true]'
function elementOf(v:unknown):HTMLElement|undefined{
 const obj=v as {Element?:unknown;$el?:unknown}|null
 const el=v instanceof HTMLElement?v:obj?.Element??obj?.$el
 return el instanceof HTMLElement&&el.isConnected?el:undefined
}
function visible(el:HTMLElement){
 const r=el.getBoundingClientRect()
 return el.isConnected&&!el.closest('[inert],[aria-hidden=true],[data-winui-fe-collapsed]')&&!el.matches(':disabled,[aria-disabled=true]')&&getComputedStyle(el).visibility==='visible'&&r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight
}
class AccessKeys{
 entries=new Map<HTMLElement,Entry>(); abort=new AbortController(); shown=false; scope:HTMLElement|undefined; prefix=''; altOnly=false; badges=new Map<HTMLElement,HTMLSpanElement>();frame=0
 constructor(readonly doc:Document){
  const win=doc.defaultView!,signal=this.abort.signal
  doc.addEventListener('keydown',this.down,{capture:true,signal});doc.addEventListener('keyup',this.up,{capture:true,signal})
  doc.addEventListener('pointerdown',()=>this.hide(),{capture:true,signal});win.addEventListener('blur',()=>this.hide(),{signal})
  doc.addEventListener('scroll',()=>this.schedule(),{capture:true,passive:true,signal});win.addEventListener('resize',()=>this.schedule(),{signal})
 }
 owner(entry:Entry){
  const explicit=elementOf(entry.options.scopeOwner?.());if(explicit&&explicit!==entry.root)return explicit
  for(let el=entry.root.parentElement;el;el=el.parentElement)if(this.entries.get(el)?.options.scope)return el
 }
 candidates(){return [...this.entries.values()].filter(e=>e.options.key&&this.owner(e)===this.scope&&visible(e.root)&&e.options.key.startsWith(this.prefix))}
 hide(){this.shown=false;this.scope=undefined;this.prefix='';this.altOnly=false;this.clear()}
 clear(){for(const badge of this.badges.values())badge.remove();this.badges.clear()}
 schedule(){if(this.shown&&!this.frame)this.frame=this.doc.defaultView!.requestAnimationFrame(()=>{this.frame=0;this.draw()})}
 inherited(e:Entry,key:'placement'|'horizontal'|'vertical'){for(let el:HTMLElement|null=e.root;el;el=el.parentElement){const item=this.entries.get(el)?.options[key];if(item!==undefined)return item}}
 draw(){
  if(!this.shown)return
  if(this.scope&&!visible(this.scope)){this.scope=undefined;this.prefix=''}
  this.clear();const viewport=this.doc.documentElement
  const occupied:DOMRect[]=[]
  for(const entry of this.candidates()){
   const target=elementOf(entry.options.target?.())??entry.root
   if(!visible(target))continue
   const mode=String(this.inherited(entry,'placement')??'Auto');if(mode==='Hidden')continue
   const r=target.getBoundingClientRect(),badge=this.doc.createElement('span');badge.className='win-keytip';badge.setAttribute('aria-hidden','true');badge.textContent=entry.options.key!
   const css=getComputedStyle(target);badge.style.background=css.getPropertyValue('--ToolTipBackgroundThemeBrush').trim()||css.getPropertyValue('--SolidBackgroundFillColorBaseBrush').trim()||'#f9f9f9';badge.style.color=css.getPropertyValue('--TextFillColorPrimaryBrush').trim()||css.color
   this.doc.body.append(badge);this.badges.set(entry.root,badge)
   const w=badge.offsetWidth,h=badge.offsetHeight
   let x=r.left+(r.width-w)/2,y=r.bottom+2
   if(mode==='Top')y=r.top-h-2
   if(mode==='Left'){x=r.left-w-2;y=r.top+(r.height-h)/2}
   if(mode==='Right'){x=r.right+2;y=r.top+(r.height-h)/2}
   if(mode==='Center')y=r.top+(r.height-h)/2
   if(mode==='Auto'&&y+h>viewport.clientHeight)y=r.top-h-2
   x+=Number(this.inherited(entry,'horizontal')??0);y+=Number(this.inherited(entry,'vertical')??0)
   x=Math.min(Math.max(0,x),Math.max(0,viewport.clientWidth-w));y=Math.min(Math.max(0,y),Math.max(0,viewport.clientHeight-h))
   for(const old of occupied)if(x<old.right&&x+w>old.left&&y<old.bottom&&y+h>old.top)y=Math.min(old.bottom+1,viewport.clientHeight-h)
   badge.style.left=x+'px';badge.style.top=y+'px';occupied.push(new DOMRect(x,y,w,h))
  }
 }
 down=(event:KeyboardEvent)=>{
  if(event.isComposing||event.ctrlKey||event.metaKey||event.shiftKey||![...this.entries.values()].some(e=>e.options.key&&visible(e.root)))return
  if(event.key==='Alt'){if(!event.repeat){this.altOnly=true;event.preventDefault()}return}
  if(!this.shown&&!event.altKey)return
  this.altOnly=false
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(this.scope){const entry=this.entries.get(this.scope);this.scope=entry?this.owner(entry):undefined;this.prefix='';this.draw()}else this.hide();return}
  if(!/^[a-z0-9]$/i.test(event.key)){this.hide();return}
  if(!this.shown){this.shown=true;this.scope=undefined;this.prefix=''}
  const prefix=this.prefix+event.key.toUpperCase(),choices=this.candidates().filter(e=>e.options.key!.startsWith(prefix))
  if(!choices.length){this.hide();return}
  event.preventDefault();event.stopImmediatePropagation();this.prefix=prefix
  const exact=choices.filter(e=>e.options.key===prefix)
  if(exact.length===1&&choices.length===1){
   const entry=exact[0]!,args={OriginalSource:entry.root,Handled:false}
   if(entry.options.scope){this.scope=entry.root;this.prefix='';entry.options.invoke?.(args);if(!args.Handled&&entry.root.matches('button,[role=button],[role=menuitem]'))entry.root.click();this.draw();this.schedule();return}
   entry.options.invoke?.(args)
   if(!args.Handled){const el=entry.root.matches(focusable)?entry.root:entry.root.querySelector<HTMLElement>(focusable)??entry.root;if(el.matches('input,textarea,select,[contenteditable=true]'))el.focus();else el.click()}
   this.prefix='';if(entry.options.exit!==false)this.hide();else this.schedule()
  }else this.draw()
 }
 up=(event:KeyboardEvent)=>{if(event.key==='Alt'&&this.altOnly){event.preventDefault();this.altOnly=false;if(this.shown)this.hide();else{this.shown=true;this.draw()}}}
 dispose(){this.hide();this.abort.abort();if(this.frame)this.doc.defaultView!.cancelAnimationFrame(this.frame)}
}
export function syncFrameworkAccessKeys(root:Element,options?:Options){
 if(!(root instanceof HTMLElement))return
 let service=documents.get(root.ownerDocument)
 if(options){if(!service){service=new AccessKeys(root.ownerDocument);documents.set(root.ownerDocument,service)};service.entries.set(root,{root,options});service.schedule()}
 else if(service){service.entries.delete(root);if(!service.entries.size){service.dispose();documents.delete(root.ownerDocument)}else service.schedule()}
}
