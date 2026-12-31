export type SnapType='None'|'Optional'|'Mandatory'|'OptionalSingle'|'MandatorySingle'
export type SnapAlignment='Near'|'Center'|'Far'
export function normalizeSnapType(value:unknown):SnapType{
 const names=['None','Optional','Mandatory','OptionalSingle','MandatorySingle'] as const
 return names[Number(value)]??names.find(name=>name.toLowerCase()===String(value).toLowerCase())??'None'
}
export function normalizeSnapAlignment(value:unknown):SnapAlignment{
 const names=['Near','Center','Far'] as const
 return names[Number(value)]??names.find(name=>name.toLowerCase()===String(value).toLowerCase())??'Near'
}
export const cssSnapAlignment=(alignment:SnapAlignment)=>alignment==='Near'?'start':alignment==='Far'?'end':'center'
export function stackSnapPositions(root:HTMLElement|null,orientation:'Horizontal'|'Vertical',alignment:SnapAlignment):number[]{
 if(!root)return []
 const bounds=root.getBoundingClientRect(),horizontal=orientation==='Horizontal'
 const scale=horizontal?(bounds.width/Math.max(1,root.offsetWidth)):(bounds.height/Math.max(1,root.offsetHeight))
 if(!Number.isFinite(scale)||scale===0)return []
 return Array.from(root.children).filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'&&!el.hasAttribute('data-winui-fe-collapsed')).map(el=>{
  const r=el.getBoundingClientRect(),start=horizontal?r.left-bounds.left:r.top-bounds.top,size=horizontal?r.width:r.height
  return (start+(alignment==='Center'?size/2:alignment==='Far'?size:0))/scale
 })
}
