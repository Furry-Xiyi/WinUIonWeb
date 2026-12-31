/** CSS transitions preserve existing control animation and browser reduced-motion. */
export function transitionDuration(value:unknown):number|undefined {
 if(value==null||value===false)return
 const raw=typeof value==='object'?(value as Record<string,unknown>).Duration??'0:0:0.2':value
 if(typeof raw==='number')return Number.isFinite(raw)&&raw>=0?raw*1000:undefined
 const text=String(raw)
 const parts=text.split(':').map(Number)
 if(parts.length===3&&parts.every(v=>Number.isFinite(v)&&v>=0))return (parts[0]!*3600+parts[1]!*60+parts[2]!)*1000
 if(/^\d+(?:\.\d+)?(?:ms|s)$/.test(text))return Number.parseFloat(text)*(text.endsWith('ms')?1:1000)
 if(/^\d+(?:\.\d+)?$/.test(text))return Number(text)*1000
}
export function transitionComponents(value:unknown):string[]{
 const raw=typeof value==='object'&&value?(value as Record<string,unknown>).Components??'All':'All'
 if(typeof raw==='number'||/^\d+$/.test(String(raw)))return ['x','y','z'].filter((_,i)=>(Number(raw)&(1<<i))!==0)
 if(String(raw).toLowerCase()==='all')return ['x','y','z']
 return String(raw).toLowerCase().split(/[,|\s]+/).filter(v=>['x','y','z'].includes(v))
}
type Saved={signature:string,fields:Map<string,{previous:string,priority:string,applied:string}>}
const saved=new WeakMap<Element,Saved>()
const keys=['transition-property','transition-duration','transition-timing-function','transition-delay'] as const
const split=(value:string)=>value.split(/,(?![^()]*\))/).map(v=>v.trim()).filter(Boolean)
export function syncImplicitTransitions(root:HTMLElement|SVGElement,values?:Record<string,number>){
 if(!values&&!saved.has(root))return
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const entries=Object.entries(values??{}).map(([p,n])=>[p,reduced?0:n] as const)
 const signature=JSON.stringify(entries)
 const old=saved.get(root)
 if(old?.signature===signature&&[...old.fields].every(([key,value])=>root.style.getPropertyValue(key)===value.applied))return
 if(old){for(const [key,field] of old.fields)if(root.style.getPropertyValue(key)===field.applied){
  if(field.previous)root.style.setProperty(key,field.previous,field.priority);else root.style.removeProperty(key)
 }saved.delete(root)}
 if(!entries.length)return
 const style=getComputedStyle(root)
 const props=split(style.transitionProperty).filter(p=>p!=='none')
 const duration=split(style.transitionDuration),timing=split(style.transitionTimingFunction),delay=split(style.transitionDelay)
 const base=props.map((p,i)=>[p,duration[i%duration.length]??'0s',timing[i%timing.length]??'ease',delay[i%delay.length]??'0s'])
 const all=[...base,...entries.map(([p,ms])=>[p,ms+'ms','cubic-bezier(0.8,0,0.2,1)','0ms'])]
 const fields=new Map<string,{previous:string,priority:string,applied:string}>()
 for(const [i,key] of keys.entries()){
  const previous=root.style.getPropertyValue(key),priority=root.style.getPropertyPriority(key)
  root.style.setProperty(key,all.map(row=>row[i]).join(', '))
  fields.set(key,{previous,priority,applied:root.style.getPropertyValue(key)})
 }
 saved.set(root,{signature,fields})
}

