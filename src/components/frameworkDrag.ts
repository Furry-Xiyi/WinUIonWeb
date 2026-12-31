/** Browser/desktop transfer events. Never access the clipboard or files
 * unless a real drag target handler explicitly requests dropped data. */
export type DragHandler=(name:string,args:Record<string,unknown>)=>void
const operation=(value:unknown):'none'|'copy'|'move'|'link'=>{
 const v=String(value).toLowerCase()
 return v==='1'||v==='copy'?'copy':v==='2'||v==='move'?'move':v==='4'||v==='link'?'link':'none'
}
const allowed=(value:unknown):DataTransfer['effectAllowed']=>{
 const n=typeof value==='number'?value:undefined
 return n===3?'copyMove':n===5?'copyLink':n===6?'linkMove':n===7?'all':operation(value)
}
const current=new WeakMap<Element,{handler:DragHandler;cleanup:()=>void}>()
const formatTypes:Record<string,string>={Text:'text/plain',Html:'text/html',WebLink:'text/uri-list',StorageItems:'Files'}
function dataView(transfer:DataTransfer){
 const types=Array.from(transfer.types)
 return {
  AvailableFormats:types.map(t=>Object.entries(formatTypes).find(([,mime])=>mime===t)?.[0]??t),
  Contains:(format:string)=>types.includes(formatTypes[format]??format),
  GetTextAsync:()=>Promise.resolve(transfer.getData('text/plain')),
  GetHtmlFormatAsync:()=>Promise.resolve(transfer.getData('text/html')),
  GetWebLinkAsync:()=>Promise.resolve(transfer.getData('text/uri-list')),
  GetStorageItemsAsync:()=>Promise.resolve(Array.from(transfer.files)),
 }
}
export function syncFrameworkDrag(root:Element,handler?:DragHandler){
 const old=current.get(root)
 if(!handler||!root.hasAttribute('data-winui-fe-drag')&&!root.hasAttribute('data-winui-fe-drop')){
  old?.cleanup();current.delete(root);return
 }
 if(old){old.handler=handler;return}
 let accepted:'none'|'copy'|'move'|'link'='none'
 const listeners:Record<string,(e:DragEvent)=>void>={}
 const listen=(name:string,callback:(e:DragEvent)=>void)=>{listeners[name]=callback;root.addEventListener(name,callback as EventListener)}
 const raise=(name:string,args:Record<string,unknown>)=>current.get(root)?.handler(name,args)
 const isOwner=(e:DragEvent,attr:string)=>e.target instanceof Element&&e.target.closest('['+attr+']')===root
 listen('dragstart',e=>{
  if(!isOwner(e,'data-winui-fe-drag')||!e.dataTransfer)return
  const tr=e.dataTransfer
  const data={RequestedOperation:'Copy' as unknown,SetText:(s:string)=>tr.setData('text/plain',String(s)),SetHtmlFormat:(s:string)=>tr.setData('text/html',String(s)),SetWebLink:(s:string)=>tr.setData('text/uri-list',String(s))}
  const args={Data:data,AllowedOperations:undefined as unknown,Cancel:false,Handled:false,OriginalEvent:e,OriginalSource:root}
  raise('DragStarting',args)
  if(args.Cancel){e.preventDefault();return}
  tr.effectAllowed=allowed(args.AllowedOperations??data.RequestedOperation)
  if(args.Handled)e.stopPropagation()
 })
 listen('dragend',e=>{
  if(!isOwner(e,'data-winui-fe-drag'))return
  raise('DropCompleted',{DropResult:operation(e.dataTransfer?.dropEffect),OriginalSource:root,OriginalEvent:e})
 })
 const target=(e:DragEvent,name:string)=>{
  if(!isOwner(e,'data-winui-fe-drop')||!e.dataTransfer)return
  const tr=e.dataTransfer
  if(name==='Drop'&&accepted==='none')return
  const args={DataView:dataView(tr),AcceptedOperation:name==='DragEnter'?'None':accepted as unknown,AllowedOperations:tr.effectAllowed,Handled:false,OriginalSource:root,OriginalEvent:e,
   GetPosition:(relativeTo?:HTMLElement)=>{const rect=relativeTo?.getBoundingClientRect()??root.getBoundingClientRect();return {X:e.clientX-rect.left,Y:e.clientY-rect.top}}}
  raise(name,args)
  if(name==='DragEnter'||name==='DragOver'){accepted=operation(args.AcceptedOperation);if(accepted!=='none'){e.preventDefault();tr.dropEffect=accepted}}
  if(name==='Drop'&&accepted!=='none')e.preventDefault()
  if(name==='Drop'||name==='DragLeave')accepted='none'
  if(args.Handled)e.stopPropagation()
 }
 listen('dragenter',e=>target(e,'DragEnter'))
 listen('dragover',e=>target(e,'DragOver'))
 listen('dragleave',e=>{if(e.relatedTarget instanceof Node&&root.contains(e.relatedTarget))return;target(e,'DragLeave')})
 listen('drop',e=>target(e,'Drop'))
 current.set(root,{handler,cleanup:()=>{for(const [name,fn] of Object.entries(listeners))root.removeEventListener(name,fn as EventListener)}})
}
