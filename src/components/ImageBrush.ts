import { defineComponent, Fragment, reactive, watch, type ComponentInternalInstance, type VNode } from 'vue'
import {brushTransformProps,brushTransformElements,bindBrushTransforms,type BrushTransforms} from './brushTransform'
import { clampOpacity } from './brushCore'
import { createImageSourceModel, type ImageSourceModel } from './imageSource'
import { resolveXamlValue, updateXamlBinding } from './xamlRuntime'

export interface ImageBrushValue extends BrushTransforms {
  readonly __imageBrush: true
  ImageSource: string | ImageSourceModel | null
  Stretch: 'Fill' | 'None' | 'Uniform' | 'UniformToFill'
  AlignmentX: 'Left' | 'Center' | 'Right'
  AlignmentY: 'Top' | 'Center' | 'Bottom'
  Opacity: number
}

const is = <T extends string>(value: unknown, values: readonly T[], fallback: T): T =>
  values.includes(value as T) ? value as T : fallback
export const createImageBrush = (): ImageBrushValue => reactive(new Proxy({
  __imageBrush: true as const, ImageSource: null, Stretch: 'Fill', AlignmentX: 'Center', AlignmentY: 'Center', Opacity: 1, Transform:null,RelativeTransform:null
}, {
  set(target, key, input, receiver) {
    let value: unknown = input
    if (key === 'Stretch') value = is(input, ['None','Fill','Uniform','UniformToFill'], 'Fill')
    else if (key === 'AlignmentX') value = is(input,['Left','Center','Right'],'Center')
    else if (key === 'AlignmentY') value = is(input,['Top','Center','Bottom'],'Center')
    else if (key === 'Opacity') value = clampOpacity(input)
    return Reflect.set(target,key,value,receiver)
  }
})) as ImageBrushValue

export const isImageBrush = (value: unknown): value is ImageBrushValue =>
  Boolean(value && typeof value === 'object' && (value as ImageBrushValue).__imageBrush)
export const brushImageUri = (brush: ImageBrushValue): string => typeof brush.ImageSource === 'string'
  ? brush.ImageSource : typeof brush.ImageSource?.UriSource === 'string' ? brush.ImageSource.UriSource : ''

const ImageBrushSource = defineComponent({ name:'ImageBrush.ImageSource', setup:()=>()=>null })
const childrenOf = (node:VNode):VNode[] => Array.isArray(node.children) ? node.children as VNode[]
  : (node.children as { default?:()=>VNode[] }|null)?.default?.() ?? []
const findImageSource = (nodes:VNode[]):VNode|undefined => {
  for(const node of nodes) {
    if (node.type === Fragment || (node.type as {name?:string})?.name === 'ImageBrush.ImageSource') {
      const child = findImageSource(childrenOf(node));if(child)return child
    }
    const name=(node.type as {name?:string;__name?:string})?.name ?? (node.type as {__name?:string})?.__name
    if(name==='BitmapImage'||name==='SvgImageSource')return node
  }
}
type Context = {Dispose:(stop:()=>void)=>void; Node?:()=>VNode;instance?:ComponentInternalInstance|null}
const fields = ['ImageSource','Stretch','AlignmentX','AlignmentY','Opacity'] as const
const factory = (read:(key:string)=>unknown,context:Context):ImageBrushValue => {
  const brush=createImageBrush()
  bindBrushTransforms(brush,read,context)
  const nested=createImageSourceModel('BitmapImage')
  const resolve=(input:unknown)=>resolveXamlValue(input,context.instance??null)
  const imageNode=()=>{const node=context.Node?.();return node?findImageSource(childrenOf(node)):undefined}
  // Property element BitmapImage is a source object, never a second visual.
  context.Dispose(watch(()=>[resolve(read('ImageSource')),resolve(imageNode()?.props?.UriSource),imageNode()] as const,([source,uri,node])=>{
    if(node){nested.UriSource=String(uri??'');brush.ImageSource=nested}
    else if(source!==undefined)Reflect.set(brush,'ImageSource',source)
  },{immediate:true}))
  for(const field of fields.slice(1)){
    context.Dispose(watch(()=>resolve(read(field)),input=>{if(input!==undefined&&input!==null)Reflect.set(brush,field,input)},{immediate:true}))
    context.Dispose(watch(()=>brush[field],value=>updateXamlBinding(context.Node?.().props?.[field],value,context.instance??null)))
  }
  context.Dispose(watch(()=>brush.ImageSource,value=>updateXamlBinding(context.Node?.().props?.ImageSource,value,context.instance??null)))
  return brush
}
export default defineComponent({name:'ImageBrush',__xamlBrush:true,__xamlReactive:true,__createXamlResource:factory,ImageSource:ImageBrushSource,...brushTransformElements('ImageBrush'),
  props:{...brushTransformProps,ImageSource:{type:[String,Object],default:null},Stretch:{type:String,default:'Fill'},AlignmentX:{type:String,default:'Center'},AlignmentY:{type:String,default:'Center'},Opacity:{type:[Number,String],default:1}},setup:()=>()=>null})
/** Layout is the same XAML TileBrush rule for background, text, and SVG paint. */
export function imageBrushLayout(brush:ImageBrushValue){
  const size = brush.Stretch==='Fill'?'100% 100%':brush.Stretch==='Uniform'?'contain':brush.Stretch==='UniformToFill'?'cover':'auto'
  return {size, position:brush.AlignmentX.toLowerCase()+' '+brush.AlignmentY.toLowerCase(),
    fit:brush.Stretch==='Fill'?'fill':brush.Stretch==='Uniform'?'contain':brush.Stretch==='UniformToFill'?'cover':'none'}
}
/** Use the native CSS image sizing and alignment rules; blend only the brush
 * image rather than applying opacity to child content. */
export function imageBrushCssImage(brush:ImageBrushValue):string|undefined {
  const uri=brushImageUri(brush)
  if(!uri||brush.Opacity===0)return 'none'
  const url='url("'+uri.replace(/["\\\r\n\f]/g,c=>c==='"'||c==='\\'?'\\'+c:'\\'+c.codePointAt(0)!.toString(16)+' ')+'")'
  let paint=url
  if(brush.Opacity<1){
    const modern='cross-fade('+url+' '+brush.Opacity*100+'%, transparent)'
    const legacy='-webkit-cross-fade('+url+', linear-gradient(transparent,transparent), '+(1-brush.Opacity)+')'
    if(typeof CSS!=='undefined'&&CSS.supports('background-image',modern))paint=modern
    else if(typeof CSS!=='undefined'&&CSS.supports('background-image',legacy))paint=legacy
    else return undefined // Caller must mount a separate opacity-controlled image layer.
  }
  return paint
}
export function imageBrushBackground(brush:ImageBrushValue):string|undefined {
  const paint=imageBrushCssImage(brush)
  if(paint===undefined)return undefined
  const layout=imageBrushLayout(brush)
  return paint==='none' ? 'transparent' : paint+' '+layout.position+' / '+layout.size+' no-repeat'
}