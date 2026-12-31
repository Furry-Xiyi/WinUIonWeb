import {ref,type Ref} from 'vue'
const scales=new WeakMap<Window,Ref<number>>()
/** Browser equivalent for explicit DIP layout lengths. Intrinsic/auto allocation
 * remains the browser layout engine's responsibility (not WinRT Measure/Arrange). */
export function layoutPixelScale(view:Window|null|undefined){
 if(!view)return 1
 let scale=scales.get(view)
 if(!scale){scale=ref(view.devicePixelRatio||1);scales.set(view,scale)
  let query:MediaQueryList|undefined
  const update=()=>{scale!.value=view.devicePixelRatio||1;query?.removeEventListener('change',update);query=view.matchMedia(`(resolution: ${scale!.value}dppx)`);query.addEventListener('change',update)}
  view.addEventListener('resize',update);view.addEventListener('pagehide',()=>{view.removeEventListener('resize',update);query?.removeEventListener('change',update);scales.delete(view)},{once:true});update()
 }
 return scale.value
}
export const roundedLayoutLength=(css:string,scale:number)=>css.replace(/(?<![\w.-])-?\d+(?:\.\d+)?px\b/g,v=>`${Math.round(parseFloat(v)*scale)/scale}px`)
