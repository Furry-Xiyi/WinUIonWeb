import { computed, ref, toRaw, watch } from 'vue'

type Handler=(sender:CurrencyView,args:Record<string,unknown>)=>void
export interface CurrencyView {
 readonly CurrentItem:unknown;readonly CurrentPosition:number;readonly IsCurrentBeforeFirst:boolean;readonly IsCurrentAfterLast:boolean
 MoveCurrentTo(item:unknown):boolean;MoveCurrentToPosition(position:number):boolean;MoveCurrentToFirst():boolean;MoveCurrentToLast():boolean;MoveCurrentToNext():boolean;MoveCurrentToPrevious():boolean
 addEventListener(name:string,handler:Handler):void;removeEventListener(name:string,handler:Handler):void
}
export const collectionCurrencyKey=Symbol('winui-collection-currency')
const same=(a:unknown,b:unknown)=>Object.is(toRaw(a),toRaw(b))
export function createCollectionCurrency(items:()=>readonly unknown[]):CurrencyView{
 const pos=ref(items().length?0:-1),handlers=new Map<string,Set<Handler>>()
 const current=computed(()=>pos.value>=0&&pos.value<items().length?items()[pos.value]:null)
 const raise=(name:string,args:Record<string,unknown>)=>{for(const handler of [...(handlers.get(name.toLowerCase())??[])])handler(api,args)}
 const move=(position:number)=>{
  const count=items().length;if(!Number.isInteger(position)||position < -1||position>count)throw new RangeError('CurrentPosition is outside the collection')
  if(position===pos.value)return position>=0&&position<count
  const args={IsCancelable:true,Cancel:false};raise('CurrentChanging',args);if(args.Cancel)return false
  pos.value=position;raise('CurrentChanged',{});return position>=0&&position<count
 }
 const api:CurrencyView={get CurrentItem(){return current.value},get CurrentPosition(){return pos.value},get IsCurrentBeforeFirst(){return pos.value<0},get IsCurrentAfterLast(){return pos.value>=items().length},
  MoveCurrentTo:item=>{const index=items().findIndex(e=>same(e,item));return index>=0?move(index):false},MoveCurrentToPosition:move,
  MoveCurrentToFirst:()=>move(items().length?0:-1),MoveCurrentToLast:()=>move(items().length-1),MoveCurrentToNext:()=>move(Math.min(items().length,pos.value+1)),MoveCurrentToPrevious:()=>move(Math.max(-1,pos.value-1)),
  addEventListener(name,handler){const key=name.toLowerCase();let set=handlers.get(key);if(!set){set=new Set;handlers.set(key,set)}set.add(handler)},removeEventListener(name,handler){handlers.get(name.toLowerCase())?.delete(handler)}}
 watch(()=>[...items()],(next,previous)=>{
  const previousPosition=pos.value,old=previous[previousPosition],oldSelected=previousPosition>=0&&previousPosition<previous.length
  let position=previousPosition
  if(oldSelected){const found=next.findIndex(e=>same(e,old));position=found>=0?found:Math.min(previousPosition,next.length-1)}
  else if(!previous.length&&next.length)position=0
  else if(previousPosition>=previous.length&&previousPosition>=0)position=next.length
  if(position!==previousPosition||oldSelected&&!same(old,next[position])){raise('CurrentChanging',{IsCancelable:false,Cancel:false});pos.value=position;raise('CurrentChanged',{})}
 },{flush:'sync'})
 return api
}
export function attachCollectionCurrency<T extends unknown[]>(items:T,currency:CurrencyView):T&CurrencyView{
 Object.defineProperty(items,collectionCurrencyKey,{value:currency})
 for(const key of ['CurrentItem','CurrentPosition','IsCurrentBeforeFirst','IsCurrentAfterLast'] as const)Object.defineProperty(items,key,{get:()=>currency[key],enumerable:false})
 for(const key of ['MoveCurrentTo','MoveCurrentToPosition','MoveCurrentToFirst','MoveCurrentToLast','MoveCurrentToNext','MoveCurrentToPrevious','addEventListener','removeEventListener'] as const)Object.defineProperty(items,key,{value:currency[key],enumerable:false})
 return items as T&CurrencyView
}
export const getCollectionCurrency=(source:unknown):CurrencyView|null=>{
 if(!source||typeof source!=='object')return null
 const value=source as Record<PropertyKey,unknown>
 if(value[collectionCurrencyKey])return value[collectionCurrencyKey] as CurrencyView
 // Application-owned collection views can supply a real current-record contract.
 if('CurrentPosition' in value&&'CurrentItem' in value&&typeof value.MoveCurrentToPosition==='function')return source as CurrencyView
 return null
}
