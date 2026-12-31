<template>
  <div class="win-switch-presenter" v-bind="$attrs" :style="layoutStyle">
    <slot />
    <Transition name="win-switch-presenter-case" :duration="transitionDuration" @before-leave="switchContentLeaving" @before-enter="switchContentEntering">
      <div v-if="programmaticCase" :key="programmaticKey" class="win-case-content"><ProgrammaticContent /></div>
    </Transition>
  </div>
</template>

<script>
import { SwitchPresenterCasesElement } from './switchPresenterRuntime';
export default { SwitchCases: SwitchPresenterCasesElement };
</script>

<script setup>
import {computed,defineComponent,getCurrentInstance,onBeforeUnmount,provide,ref,toRaw,useAttrs} from 'vue';
import {frameworkLayoutStyle} from './frameworkLayout';
import {CaseCollection,renderSwitchContent,switchProperty,switchBoolean,switchValuesEqual,switchContentLeaving,switchContentEntering} from './switchPresenterRuntime';

defineOptions({inheritAttrs:false});
const props=defineProps({Value:{type:null,default:null},SwitchCases:{type:[Array,Object,String],default:undefined},TargetType:{type:null,default:null}});
const emit=defineEmits(['update:Value','update:TargetType','update:SwitchCases']);
const instance=getCurrentInstance(),attrs=useAttrs();
const layoutStyle=computed(()=>frameworkLayoutStyle(attrs,instance));
const Value=switchProperty(()=>props.Value,instance,value=>emit('update:Value',value));
const TargetType=switchProperty(()=>props.TargetType,instance,value=>emit('update:TargetType',value));
const defaultCases=new CaseCollection();
const registered=new Set();
const version=ref(0);
const explicit=switchProperty(()=>props.SwitchCases,instance,value=>emit('update:SwitchCases',value),value=>value===undefined?undefined:value);
const SwitchCases=computed({get:()=>explicit.value===undefined?defaultCases:Array.isArray(explicit.value)?explicit.value:[],set:value=>{explicit.value=value}});
const CurrentCase=computed(()=>{
  const cases=SwitchCases.value;
  return cases.find(entry=>entry&&!switchBoolean(entry.IsDefault)&&switchValuesEqual(entry.Value,Value.value,TargetType.value,instance))
      ??cases.findLast(entry=>entry&&switchBoolean(entry.IsDefault))??null;
});
const programmaticCase=computed(()=>{void version.value;const current=CurrentCase.value;return current&&!registered.has(toRaw(current))?current:null});
const caseKeys=new WeakMap();let nextKey=0;
const programmaticKey=computed(()=>{const current=toRaw(programmaticCase.value);if(!current||typeof current!=='object')return -1;if(!caseKeys.has(current))caseKeys.set(current,++nextKey);return caseKeys.get(current)});
const transitionDuration=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?{enter:0,leave:0}:{enter:400,leave:200};
const ProgrammaticContent=defineComponent({setup:()=>()=>renderSwitchContent(programmaticCase.value?.Content)});
const registerCase=entry=>{
  registered.add(toRaw(entry));defaultCases.Add(entry);version.value++;
  return ()=>{registered.delete(toRaw(entry));defaultCases.Remove(entry);version.value++};
};
const isCaseActive=entry=>CurrentCase.value!==null&&toRaw(CurrentCase.value)===toRaw(entry);
provide('win-switch-presenter',{registerCase,isCaseActive,CurrentCase});
defineExpose({Value,SwitchCases,TargetType,CurrentCase});
onBeforeUnmount(()=>{registered.clear();defaultCases.Clear()});
</script>

<style>
.win-switch-presenter { min-width:0; position:relative; }
</style>
