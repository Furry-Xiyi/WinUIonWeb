import { defineComponent, reactive, watch, nextTick, onBeforeUnmount, type Ref } from 'vue'
import { resolveXamlValue } from './xamlRuntime'
import { isSolidColorBrush } from './brushCore'
import { styleFromResolvedBrush } from './AcrylicBrush'
export interface BrushTransitionValue { Duration:unknown }
export const createBrushTransition=(duration:unknown='0:0:0.2'):BrushTransitionValue=>reactive({Duration:duration})
export default defineComponent({name:'BrushTransition',__xamlReactive:true,__createXamlResource:(read:(name:string)=>unknown,context:{Dispose:(stop:()=>void)=>void;instance?:import('vue').ComponentInternalInstance|null})=>{
 const value=createBrushTransition();context.Dispose(watch(()=>resolveXamlValue(read('Duration'),context.instance??null),duration=>{if(duration!==undefined)value.Duration=duration},{immediate:true}));return value
},props:{Duration:{type:[String,Number,Object],default:'0:0:0.2'}},setup:()=>()=>null})
function milliseconds(value:unknown):number{
 if(typeof value==='number')return Math.max(0,value)
 if(value&&typeof value==='object'&&'TotalMilliseconds'in value)return Math.max(0,Number(value.TotalMilliseconds)||0)
 const s=String(value??'0:0:0.2'),parts=s.split(':').map(Number)
 if(parts.length===3&&parts.every(Number.isFinite))return Math.max(0,(parts[0]*3600+parts[1]*60+parts[2])*1000)
 return 200
}
function colorOf(brush:unknown):string|undefined{
 if(isSolidColorBrush(brush))return String(styleFromResolvedBrush(brush).background??'')
 if(typeof brush==='string'&&brush&&(brush.startsWith('var(')||typeof CSS!=='undefined'&&CSS.supports('color',brush)))return String(styleFromResolvedBrush(brush).background??'')
}
/** Animate replacement of two solid brushes. Mutating the same brush does not
 * trigger a transition; handoff starts at the currently presented color. */
export function useBrushTransition(root:Ref<HTMLElement|null|undefined>,brush:()=>unknown,transition:()=>unknown,property:'backgroundColor'|'color'='backgroundColor'){
 let animation:Animation|undefined,generation=0
 const stop=watch(()=>[root.value,brush(),colorOf(brush()),transition()] as const,async([el,next,color,descriptor],[oldEl,previous,oldColor,oldDescriptor])=>{
  const mine=++generation
  if(!el||el!==oldEl||!descriptor||next===previous||!color||!oldColor||!el.animate||matchMedia('(prefers-reduced-motion: reduce)').matches){animation?.cancel();animation=undefined;return}
  const duration=milliseconds(typeof descriptor==='object'&&'Duration'in descriptor?descriptor.Duration:undefined)
  const handoff=animation?getComputedStyle(el)[property]:undefined;animation?.cancel();animation=undefined
  if(!duration)return
  await nextTick();if(mine!==generation||root.value!==el)return
  const probe=document.createElement('span');probe.style.cssText='position:absolute;visibility:hidden;pointer-events:none';el.append(probe);probe.style.color=oldColor;const start=handoff??getComputedStyle(probe).color;probe.style.color=color;const end=getComputedStyle(probe).color;probe.remove()
  if(start===end)return
  animation=el.animate([{[property]:start},{[property]:end}],{duration,easing:'linear',fill:'both'})
  const a=animation;a.onfinish=()=>{if(animation===a){a.cancel();animation=undefined}}
 },{flush:'pre'})
 onBeforeUnmount(()=>{generation++;stop();animation?.cancel()})
}
