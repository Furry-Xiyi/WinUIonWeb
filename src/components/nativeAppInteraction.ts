/** Opt-in WinUI application input surface. Never installs a global website policy. */
import { inject, type InjectionKey } from 'vue'
import './nativeAppInteraction.css'
export const nativeAppSurfaceKey:InjectionKey<string> = Symbol.for('WinUIonWeb.NativeAppSurface')
let nextId=0
export const createNativeAppSurfaceId=()=>`winui-app-${++nextId}`
export const useNativeAppSurface=()=>inject(nativeAppSurfaceKey,undefined)
const surfaceAttribute='data-winui-app-surface'
const roots=new Map<string,HTMLElement>()
export const nativeAppSurfaceDocument=(id:string|undefined)=>id?roots.get(id)?.ownerDocument:undefined
const asElement=(target:EventTarget|Node|null|undefined):Element|null=>{
  const node=target as Node|null|undefined
  return node?.nodeType===1?node as Element:node?.parentElement??null
}
export const isBrowserInteractionTarget=(target:EventTarget|Node|null|undefined)=>Boolean(asElement(target)?.closest('[data-winui-browser-interaction]'))
export function appSurfaceFor(target:EventTarget|Node|null|undefined):HTMLElement|undefined {
  const element=asElement(target)
  if(!element||isBrowserInteractionTarget(element))return undefined
  const marker=element.closest(`[${surfaceAttribute}]`)
  const root=marker?roots.get(marker.getAttribute(surfaceAttribute)??''):undefined
  return root?.ownerDocument===element.ownerDocument?root:undefined
}
export const appSurfaceMarkerFor=(target:EventTarget|Node|null|undefined)=>appSurfaceFor(target)?.getAttribute(surfaceAttribute)??undefined
const editorFor=(target:EventTarget|Node|null|undefined)=>{
  const element=asElement(target)
  if(!element)return null
  const html=element as HTMLElement
  if(html.isContentEditable)return element.closest('[contenteditable]:not([contenteditable=false])')??element
  return element.closest('textarea,input:not([type=button]):not([type=submit]):not([type=reset]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=hidden]):not([type=image]),.win-reb-editor:not([aria-disabled=true])')
}
const selectionOwner=(node:EventTarget|Node|null|undefined)=>{
  const element=asElement(node),marker=element?.closest('[data-winui-text-selection]')
  return marker?.getAttribute('data-winui-text-selection')==='true'?marker:null
}
const allowedSelection=(target:EventTarget|Node|null|undefined)=>Boolean(editorFor(target)||selectionOwner(target))
const selectAllCallbacks=new WeakMap<Element,()=>void>()
export const setTextSelectionOwner=(element:Element,callback:(()=>void)|undefined)=>{
  if(callback){element.setAttribute('data-winui-text-selection','true');selectAllCallbacks.set(element,callback)}
  else {element.setAttribute('data-winui-text-selection','false');selectAllCallbacks.delete(element)}
}
const documents=new WeakMap<Document,{count:number;dispose:()=>void}>()
function addDocumentPolicy(doc:Document){
  let entry=documents.get(doc)
  if(entry){entry.count++;return}
  let lastSurface:HTMLElement|undefined
  const inputOrigin=(e:Event)=>{
    lastSurface=appSurfaceFor(e.target)
    // Clicking plain app background should not preserve an unrelated previous
    // word selection (Chromium's canceled selectstart otherwise leaves it).
    // Preserve selections when invoking an actual copy/menu/control action.
    if(e.type==='pointerdown'&&(e as PointerEvent).button===0&&lastSurface&&!allowedSelection(e.target)&&!asElement(e.target)?.closest('button,a[href],input,textarea,select,[role=button],[role=menuitem],[role=option],[role=checkbox],[role=radio],[role=switch]')){
      const selection=doc.getSelection(),anchor=asElement(selection?.anchorNode)
      if(anchor&&(lastSurface.contains(anchor)||appSurfaceFor(anchor)===lastSurface))selection?.removeAllRanges()
    }
  }
  const selectStart=(e:Event)=>{if(appSurfaceFor(e.target)&&!allowedSelection(e.target))e.preventDefault()}
  const contextMenu=(e:Event)=>{
    // Existing WinUI context/selection flyouts handle first and can stop the
    // event entirely. This only suppresses the browser fallback within the app.
    if(appSurfaceFor(e.target))e.preventDefault()
  }
  const getSelection=()=>doc.getSelection()
  const selectionInSurface=(selection:Selection|null)=>{
    if(!selection||selection.isCollapsed||!selection.rangeCount)return undefined
    return appSurfaceFor(selection.anchorNode)??appSurfaceFor(selection.focusNode)
  }
  const keyboardSurface=(event:KeyboardEvent)=>{
    const target=asElement(event.target)
    if(target&&target!==doc.body&&target!==doc.documentElement)return appSurfaceFor(target)
    return selectionInSurface(getSelection())??(lastSurface&&appSurfaceFor(lastSurface)===lastSurface?lastSurface:undefined)
  }
  const keydown=(e:KeyboardEvent)=>{
    if(e.defaultPrevented||!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||e.key.toLowerCase()!=='a')return
    const root=keyboardSurface(e)
    if(!root||editorFor(e.target)||isBrowserInteractionTarget(e.target))return
    const selection=getSelection()
    // Select all belongs to the currently selected text control, not the DOM
    // of the whole application. Existing custom WinUI handling runs first.
    const owner=selectionOwner(e.target)??(appSurfaceFor(selection?.anchorNode)===root?selectionOwner(selection?.anchorNode):null)
    e.preventDefault()
    if(owner){const callback=selectAllCallbacks.get(owner);if(callback){callback();return}const range=doc.createRange();range.selectNodeContents(owner);selection?.removeAllRanges();selection?.addRange(range)}
  }
  const copy=(e:ClipboardEvent)=>{
    if(e.defaultPrevented||editorFor(e.target)||isBrowserInteractionTarget(e.target))return
    const selection=getSelection(),root=appSurfaceFor(e.target)??appSurfaceFor(selection?.anchorNode)
    if(!selection||!root)return
    // Native selected text/editor clipboard is allowed; this is an input UX
    // guard, not a DRM/content protection mechanism or clipboard permission.
    if(appSurfaceFor(selection.anchorNode)!==root||appSurfaceFor(selection.focusNode)!==root||!allowedSelection(selection.anchorNode)||!allowedSelection(selection.focusNode))e.preventDefault()
  }
  doc.addEventListener('pointerdown',inputOrigin,true);doc.addEventListener('focusin',inputOrigin,true)
  doc.addEventListener('selectstart',selectStart,true)
  doc.addEventListener('contextmenu',contextMenu)
  doc.addEventListener('keydown',keydown)
  doc.addEventListener('copy',copy)
  entry={count:1,dispose:()=>{doc.removeEventListener('pointerdown',inputOrigin,true);doc.removeEventListener('focusin',inputOrigin,true);doc.removeEventListener('selectstart',selectStart,true);doc.removeEventListener('contextmenu',contextMenu);doc.removeEventListener('keydown',keydown);doc.removeEventListener('copy',copy)}}
  documents.set(doc,entry)
}
export function installNativeAppSurface(root:HTMLElement,id:string):()=>void{
  const old=root.getAttribute(surfaceAttribute),doc=root.ownerDocument
  roots.set(id,root);root.setAttribute(surfaceAttribute,id);addDocumentPolicy(doc)
  let disposed=false
  return ()=>{if(disposed)return;disposed=true;roots.delete(id);if(root.getAttribute(surfaceAttribute)===id){if(old===null)root.removeAttribute(surfaceAttribute);else root.setAttribute(surfaceAttribute,old)}const entry=documents.get(doc);if(entry&&--entry.count===0){entry.dispose();documents.delete(doc)}}
}
