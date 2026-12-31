import {defineComponent,reactive,isVNode,effectScope,watchEffect,type VNode,type ComponentInternalInstance} from 'vue'
import type {XamlResourceFactoryContext} from './UICommandProperties'
import {getVNodeChildren} from './CollectionProperties'
import {originalXamlProps,resolveXamlResourceObject,resolveXamlValue} from './xamlRuntime'
const states=['','Unset','Placeholder','PointerOver','PointerOverPlaceholder','Disabled'] as const
type Kind='Font'|'Image'
const keys=(kind:Kind)=>states.map(state=>state+(kind==='Font'?'Glyph':'Image'))
export const RatingItemInfoProperty=defineComponent({name:'RatingControl.ItemInfo',__ratingItemProperty:true,setup:()=>()=>null})
const imageProperty=(name:string)=>defineComponent({name:'RatingItemImageInfo.'+name,__ratingImageProperty:name,setup:()=>()=>null})
const makeInfo=(kind:Kind)=>Object.assign(defineComponent({name:'RatingItem'+kind+'Info',__ratingKind:kind,props:Object.fromEntries(keys(kind).map(k=>[k,{type:null,default:undefined}])),setup:()=>()=>null}),kind==='Image'?Object.fromEntries(keys(kind).map(k=>[k,imageProperty(k)])):{},{
 __createXamlResource:(_read:(name:string)=>unknown,context:XamlResourceFactoryContext)=>{
   const model=reactive<Record<string,unknown>>({__ratingKind:kind})
   const scope=effectScope(true);context.Dispose(()=>scope.stop())
   scope.run(()=>watchEffect(()=>{const info=readRatingInfo(context.Node(),context.instance);if(info)for(const key of keys(kind))model[key]=info.values[key]}))
   return model
 }
})
export const RatingItemFontInfo=makeInfo('Font')
export const RatingItemImageInfo=makeInfo('Image')
export const createRatingItemFontInfo=(config:Record<string,unknown>={})=>reactive({__ratingKind:'Font',...config})
export const createRatingItemImageInfo=(config:Record<string,unknown>={})=>reactive({__ratingKind:'Image',...config})
const nameOf=(node:VNode)=>typeof node.type==='string'?node.type:(node.type as {name?:string;__name?:string}).name??(node.type as {__name?:string}).__name
export const readRatingInfo=(input:unknown,instance:ComponentInternalInstance|null,resources?:Record<string,VNode>|null):{kind:Kind;values:Record<string,unknown>}|null=>{
 const resource=typeof input==='string'?input.match(/^\{StaticResource\s+([^}]+)\}$/)?.[1]:undefined
 const value=resource?resolveXamlResourceObject(resource,instance)??resources?.[resource]??resolveXamlValue(input,instance):resolveXamlValue(input,instance)
 if(isVNode(value)){
  const node=value,kind=(node.type as {__ratingKind?:Kind}).__ratingKind??(nameOf(node)==='RatingItemImageInfo'?'Image':nameOf(node)==='RatingItemFontInfo'?'Font':undefined)
  if(!kind)return null
  const props=originalXamlProps(node),children=getVNodeChildren(node)
  return {kind,values:Object.fromEntries(keys(kind).map(k=>{
    const declared=children.find(n=>(n.type as {__ratingImageProperty?:string}).__ratingImageProperty===k)
    return [k,declared?getVNodeChildren(declared)[0]:resolveXamlValue(props[k],instance)]
  }))}
 }
 if(value&&typeof value==='object'){
  const obj=value as Record<string,unknown>
  const kind:Kind|undefined=obj.__ratingKind==='Image'||keys('Image').some(k=>k in obj)?'Image':obj.__ratingKind==='Font'||keys('Font').some(k=>k in obj)?'Font':undefined
  return kind?{kind,values:obj}:null
 }
 return null
}
export const ratingGlyph=(value:unknown)=>{
 if(typeof value==='number')return value>=0&&value<=0x10ffff?String.fromCodePoint(value):''
 if(typeof value!=='string')return ''
 const hex=value.match(/^(?:0x|U\+)?([A-Fa-f0-9]{4,6})$/)
 const code=hex?parseInt(hex[1]!,16):0
 return hex&&code<=0x10ffff?String.fromCodePoint(code):value
}
export const ratingImageUri=(value:unknown,instance:ComponentInternalInstance|null):string=>{
 const v=resolveXamlValue(value,instance)
 if(isVNode(v))return String(resolveXamlValue(originalXamlProps(v).UriSource,instance)??'')
 if(v&&typeof v==='object'&&'UriSource' in v)return String(v.UriSource??'')
 return typeof v==='string'?v:''
}
