import { defineComponent, Fragment, watch, type VNode, type ComponentInternalInstance } from 'vue'
import { resolveXamlValue } from './xamlRuntime'
import { renderTransform } from './frameworkVisual'
export interface BrushTransforms { Transform:unknown; RelativeTransform:unknown }
export interface BrushBounds { X:number;Y:number;Width:number;Height:number }
type Context={Dispose:(stop:()=>void)=>void;Node?:()=>VNode;instance?:ComponentInternalInstance|null}
const children=(node:VNode):VNode[]=>Array.isArray(node.children)?node.children as VNode[]:(node.children as {default?:()=>VNode[]}|null)?.default?.()??[]
const kind=(node:VNode)=>(node.type as {__frameworkTransformKind?:string;name?:string}).__frameworkTransformKind??(node.type as {name?:string}).name
const properties=['Transform','RelativeTransform'] as const
export const brushTransformProps={Transform:{type:[Object,String],default:null},RelativeTransform:{type:[Object,String],default:null}}
export function brushTransformElements(owner:string){
 return Object.fromEntries(properties.map(field=>[field,defineComponent({name:owner+'.'+field,setup:()=>()=>null})]))
}
function descriptor(node:VNode,context:Context):Record<string,unknown>|undefined{
 const name=kind(node)
 if(name==='TransformGroup')return {Kind:name,Children:children(node).flatMap(n=>kind(n)==='TransformGroup.Children'?children(n):[n]).map(n=>descriptor(n,context)).filter(Boolean)}
 if(['TranslateTransform','RotateTransform','ScaleTransform','SkewTransform','CompositeTransform','MatrixTransform'].includes(String(name))){
  const values=Object.fromEntries(Object.entries(node.props??{}).map(([k,v])=>[k,resolveXamlValue(v,context.instance??null)]))
  return {Kind:name,...values}
 }
 return children(node).map(n=>descriptor(n,context)).find(Boolean)
}
export function bindBrushTransforms(brush:BrushTransforms,read:(name:string)=>unknown,context:Context){
 for(const field of properties){
  let previous=''
  context.Dispose(watch(()=>{
   const node=context.Node?.()
   const declarations=(nodes:VNode[]):VNode[]=>nodes.flatMap(n=>n.type===Fragment?declarations(children(n)):[n])
   const property=node?declarations(children(node)).find(n=>kind(n)?.endsWith('.'+field)):undefined
   return property?descriptor(property,context):resolveXamlValue(read(field),context.instance??null)
  },value=>{const sig=JSON.stringify(value??null);if(sig!==previous){previous=sig;brush[field]=value??null}},{immediate:true,deep:true}))
 }
}
export function brushTransformMatrix(value:unknown):DOMMatrix|undefined{
 if(!value||typeof DOMMatrix==='undefined')return
 try { const text=renderTransform(typeof value==='string'?{Kind:'MatrixTransform',Matrix:value}:value);return text?new DOMMatrix(text):undefined } catch{return}
}
export function brushPaintTransform(brush:BrushTransforms,bounds?:BrushBounds,coordinate:'relative'|'absolute'='relative'){
 const relative=brushTransformMatrix(brush.RelativeTransform),absolute=brushTransformMatrix(brush.Transform)
 if(!relative&&!absolute)return undefined
 // RelativeTransform is evaluated in normalized bounds then Transform in DIPs.
 // The bounds origin is not part of the user transform.
 let m=new DOMMatrix()
 if(bounds&&bounds.Width>0&&bounds.Height>0){
  const base=new DOMMatrix().translate(bounds.X,bounds.Y),scale=new DOMMatrix().scale(bounds.Width,bounds.Height)
  m=base.multiply(absolute??new DOMMatrix()).multiply(scale).multiply(relative??new DOMMatrix()).multiply(scale.inverse()).multiply(base.inverse())
 }else if(coordinate==='relative')m=relative??m
 else m=absolute??m
 return 'matrix('+[m.a,m.b,m.c,m.d,m.e,m.f].join(' ')+')'
}
