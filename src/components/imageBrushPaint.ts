import { h, shallowReactive } from 'vue'
import { brushImageUri, type ImageBrushValue } from './ImageBrush'
import {brushPaintTransform} from './brushTransform'
import { imageStretchSize } from './imageSource'
export interface ImagePaintBounds { X:number;Y:number;Width:number;Height:number }
const dimensions=new Map<string,{width:number;height:number}>()
function intrinsic(uri:string){
  const existing=dimensions.get(uri);if(existing)return existing
  // Bound the shared cache, and load only a source requested by the app.
  if(dimensions.size>=128)dimensions.delete(dimensions.keys().next().value!)
  const result=shallowReactive({width:0,height:0});dimensions.set(uri,result)
  if(typeof Image!=='undefined'&&uri){const image=new Image();image.onload=()=>{result.width=image.naturalWidth;result.height=image.naturalHeight};image.src=uri}
  return result
}
const horizontal=(brush:ImageBrushValue)=>brush.AlignmentX==='Left'?0:brush.AlignmentX==='Right'?1:.5
const vertical=(brush:ImageBrushValue)=>brush.AlignmentY==='Top'?0:brush.AlignmentY==='Bottom'?1:.5
export function imageBrushPaint(brush:ImageBrushValue,id:string,bounds:ImagePaintBounds){
  const uri=brushImageUri(brush),w=Math.max(0.001,bounds.Width),height=Math.max(0.001,bounds.Height)
  let x=0,y=0,width=w,imageHeight=height
  if(brush.Stretch!=='Fill'){
    const size=intrinsic(uri)
    if(size.width&&size.height){const fitted=imageStretchSize(size.width,size.height,w,height,brush.Stretch);width=fitted.width;imageHeight=fitted.height}
    else {width=0;imageHeight=0}
    x=(w-width)*horizontal(brush);y=(height-imageHeight)*vertical(brush)
  }
  const children=uri&&width>0&&imageHeight>0?[h('image',{href:uri,x,y,width,height:imageHeight,preserveAspectRatio:'none'})]:[]
  // A measured tile uses the exact SVG geometry bounds. The brush does
  // not participate in shape layout and repeat is prevented by the path.
  const definition=h('pattern',{id,patternUnits:'userSpaceOnUse',x:bounds.X,y:bounds.Y,width:w,height,viewBox:`0 0 ${w} ${height}`,preserveAspectRatio:'none',overflow:'hidden'},[h('g',{transform:brushPaintTransform(brush,{X:0,Y:0,Width:w,Height:height})},children)])
  return {definition,paint:uri?`url(#${id})`:'none',opacity:brush.Opacity}
}