import { computed, ref, shallowRef, watch, reactive, markRaw, toRaw, type ComponentInternalInstance, type VNode, h, Fragment, cloneVNode, isVNode, defineComponent } from 'vue'
import { resolveXamlValue, resolveXamlResourceObject, updateXamlBinding } from './xamlRuntime'
import ContentPresenter from './ContentPresenter.vue'

export interface SwitchCaseValue { Value?: unknown; IsDefault?: boolean|string; Content?: unknown }
export class SwitchCase implements SwitchCaseValue {
  constructor(public Value: unknown = null, public Content: unknown = null, public IsDefault = false){return reactive(this)}
}
export class CaseCollection extends Array<SwitchCaseValue> {
  static get [Symbol.species](){return Array}
  constructor(...items:SwitchCaseValue[]){super(...items);return reactive(this) as unknown as CaseCollection}
  get Count(){return this.length}
  GetAt(index:number){this.check(index);return this[index]}
  SetAt(index:number,item:SwitchCaseValue){this.check(index);this[index]=item}
  Add(item:SwitchCaseValue){this.push(item)}
  Append(item:SwitchCaseValue){this.push(item)}
  InsertAt(index:number,item:SwitchCaseValue){if(!Number.isInteger(index)||index<0||index>this.length)throw new RangeError('Case index');this.splice(index,0,item)}
  RemoveAt(index:number){this.check(index);this.splice(index,1)}
  RemoveAtEnd(){this.RemoveAt(this.length-1)}
  Remove(item:SwitchCaseValue){const index=this.findIndex(x=>toRaw(x)===toRaw(item));if(index<0)return false;this.splice(index,1);return true}
  IndexOf(item:SwitchCaseValue){return this.findIndex(x=>toRaw(x)===toRaw(item))}
  Clear(){this.splice(0)}
  private check(index:number){if(!Number.isInteger(index)||index<0||index>=this.length)throw new RangeError('Case index')}
}
export const SwitchPresenterCasesElement=defineComponent({name:'SwitchPresenter.SwitchCases',setup:(_,ctx)=>()=>h(Fragment,ctx.slots.default?.())})
export const CaseContentElement=defineComponent({name:'Case.Content',setup:(_,ctx)=>()=>h(Fragment,ctx.slots.default?.())})
export const CaseCollectionElement=defineComponent({name:'CaseCollection',setup:(_,ctx)=>()=>h(Fragment,ctx.slots.default?.())})
Object.defineProperty(CaseCollection,'__vccOpts',{value:CaseCollectionElement})
const unset=Symbol('unset')
export const switchProperty=(read:()=>unknown,instance:ComponentInternalInstance|null,emit:(value:unknown)=>void, normalize:(value:unknown)=>unknown=(value=>value))=>{
  const local=shallowRef<unknown>(unset)
  const resolved=computed(()=>resolveXamlValue(read(),instance))
  watch(resolved,()=>local.value=unset)
  return computed({get:()=>local.value===unset?normalize(resolved.value):local.value,set:value=>{const next=normalize(value);local.value=next;updateXamlBinding(read(),next,instance);emit(next)}})
}
export const switchContentLeaving=(element:Element)=>{if(element instanceof HTMLElement)element.inert=true;element.setAttribute('aria-hidden','true')}
export const switchContentEntering=(element:Element)=>{if(element instanceof HTMLElement)element.inert=false;element.removeAttribute('aria-hidden')}
export const switchBoolean=(value:unknown)=>value===true||String(value).toLowerCase()==='true'
export const renderSwitchContent=(content:unknown)=>{
  if(typeof content==='function')return h(Fragment,(content as ()=>VNode[])()??[])
  if(isVNode(content))return cloneVNode(content)
  if(Array.isArray(content))return h(Fragment,content.map(item=>isVNode(item)?cloneVNode(item):h(ContentPresenter,{Content:item})))
  return content==null?null:h(ContentPresenter,{Content:content})
}
const typeOf=(value:unknown)=>typeof value==='string'?value.split(':').at(-1)?.split('.').at(-1)?.toLowerCase():value
const notComparable=Symbol('not comparable')
const convert=(value:unknown,target:unknown)=>{
  if(value===null||value===undefined)return value
  const name=typeOf(target)
  if(name===String||name==='string')return typeof value==='object'?notComparable:String(value)
  if(name===Boolean||name==='boolean'||name==='bool'){
    if(typeof value==='boolean')return value
    if(typeof value==='string'){if(value.toLowerCase()==='true')return true;if(value.toLowerCase()==='false')return false}
    if(typeof value==='number'&&Number.isFinite(value))return value!==0
    return notComparable
  }
  if(name===Number||['int16','int32','int64','uint16','uint32','uint64','double','single','float','decimal','number','byte','sbyte'].includes(String(name))){
    if((typeof value!=='number'&&typeof value!=='string')||String(value).trim()==='')return notComparable
    const number=Number(value);if(!Number.isFinite(number))return notComparable
    const integral = /^(u?int(16|32|64)|s?byte)$/.exec(String(name))
    if (integral) {
      const bits = Number(integral[2] ?? 8)
      const unsigned = name === 'byte' || String(name).startsWith('u')
      const limit = 2 ** (bits - (unsigned ? 0 : 1))
      if (!Number.isSafeInteger(number) || number < (unsigned ? 0 : -limit) || number >= limit) return notComparable
    }
    return number
  }
  if(target&&typeof target==='object'&&typeof value==='string'&&Object.prototype.hasOwnProperty.call(target,value)){
    const mapped=(target as Record<string,unknown>)[value];if(typeof mapped==='number'||typeof mapped==='string')return mapped
  }
  return toRaw(value)
}
export const switchValuesEqual=(left:unknown,right:unknown,target:unknown,instance:ComponentInternalInstance|null)=>{
  if(Object.is(toRaw(left),toRaw(right)))return true
  if(left==null||right==null)return false
  const mapped=typeof target==='string' ? resolveXamlResourceObject(target,instance)??resolveXamlResourceObject(target.split(':').at(-1),instance)??target:target
  if (!mapped) return false // Toolkit compares the original values when TargetType is absent.
  const a=convert(left,mapped),b=convert(right,mapped)
  return a!==notComparable&&b!==notComparable&&Object.is(a,b)
}
