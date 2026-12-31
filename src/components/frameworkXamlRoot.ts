/** Web XAML root identity and actual viewport/display metrics, scoped to the app host. */
type ChangedListener=(sender:WebXamlRoot,args:{})=>void
const roots=new WeakMap<HTMLElement,WebXamlRoot>()
export class WebXamlRoot {
 private listeners=new Set<ChangedListener>()
 private observer?:ResizeObserver
 private query?:MediaQueryList
 private last=''
 constructor(readonly Content:HTMLElement){}
 get Size(){return {Width:this.Content.clientWidth,Height:this.Content.clientHeight}}
 get RasterizationScale(){return this.Content.ownerDocument.defaultView?.devicePixelRatio??1}
 get IsHostVisible(){return this.Content.isConnected&&!this.Content.ownerDocument.hidden&&this.Content.getClientRects().length>0}
 private snapshot(){const s=this.Size;return `${s.Width}:${s.Height}:${this.RasterizationScale}:${this.IsHostVisible}`}
 private changed=()=>{const next=this.snapshot();if(next===this.last)return;this.last=next;for(const listener of [...this.listeners])listener(this,{})}
 private rearm=()=>{this.query?.removeEventListener('change',this.rearm);this.query=this.Content.ownerDocument.defaultView?.matchMedia(`(resolution: ${this.RasterizationScale}dppx)`);this.query?.addEventListener('change',this.rearm);this.changed()}
 add_Changed(handler:ChangedListener){
  if(!this.listeners.size){this.last=this.snapshot();this.observer=new ResizeObserver(this.changed);this.observer.observe(this.Content);this.Content.ownerDocument.addEventListener('visibilitychange',this.changed);this.Content.ownerDocument.defaultView?.addEventListener('resize',this.changed);this.rearm()}
  this.listeners.add(handler);return handler
 }
 remove_Changed(handler:ChangedListener){
  this.listeners.delete(handler);if(this.listeners.size)return
  this.observer?.disconnect();this.observer=undefined;this.Content.ownerDocument.removeEventListener('visibilitychange',this.changed);this.Content.ownerDocument.defaultView?.removeEventListener('resize',this.changed);this.query?.removeEventListener('change',this.rearm);this.query=undefined
 }
}
export function webXamlRootFor(element:Element|null,appContainer?:unknown):WebXamlRoot|null {
 if(!element?.isConnected)return null
 const host=element.closest<HTMLElement>('[data-xaml-root]')??(appContainer instanceof HTMLElement?appContainer:element.ownerDocument.documentElement)
 if(!host)return null
 let root=roots.get(host);if(!root){root=new WebXamlRoot(host);roots.set(host,root)}return root
}
