import { computed,onBeforeUnmount,onMounted,ref,watch,type ComponentInternalInstance } from 'vue'
import { createCollectionCurrency,getCollectionCurrency,type CurrencyView } from './collectionCurrency'
import { resolveXamlValue,updateXamlBinding } from './xamlRuntime'

/** WinUI Selector's nullable synchronization switch. Default only uses an ICollectionView-like source. */
export function useSelectorCurrency(props:{IsSynchronizedWithCurrentItem?:unknown;SelectedIndex?:unknown;SelectedItem?:unknown;SelectedValue?:unknown},instance:ComponentInternalInstance|null,source:()=>unknown,items:()=>readonly unknown[],index:()=>number,select:(index:number)=>void,eligible=()=>true){
 const normalize=(value:unknown):boolean|null=>value===undefined||value===null||value===''||value==='Null'?null:![false,'False','false',0,'0'].includes(value as any)
 const bound=computed(()=>normalize(resolveXamlValue(props.IsSynchronizedWithCurrentItem,instance))),local=ref<boolean|null>(bound.value)
 watch(bound,value=>{local.value=value})
 const IsSynchronizedWithCurrentItem=computed({get:()=>local.value,set:value=>{local.value=normalize(value);updateXamlBinding(props.IsSynchronizedWithCurrentItem,local.value,instance)}})
 const owned=createCollectionCurrency(()=>local.value===true&&!getCollectionCurrency(source())?items():[])
 const currency=computed(()=>eligible()&&local.value!==false?(getCollectionCurrency(source())??(local.value===true?owned:null)):null)
 let active:CurrencyView|null=null,busy=false,ready=false
 const pull=()=>{if(!active||busy)return;const p=active.CurrentPosition,wanted=p>=0&&p<items().length?p:-1;if(wanted===index())return;busy=true;try{select(wanted)}finally{busy=false}}
 const push=(selected:number)=>{if(!active||busy||selected===active.CurrentPosition)return;busy=true;try{active.MoveCurrentToPosition(selected>=0&&selected<items().length?selected:-1)}finally{busy=false}if(selected!==active.CurrentPosition)pull()}
 const detach=()=>{active?.removeEventListener?.('CurrentChanged',pull);active=null}
 const attach=()=>{const next=currency.value;if(next===active)return;detach();active=next;if(!active)return;active.addEventListener?.('CurrentChanged',pull);const explicit=[props.SelectedIndex,props.SelectedItem,props.SelectedValue].some(v=>resolveXamlValue(v,instance)!==undefined);if(explicit&&index()>=0)push(index());else pull()}
 onMounted(()=>{ready=true;attach()});watch(currency,()=>{if(ready)attach()},{flush:'post'});watch(()=>currency.value?.CurrentPosition,()=>{if(ready)pull()},{flush:'post'});watch(index,selected=>{if(ready)push(selected)},{flush:'post'});onBeforeUnmount(detach)
 return IsSynchronizedWithCurrentItem
}
