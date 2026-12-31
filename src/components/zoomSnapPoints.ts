import { reactive } from 'vue'
import type { SnapType } from './scrollSnapPoints'

const validate=(value:unknown)=>{const n=Number(value);if(!Number.isFinite(n)||n<=0)throw new RangeError('Zoom snap points must be finite positive factors');return n}
export function createZoomSnapPoints(){
 const points=reactive<number[]>([])
 const index=(i:number,insert=false)=>{if(!Number.isInteger(i)||i<0||i>points.length||(!insert&&i===points.length))throw new RangeError('ZoomSnapPoints index out of range');return i}
 const methods={Add:(n:number)=>points.push(validate(n)),Append:(n:number)=>{points.push(validate(n))},Clear:()=>{points.splice(0)},GetAt:(i:number)=>points[index(i)],SetAt:(i:number,n:number)=>{points[index(i)]=validate(n)},InsertAt:(i:number,n:number)=>{points.splice(index(i,true),0,validate(n))},RemoveAt:(i:number)=>{points.splice(index(i),1)},Remove:(n:number)=>{const i=points.indexOf(n);if(i<0)return false;points.splice(i,1);return true}}
 Object.defineProperties(points,{Count:{get:()=>points.length},Size:{get:()=>points.length},...Object.fromEntries(Object.entries(methods).map(([key,value])=>[key,{value}]))})
 return points as typeof points&typeof methods&{readonly Count:number;readonly Size:number}
}
/** Multiplicative distances match zoom-factor space; proximity is a web policy,
 * not a claim about the undocumented DirectManipulation snap threshold. */
export function chooseZoomSnapPoint(points:readonly number[],mode:SnapType,start:number,finish:number,min:number,max:number,discrete=false):number{
 if(mode==='None'||start<=0||finish<=0||Math.abs(start-finish)<.0001)return finish
 let candidates=[...new Set(points.filter(n=>Number.isFinite(n)&&n>0&&n>=min&&n<=max))].sort((a,b)=>a-b)
 if(!candidates.length)return finish
 const nearest=(value:number,available:number[])=>available.reduce((best,v)=>Math.abs(Math.log(v/value))<Math.abs(Math.log(best/value))?v:best)
 if(mode.endsWith('Single')){
  const initial=nearest(start,candidates),i=candidates.indexOf(initial),next=i+(finish>start?1:-1)
  candidates=[initial,...(candidates[next]===undefined?[]:[candidates[next]!])]
 }
 let target=nearest(finish,candidates)
 // A discrete wheel/gesture starting at a mandatory point must be able to
 // leave that point even when its natural stopping position is very close.
 if(discrete&&mode.startsWith('Mandatory')&&Math.abs(target-start)<.0001){const i=candidates.indexOf(target),next=candidates[i+(finish>start?1:-1)];if(next!==undefined)target=next}
 return mode.startsWith('Mandatory')||Math.abs(Math.log(target/finish))<=Math.log(1.07)?target:finish
}
