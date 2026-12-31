import {defineComponent,reactive} from 'vue'
import {clampOpacity,cssColor} from './brushCore'
import {brushTransformProps,brushTransformElements,type BrushTransforms} from './brushTransform'
import {gradientPoint,GradientStopCollection,createGradientResource,type GradientResourceContext,type GradientPoint} from './RadialGradientBrush.vue'
export interface LinearGradientBrushValue extends BrushTransforms{
 readonly __linearGradient:true
 StartPoint:GradientPoint
 EndPoint:GradientPoint
 MappingMode:'RelativeToBoundingBox'|'Absolute'
 SpreadMethod:'Pad'|'Reflect'|'Repeat'
 ColorInterpolationMode:'SRgbLinearInterpolation'|'ScRgbLinearInterpolation'
 Opacity:number
 readonly GradientStops:GradientStopCollection
}
export const createLinearGradientBrush=():LinearGradientBrushValue=>{
 const stops=new GradientStopCollection()
 return reactive(new Proxy({__linearGradient:true as const,StartPoint:{X:0,Y:0},EndPoint:{X:1,Y:1},MappingMode:'RelativeToBoundingBox',SpreadMethod:'Pad',ColorInterpolationMode:'SRgbLinearInterpolation',Opacity:1,Transform:null,RelativeTransform:null,get GradientStops(){return stops}},{
  set(target,key,input,receiver){
   let value=input
   if(key==='StartPoint'||key==='EndPoint')value=gradientPoint(input,key==='StartPoint'?{X:0,Y:0}:{X:1,Y:1})
   if(key==='Opacity')value=clampOpacity(input)
   if(key==='MappingMode')value=input==='Absolute'?'Absolute':'RelativeToBoundingBox'
   if(key==='SpreadMethod')value=input==='Repeat'||input==='Reflect'?input:'Pad'
   if(key==='ColorInterpolationMode')value=input==='ScRgbLinearInterpolation'?'ScRgbLinearInterpolation':'SRgbLinearInterpolation'
   return Reflect.set(target,key,value,receiver)
  }
 })) as LinearGradientBrushValue
}
const GradientStops=defineComponent({name:'LinearGradientBrush.GradientStops',setup:()=>()=>null})
const createResource=(read:(name:string)=>unknown,context:GradientResourceContext)=>createGradientResource(createLinearGradientBrush(),['StartPoint','EndPoint','MappingMode','SpreadMethod','ColorInterpolationMode','Opacity'],read,context)
export default defineComponent({name:'LinearGradientBrush',__xamlBrush:true,__xamlReactive:true,__createXamlResource:createResource,GradientStops,...brushTransformElements('LinearGradientBrush'),props:{...brushTransformProps,
 StartPoint:{type:[String,Object],default:'0,0'},EndPoint:{type:[String,Object],default:'1,1'},MappingMode:{type:String,default:'RelativeToBoundingBox'},SpreadMethod:{type:String,default:'Pad'},ColorInterpolationMode:{type:String,default:'SRgbLinearInterpolation'},Opacity:{type:[String,Number],default:1}
},setup:()=>()=>null})

/** One SVG image keeps the specified start/end points on the actual rectangle. */
export function linearGradientImage(brush:LinearGradientBrushValue):string{
 const xml=(v:unknown)=>String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')
 const a=brush.StartPoint,b=brush.EndPoint
 const stops=Array.from(brush.GradientStops).sort((x,y)=>x.Offset-y.Offset).map(stop=>`<stop offset="${Math.max(0,Math.min(1,stop.Offset))}" stop-color="${xml(cssColor(stop.Color))}"/>`).join('')
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><defs><linearGradient id="g" gradientUnits="${brush.MappingMode==='Absolute'?'userSpaceOnUse':'objectBoundingBox'}" x1="${a.X}" y1="${a.Y}" x2="${b.X}" y2="${b.Y}" spreadMethod="${brush.SpreadMethod.toLowerCase()}" color-interpolation="${brush.ColorInterpolationMode==='ScRgbLinearInterpolation'?'linearRGB':'sRGB'}">${stops}</linearGradient></defs><rect width="100%" height="100%" fill="url(#g)" opacity="${brush.Opacity}"/></svg>`
 return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / 100% 100% no-repeat`
}
