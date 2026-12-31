import {contextRequestPoint} from './pointerInput'
export type FrameworkContextFlyout={ShowAt:(target:Element,options?:Record<string,unknown>)=>unknown;Hide?:()=>void}
type Entry={controller:FrameworkContextFlyout,listener:(event:Event)=>void}
const contexts=new WeakMap<Element,Entry>()
export function syncFrameworkContextFlyout(root:Element,controller?:FrameworkContextFlyout){
 const previous=contexts.get(root)
 if(previous?.controller===controller)return
 if(previous){root.removeEventListener('contextmenu',previous.listener);previous.controller.Hide?.();contexts.delete(root);root.removeAttribute('data-winui-context-flyout')}
 if(!controller)return
 const listener=(incoming:Event)=>{
  if(incoming.defaultPrevented||!(incoming instanceof MouseEvent)||root.closest('[inert],[aria-disabled=true]'))return
  incoming.preventDefault()
  incoming.stopPropagation()
  void controller.ShowAt(root,{ContextPoint:contextRequestPoint(incoming,root)})
 }
 root.setAttribute('data-winui-context-flyout','')
 contexts.set(root,{controller,listener})
 root.addEventListener('contextmenu',listener)
}
