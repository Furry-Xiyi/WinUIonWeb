<template>
  <Transition name="win-switch-presenter-case" :duration="transitionDuration" @before-leave="switchContentLeaving" @before-enter="switchContentEntering">
    <div v-if="isActive" class="win-case-content"><ContentOutlet /></div>
  </Transition>
</template>

<script>
import { CaseContentElement } from './switchPresenterRuntime';
export default { Content: CaseContentElement };
</script>

<script setup>
import {computed,defineComponent,getCurrentInstance,inject,markRaw,onBeforeUnmount,useSlots} from 'vue';
import {renderSwitchContent,switchProperty,switchBoolean,switchContentLeaving,switchContentEntering} from './switchPresenterRuntime';

const props=defineProps({Content:{type:null,default:undefined},Value:{type:null,default:null},IsDefault:{type:[Boolean,String],default:false}});
const emit=defineEmits(['update:Content','update:Value','update:IsDefault']);
const presenter=inject('win-switch-presenter',null),instance=getCurrentInstance(),slots=useSlots();
const content=switchProperty(()=>props.Content,instance,value=>emit('update:Content',value));
const value=switchProperty(()=>props.Value,instance,v=>emit('update:Value',v));
const isDefault=switchProperty(()=>props.IsDefault,instance,v=>emit('update:IsDefault',v),switchBoolean);
const declaredContent=()=>slots.default?.()??[];
const api=markRaw({get Content(){return content.value===undefined?declaredContent:content.value},set Content(v){content.value=v},get Value(){return value.value},set Value(v){value.value=v},get IsDefault(){return isDefault.value},set IsDefault(v){isDefault.value=v}});
const unregister=presenter?.registerCase(api);
const isActive=computed(()=>presenter?presenter.isCaseActive(api):isDefault.value);
const ContentOutlet=defineComponent({setup:()=>()=>renderSwitchContent(api.Content)});
const transitionDuration=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?{enter:0,leave:0}:{enter:400,leave:200};
defineExpose(api);
onBeforeUnmount(()=>unregister?.());
</script>

<style>
.win-case-content {
  min-width: 0;
}

.win-switch-presenter-case-enter-active {
  animation:
    win-switch-presenter-case-offset-in 400ms cubic-bezier(0.1, 0.9, 0.2, 1) both,
    win-switch-presenter-case-opacity-in 200ms ease-out both;
}

.win-switch-presenter-case-leave-active {
  position: absolute;
  inset: 0;
  width: 100%;
  animation:
    win-switch-presenter-case-offset-out 200ms cubic-bezier(0.1, 0.9, 0.2, 1) both,
    win-switch-presenter-case-opacity-out 100ms ease-out both;
}

@keyframes win-switch-presenter-case-offset-in {
  from { transform: translateY(24px); }
  to { transform: translateY(0); }
}

@keyframes win-switch-presenter-case-offset-out {
  from { transform: translateY(0); }
  to { transform: translateY(24px); }
}

@keyframes win-switch-presenter-case-opacity-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes win-switch-presenter-case-opacity-out {
  from { opacity: 1; }
  to { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .win-switch-presenter-case-enter-active,.win-switch-presenter-case-leave-active { animation:none; } }
</style>
