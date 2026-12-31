import { defineComponent, h, isVNode, cloneVNode, shallowReactive, nextTick, onBeforeUnmount, type VNode } from 'vue'
import { getVNodeChildren } from './CollectionProperties'

export type CollectionContainerEventName = 'ChoosingItemContainer'|'ChoosingGroupHeaderContainer'|'ContainerContentChanging'
type Raise = (name: CollectionContainerEventName,args:any)=>void
/** DOM-backed Web projection of a selectable collection container. The same
 * selected object is attached to the actual generated row before it is
 * published to ContainerContentChanging. It is not a native WinRT UIElement. */
export class WebCollectionContainer {
  constructor(){ return shallowReactive(this) }
  Element: HTMLElement|null = null
  Content: unknown = undefined
  DataContext: unknown = undefined
  ItemIndex = -1
  GroupIndex = -1
  IsContainerPrepared = false
  ContextFlyout: any
  private selectionRead?: ()=>boolean
  private selectionWrite?: (selected:boolean)=>void
  private pendingSelection?: boolean
  private automationName = ''
  private background = ''
  private foreground = ''
  private customClass = ''
  private contentComponent?: ReturnType<typeof defineComponent>
  get IsSelected(){return this.selectionRead?.()??this.pendingSelection??false}
  set IsSelected(value:boolean){if(this.selectionWrite)this.selectionWrite(Boolean(value));else this.pendingSelection=Boolean(value)}
  get AutomationName(){return this.automationName}
  set AutomationName(value:string){this.automationName=String(value??'');this.apply()}
  get Background(){return this.background}
  set Background(value:string){this.background=String(value??'');this.apply()}
  get Foreground(){return this.foreground}
  set Foreground(value:string){this.foreground=String(value??'');this.apply()}
  get ClassName(){return this.customClass}
  set ClassName(value:string){const old=this.customClass;this.customClass=String(value??'');if(this.Element&&old)this.Element.classList.remove(...old.split(/\s+/).filter(Boolean));this.apply()}
  _attach(element:HTMLElement,data:unknown,index:number,read?:()=>boolean,write?:(value:boolean)=>void){
    const changed=this.Element!==element||this.DataContext!==data;this.Element=element;this.DataContext=data;this.ItemIndex=index;if(changed||!this.selectionRead){this.selectionRead=read;this.selectionWrite=write;}if(write&&this.pendingSelection!==undefined){const selected=this.pendingSelection;this.pendingSelection=undefined;write(selected);}if(this.GroupIndex>=0&&!element.hasAttribute('role')){element.setAttribute('role','heading');element.setAttribute('aria-level','2');}this.apply()
  }
  _detach(){this.Element=null;this.selectionRead=undefined;this.selectionWrite=undefined}
  private apply(){
    const el=this.Element;if(!el)return
    if(this.automationName)el.setAttribute('aria-label',this.automationName)
    else if(el.hasAttribute('data-win-container-name'))el.removeAttribute('aria-label')
    if(this.automationName)el.setAttribute('data-win-container-name','true')
    if(this.background)el.style.background=this.background
    else if(el.hasAttribute('data-win-container-background'))el.style.removeProperty('background')
    if(this.background)el.setAttribute('data-win-container-background','true')
    if(this.foreground)el.style.color=this.foreground
    else if(el.hasAttribute('data-win-container-foreground'))el.style.removeProperty('color')
    if(this.foreground)el.setAttribute('data-win-container-foreground','true')
    if(this.customClass)el.classList.add(...this.customClass.split(/\s+/).filter(Boolean))
  }
  _contentComponent(){
    if(!this.contentComponent){const owner=this;this.contentComponent=defineComponent({
      name:'ChosenCollectionContent',setup:()=>()=>isVNode(owner.Content)?cloneVNode(owner.Content):h('span',String(owner.Content??''))
    })}
    return this.contentComponent
  }
}
export interface ChoosingItemContainerEventArgs { Item:unknown; ItemIndex:number; ItemContainer:WebCollectionContainer; IsContainerPrepared:boolean }
export interface ChoosingGroupHeaderContainerEventArgs { Group:unknown; GroupIndex:number; GroupHeaderContainer:WebCollectionContainer }
export interface ContainerContentChangingEventArgs {
  Item: unknown; ItemIndex: number; ItemContainer: WebCollectionContainer; InRecycleQueue: false; Phase: number; Handled: boolean
  RegisterUpdateCallback(callback:(sender:unknown,args:ContainerContentChangingEventArgs)=>void):void
  RegisterUpdateCallback(phase:number,callback:(sender:unknown,args:ContainerContentChangingEventArgs)=>void):void
}
const asContainer=(value:unknown,fallback:WebCollectionContainer)=>{
  if(value instanceof WebCollectionContainer && !value.Element)return value
  if(value!==fallback&&value!=null)console.warn('Choose a WebCollectionContainer that is not already attached to a row.')
  return fallback
}
export const chooseWebItemContainer=(item:unknown,index:number,raise:Raise,enabled:boolean)=>{
  const defaultContainer=new WebCollectionContainer()
  defaultContainer.Content=item;defaultContainer.DataContext=item;defaultContainer.ItemIndex=index
  const args:ChoosingItemContainerEventArgs={Item:item,ItemIndex:index,ItemContainer:defaultContainer,IsContainerPrepared:false}
  if(enabled)raise('ChoosingItemContainer',args)
  const chosen=shallowReactive(asContainer(args.ItemContainer,defaultContainer))
  chosen.IsContainerPrepared=Boolean(args.IsContainerPrepared)
  if(!chosen.IsContainerPrepared)chosen.Content=item
  chosen.DataContext=item;chosen.ItemIndex=index
  return chosen
}
export const supportsNativeContainerPanel=(nodes:VNode[])=>{
  if(!nodes.length)return true
  const visit=(node:VNode):boolean=>{
    const type=typeof node.type==='string'?node.type:(node.type as any)?.name
    return /(?:^|\.)Items(?:StackPanel|WrapGrid)$/.test(type??'') || getVNodeChildren(node).some(visit)
  }
  return nodes.some(visit)
}
// Phase zero occurs on the mounted DOM row. Explicit callbacks are scheduled
// in later rendering frames; they are invalidated if the association vanishes.
export const dispatchContainerContentChanging=(
  container: WebCollectionContainer, sender:()=>unknown, raise:Raise, current:()=>boolean,
)=>{
  const invoke=(phase:number,handler?: (sender:unknown,args:ContainerContentChangingEventArgs)=>void)=>{
    if(!current()||!container.Element?.isConnected)return
    let open=true
    const pending=new Map<number,(sender:unknown,args:ContainerContentChangingEventArgs)=>void>()
    const args:ContainerContentChangingEventArgs={
      Item:container.DataContext,ItemIndex:container.ItemIndex,ItemContainer:container,InRecycleQueue:false,Phase:phase,Handled:false,
      RegisterUpdateCallback(first:number|((sender:unknown,args:ContainerContentChangingEventArgs)=>void),second?: (sender:unknown,args:ContainerContentChangingEventArgs)=>void){
        const target=typeof first==='number'?first:phase+1
        const cb=typeof first==='function'?first:second
        if(!open)throw Error('RegisterUpdateCallback must run during the container content event.')
        if(!Number.isInteger(target)||target<=phase||typeof cb!=='function')throw RangeError('Register a callback for a later phase.')
        pending.set(target,cb)
      },
    }
    try{if(handler)handler(sender(),args);else raise('ContainerContentChanging',args)}
    finally{open=false}
    const phases=[...pending].sort((a,b)=>a[0]-b[0])
    const next=()=>{if(!current()||!phases.length)return;const [target,cb]=phases.shift()!;invoke(target,cb);if(phases.length)requestAnimationFrame(next)}
    if(phases.length)requestAnimationFrame(next)
  }
  void nextTick(()=>{if(container.Element?.isConnected)invoke(0);else requestAnimationFrame(()=>invoke(0))})
}
export const useGroupHeaderContainerLifecycle=(raise:Raise)=>{
  const states=new Map<unknown,{group:unknown;index:number;container:WebCollectionContainer;ref:(element:unknown)=>void}>()
  const refFor=(key:unknown,group:unknown,index:number)=>{
    let state=states.get(key)
    if(!state){
      const entry=shallowReactive({group,index,container:new WebCollectionContainer(),ref:(_element:unknown)=>{}})
      entry.ref=element=>{
        if(!(element instanceof HTMLElement)){entry.container._detach();states.delete(key);return}
        if(entry.container.Element===element&&entry.container.DataContext===entry.group)return
        const fallback=new WebCollectionContainer();fallback.DataContext=entry.group;fallback.GroupIndex=entry.index
        const args:ChoosingGroupHeaderContainerEventArgs={Group:entry.group,GroupIndex:entry.index,GroupHeaderContainer:fallback}
        raise('ChoosingGroupHeaderContainer',args)
        entry.container=shallowReactive(asContainer(args.GroupHeaderContainer,fallback));entry.container.GroupIndex=entry.index;entry.container._attach(element,entry.group,-1)
      }
      states.set(key,entry);state=entry
    }
    state.group=group;state.index=index
    return state.ref
  }
  onBeforeUnmount(()=>{for(const entry of states.values())entry.container._detach();states.clear()})
  const componentFor=(key:unknown,fallback:unknown)=>{const container=states.get(key)?.container;return container?.Content!==undefined?container._contentComponent():fallback}
  return {refFor,componentFor}
}
