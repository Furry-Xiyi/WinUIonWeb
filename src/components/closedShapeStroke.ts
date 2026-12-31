/** WinUI Shape stroke units are multiples of StrokeThickness, unlike SVG.
 * Closed figures do not have distinct open-path start/end caps.
 * SVG has no Triangle dash cap, so add actual triangular caps at dash endpoints. */
export const closedShapeStrokeProps={
 StrokeDashArray:{type:[String,Array],default:''},
 StrokeDashOffset:{type:[String,Number],default:0},
 StrokeDashCap:{type:[String,Number],default:'Flat'},
 StrokeStartLineCap:{type:[String,Number],default:'Flat'},
 StrokeEndLineCap:{type:[String,Number],default:'Flat'},
 StrokeLineJoin:{type:[String,Number],default:'Miter'},
 StrokeMiterLimit:{type:[String,Number],default:10},
}
type Resolve=(value:unknown)=>unknown
const capNames=['Flat','Square','Round','Triangle']
const joinNames=['Miter','Bevel','Round']
const enumName=(value:unknown,names:string[])=>names[Number(value)]??names.find(n=>n.toLowerCase()===String(value).toLowerCase())??names[0]
export function closedShapeStroke(props:Record<string,unknown>,resolve:Resolve,thickness:number){
 const raw=resolve(props.StrokeDashArray)
 let dash=(Array.isArray(raw)?raw:String(raw??'').trim().split(/[\s,]+/).filter(Boolean)).map(n=>Math.max(0,Number(n)||0)*thickness)
 if(dash.length%2)dash=[...dash,...dash]
 if(!dash.some(n=>n>0))dash=[]
 const cap=enumName(resolve(props.StrokeDashCap),capNames)
 const offset=(Number(resolve(props.StrokeDashOffset))||0)*thickness
 const miter=Number(resolve(props.StrokeMiterLimit))
 return {dash,cap,offset,attrs:{
   'stroke-linecap':cap==='Round'?'round':cap==='Square'?'square':'butt',
   'stroke-linejoin':enumName(resolve(props.StrokeLineJoin),joinNames).toLowerCase(),
   'stroke-miterlimit':Number.isFinite(miter)?Math.max(1,miter):10,
   'stroke-dasharray':dash.length?dash.join(' '):undefined,
   'stroke-dashoffset':offset
 }}
}
export function rectangleStrokePath(x:number,y:number,w:number,h:number,rx:number,ry:number){
 if(!rx||!ry)return `M ${x} ${y} H ${x+w} V ${y+h} H ${x} Z`
 return `M ${x+rx} ${y} H ${x+w-rx} A ${rx} ${ry} 0 0 1 ${x+w} ${y+ry} V ${y+h-ry} A ${rx} ${ry} 0 0 1 ${x+w-rx} ${y+h} H ${x+rx} A ${rx} ${ry} 0 0 1 ${x} ${y+h-ry} V ${y+ry} A ${rx} ${ry} 0 0 1 ${x+rx} ${y} Z`
}
export function ellipseStrokePath(cx:number,cy:number,rx:number,ry:number){
 return `M ${cx+rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx-rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx+rx} ${cy} Z`
}
export function triangleDashCaps(pathData:string,dash:number[],offset:number,thickness:number){
 if(typeof document==='undefined'||!dash.length||thickness<=0)return ''
 const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',pathData)
 let length:number
 try{length=path.getTotalLength()}catch{return ''}
 if(!Number.isFinite(length)||length<=0)return ''
 const cycle=dash.reduce((a,b)=>a+b,0);if(cycle<=0)return ''
 const caps:string[]=[]
 const cap=(location:number,sign:number)=>{
  if(location<=1e-5||location>=length-1e-5)return
  const p=path.getPointAtLength(location)
  const other=path.getPointAtLength(Math.max(0,Math.min(length,location-sign*.05)))
  const dx=p.x-other.x,dy=p.y-other.y,n=Math.hypot(dx,dy)
  if(n<1e-6)return
  const tx=dx/n,ty=dy/n,r=thickness/2
  caps.push(`M ${p.x-ty*r} ${p.y+tx*r} L ${p.x+tx*r} ${p.y+ty*r} L ${p.x+ty*r} ${p.y-tx*r} Z`)
 }
 let pos=-((offset%cycle)+cycle)%cycle,index=0
 for(let count=0;pos<length&&count<16384;count++){
  const next=pos+dash[index]
  if(index%2===0){cap(pos,-1);cap(next,1)}
  pos=next;index=(index+1)%dash.length
 }
 return caps.join(' ')
}
