/**
 * Shared FrameworkElement/UIElement presentation layer for web controls.
 * Explicit caller properties are applied once to the actual arranged root,
 * even when a component does not declare them itself. Component-specific
 * layout properties and animation transforms remain owned by that component.
 */
import { getCurrentInstance, shallowReactive, watch, watchEffect, unref, computed, type ComponentInternalInstance, type ComponentOptions, type VNode } from 'vue'
import { alignment, cssLength, xamlThickness, xamlCornerRadius } from './layout'
import { resolveXamlValue, updateXamlBinding, resolveXamlHandler, xamlEventSender, dispatchXamlControlEvent, useXamlTargetValue } from './xamlRuntime'
import { cssColor, clampOpacity, xamlThemeKey } from './brushCore'
import { applyVisualTransform, matrixTransform, rectangleClip, renderTransform, projectionTransform, spatialTransform, installVisualPropertySlot, disposeVisualPropertySlot } from './frameworkVisual'
import { provideFrameworkResources, syncFrameworkResources } from './frameworkResources'
import { syncFrameworkContextFlyout, type FrameworkContextFlyout } from './frameworkContextFlyout'
import { setThemeShadowVisual, clearThemeShadowVisual, type ThemeShadowVisualOptions } from './themeShadowVisual'
import { isThemeShadow } from './themeShadowRuntime'
import { transitionDuration, transitionComponents, syncImplicitTransitions } from './frameworkTransitions'
import { syncFrameworkGestures, gestureNames, type GestureName } from './frameworkGestures'
import { syncFrameworkDrag } from './frameworkDrag'
import {syncAcceleratorPlacementTarget} from './toolTipRuntime'
import {menuBarAccessKeyScopeKey} from './menuBarContext'
import {webXamlRootFor,WebXamlRoot} from './frameworkXamlRoot'
import {layoutPixelScale,roundedLayoutLength} from './frameworkLayoutRounding'
import {syncFrameworkThemeTransitions} from './frameworkThemeTransitions'
import {syncPanelChildTransitions} from './panelChildTransitions'
import {syncFrameworkManipulations} from './frameworkManipulations'
import {syncFrameworkGamepad} from './frameworkGamepad'
import { syncFrameworkAccessKeys } from './frameworkAccessKeys'
import { syncFrameworkFocus, type XYDirection } from './frameworkFocus'
import { refreshFrameworkFocusVisual } from './focusVisualRuntime'
import './frameworkElementBase.css'

export interface FrameworkElementProperties {
  Visibility?: 'Visible' | 'Collapsed' | string
  Opacity?: number | string
  CompositeMode?: 'Inherit'|'SourceOver'|'MinBlend'|number|string
  IsHitTestVisible?: boolean | string
  UseLayoutRounding?: boolean|string
  FlowDirection?: 'LeftToRight' | 'RightToLeft' | string
  IsEnabled?: boolean | string
  Width?: number | string
  Height?: number | string
  MinWidth?: number | string
  MinHeight?: number | string
  MaxWidth?: number | string
  MaxHeight?: number | string
  Margin?: number | string
  Padding?: number | string
  HorizontalAlignment?: string
  VerticalAlignment?: string
  TabIndex?: number | string
  TabFocusNavigation?: 'Local'|'Cycle'|'Once'|string
  TabNavigation?: 'Local'|'Cycle'|'Once'|string
  XYFocusKeyboardNavigation?: 'Auto'|'Enabled'|'Disabled'|string
  XYFocusLeft?: unknown
  XYFocusRight?: unknown
  XYFocusUp?: unknown
  XYFocusDown?: unknown
  XYFocusLeftNavigationStrategy?: 'Auto'|'Projection'|'NavigationDirectionDistance'|'RectilinearDistance'|string
  XYFocusRightNavigationStrategy?: 'Auto'|'Projection'|'NavigationDirectionDistance'|'RectilinearDistance'|string
  XYFocusUpNavigationStrategy?: 'Auto'|'Projection'|'NavigationDirectionDistance'|'RectilinearDistance'|string
  XYFocusDownNavigationStrategy?: 'Auto'|'Projection'|'NavigationDirectionDistance'|'RectilinearDistance'|string
  CanBeScrollAnchor?: boolean|string
  IsTapEnabled?: boolean|string
  IsDoubleTapEnabled?: boolean|string
  IsRightTapEnabled?: boolean|string
  IsHoldingEnabled?: boolean|string
  AllowFocusWhenDisabled?: boolean|string
  HorizontalContentAlignment?: string
  VerticalContentAlignment?: string
  AllowFocusOnInteraction?: boolean|string
  CanDrag?: boolean|string
  AllowDrop?: boolean|string
  HighContrastAdjustment?: 'Application'|'Auto'|'None'|string
  IsTextScaleFactorEnabled?: boolean|string
  ElementSoundMode?: 'Default'|'FocusOnly'|'Off'|number|string
  UseSystemFocusVisuals?: boolean|string
  FocusVisualKind?: string|number
  FocusVisualMargin?: number|string
  FocusVisualPrimaryBrush?: string|object
  FocusVisualSecondaryBrush?: string|object
  FocusVisualPrimaryThickness?: number|string
  FocusVisualSecondaryThickness?: number|string
  IsTabStop?: boolean | string
  Tag?: unknown
  Name?: string
  XamlRoot?: WebXamlRoot | null
  DefaultStyleResourceUri?: string
  DataContext?: unknown
  Language?: string
  KeyboardAcceleratorPlacementMode?:'Auto'|'Hidden'|string
  KeyboardAcceleratorPlacementTarget?:unknown
  ManipulationMode?:string|number
  IsFocusEngaged?:boolean|string
  IsFocusEngagementEnabled?:boolean|string
  RequiresPointer?:'Never'|'WhenEngaged'|'WhenFocused'|string
  AccessKey?: string
  AccessKeyScopeOwner?: unknown
  IsAccessKeyScope?: boolean|string
  ExitDisplayModeOnAccessKeyInvoked?: boolean|string
  KeyTipTarget?: unknown
  KeyTipPlacementMode?: string
  KeyTipHorizontalOffset?:number|string
  KeyTipVerticalOffset?:number|string
  RequestedTheme?: 'Default'|'Light'|'Dark'|string
  Background?: string|object
  Foreground?: string|object
  BorderBrush?: string|object
  BorderThickness?: number|string
  CornerRadius?: number|string
  BackgroundSizing?: string
  FontFamily?: string
  FontSize?: number|string
  FontWeight?: number|string
  FontStyle?: string
  FontStretch?: string
  CharacterSpacing?: number|string
  Translation?: string | number[] | { X:number;Y:number;Z?:number }
  Scale?: string | number[] | { X:number;Y:number;Z?:number }
  Rotation?: number | string
  RotationAxis?: string | number[] | { X:number;Y:number;Z?:number }
  CenterPoint?: string | number[] | { X:number;Y:number;Z?:number }
  OpacityTransition?: unknown
  RotationTransition?: unknown
  TranslationTransition?: unknown
  ScaleTransition?: unknown
  Resources?: unknown
  Transitions?: unknown
  ChildrenTransitions?: unknown
  ChildTransitions?: unknown
  Style?: unknown
  ContextFlyout?: unknown
  Projection?: unknown
  Transform3D?: unknown
  Shadow?: unknown
  Clip?: unknown
  RenderTransform?: unknown
  TransformMatrix?: unknown
  RenderTransformOrigin?: string | number[] | { X:number;Y:number }
  'AutomationProperties.Name'?: string
  'AutomationProperties.HelpText'?: string
  'AutomationProperties.AutomationId'?: string
  'AutomationProperties.LiveSetting'?: 'Off'|'Polite'|'Assertive'|string
  'AutomationProperties.IsRequiredForForm'?: boolean|string
  'AutomationProperties.IsDataValidForForm'?: boolean|string
  'AutomationProperties.FullDescription'?: string
  'AutomationProperties.AcceleratorKey'?: string
  'AutomationProperties.PositionInSet'?: number|string
  'AutomationProperties.SizeOfSet'?: number|string
  'AutomationProperties.Level'?: number|string
  'AutomationProperties.HeadingLevel'?: number|string
}

const xyDirections = ['Left','Right','Up','Down'] as const
const defaults: Record<string, unknown> = {
  ...Object.fromEntries(xyDirections.flatMap(d=>[['XYFocus'+d,null],['XYFocus'+d+'NavigationStrategy','Auto']])),
  Transitions:null,ChildrenTransitions:null,ChildTransitions:null,CanBeScrollAnchor:false,IsTapEnabled:true,IsDoubleTapEnabled:true,IsRightTapEnabled:true,IsHoldingEnabled:true,OpacityTransition:null,RotationTransition:null,TranslationTransition:null,ScaleTransition:null,Resources:null,Style:null,ContextFlyout:null,Projection:null,Transform3D:null,Shadow:null,Clip:null,RenderTransform:null,TransformMatrix:null,AllowFocusWhenDisabled:false,HorizontalContentAlignment:"Left",VerticalContentAlignment:"Top",AllowFocusOnInteraction:true,CanDrag:false,AllowDrop:false,HighContrastAdjustment:'Application', IsTextScaleFactorEnabled:true,ElementSoundMode:'Default',
  Visibility: 'Visible', Opacity: 1, CompositeMode:'Inherit', UseLayoutRounding:true, IsHitTestVisible: true, FlowDirection: 'LeftToRight',
  IsEnabled: true, Width: 'Auto', Height: 'Auto', MinWidth: 0, MinHeight: 0,
  MaxWidth: Infinity, MaxHeight: Infinity, Margin: 0, Padding: 0,
  HorizontalAlignment: 'Stretch', VerticalAlignment: 'Stretch',
  TabIndex: 0, TabFocusNavigation:'Local',TabNavigation:'Local',XYFocusKeyboardNavigation:'Auto',UseSystemFocusVisuals:true,FocusVisualKind:"Default",FocusVisualMargin:-3,FocusVisualPrimaryBrush:'',FocusVisualSecondaryBrush:'',FocusVisualPrimaryThickness:2,FocusVisualSecondaryThickness:1, IsTabStop: true, Tag: null, Name:'',XamlRoot:null,DefaultStyleResourceUri:'',DataContext:null,Language:'',ManipulationMode:'System',IsFocusEngaged:false,IsFocusEngagementEnabled:false,RequiresPointer:'Never',KeyboardAcceleratorPlacementMode:'Auto',KeyboardAcceleratorPlacementTarget:null,AccessKey:'',AccessKeyScopeOwner:null,IsAccessKeyScope:false,ExitDisplayModeOnAccessKeyInvoked:true,KeyTipTarget:null,KeyTipPlacementMode:'Auto',KeyTipHorizontalOffset:0,KeyTipVerticalOffset:0,RequestedTheme:'Default',Background:'',Foreground:'',BorderBrush:'',BorderThickness:0,CornerRadius:0,BackgroundSizing:'OuterBorderEdge',FontFamily:'',FontSize:'',FontWeight:'Normal',FontStyle:'Normal',FontStretch:'Normal',CharacterSpacing:0, Translation:'0,0,0',Scale:'1,1,1',Rotation:0,RotationAxis:'0,0,1',CenterPoint:'0,0,0',RenderTransformOrigin:'0,0', 'AutomationProperties.Name': '',
  'AutomationProperties.HelpText': '', 'AutomationProperties.AutomationId': '', 'AutomationProperties.LiveSetting':'Off','AutomationProperties.IsRequiredForForm':false,'AutomationProperties.IsDataValidForForm':true,'AutomationProperties.FullDescription':'','AutomationProperties.AcceleratorKey':'','AutomationProperties.PositionInSet':0,'AutomationProperties.SizeOfSet':0,'AutomationProperties.Level':0,'AutomationProperties.HeadingLevel':0
}
const normal = (key: string) => key.replace(/-/g,'').toLowerCase()
const boundProperties = new WeakMap<ComponentInternalInstance, Map<string, ReturnType<typeof useXamlTargetValue>>>()
const properties = new Map(Object.keys(defaults).map(key => [normal(key),key]))
export const isFrameworkElementProperty = (name: PropertyKey) => typeof name === 'string' && properties.has(normal(name))
properties.set('actualwidth','ActualWidth')
properties.set('actualheight','ActualHeight')
const propertyElements=new WeakMap<ComponentInternalInstance,Record<string,{token:object;value:unknown}>>()
export function setFrameworkPropertyElement(i:ComponentInternalInstance,name:string,token:object,value:unknown){
  let props=propertyElements.get(i)
  if(!props){props=shallowReactive<Record<string,{token:object;value:unknown}>>({});propertyElements.set(i,props)}
  props[name]={token,value}
  const entry=entries.get(i);if(entry)refresh(i,entry)
}
export function clearFrameworkPropertyElement(i:ComponentInternalInstance,name:string,token:object){
  const props=propertyElements.get(i)
  if(props?.[name]?.token!==token)return
  delete props[name]
  const entry=entries.get(i);if(entry)refresh(i,entry)
}
const overrides = new WeakMap<ComponentInternalInstance, Record<string, unknown>>()
const overrideRecord = (i: ComponentInternalInstance): Record<string, unknown> => {
  const existing = overrides.get(i)
  if (existing) return existing
  const record = shallowReactive<Record<string, unknown>>({})
  overrides.set(i,record)
  return record
}
const rawKey = (i: ComponentInternalInstance, key: string) => Object.keys(i.vnode.props ?? {}).find(k=>normal(k)===normal(key))
const asProps = (i: ComponentInternalInstance) => i.props as Record<string,unknown>
const declared = (i: ComponentInternalInstance, key: string) => Object.keys(i.props).some(k=>normal(k)===normal(key))
const resolveExplicit = (i: ComponentInternalInstance,key: string, rawKeys?:Map<string,string>, propKeys?:Map<string,string>) => {
  const assigned = overrideRecord(i)
  if (key in assigned) return { explicit:true,value:assigned[key] }
  const element=propertyElements.get(i)?.[key];if(element)return {explicit:true,value:element.value}
  const actual=rawKeys?rawKeys.get(normal(key)):rawKey(i,key)
  if (!actual) return { explicit:false,value:undefined }
  // Props/attrs are reactive; raw vnode keys preserve explicit vs default input.
  const liveKey=propKeys?propKeys.get(normal(actual)):Object.keys(i.props).find(k=>normal(k)===normal(actual))
  // Read public $attrs so Vue tracks inherited attribute changes in optimized production slots.
  const live=liveKey ? asProps(i)[liveKey] : (i.proxy?.$attrs ?? i.attrs)[actual]
  const raw=live === undefined ? i.vnode.props?.[actual] : live
  if (key !== 'DataContext' && typeof raw === 'string' && /^\{(?:x:Bind|Binding)\b/.test(raw)) {
    let targets = boundProperties.get(i)
    if (!targets) { targets = new Map(); boundProperties.set(i, targets) }
    let target = targets.get(key)
    if (!target) {
      target = useXamlTargetValue(() => liveKey ? asProps(i)[liveKey] : i.proxy?.$attrs[actual], i)
      targets.set(key, target)
    }
    return {explicit:true,value:target.value}
  }
  boundProperties.get(i)?.delete(key)
  return {explicit:true,value:resolveXamlValue(raw,key==='DataContext'&&typeof raw==='string'&&/^\{\s*Binding\b/.test(raw)?i.parent:i)}
}
// Inherit explicit rounding requests through the XAML visual ancestry. Do not
// globally force the browser to re-layout intrinsic/auto/flex sizes.
function layoutRoundingSetting(i:ComponentInternalInstance):boolean|undefined{
 let parent:ComponentInternalInstance|null=i
 while(parent){const v=resolveExplicit(parent,'UseLayoutRounding');if(v.explicit)return !falseValue(v.value);parent=parent.parent}
}
export const getFrameworkElementProperty = (i: ComponentInternalInstance, name: string) => {
  const key=properties.get(normal(name))
  if (!key) return undefined
  if(key==='ActualWidth'||key==='ActualHeight') {
    const root = visualRoot(i)
    if (!root) return 0
    return key==='ActualWidth' ? root instanceof HTMLElement ? root.offsetWidth : root.getBoundingClientRect().width
      : root instanceof HTMLElement ? root.offsetHeight : root.getBoundingClientRect().height
  }
  if(key==='UseLayoutRounding')return layoutRoundingSetting(i)??true
  if(key==='XamlRoot')return webXamlRootFor(visualRoot(i),i.appContext.app._container)
  const input=resolveExplicit(i,key)
  if(input.explicit)return input.value
  if(key==='Name')return i.vnode.props?.['data-xaml-ref']??i.vnode.props?.['x:Name']??''
  return defaults[key]
}
export const hasFrameworkElementOverride = (i:ComponentInternalInstance,key:string) => key in overrideRecord(i)
export const isFrameworkElementComponent = (type:unknown) => !!type&&typeof type==='object'&&mixed.has(type)
export const setFrameworkElementProperty = (i: ComponentInternalInstance,name:string,value:unknown) => {
  const key=properties.get(normal(name))
  if (!key || key==='ActualWidth'||key==='ActualHeight') return false
  if(key==='XamlRoot'){
    const actual=webXamlRootFor(visualRoot(i),i.appContext.app._container)
    if(value!==actual&&value!=null)throw new Error('Cannot reparent a mounted web UIElement to another XamlRoot.')
    return true
  }
  overrideRecord(i)[key]=value
  const entry=entries.get(i)
  if(entry) refresh(i,entry)
  const actual=rawKey(i,key)
  if (actual) updateXamlBinding(i.vnode.props?.[actual],value,i)
  return true
}

type Patch = { themeTransitions?:unknown; panelTransitions?:unknown; childTransitions?:unknown; attributes: Record<string,string|null>; variables: Record<string,string>; accessible: Record<string,string|null>; tab?: number; disabled?: boolean; renderTransform?:string; transitions?:Record<string,number>; shadow?:ThemeShadowVisualOptions; contextFlyout?:FrameworkContextFlyout; gestures?:Partial<Record<GestureName,boolean>>; xyTargets?:Partial<Record<XYDirection,()=>unknown>>; accessKeys?:NonNullable<Parameters<typeof syncFrameworkAccessKeys>[1]>; acceleratorTarget?:()=>unknown; gamepad?:NonNullable<Parameters<typeof syncFrameworkGamepad>[1]>; manipulation?:NonNullable<Parameters<typeof syncFrameworkManipulations>[1]> }
type Entry = { root: HTMLElement | SVGElement | null; stop?: () => void; measuredRoot?: Element; observer?: ResizeObserver; size?: {Width:number;Height:number}; loaded?: boolean; anchor?:{provider:AnchorProvider;element:Element} }
const entries=new WeakMap<ComponentInternalInstance,Entry>()
type RootRecord = { leases: Map<ComponentInternalInstance,Patch>; applied: Map<string,{old:string|null; value:string|null; target:Element}>; vars:Set<string> }
const roots=new WeakMap<Element,RootRecord>()
const present = (value:unknown) => value !== undefined && value !== null && value !== ''
const falseValue = (v:unknown) => v === false || String(v).toLowerCase() === 'false' || v === 0 || v === '0'
const cssSize = (v:unknown) => v === Infinity || v === 'Infinity' ? 'none' : String(v).toLowerCase()==='auto' ? 'auto' : cssLength(v)
const numberValue = (v:unknown) => Number.isFinite(Number(v)) ? Number(v) : undefined
const vector = (value:unknown,z=0): number[] | undefined => {
  const parts=typeof value==='string'?value.trim().split(/[,\s]+/):Array.isArray(value)?value:
    value&&typeof value==='object'?[('X'in value?value.X:undefined),('Y'in value?value.Y:undefined),('Z'in value?value.Z:undefined)]:[]
  if(parts.length<2 || parts[0]==null || parts[1]==null)return undefined
  const values=[Number(parts[0]),Number(parts[1]),parts[2]==null?z:Number(parts[2])]
  return values.every(Number.isFinite)?values:undefined
}
function makePatch(i:ComponentInternalInstance):Patch {
  const p:Patch={attributes:{},variables:{},accessible:{}}
  const rawKeys=new Map(Object.keys(i.vnode.props??{}).map(k=>[normal(k),k]))
  const propKeys=new Map(Object.keys(i.props).map(k=>[normal(k),k]))
  const computedInputs=new Map<string,ReturnType<typeof resolveExplicit>>()
  const input=(key:string)=>{
    let value=computedInputs.get(key)
    if(!value){value=resolveExplicit(i,key,rawKeys,propKeys);computedInputs.set(key,value)}
    return value
  }
  const owns=(key:string)=>propKeys.has(normal(key))
  const vis=input('Visibility'); if(vis.explicit) p.attributes['data-winui-fe-collapsed']=String(vis.value)==='1' || String(vis.value).toLowerCase()==='collapsed' ? '' : null
  const opacity=input('Opacity'); if(opacity.explicit && present(opacity.value)) {
    const n=numberValue(opacity.value)
    if(n!==undefined){p.attributes['data-winui-fe-opacity']='';if(n>0)p.attributes['data-winui-fe-nonzero-opacity']='';p.variables['--winui-fe-opacity']=String(Math.max(0,Math.min(1,n)))}
  }
  const hit=input('IsHitTestVisible'); if(hit.explicit) p.attributes['data-winui-fe-nohit']=falseValue(hit.value)?'':null
  const flow=input('FlowDirection'); if(flow.explicit && present(flow.value)) p.attributes['data-winui-fe-flow']=String(flow.value)==='1'||String(flow.value).toLowerCase()==='righttoleft'?'rtl':'ltr'
  // Component-owned Width/Height etc may refer to a native template part
  // (for example a SettingsExpander header). Only supply missing layout props.
  const rounding=layoutRoundingSetting(i)===true
  const dpr=rounding?layoutPixelScale(i.appContext.app._container?.ownerDocument.defaultView):1
  for(const [name,css] of Object.entries({Width:'width',Height:'height',MinWidth:'min-width',MinHeight:'min-height',MaxWidth:'max-width',MaxHeight:'max-height',Margin:'margin',Padding:'padding',HorizontalAlignment:'justify-self',VerticalAlignment:'align-self'})) {
    const value=input(name)
    if(!value.explicit || !present(value.value) || (owns(name) && !rounding && !Object.prototype.hasOwnProperty.call(overrideRecord(i),name)))continue
    const text=name==='Margin'||name==='Padding'?xamlThickness(value.value):name==='HorizontalAlignment'?alignment(value.value,'horizontal'):name==='VerticalAlignment'?alignment(value.value,'vertical'):cssSize(value.value)
    if(text){p.attributes['data-winui-fe-'+css]='';p.variables['--winui-fe-'+css]=rounding?roundedLayoutLength(text,dpr):text}
  }
  // Individual CSS transform properties compose with the template's own
  // transform rather than replacing it. These implement the CSS equivalents
  // of the common visual properties, not the full WinRT composition engine.
  const visual=(name:string,css:string,value:string|undefined)=>{
    if(input(name).explicit && value && !owns(name)){p.attributes['data-winui-fe-'+css]=''; p.variables['--winui-fe-'+css]=value}
  }
  const themeTransitions=input('Transitions');if(themeTransitions.explicit)p.themeTransitions=themeTransitions.value
  const panelTransitions=input('ChildrenTransitions');if(panelTransitions.explicit)p.panelTransitions=panelTransitions.value
  const childTransitions=input('ChildTransitions');if(childTransitions.explicit)p.childTransitions=childTransitions.value
  const composite=String(input('CompositeMode').value??'Inherit').toLowerCase()
  // CSS darken is the web color-channel minimum (for the same DOM compositing group).
  // Native DirectComposition/DirectX swap-chain blending is outside the browser.
  visual('CompositeMode','composite',composite==='minblend'||composite==='2'?'darken':composite==='sourceover'||composite==='1'?'normal':undefined)
  const translation=vector(owns('Translation')?unref(i.exposed?.Translation)??input('Translation').value:input('Translation').value)
  visual('Translation','translation',translation?.map(v=>v+'px').join(' '))
  const scale=vector(input('Scale').value,1)
  visual('Scale','scale',scale?.join(' '))
  const rotation=numberValue(input('Rotation').value)
  const axis=vector(input('RotationAxis').value,1)??[0,0,1]
  if(rotation!==undefined && axis.some(n=>n!==0))visual('Rotation','rotation',axis.join(' ')+' '+rotation+'deg')
  for(const [name,css] of [['Opacity','opacity'],['Rotation','rotate']]){
    const transition=input(name+'Transition')
    const duration=transitionDuration(transition.value)
    if(transition.explicit&&duration!==undefined&&!owns(name+'Transition'))(p.transitions??={})[css]=duration
  }
  for(const [name,css,values] of [['Translation','translation',translation??[0,0,0]],['Scale','scale',scale??[1,1,1]]] as const){
    const transition=input(name+'Transition')
    const duration=transitionDuration(transition.value)
    const ownerType=i.type as {name?:string;__name?:string}
    const ownedVisual=name==='Translation'&&['Border','Grid'].includes(ownerType.name??ownerType.__name??'')
    if(!transition.explicit||duration===undefined||owns(name+'Transition')||(owns(name)&&!ownedVisual))continue
    if(ownedVisual)p.attributes['data-winui-fe-owned-translation']=''
    p.attributes['data-winui-fe-vector-'+css]=''
    const components=transitionComponents(transition.value)
    for(const [index,axis] of ['x','y','z'].entries()){
      const key='--winui-fe-'+css+'-'+axis
      p.variables[key]=String(values[index])+(name==='Translation'?'px':'')
      if(components.includes(axis))(p.transitions??={})[key]=duration
    }
  }
  const origin=vector(input('RenderTransformOrigin').value)
  const center=vector(input('CenterPoint').value)
  if(input('CenterPoint').explicit&&center)visual('CenterPoint','transform-origin',center.map(v=>v+'px').join(' '))
  else if(origin)visual('RenderTransformOrigin','transform-origin',origin.slice(0,2).map(v=>v*100+'%').join(' '))
  const context=input('ContextFlyout')
  const controller=context.value as FrameworkContextFlyout|null
  if(context.explicit&&!owns('ContextFlyout')&&controller&&typeof controller.ShowAt==='function')p.contextFlyout=controller
  const shadow=input('Shadow')
  if(shadow.explicit&&!owns('Shadow')){
    const depth=translation?.[2]??0
    if(isThemeShadow(shadow.value))p.shadow={Shadow:shadow.value,Translation:depth}
    else if(shadow.value&&typeof shadow.value==='object'&&(shadow.value as {Kind?:string}).Kind==='ThemeShadow')p.shadow={Translation:depth}
  }
  const clip=input('Clip')
  if(clip.explicit&&!owns('Clip')){
    const shape=rectangleClip(clip.value)
    if(shape){p.attributes['data-winui-fe-clip']='';p.variables['--winui-fe-clip']=shape}
  }
  const matrix=input('TransformMatrix'),render=input('RenderTransform')
  // Native composition TransformMatrix and legacy RenderTransform are mutually exclusive.
  const projection=input('Projection'),spatial=input('Transform3D')
  const spatialEffect=spatial.explicit&&!owns('Transform3D')?spatialTransform(spatial.value):undefined
  if(spatialEffect?.perspective){
    p.attributes['data-winui-fe-perspective']=''
    p.variables['--winui-fe-perspective']=spatialEffect.perspective
    p.variables['--winui-fe-perspective-origin']=spatialEffect.origin??'50% 50%'
  }
  const transform=matrix.explicit&&!owns('TransformMatrix')?matrixTransform(matrix.value):spatialEffect?.transform??(projection.explicit&&!owns('Projection')?projectionTransform(projection.value):undefined)??(render.explicit&&!owns('RenderTransform')?renderTransform(render.value):undefined)
  if(transform){p.renderTransform=transform;if(!origin&&!center){p.attributes['data-winui-fe-transform-origin']='';p.variables['--winui-fe-transform-origin']='0px 0px'}}
  // Ordinary Control appearance fallbacks. Keep custom templates and brushes
  // owned by the actual control when it already declares the property.
  const fallback=(name:string,css:string,value:string|undefined)=>{
    if(input(name).explicit && value && (!owns(name)||hasFrameworkElementOverride(i,name))){
      p.attributes['data-winui-fe-'+css]='';p.variables['--winui-fe-'+css]=value
    }
  }
  const solidBrush=(value:unknown):string|undefined=>{
    if(typeof value==='string'&&value)return cssColor(value)
    if(value&&typeof value==='object'&&'Color' in value){
      const color=cssColor(value.Color),opacity='Opacity'in value?clampOpacity(value.Opacity):1
      return opacity===1?color:'color-mix(in srgb, '+color+' '+opacity*100+'%, transparent)'
    }
    return undefined
  }
  for(const [name,css] of [['Background','background-color'],['Foreground','color'],['BorderBrush','border-color']])fallback(name,css,solidBrush(input(name).value))
  const border=input('BorderThickness');if(border.explicit&&present(border.value))fallback('BorderThickness','border-width',xamlThickness(border.value))
  const radius=input('CornerRadius')
  if(radius.explicit&&present(radius.value))fallback('CornerRadius','border-radius',xamlCornerRadius(radius.value))
  const family=input('FontFamily');if(present(family.value))fallback('FontFamily','font-family',String(family.value))
  const size=input('FontSize');if(present(size.value))fallback('FontSize','font-size',cssLength(size.value))
  const weights:Record<string,number>={Thin:100,ExtraLight:200,Light:300,SemiLight:350,Normal:400,Medium:500,SemiBold:600,Bold:700,ExtraBold:800,Black:900,ExtraBlack:950}
  const weight=input('FontWeight');if(present(weight.value))fallback('FontWeight','font-weight',String(weights[String(weight.value)]??weight.value))
  const fontStyle=input('FontStyle');if(present(fontStyle.value))fallback('FontStyle','font-style',String(fontStyle.value).toLowerCase())
  const stretches:Record<string,string>={UltraCondensed:'ultra-condensed',ExtraCondensed:'extra-condensed',Condensed:'condensed',SemiCondensed:'semi-condensed',Normal:'normal',SemiExpanded:'semi-expanded',Expanded:'expanded',ExtraExpanded:'extra-expanded',UltraExpanded:'ultra-expanded'}
  const stretch=input('FontStretch');if(present(stretch.value))fallback('FontStretch','font-stretch',stretches[String(stretch.value)]??String(stretch.value))
  const characterSpacing=input('CharacterSpacing');if(characterSpacing.explicit&&numberValue(characterSpacing.value)!==undefined)fallback('CharacterSpacing','letter-spacing',(Number(characterSpacing.value)/1000)+'em')
  const backgroundSizing=input('BackgroundSizing');if(backgroundSizing.explicit)fallback('BackgroundSizing','background-clip',backgroundSizing.value==='InnerBorderEdge'?'padding-box':'border-box')
  const language=input('Language');if(language.explicit)p.attributes.lang=present(language.value)?String(language.value):null
  const theme=input('RequestedTheme');if(theme.explicit&&(theme.value==='Dark'||theme.value==='Light'))p.attributes['data-theme']=String(theme.value).toLowerCase()
  const manipulation=input('ManipulationMode');if(manipulation.explicit)p.manipulation={mode:manipulation.value,dispatch:(name,args)=>dispatchLifecycle(i,name,args)}
  const engagement=input('IsFocusEngagementEnabled'),engaged=input('IsFocusEngaged'),pointer=input('RequiresPointer')
  if(engagement.explicit||engaged.explicit||pointer.explicit){
    p.gamepad={enabled:engagement.explicit&&!falseValue(engagement.value),engaged:engaged.explicit?!falseValue(engaged.value):undefined,pointer:pointer.explicit&&!(pointer.value==='WhenFocused'&&(i.type as {name?:string;__name?:string}).name!=='Page'&&(i.type as {__name?:string}).__name!=='Page')?String(pointer.value):undefined,change:next=>{
      updateXamlBinding(i.vnode.props?.IsFocusEngaged,next,i);overrideRecord(i).IsFocusEngaged=next;dispatchLifecycle(i,next?'FocusEngaged':'FocusDisengaged',{OriginalSource:i.exposed?.Element,Handled:false})
    }}
  }
  const acceleratorMode=input('KeyboardAcceleratorPlacementMode');if(acceleratorMode.explicit)p.attributes['data-win-accelerator-hidden']=acceleratorMode.value==='Hidden'?'':null
  const acceleratorTarget=input('KeyboardAcceleratorPlacementTarget');if(acceleratorTarget.explicit)p.acceleratorTarget=()=>resolveExplicit(i,'KeyboardAcceleratorPlacementTarget').value
  const accessKey=input('AccessKey');if(accessKey.explicit){p.accessible.accesskey=null;p.accessible['aria-keyshortcuts']=present(accessKey.value)?'Alt+'+String(accessKey.value).toUpperCase():null;(p.accessKeys??={}).key=String(accessKey.value??'').toUpperCase()}
  for(const [property,field] of [['IsAccessKeyScope','scope'],['ExitDisplayModeOnAccessKeyInvoked','exit']] as const){const v=input(property);if(v.explicit)(p.accessKeys??={})[field]=String(v.value).toLowerCase()==='true'}
  for(const [property,field] of [['KeyTipHorizontalOffset','horizontal'],['KeyTipVerticalOffset','vertical']] as const){const v=input(property);if(v.explicit)(p.accessKeys??={})[field]=Number(v.value)||0}
  const placement=input('KeyTipPlacementMode');if(placement.explicit)(p.accessKeys??={}).placement=String(placement.value)
  for(const [property,field] of [['KeyTipTarget','target'],['AccessKeyScopeOwner','scopeOwner']] as const){const v=input(property);if(v.explicit)(p.accessKeys??={})[field]=()=>resolveExplicit(i,property).value}
  if(accessKey.explicit){
    (p.accessKeys??={}).invoke=args=>dispatchLifecycle(i,'AccessKeyInvoked',args)
    const ownerType=(i.type as {name?:string;__name?:string}).name??(i.type as {__name?:string}).__name
    if(ownerType==='MenuBarItem'&&!input('IsAccessKeyScope').explicit)p.accessKeys.scope=true
    else if(!input('AccessKeyScopeOwner').explicit){const getOwner=i.provides?.[menuBarAccessKeyScopeKey as symbol] as (()=>HTMLElement|null)|undefined;if(getOwner)p.accessKeys.scopeOwner=getOwner}
  }
  const xy=input('XYFocusKeyboardNavigation')
  if(xy.explicit&&['enabled','disabled'].includes(String(xy.value).toLowerCase()))p.attributes['data-winui-fe-xy']=String(xy.value).toLowerCase()
  for(const direction of xyDirections){
    const name='XYFocus'+direction, v=input(name), strategy=input(name+'NavigationStrategy')
    if(v.explicit){
      (p.xyTargets??={})[direction]=()=>resolveExplicit(i,name).value
    }
    if(strategy.explicit){
      const values:Record<string,string>={'1':'projection','2':'navigationdirectiondistance','3':'rectilineardistance'}
      const mode=values[String(strategy.value)]??String(strategy.value).toLowerCase()
      if(['projection','navigationdirectiondistance','rectilineardistance'].includes(mode))p.attributes['data-winui-fe-xy-strategy-'+direction.toLowerCase()]=mode
    }
  }
  for(const [name,suffix] of [['HorizontalContentAlignment','h'],['VerticalContentAlignment','v']]){
    const entry=input(name)
    if(entry.explicit&&!owns(name)){
      const map:Record<string,string>={left:'flex-start',top:'flex-start',center:'center',right:'flex-end',bottom:'flex-end',stretch:'stretch'}
      const value=map[String(entry.value).toLowerCase()]
      if(value){p.attributes['data-winui-fe-content-'+suffix]='';p.variables['--winui-fe-content-'+suffix]=value}
    }
  }
  const disabledFocus=input('AllowFocusWhenDisabled')
  if(disabledFocus.explicit&&owns('AllowFocusWhenDisabled'))p.accessible['data-winui-fe-allow-disabled-focus']=falseValue(disabledFocus.value)?null:''
  for(const [name,property] of [['Tapped','IsTapEnabled'],['DoubleTapped','IsDoubleTapEnabled'],['RightTapped','IsRightTapEnabled'],['Holding','IsHoldingEnabled']] as const){
    const x=input(property)
    if(x.explicit||lifecycleHandler(i,name))(p.gestures??={})[name]=!falseValue(x.value)
  }
  const anchoring=input('CanBeScrollAnchor');if(anchoring.explicit)p.attributes['data-winui-fe-scroll-anchor']=falseValue(anchoring.value)?'none':'auto'
  const focusOnInteraction=input('AllowFocusOnInteraction')
  if(focusOnInteraction.explicit&&!owns('AllowFocusOnInteraction'))p.attributes['data-winui-fe-no-pointer-focus']=falseValue(focusOnInteraction.value)?'':null
  for(const [name,attr] of [['CanDrag','data-winui-fe-drag'],['AllowDrop','data-winui-fe-drop']]){
    const v=input(name)
    if(v.explicit&&!owns(name)&&!owns('CanDragItems')&&!owns('CanDragTabs')){
      p.attributes[attr]=falseValue(v.value)?null:''
      if(name==='CanDrag')p.attributes.draggable=falseValue(v.value)?'false':'true'
    }
  }
  const contrast=input('HighContrastAdjustment')
  if(contrast.explicit){
    const mode=String(contrast.value).toLowerCase()
    if(mode==='none'||mode==='0')p.attributes['data-winui-fe-contrast']='none'
    if(mode==='auto'||mode==='4294967295'||mode==='-1')p.attributes['data-winui-fe-contrast']='auto'
  }
  const textScale=input('IsTextScaleFactorEnabled')
  if(textScale.explicit)p.attributes['data-winui-fe-textscale']=falseValue(textScale.value)?'off':'on'
  const soundMode=input('ElementSoundMode')
  if(soundMode.explicit){
    const v=String(soundMode.value).toLowerCase()
    p.attributes['data-winui-fe-sound']=v==='off'||v==='2'?'Off':v==='focusonly'||v==='1'?'FocusOnly':'Default'
  }
  const tabNav=input('TabFocusNavigation').explicit?input('TabFocusNavigation'):input('TabNavigation')
  if(tabNav.explicit&&['cycle','local'].includes(String(tabNav.value).toLowerCase()))p.attributes['data-winui-fe-tabnav']=String(tabNav.value).toLowerCase()
  const systemFocus=input('UseSystemFocusVisuals')
  if(systemFocus.explicit)p.accessible['data-winui-fe-systemfocus']=falseValue(systemFocus.value)?'off':null
  // Web extension: explicitly select the focus visual for a single control.
  // The application's default remains unchanged when this property is absent.
  const localFocusKind=input('FocusVisualKind')
  if(localFocusKind.explicit){
    const value=String(localFocusKind.value).toLowerCase()
    const mode=value==='2'||value==='reveal'?'Reveal':value==='1'||value==='highvisibility'?'HighVisibility':value==='0'||value==='dottedline'?'DottedLine':null
    p.attributes['data-winui-fe-focus-kind']=mode
  }
  const focusMargin=input('FocusVisualMargin')
  if(focusMargin.explicit)p.variables['--winui-fe-focus-insets']=xamlThickness(focusMargin.value)
  const focusPrimary=input('FocusVisualPrimaryBrush'),focusSecondary=input('FocusVisualSecondaryBrush')
  const focusPrimaryWidth=input('FocusVisualPrimaryThickness'),focusSecondaryWidth=input('FocusVisualSecondaryThickness')
  if(focusPrimary.explicit||focusSecondary.explicit||focusPrimaryWidth.explicit||focusSecondaryWidth.explicit||focusMargin.explicit){
    p.accessible['data-winui-fe-customfocus']=''
    if(focusPrimary.explicit&&solidBrush(focusPrimary.value))p.variables['--winui-fe-focus-primary']=solidBrush(focusPrimary.value)!
    if(focusSecondary.explicit&&solidBrush(focusSecondary.value))p.variables['--winui-fe-focus-secondary']=solidBrush(focusSecondary.value)!
    if(focusPrimaryWidth.explicit) {
      p.variables['--winui-fe-focus-primary-width']=xamlThickness(focusPrimaryWidth.value)
      p.variables['--winui-fe-focus-primary-outline']=cssLength(String(focusPrimaryWidth.value).split(',')[0])
    }
    if(focusSecondaryWidth.explicit) p.variables['--winui-fe-focus-secondary-width']=xamlThickness(focusSecondaryWidth.value)
    if(focusMargin.explicit)p.variables['--winui-fe-focus-margin']=cssLength(-Number(String(focusMargin.value).split(',')[0]))
  }
  const enabled=input('IsEnabled')
  if(enabled.explicit&&(!owns('IsEnabled')||Object.prototype.hasOwnProperty.call(overrideRecord(i),'IsEnabled')))p.disabled=falseValue(enabled.value)
  const tabStop=input('IsTabStop'), tabIndex=input('TabIndex')
  if(tabStop.explicit&&!owns('IsTabStop')&&falseValue(tabStop.value))p.tab=-1
  else if(tabIndex.explicit&&!owns('TabIndex'))p.tab=Math.trunc(numberValue(tabIndex.value)??0)
  else if(tabStop.explicit&&!owns('IsTabStop')&&!falseValue(tabStop.value))p.tab=0
  for(const [name,attr] of [['AutomationProperties.Name','aria-label'],['AutomationProperties.HelpText','aria-description'],['AutomationProperties.AutomationId','data-automation-id']]){
    const value=input(name);if(value.explicit)p.accessible[attr]=present(value.value)?String(value.value):null
  }
  const live=input('AutomationProperties.LiveSetting')
  if(live.explicit&&['off','polite','assertive'].includes(String(live.value).toLowerCase()))p.accessible['aria-live']=String(live.value).toLowerCase()
  const required=input('AutomationProperties.IsRequiredForForm')
  if(required.explicit)p.accessible['aria-required']=falseValue(required.value)?'false':'true'
  const valid=input('AutomationProperties.IsDataValidForForm');if(valid.explicit)p.accessible['aria-invalid']=falseValue(valid.value)?'true':'false'
  const desc=input('AutomationProperties.FullDescription');if(desc.explicit&&present(desc.value))p.accessible['aria-description']=String(desc.value)
  const accelerator=input('AutomationProperties.AcceleratorKey');if(accelerator.explicit)p.accessible['aria-keyshortcuts']=present(accelerator.value)?String(accelerator.value).replace(/\bCtrl\b/gi,'Control').replace(/\bWin\b/gi,'Meta'):null
  for(const [name,attr] of [['AutomationProperties.PositionInSet','aria-posinset'],['AutomationProperties.SizeOfSet','aria-setsize'],['AutomationProperties.Level','aria-level']]){const v=input(name),n=numberValue(v.value);if(v.explicit&&n!==undefined&&n!==0)p.accessible[attr]=String(Math.trunc(n))}
  const heading=input('AutomationProperties.HeadingLevel');const level=numberValue(heading.value)??Number(String(heading.value??'').match(/^[Ll]evel([1-9])$/)?.[1]);if(heading.explicit&&Number.isFinite(level)&&level>0){p.accessible['aria-level']=String(Math.trunc(level));p.accessible['role']='heading'}
  return p
}
const semanticFocusable='button,input:not([type=hidden]),textarea,select,a[href],[role="button"],[role="switch"],[role="checkbox"],[role="radio"],[role="slider"],[role="combobox"],[role="listbox"]'
const layoutHosts=new Set(['Grid','StackPanel','Border','Canvas','RelativePanel','WrapPanel','LayoutPanel','ContentPresenter','Page','UserControl','ScrollViewer','ScrollView'])
const sharedShadowOwner=Symbol("FrameworkElement.Shadow")
function apply(root: HTMLElement|SVGElement, record:RootRecord){
  const merged:Patch={attributes:{},variables:{},accessible:{}}
  for(const patch of record.leases.values()){
    const collapsed = merged.attributes['data-winui-fe-collapsed']==='' || patch.attributes['data-winui-fe-collapsed']===''
    const noHit = merged.attributes['data-winui-fe-nohit']==='' || patch.attributes['data-winui-fe-nohit']===''
    if(patch.themeTransitions!==undefined)merged.themeTransitions=patch.themeTransitions
    if(patch.panelTransitions!==undefined)merged.panelTransitions=patch.panelTransitions
    if(patch.childTransitions!==undefined)merged.childTransitions=patch.childTransitions
    Object.assign(merged.attributes,patch.attributes);Object.assign(merged.variables,patch.variables);Object.assign(merged.accessible,patch.accessible)
    if(collapsed)merged.attributes['data-winui-fe-collapsed']=''
    if(noHit)merged.attributes['data-winui-fe-nohit']=''
    if(patch.renderTransform)merged.renderTransform=patch.renderTransform
    if(patch.shadow)merged.shadow=patch.shadow
    if(patch.contextFlyout)merged.contextFlyout=patch.contextFlyout
    if(patch.transitions)Object.assign(merged.transitions??={},patch.transitions)
    if(patch.xyTargets)Object.assign(merged.xyTargets??={},patch.xyTargets)
    if(patch.accessKeys)Object.assign(merged.accessKeys??={},patch.accessKeys)
    if(patch.acceleratorTarget)merged.acceleratorTarget=patch.acceleratorTarget
    if(patch.gamepad)Object.assign(merged.gamepad??={},patch.gamepad)
    if(patch.manipulation)merged.manipulation=patch.manipulation
    if(patch.tab!==undefined)merged.tab=patch.tab
    if(patch.disabled!==undefined)merged.disabled=patch.disabled
  }
  const lastOwner=[...record.leases.keys()].at(-1)
  const type=lastOwner?.type as {name?:string;__name?:string}|undefined
  const layoutHost=layoutHosts.has(type?.name??type?.__name??'')
  // A fallthrough tabindex on a wrapper is not the actual focus target.
  const target=root.matches(semanticFocusable)||layoutHost?root:root.querySelector(semanticFocusable)??root
  const desired=new Map<string,{target:Element;name:string;value:string|null}>()
  for(const [name,value] of Object.entries(merged.attributes))desired.set('root:'+name,{target:root,name,value})
  for(const [name,value] of Object.entries(merged.accessible))desired.set('accessible:'+name,{target,name,value})
  if(merged.tab!==undefined){
    desired.set('accessible:tabindex',{target,name:'tabindex',value:String(merged.tab)})
    if(target!==root&&root.hasAttribute('tabindex'))desired.set('root:tabindex',{target:root,name:'tabindex',value:null})
  }
  if(merged.accessible['aria-label'])desired.set('accessible:aria-labelledby',{target,name:'aria-labelledby',value:null})
  if(merged.disabled!==undefined){
    desired.set('root:data-winui-fe-disabled',{target:root,name:'data-winui-fe-disabled',value:merged.disabled?'':null})
    if(merged.disabled){desired.set('root:inert',{target:root,name:'inert',value:''});desired.set('root:aria-disabled',{target:root,name:'aria-disabled',value:'true'})}
  }
  // Revert only values we own (don't erase subsequent native template updates).
  for(const [key,saved] of record.applied){
    const next=desired.get(key),name=key.slice(key.indexOf(':')+1)
    if(next?.target===saved.target)continue
    if(saved.target.getAttribute(name)===saved.value){
      if(saved.old===null)saved.target.removeAttribute(name);else saved.target.setAttribute(name,saved.old)
    }
    record.applied.delete(key)
  }
  for(const [key,{target,name,value}] of desired){
    const current=target.getAttribute(name)
    const previous=record.applied.get(key)
    const old=previous&&current===previous.value?previous.old:current
    if(current!==value){if(value===null)target.removeAttribute(name);else target.setAttribute(name,value)}
    record.applied.set(key,{target,value,old})
  }
  syncImplicitTransitions(root,merged.transitions)
  for(const v of record.vars)if(!(v in merged.variables))root.style.removeProperty(v)
  for(const [v,value] of Object.entries(merged.variables))if(root.style.getPropertyValue(v)!==value)root.style.setProperty(v,value)
  record.vars=new Set(Object.keys(merged.variables))
  applyVisualTransform(root,merged.renderTransform)
  if(root instanceof HTMLElement&&!root.matches("input,textarea,img,br,hr,area,source,track,embed,link,meta,wbr")){if(merged.shadow)setThemeShadowVisual(root,merged.shadow,sharedShadowOwner);else clearThemeShadowVisual(root,sharedShadowOwner)}
  syncFrameworkThemeTransitions(root,merged.themeTransitions)
  syncPanelChildTransitions(root,merged.panelTransitions,merged.childTransitions)
  syncFrameworkManipulations(root,merged.manipulation)
  syncFrameworkGamepad(root,merged.gamepad)
  syncAcceleratorPlacementTarget(root,merged.acceleratorTarget)
  syncFrameworkAccessKeys(root,merged.accessKeys)
  syncFrameworkFocus(root,merged.xyTargets)
  if(root instanceof HTMLElement)refreshFrameworkFocusVisual(root,record.leases.size>0)
  syncFrameworkContextFlyout(root,merged.contextFlyout)
  const owner=[...record.leases.keys()].reverse().find(i=>{
    const p=record.leases.get(i)
    return p?.attributes['data-winui-fe-drag']===''||p?.attributes['data-winui-fe-drop']===''
  })
  syncFrameworkDrag(root,owner?(name,args)=>dispatchLifecycle(owner,name,args):undefined)
  const gestureOwners=[...record.leases].filter(([,patch])=>patch.gestures)
  const gates=Object.assign({},...gestureOwners.map(([,patch])=>patch.gestures))
  syncFrameworkGestures(root,gestureOwners.length?{gates,dispatch:(name,args)=>{
    for(const [i] of [...gestureOwners].reverse()){
      if(args.Handled)break
      dispatchLifecycle(i,name,args)
    }
  }}:undefined)
}
type AnchorProvider={RegisterAnchorCandidate:(e:Element)=>void;UnregisterAnchorCandidate:(e:Element)=>void}
function updateAnchor(i:ComponentInternalInstance,entry:Entry,enabled:boolean){
 let parent=i.parent,provider:AnchorProvider|undefined
 if(enabled)while(parent){
  const api=(parent.exposed??parent.proxy) as Partial<AnchorProvider>|null
  if(api&&typeof api.RegisterAnchorCandidate==='function'&&typeof api.UnregisterAnchorCandidate==='function'){provider=api as AnchorProvider;break}
  parent=parent.parent
 }
 if(entry.anchor?.provider===provider&&entry.anchor?.element===entry.root)return
 if(entry.anchor){entry.anchor.provider.UnregisterAnchorCandidate(entry.anchor.element);entry.anchor=undefined}
 if(provider&&entry.root){provider.RegisterAnchorCandidate(entry.root);entry.anchor={provider,element:entry.root}}
}
function detach(i:ComponentInternalInstance,entry:Entry){
  if(entry.anchor){entry.anchor.provider.UnregisterAnchorCandidate(entry.anchor.element);entry.anchor=undefined}
  if(!entry.root)return
  entry.observer?.disconnect(); entry.observer=undefined; entry.measuredRoot=undefined
  const r=roots.get(entry.root)
  if(r){r.leases.delete(i);apply(entry.root,r);if(!r.leases.size)roots.delete(entry.root)}
  entry.root=null
}
const isVisualRoot = (value:unknown): value is HTMLElement|SVGElement => value instanceof HTMLElement || value instanceof SVGElement
function visualRoot(i:ComponentInternalInstance): HTMLElement|SVGElement|null {
  const direct=i.proxy?.$el
  if(isVisualRoot(direct))return direct
  // Buttons, text controls and BreadcrumbBar render their host alongside a
  // flyout/context-menu fragment. Exposed Element is their real primary root.
  const exposed=unref(i.exposed?.Element)
  if(isVisualRoot(exposed))return exposed
  const walk=(node:VNode|undefined):HTMLElement|SVGElement|null=>{
    if(!node || (node.type as {__isTeleport?:boolean})?.__isTeleport)return null
    if(isVisualRoot(node.el))return node.el
    if(node.component)return walk(node.component.subTree)
    for(const child of Array.isArray(node.children)?node.children:[]){
      const result=child&&typeof child==='object'?walk(child as VNode):null
      if(result)return result
    }
    return null
  }
  return walk(i.subTree)
}
// Attach lifecycle adapters only if the component does not already handle them.
const lifecycleEvents=['Loaded','Unloaded','SizeChanged'] as const
// Wrappers own lifecycle dispatch; don't reattach the same public handler to
// their internal physical implementation. The public sender remains stable.
export const forwardFrameworkAttrs=(attrs:Record<string,unknown>)=>Object.fromEntries(Object.entries(attrs).filter(([key])=>!['Loaded','Unloaded','SizeChanged','IsEnabledChanged'].some(name=>[name,'on'+name,'onWinuiFramework'+name].some(candidate=>normal(candidate)===normal(key)))))
const ownsLifecycle=(i:ComponentInternalInstance,name:string)=>{
  const type=i.type as {name?:string;__name?:string}
  const emitOptions=(i as ComponentInternalInstance & {emitsOptions?:Record<string,unknown>}).emitsOptions
  if(emitOptions && (name in emitOptions || name[0].toLowerCase()+name.slice(1) in emitOptions))return true
  return (name==='Loaded'&&['InfoBar','ComboBox','ListView','ScrollViewer','RichEditBox','TabView'].includes(type.name??type.__name??'')) || (name==='Unloaded'&&(type.name??type.__name)==='RichEditBox')
}
const lifecycleHandler=(i:ComponentInternalInstance,name:string)=>{
  if(ownsLifecycle(i,name))return undefined
  const key=Object.keys(i.vnode.props??{}).find(k=>normal(k)===normal(name)||normal(k)===normal('on'+name)||normal(k)===normal('onWinuiFramework'+name))
  return key?resolveXamlHandler(i.vnode.props?.[key],i):undefined
}
function dispatchLifecycle(i:ComponentInternalInstance,name:string,args:Record<string,unknown>){
  lifecycleHandler(i,name)?.(xamlEventSender(i,i.exposeProxy??i.proxy),args)
}
function attachLifecycle(i:ComponentInternalInstance,e:Entry){
  const root=e.root
  if(!root)return
  if(!e.loaded){e.loaded=true;dispatchLifecycle(i,'Loaded',{OriginalSource:root})}
  if(!lifecycleHandler(i,'SizeChanged')){
    e.observer?.disconnect();e.observer=undefined;e.measuredRoot=undefined
    return
  }
  if(e.measuredRoot===root)return
  e.observer?.disconnect(); e.measuredRoot=root
  const sizeChanged=()=>{
    if(!root.isConnected)return
    const size={Width:root instanceof HTMLElement?root.offsetWidth:root.getBoundingClientRect().width,Height:root instanceof HTMLElement?root.offsetHeight:root.getBoundingClientRect().height}
    const previous=e.size??{Width:0,Height:0}
    if(size.Width===previous.Width&&size.Height===previous.Height)return
    e.size=size
    dispatchLifecycle(i,'SizeChanged',{OriginalSource:root,PreviousSize:previous,NewSize:size})
  }
  if(typeof ResizeObserver!=='undefined'){e.observer=new ResizeObserver(sizeChanged);e.observer.observe(root)}
  else sizeChanged()
}
function sync(i:ComponentInternalInstance,entry:Entry){
  const el=visualRoot(i)
  // DataTemplate/resource/attached-property markers have no actual UI root.
  if(!el){detach(i,entry);return}
  if(el!==entry.root){detach(i,entry);entry.root=el}
  attachLifecycle(i,entry)
  const candidate=resolveExplicit(i,"CanBeScrollAnchor");updateAnchor(i,entry,candidate.explicit&&!falseValue(candidate.value))
  const patch=makePatch(i)
  let record=roots.get(el)
  if(!record){record={leases:new Map(),applied:new Map(),vars:new Set()};roots.set(el,record)}
  if(!Object.keys(patch.attributes).length&&!Object.keys(patch.accessible).length&&!patch.xyTargets&&!patch.accessKeys&&!patch.acceleratorTarget&&!patch.gamepad&&!patch.manipulation&&patch.themeTransitions===undefined&&patch.panelTransitions===undefined&&patch.childTransitions===undefined&&!patch.renderTransform&&!patch.transitions&&!patch.shadow&&!patch.contextFlyout&&!patch.gestures&&patch.tab===undefined&&patch.disabled===undefined&&!record.leases.has(i))return
  record.leases.set(i,patch);apply(el,record)
}
// Most internal visual pieces have no explicit base property. Avoid installing
// a per-component reactive watcher unless there is actual work to observe.
const alwaysVisual=new Set(['UseLayoutRounding','Transitions','ChildrenTransitions','ChildTransitions','CompositeMode','CanBeScrollAnchor','IsTapEnabled','IsDoubleTapEnabled','IsRightTapEnabled','IsHoldingEnabled','AllowFocusWhenDisabled','AllowFocusOnInteraction','CanDrag','AllowDrop','Visibility','Opacity','IsHitTestVisible','FlowDirection','Language','RequestedTheme','AccessKey','ManipulationMode','IsFocusEngaged','IsFocusEngagementEnabled','RequiresPointer','KeyboardAcceleratorPlacementMode','KeyboardAcceleratorPlacementTarget','AccessKeyScopeOwner','IsAccessKeyScope','ExitDisplayModeOnAccessKeyInvoked','KeyTipTarget','KeyTipPlacementMode','KeyTipHorizontalOffset','KeyTipVerticalOffset','TabFocusNavigation','TabNavigation','XYFocusKeyboardNavigation','HighContrastAdjustment','IsTextScaleFactorEnabled','ElementSoundMode','UseSystemFocusVisuals','FocusVisualKind','FocusVisualMargin','FocusVisualPrimaryBrush','FocusVisualSecondaryBrush','FocusVisualPrimaryThickness','FocusVisualSecondaryThickness'])
const nonVisual=new Set(['Name','Tag','DataContext','XamlRoot','DefaultStyleResourceUri'])
function needsObservation(i:ComponentInternalInstance){
  const own=new Set(Object.keys(i.props).map(normal))
  const hasRounding=layoutRoundingSetting(i)!==undefined
  if(hasRounding&&Object.keys(i.vnode.props??{}).some(k=>['width','height','minwidth','minheight','maxwidth','maxheight','margin','padding'].includes(normal(k))))return true
  return Object.keys(i.vnode.props??{}).some(raw=>{
    const key=properties.get(normal(raw))
    if(key&&!nonVisual.has(key))return alwaysVisual.has(key)||key.startsWith('AutomationProperties.')||!own.has(normal(key))
    return [...lifecycleEvents,...gestureNames].some(n=>(normal(raw)===normal(n)||normal(raw)===normal('on'+n)||normal(raw)===normal('onWinuiFramework'+n))&&!ownsLifecycle(i,n))
  })||Object.keys(overrides.get(i)??{}).some(key=>!nonVisual.has(key))||Object.keys(propertyElements.get(i)??{}).length>0
}
function refresh(i:ComponentInternalInstance,e:Entry){
  const any=needsObservation(i)
  if(!any){e.stop?.();e.stop=undefined;detach(i,e);return}
  sync(i,e)
  if(!e.stop)e.stop=watchEffect(()=>sync(i,e),{flush:'post'})
}
const mixed=new WeakSet<object>()
const frameworkElementMixin:ComponentOptions={
  provide(){
    const i=getCurrentInstance();if(!i)return {}
    const resources=provideFrameworkResources(i)
    if(!rawKey(i,'RequestedTheme'))return resources
    const own=i.provides!==i.parent?.provides&&Object.prototype.hasOwnProperty.call(i.provides,xamlThemeKey)
    if(own)return resources
    const inherited=i.parent?.provides?.[xamlThemeKey]??i.parent?.provides?.['winuiTheme']
    const theme=computed(()=>{const v=getFrameworkElementProperty(i,'RequestedTheme');return v==='Light'?'light':v==='Dark'?'dark':unref(inherited)})
    return {...resources,[xamlThemeKey]:theme,winuiTheme:theme}
  },
  beforeMount(){const i=getCurrentInstance();if(i){installVisualPropertySlot(i);syncFrameworkResources(i)}},
  beforeUpdate(){const i=getCurrentInstance();if(i){installVisualPropertySlot(i);syncFrameworkResources(i)}},
  mounted(){
    const i=getCurrentInstance();if(!i)return
    const e:Entry={root:null};entries.set(i,e)
    // Keep the event at the owner. Wrapped controls must not dispatch a second
    // notification when the same listener falls through to their inner view.
    const input = i.vnode.props
    if ((input?.onIsEnabledChanged || input?.IsEnabledChanged) && !ownsLifecycle(i,'IsEnabledChanged')) {
      watch(() => {
        const effective = unref(i.exposed?.IsEnabled)
        return effective === undefined ? !falseValue(getFrameworkElementProperty(i,'IsEnabled')) : !falseValue(effective)
      }, (NewValue, OldValue) => dispatchXamlControlEvent(i,'IsEnabledChanged',xamlEventSender(i),{OldValue,NewValue}))
    }
    refresh(i,e)
  },
  updated(){const i=getCurrentInstance(),e=i&&entries.get(i);if(i&&e)refresh(i,e)},
  beforeUnmount(){const i=getCurrentInstance(),e=i&&entries.get(i);if(i&&e){disposeVisualPropertySlot(i);if(e.loaded)dispatchLifecycle(i,'Unloaded',{OriginalSource:e.root});e.stop?.();detach(i,e);entries.delete(i)}}
}
export function withFrameworkElementBase<T>(component:T):T{
  if(!component||typeof component!=='object'||mixed.has(component)||!Object.isExtensible(component))return component
  mixed.add(component)
  const c=component as ComponentOptions
  c.mixins=[...(c.mixins??[]),frameworkElementMixin]
  return component
}


