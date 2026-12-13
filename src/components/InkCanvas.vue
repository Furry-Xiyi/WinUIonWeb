<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref, getCurrentInstance, useAttrs, watch } from 'vue';
import { resolveXamlValue } from './xamlRuntime';
import type { InkToolbarTool, InkToolSettings } from './inkToolbarTools';
import { inkHapticsHostKey, inkHapticsStrokeId } from './inkHapticsHost';

export interface InkPoint { x:number; y:number; pressure:number }
export interface InkStroke { tool:Exclude<InkToolbarTool,'Eraser'>; color:string; width:number; points:InkPoint[] }
defineOptions({ inheritAttrs:false });
const props = withDefaults(defineProps<{ InputDeviceTypes?:string|string[]|number; IsInputEnabled?:boolean|string; InkColor?:string; StrokeWidth?:number|string }>(), {
  InputDeviceTypes:'Pen', IsInputEnabled:true, InkColor:'#000000', StrokeWidth:4
});
const emit = defineEmits<{ StrokesCollected:[strokes:InkStroke[]]; StrokesErased:[strokes:InkStroke[]]; StrokesChanged:[count:number] }>();
const vm = getCurrentInstance(), attrs = useAttrs();
const surface = ref<SVGSVGElement>();
const strokes = ref<InkStroke[]>([]), active = ref<InkStroke>();
const settings = ref<InkToolSettings>();
const get = (value:unknown) => resolveXamlValue(value, vm);
const name = computed(() => String(get(attrs['AutomationProperties.Name'] ?? attrs['aria-label']) ?? ''));
const enabledOverride = ref<boolean>(), devicesOverride = ref<string | number>();
const enabled = computed(() => enabledOverride.value ?? String(get(props.IsInputEnabled)).toLowerCase() !== 'false');
const devices = computed(() => { const value = devicesOverride.value ?? get(props.InputDeviceTypes); return typeof value === 'number' ? value : String(value ?? ''); });
const labels:Record<string,number> = {touch:1, pen:2, mouse:4};
const allowed = (type:string) => typeof devices.value === 'number' ? !!(devices.value & (labels[type] ?? 0)) : String(devices.value).toLowerCase().split(/[^a-z]+/).includes(type);
const handlesTouch = computed(() => enabled.value && allowed('touch'));
let pointer: number|undefined, eraseFrom: InkPoint|undefined;
const inkHaptics = inject(inkHapticsHostKey, null);
let feedbackStroke: number | undefined;
function stopHaptics() {
  const stroke = feedbackStroke;
  feedbackStroke = undefined;
  if (stroke !== undefined) {
    try { inkHaptics?.End(stroke); } catch { /* Haptics must never block drawing. */ }
  }
}
const size = (value:number) => Number.isFinite(value) ? Math.max(1,Math.min(100,value)) : 4;
function point(event:PointerEvent):InkPoint {
  const box = surface.value!.getBoundingClientRect();
  const scale = surface.value!.getScreenCTM();
  return {
    x:(event.clientX-box.left)/(Math.abs(scale?.a ?? 1) || 1), y:(event.clientY-box.top)/(Math.abs(scale?.d ?? 1) || 1),
    pressure:event.pointerType === 'pen' && event.pressure > 0 ? event.pressure : .5
  };
}
function distance(p:InkPoint,a:InkPoint,b:InkPoint) {
  const x=b.x-a.x, y=b.y-a.y;
  const t=x||y ? Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y))) : 0;
  return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);
}
function erase(p:InkPoint) {
  const previous=eraseFrom ?? p; eraseFrom=p;
  const side=(a:InkPoint,b:InkPoint,c:InkPoint)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const removed=strokes.value.filter(s=>s.points.some((q,i)=>{
    const last=s.points[Math.max(0,i-1)];
    return Math.min(distance(p,last,q),distance(previous,last,q),distance(q,previous,p),distance(last,previous,p)) <= s.width/2+7 ||
      side(last,q,previous)*side(last,q,p)<0 && side(previous,p,last)*side(previous,p,q)<0;
  }));
  if (!removed.length) return;
  strokes.value=strokes.value.filter(s=>!removed.includes(s));
  emit('StrokesErased',removed); emit('StrokesChanged',strokes.value.length);
}
function down(e:PointerEvent) {
  if (!enabled.value || !allowed(e.pointerType) || pointer !== undefined || (e.button !== 0 && !(e.pointerType === 'pen' && e.button === 5))) return;
  e.preventDefault(); pointer=e.pointerId;
  surface.value?.setPointerCapture(e.pointerId);
  const options=settings.value ?? {tool:'BallpointPen',color:String(get(props.InkColor)),width:Number(get(props.StrokeWidth))};
  const tool=e.pointerType === 'pen' && e.button === 5 ? 'Eraser' : options.tool;
  if (inkHaptics && e.isTrusted && e.pointerType === 'pen') {
    feedbackStroke = inkHapticsStrokeId();
    try { inkHaptics.Begin(feedbackStroke, tool); } catch { /* Drawing remains available. */ }
  }
  if (tool === 'Eraser') erase(point(e)); else active.value={tool,color:options.color,width:size(options.width),points:[point(e)]};
}
function move(e:PointerEvent) {
  if (pointer !== e.pointerId) return;
  if (feedbackStroke !== undefined && surface.value) {
    const { left, right, top, bottom } = surface.value.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) stopHaptics();
  }
  const events=e.getCoalescedEvents?.() ?? [];
  for (const event of events.length ? events : [e]) {
    const p=point(event);
    if (active.value) {
      const last=active.value.points.at(-1)!;
      if (Math.hypot(p.x-last.x,p.y-last.y)>=.2) active.value.points.push(p);
    } else erase(p);
  }
}
function end(e?:PointerEvent,commit=true) {
  if (pointer===undefined || e && pointer!==e.pointerId) return;
  stopHaptics();
  if (e && commit && active.value) move(e);
  const id=pointer; pointer=undefined; eraseFrom=undefined;
  const finished=active.value; active.value=undefined;
  if (surface.value?.hasPointerCapture(id)) surface.value.releasePointerCapture(id);
  if (finished && commit) {
    strokes.value.push(finished);
    emit('StrokesCollected',[finished]); emit('StrokesChanged',strokes.value.length);
  }
}
function Clear() {
  end(undefined,false);
  const removed=strokes.value; strokes.value=[];
  if (removed.length) emit('StrokesErased',removed);
  emit('StrokesChanged',0);
}
function GetStrokes():InkStroke[] {
  return strokes.value.map(s=>({...s,points:s.points.map(p=>({...p}))}));
}
async function SaveAsync(output?:WritableStream<Uint8Array>) {
  const data=JSON.stringify({format:'winuionweb-ink',version:1,strokes:GetStrokes()});
  if (!output) return data;
  const writer=output.getWriter();
  try { await writer.write(new TextEncoder().encode(data)); } finally { writer.releaseLock(); }
}
async function LoadAsync(source:string|Blob|ReadableStream<Uint8Array>) {
  const raw=typeof source==='string' ? source : source instanceof Blob ? await source.text() : await new Response(source).text();
  if (raw.length>24_000_000) throw new TypeError('Ink document is too large');
  const data=JSON.parse(raw);
  if (data?.format!=='winuionweb-ink' || data.version!==1 || !Array.isArray(data.strokes) || data.strokes.length>5000) throw new TypeError('Invalid ink document');
  let total=0;
  for (const s of data.strokes) {
    if (!['BallpointPen','FountainPen','Pencil','Highlighter'].includes(s?.tool) || typeof s.color!=='string' || !/^(?:#[\da-f]{3,8}|[a-z]{1,25})$/i.test(s.color) ||
      size(s.width)!==s.width || !Array.isArray(s.points) || !s.points.length || (total+=s.points.length)>250000 ||
      s.points.some((p:InkPoint)=>!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.pressure) || p.pressure<0 || p.pressure>1)) throw new TypeError('Invalid ink stroke');
  }
  end(undefined,false); strokes.value=data.strokes;
  emit('StrokesChanged',strokes.value.length);
}
const InkPresenter={
  get IsInputEnabled(){return enabled.value;}, set IsInputEnabled(value:boolean){enabledOverride.value=value;},
  get InputDeviceTypes(){return devices.value;}, set InputDeviceTypes(value:string|number){devicesOverride.value=value;},
  StrokeContainer:{Clear,GetStrokes,SaveAsync,LoadAsync},
  UpdateDefaultDrawingAttributes: (value?:InkToolSettings)=>{settings.value=value;},
  CopyDefaultDrawingAttributes: ():InkToolSettings=>settings.value ? {...settings.value} : {tool:'BallpointPen',color:String(get(props.InkColor)),width:size(Number(get(props.StrokeWidth)))}
};
function path(s:InkStroke) {
  const points=s.points;
  if (s.tool==='Highlighter') return points.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ')+(points.length===1?' h0.001':'');
  let d='';
  points.forEach((p,i)=>{
    const r=Math.max(.25,s.width*(.3+p.pressure*.4));
    d+=`M${p.x-r} ${p.y}a${r} ${r} 0 1 1 ${2*r} 0a${r} ${r} 0 1 1 ${-2*r} 0z`;
    if (!i) return;
    const last=points[i-1], angle=Math.atan2(p.y-last.y,p.x-last.x), nx=-Math.sin(angle), ny=Math.cos(angle), r0=Math.max(.25,s.width*(.3+last.pressure*.4));
    d+=`M${last.x+nx*r0} ${last.y+ny*r0}L${last.x-nx*r0} ${last.y-ny*r0}L${p.x-nx*r} ${p.y-ny*r}L${p.x+nx*r} ${p.y+ny*r}z`;
  });
  return d;
}
const displayed=computed(()=>active.value ? [...strokes.value,active.value] : strokes.value);
defineExpose({InkPresenter,Clear,GetStrokes,SaveAsync,LoadAsync});
watch(enabled, value => { if (!value) stopHaptics(); });
onBeforeUnmount(()=>end(undefined,false));
</script>
<template>
  <svg ref="surface" class="wui-ink-canvas" :class="[attrs.class,{'wui-ink-touch':handlesTouch}]" :style="[attrs.style,{cursor:enabled?'crosshair':undefined}]"
    :aria-label="name || undefined" role="img" @pointerdown="down" @pointermove="move" @pointerup="end($event)" @pointercancel="end($event,false)" @lostpointercapture="end($event,false)" @pointerleave="stopHaptics">
    <path v-for="(stroke,i) in displayed" :key="i" :d="path(stroke)" :fill="stroke.tool==='Highlighter'?'none':stroke.color" :stroke="stroke.tool==='Highlighter'?stroke.color:'none'"
      :stroke-width="stroke.width" stroke-linecap="round" stroke-linejoin="round" :opacity="stroke.tool==='Highlighter'?.32:stroke.tool==='Pencil'?.68:1" />
  </svg>
</template>
<style scoped>
.wui-ink-canvas { display:block; width:100%; height:100%; overflow:hidden; }
.wui-ink-touch { touch-action:none; }
</style>
