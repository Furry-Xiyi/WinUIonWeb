<template>
  <div class="win-color-picker" @focus.capture="soundFocus" :class="{ 'cp-has-preview': IsColorPreviewVisible, 'cp-no-preview': !IsColorPreviewVisible, 'cp-horizontal': horizontal, 'cp-no-spectrum': !IsColorSpectrumVisible }">
    <div class="cp-visuals"><div class="cp-spectrum-grid" v-if="IsColorSpectrumVisible || IsColorPreviewVisible">
      <div v-if="IsColorSpectrumVisible" class="cp-spectrum-area" :class="{ 'cp-ring': isRing }">
        <canvas ref="spectrumCanvas" class="cp-spectrum"
                :width="spectrumSize" :height="spectrumSize"
                tabindex="0" :aria-label="spectrumLabel" @keydown="onSpectrumKey"
                @pointerdown="onSpectrumDown" @pointermove="onSpectrumMove" @pointerup="onSpectrumUp"
                @pointercancel="onSpectrumCancel" @lostpointercapture="onSpectrumCancel" @focus="onSpectrumFocus" @blur="onSpectrumBlur"></canvas>
        <div ref="spectrumThumbRef" class="cp-spectrum-thumb" :style="spectrumThumbStyle"></div>
      </div>

      <div class="cp-preview-bar" v-if="IsColorPreviewVisible">
        <div class="cp-preview-current" :style="{ background: currentHex }"></div>
        <div class="cp-preview-previous" v-if="previousPreview" :style="{ background: previousPreview }"></div>
      </div>
    </div>

    <div class="cp-sliders" v-if="IsColorSliderVisible || (IsAlphaEnabled && IsAlphaSliderVisible)">
      <div v-if="IsColorSliderVisible" class="cp-slider-row" role="slider" tabindex="0" :aria-label="thirdLabel" :aria-valuemin="displayRange(thirdChannel)[0]" :aria-valuemax="displayRange(thirdChannel)[1]" :aria-valuenow="displayValue(thirdChannel)" @keydown="onThirdKey" @pointerdown="onValueDown">
        <div class="cp-value-track" ref="valueTrack" :style="{ background: valueGradient }">
          <div class="cp-slider-thumb" :style="{ left: thirdPercent * 100 + '%' }"></div>
        </div>
      </div>
      <div class="cp-slider-row" v-if="IsAlphaEnabled && IsAlphaSliderVisible" @pointerdown="onAlphaDown">
        <div class="cp-alpha-track" ref="alphaTrack" :style="{ '--alpha-color': hsvToRgbStr(hsv.h, hsv.s, hsv.v) }">
          <div class="cp-slider-thumb" :style="{ left: alpha * 100 + '%' }"></div>
        </div>
      </div>
    </div>

    </div><div v-if="IsMoreButtonVisible && !horizontal" class="cp-more-row">
      <Button class="cp-more-button" Style="{StaticResource SubtleButtonStyle}" Click="OnMoreButtonClick">
        <TextBlock class="cp-more-label" Text="{x:Bind ButtonContent1, Mode=OneWay}" />
        <FontIcon class="icon" Glyph="{x:Bind moreGlyph, Mode=OneWay}" />
      </Button>
    </div>

    <div v-if="detailsVisible" class="cp-details-grid">
      <ComboBox Width="120" ItemsSource="{x:Bind colorModelItems, Mode=OneWay}" SelectedIndex="{x:Bind selectedColorModelIndex, Mode=TwoWay}" />
      <TextBox
        v-if="IsHexInputVisible"
        class="cp-hex-box"
        :Text="hexInputText"
        :MaxWidth="132"
        :MaxLength="IsAlphaEnabled ? 9 : 7"
        @update:Text="onHexTextChanged" />

      <template v-if="IsColorChannelTextInputVisible && selectedColorModel === 'RGB'">
        <NumberBox Width="120" :Value="rgb.r" :Minimum="0" :Maximum="255" @update:Value="onRgbValueInput('r', $event)" />
        <TextBlock :Text="t('text.red')" />
        <NumberBox Width="120" :Value="rgb.g" :Minimum="0" :Maximum="255" @update:Value="onRgbValueInput('g', $event)" />
        <TextBlock :Text="t('text.green')" />
        <NumberBox Width="120" :Value="rgb.b" :Minimum="0" :Maximum="255" @update:Value="onRgbValueInput('b', $event)" />
        <TextBlock :Text="t('text.blue')" />
      </template>

      <template v-if="IsColorChannelTextInputVisible && selectedColorModel === 'HSV'">
        <NumberBox Width="120" :Value="hsvHue" :Minimum="displayRange('h')[0]" :Maximum="displayRange('h')[1]" @update:Value="onHsvValueInput('h', $event)" />
        <TextBlock :Text="t('text.hue')" />
        <NumberBox Width="120" :Value="hsvSaturation" :Minimum="displayRange('s')[0]" :Maximum="displayRange('s')[1]" @update:Value="onHsvValueInput('s', $event)" />
        <TextBlock :Text="t('text.saturation')" />
        <NumberBox Width="120" :Value="hsvValue" :Minimum="displayRange('v')[0]" :Maximum="displayRange('v')[1]" @update:Value="onHsvValueInput('v', $event)" />
        <TextBlock :Text="t('text.value')" />
      </template>

      <template v-if="IsAlphaEnabled && IsAlphaTextInputVisible">
        <NumberBox Width="120" :Value="opacityPercent" :Minimum="0" :Maximum="100" @update:Value="onOpacityInput" />
        <TextBlock :Text="t('sample.opacity')" />
      </template>
    </div>

    <ToolTip
      ref="spectrumToolTipRef"
      IsOpen="{x:Bind spectrumToolTipOpen, Mode=TwoWay}"
      Content="{x:Bind spectrumToolTipContent, Mode=OneWay}"
      Placement="Top"
      PlacementTarget="{x:Bind spectrumThumbRef, Mode=OneWay}" />
  </div>
</template>

<script setup>
import { useInteractionSound } from './useInteractionSound'
const soundFocus = useInteractionSound().focus
import { computed as ButtonContentComputed, unref as ButtonContentUnref } from 'vue';
import FontIcon from './/FontIcon.vue';
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick, getCurrentInstance, provide, useAttrs } from 'vue';
import Button from './Button.vue';
import ComboBox from './ComboBox.vue';
import NumberBox from './NumberBox.vue';
import TextBlock from './TextBlock.vue';
import TextBox from './TextBox.vue';
import ToolTip from './ToolTip.vue';
import { useI18n } from './i18n/index';
import { resolveXamlHandler, resolveXamlValue, updateXamlBinding, xamlScopeKey } from './xamlRuntime';

const { t } = useI18n();
const instance = getCurrentInstance();
const attrs = useAttrs();

const props = defineProps({
  Color: { type: [String, Object], default: undefined },
  ColorSpectrumShape: { type: [String, Number], default: undefined },
  ColorSpectrumComponents: { type: [String, Number], default: 'HueSaturation' },
  Orientation: { type: [String, Number], default: 'Vertical' },
  IsColorSpectrumVisible: { type: [Boolean, String], default: undefined },
  PreviousColor: { type: [String, Object], default: undefined },
  MinHue: { type: [String, Number], default: 0 }, MaxHue: { type: [String, Number], default: 359 },
  MinSaturation: { type: [String, Number], default: 0 }, MaxSaturation: { type: [String, Number], default: 100 },
  MinValue: { type: [String, Number], default: 0 }, MaxValue: { type: [String, Number], default: 100 },
  IsMoreButtonVisible: { type: [Boolean, String], default: false },
  IsColorPreviewVisible: { type: [Boolean, String], default: undefined },
  IsColorSliderVisible: { type: [Boolean, String], default: undefined },
  IsColorChannelTextInputVisible: { type: [Boolean, String], default: undefined },
  IsHexInputVisible: { type: [Boolean, String], default: undefined },
  IsAlphaEnabled: { type: [Boolean, String], default: undefined },
  IsAlphaSliderVisible: { type: [Boolean, String], default: undefined },
  IsAlphaTextInputVisible: { type: [Boolean, String], default: undefined },
  modelValue: { type: String, default: '#0067C0' },
  isColorPreviewVisible: { type: Boolean, default: true },
  isColorSliderVisible: { type: Boolean, default: true },
  isColorChannelTextInputVisible: { type: Boolean, default: true },
  isHexInputVisible: { type: Boolean, default: true },
  isAlphaEnabled: { type: Boolean, default: false },
  isAlphaSliderVisible: { type: Boolean, default: true },
  previousColor: { type: String, default: null },
  colorSpectrumShape: { type: String, default: 'Box' }
});

const emit = defineEmits(['update:modelValue', 'update:Color', 'ColorChanged']);

const spectrumSize = 256;
const spectrumCanvas = ref(null);
const spectrumThumbRef = ref(null);
const spectrumToolTipRef = ref(null);
const valueTrack = ref(null);
const alphaTrack = ref(null);

const hsv = reactive({ h: 0, s: 1, v: 1 });
const alpha = ref(1);
const moreExpanded = ref(false);
const hexInputText = ref('');
const selectedColorModelIndex = ref(0);
const resolvedColor = computed(() => colorString(resolveXamlValue(props.Color, instance) ?? props.modelValue ?? '#0067C0'));
const lastEmittedColor = ref(resolvedColor.value);
let spectrumPointer = null;
let spectrumFrame = 0;
let pendingSpectrumPoint = null;
let lastSpectrumPoint = null;
let draggingValue = false;
let draggingAlpha = false;
const spectrumToolTipOpen = ref(false);

const boolValue = (value, fallback) => {
  const resolved = resolveXamlValue(value, instance);
  return resolved === undefined ? fallback : resolved === true;
};
const IsMoreButtonVisible = computed(() => boolValue(props.IsMoreButtonVisible, false));
const ColorSpectrumShape = computed(() => String(resolveXamlValue(props.ColorSpectrumShape, instance) ?? props.colorSpectrumShape));
const IsColorPreviewVisible = computed(() => boolValue(props.IsColorPreviewVisible, props.isColorPreviewVisible));
const IsColorSliderVisible = computed(() => boolValue(props.IsColorSliderVisible, props.isColorSliderVisible));
const IsColorChannelTextInputVisible = computed(() => boolValue(props.IsColorChannelTextInputVisible, props.isColorChannelTextInputVisible));
const IsHexInputVisible = computed(() => boolValue(props.IsHexInputVisible, props.isHexInputVisible));
const IsAlphaEnabled = computed(() => boolValue(props.IsAlphaEnabled, props.isAlphaEnabled));
const IsAlphaSliderVisible = computed(() => boolValue(props.IsAlphaSliderVisible, props.isAlphaSliderVisible));
const IsAlphaTextInputVisible = computed(() => boolValue(props.IsAlphaTextInputVisible, props.isAlphaTextInputVisible));
const horizontal = computed(() => ['horizontal','0'].includes(String(resolveXamlValue(props.Orientation,instance)).toLowerCase()));
const IsColorSpectrumVisible = computed(() => boolValue(props.IsColorSpectrumVisible, true));
const previousPreview = computed(() => { const color=resolveXamlValue(props.PreviousColor,instance) ?? props.previousColor;return color==null?null:colorString(color); });
const detailsVisible = computed(() => horizontal.value || !IsMoreButtonVisible.value || moreExpanded.value);
const colorModelItems = computed(() => [t('control.colorpicker.rgb'), t('control.colorpicker.hsv')]);
const selectedColorModel = computed(() => selectedColorModelIndex.value === 1 ? 'HSV' : 'RGB');
const isRing = computed(() => ['Ring','1'].includes(ColorSpectrumShape.value));
const moreGlyph = computed(() => moreExpanded.value ? '\uE70E' : '\uE70D');

const rgb = computed(() => {
  const { r, g, b } = hsvToRgb(hsv.h, hsv.s, hsv.v);
  return { r, g, b };
});

const currentHex = computed(() => {
  const { r, g, b } = rgb.value;
  const hex = '#' + [r, g, b].map(c => c.toString(16).padStart(2, '0')).join('');
  if (IsAlphaEnabled.value && alpha.value < 1) {
    return hex + Math.round(alpha.value * 255).toString(16).padStart(2, '0');
  }
  return hex;
});

const hexDisplay = computed(() => currentHex.value.toUpperCase());
const spectrumToolTipContent = computed(() => hexDisplay.value);
const OnMoreButtonClick = () => { moreExpanded.value = !moreExpanded.value; };
provide(xamlScopeKey, { spectrumToolTipOpen, spectrumToolTipContent, spectrumThumbRef, OnMoreButtonClick, colorModelItems, selectedColorModelIndex });
const opacityPercent = computed(() => Math.round(alpha.value * 100));
const hsvHue = computed(() => Math.round(hsv.h) % 360);
const hsvSaturation = computed(() => Math.round(hsv.s * 100));
const hsvValue = computed(() => Math.round(hsv.v * 100));

// WinUI enum order and axis contracts: Microsoft Learn ColorSpectrumComponents.
const componentNames=['HueValue','ValueHue','HueSaturation','SaturationHue','SaturationValue','ValueSaturation'];
const namedAxes={HueValue:['h','v'],ValueHue:['v','h'],HueSaturation:['h','s'],SaturationHue:['s','h'],SaturationValue:['s','v'],ValueSaturation:['v','s']};
const axes=computed(()=>{const raw=resolveXamlValue(props.ColorSpectrumComponents,instance);return namedAxes[componentNames[Number(raw)] ?? String(raw)] ?? namedAxes.HueSaturation;});
const thirdChannel=computed(()=>['h','s','v'].find(c=>!axes.value.includes(c)));
const rangeNames={h:['MinHue','MaxHue',359],s:['MinSaturation','MaxSaturation',100],v:['MinValue','MaxValue',100]};
const ranges=computed(()=>Object.fromEntries(Object.entries(rangeNames).map(([c,[min,max,limit]])=>{
 const convert=(name,fallback)=>{const n=Number(resolveXamlValue(props[name],instance));return Number.isFinite(n)?Math.max(0,Math.min(limit,n)):fallback;};
 const lo=convert(min,0),hi=Math.max(lo,convert(max,limit)),scale=c==='h'?1:100;return [c,[lo/scale,hi/scale]];
})));
const channelLabels={h:'text.hue',s:'text.saturation',v:'text.value'};
const spectrumLabel=computed(()=>axes.value.map(c=>t(channelLabels[c])).join(' / '));
const thirdLabel=computed(()=>t(channelLabels[thirdChannel.value]));
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const displayRange=c=>ranges.value[c].map(n=>Math.round(n*(c==='h'?1:100)));
const displayValue=c=>Math.round(hsv[c]*(c==='h'?1:100));
const fraction=(c,value)=>{const [lo,hi]=ranges.value[c];return hi===lo?0:clamp((value-lo)/(hi-lo),0,1);};
const fromFraction=(c,f)=>{const [lo,hi]=ranges.value[c];return lo+(hi-lo)*clamp(f,0,1);};
const inverted=c=>c==='v'||(c==='s'&&axes.value.includes('h'));
const toAxis=(c,n)=>inverted(c)?1-fraction(c,n):fraction(c,n);
const fromAxis=(c,n)=>fromFraction(c,inverted(c)?1-n:n);
const thirdPercent=computed(()=>fraction(thirdChannel.value,hsv[thirdChannel.value]));
const valueGradient=computed(()=>{
 const ch=thirdChannel.value, [lo,hi]=ranges.value[ch];
 const stop=n=>{const c={...hsv,[ch]:n};if(ch==='s')c.v=1;return hsvToRgbStr(c.h,c.s,c.v);};
 if(hi===lo)return stop(lo);
 const values=ch==='h'?[lo,...[60,120,180,240,300].filter(n=>n>lo&&n<hi),hi]:[lo,hi];
 return 'linear-gradient(to right, '+values.map(n=>stop(n)+' '+((n-lo)/(hi-lo)*100)+'%').join(',')+')';
});
const spectrumThumbStyle = computed(() => {
 const thumbColor = (hsv.v > 0.5 && hsv.s < 0.5) ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.9)';
 const [x,y]=axes.value;let a=toAxis(x,hsv[x]),b=toAxis(y,hsv[y]);
 if(isRing.value){
  // Match native radius/angle mapping, including inverted HSV axes.
  b=1-b;const radius=spectrumSize/2-2, angle=a*2*Math.PI;
  return {left:spectrumSize/2+Math.cos(angle)*b*radius+'px',top:spectrumSize/2+Math.sin(angle)*b*radius+'px','--spectrum-thumb-color':thumbColor};
 }
 return {left:a*(spectrumSize-1)+'px',top:b*(spectrumSize-1)+'px','--spectrum-thumb-color':thumbColor};
});
function colorString(value){
 if(typeof value==='object'&&value!==null){
  const pairs=['R','G','B','A'].map(k=>Math.round(Math.max(0,Math.min(255,Number(value[k]??value[k.toLowerCase()]??(k==='A'?255:0))||0))).toString(16).padStart(2,'0'));
  return '#'+pairs.slice(0,pairs[3]==='ff'?3:4).join('');
 }
 return String(value);
}
function applyBounds(){for(const c of ['h','s','v'])hsv[c]=clamp(hsv[c],...ranges.value[c]);}
function onSpectrumKey(e){
 const [x,y]=axes.value;const key=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key))return;
 e.preventDefault();const c=key==='ArrowLeft'||key==='ArrowRight'?x:y;
 const delta=(key==='ArrowRight'||key==='ArrowDown'?1:-1)*(c==='h'?1:.01);
 const dir=inverted(c)?-1:1;hsv[c]=clamp(hsv[c]+dir*delta,...ranges.value[c]);emitColor();
}
function onThirdKey(e){
 const c=thirdChannel.value, [lo,hi]=ranges.value[c],step=c==='h'?1:.01;
 if(e.key==='Home')hsv[c]=lo;else if(e.key==='End')hsv[c]=hi;
 else if(['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(e.key))hsv[c]=clamp(hsv[c]+(['ArrowLeft','ArrowDown'].includes(e.key)?-step:step),lo,hi);else return;
 e.preventDefault();emitColor();
}

function hsvToRgb(h, s, v) {
  let r, g, b;
  const i = Math.floor(h / 60) % 6;
  const f = h / 60 - Math.floor(h / 60);
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

function hsvToRgbStr(h, s, v) {
  const { r, g, b } = hsvToRgb(h, s, v);
  return `rgb(${r},${g},${b})`;
}

function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  let h = 0, s = max === 0 ? 0 : d / max, v = max;
  if (d !== 0) {
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) * 60; break;
      case g: h = ((b - r) / d + 2) * 60; break;
      case b: h = ((r - g) / d + 4) * 60; break;
    }
  }
  return { h, s, v };
}

function parseColor(hex) {
  let str = String(hex ?? '#0067C0').replace('#', '');
  if (str.length === 3) str = str.split('').map(c => c + c).join('');
  const r = parseInt(str.slice(0, 2), 16) || 0;
  const g = parseInt(str.slice(2, 4), 16) || 0;
  const b = parseInt(str.slice(4, 6), 16) || 0;
  let a = 1;
  if (str.length === 8) a = (parseInt(str.slice(6, 8), 16) || 0) / 255;
  return { r, g, b, a };
}

function drawSpectrum() {
  const canvas = spectrumCanvas.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = spectrumSize, h = spectrumSize;
  ctx.clearRect(0, 0, w, h);

  if (isRing.value) {
    drawRingSpectrum(ctx, w, h);
  } else {
    drawBoxSpectrum(ctx, w, h);
  }
}

function paintSpectrum(ctx,w,h,ring){
 const image=ctx.createImageData(w,h),data=image.data;
 const [xAxis,yAxis]=axes.value,base={...hsv},[xl,xh]=ranges.value[xAxis],[yl,yh]=ranges.value[yAxis];
 const xi=inverted(xAxis),yi=inverted(yAxis),radius=w/2-2;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let xf=x/(w-1),yf=y/(h-1);
  if(ring){
   const dx=x-w/2,dy=y-h/2,dist=Math.hypot(dx,dy);
   if(dist>radius)continue;
   xf=(Math.atan2(dy,dx)/(2*Math.PI)+1)%1;yf=1-dist/radius;
  }
  base[xAxis]=xl+(xh-xl)*(xi?1-xf:xf);base[yAxis]=yl+(yh-yl)*(yi?1-yf:yf);
  const {r,g,b}=hsvToRgb(base.h,base.s,base.v),i=(y*w+x)*4;
  data[i]=r;data[i+1]=g;data[i+2]=b;data[i+3]=255;
 }
 ctx.putImageData(image,0,0);
}
function drawBoxSpectrum(ctx,w,h){paintSpectrum(ctx,w,h,false);}
function drawRingSpectrum(ctx,w,h){paintSpectrum(ctx,w,h,true);}

function emitColor() {
  const args = { OldColor: lastEmittedColor.value, NewColor: currentHex.value };
  emit('update:modelValue', currentHex.value);
  emit('update:Color', currentHex.value);
  updateXamlBinding(props.Color, currentHex.value, instance);
  emit('ColorChanged', args);
  resolveXamlHandler(attrs.ColorChanged, instance)?.(args);
  lastEmittedColor.value = currentHex.value;
}

watch(hexDisplay, (value) => {
  hexInputText.value = value;
}, { immediate: true });

function applySpectrumPoint(point) {
  if (!point || (lastSpectrumPoint?.clientX === point.clientX && lastSpectrumPoint?.clientY === point.clientY)) return;
  lastSpectrumPoint = point;
  updateSpectrumFromEvent(point);
}

function endSpectrumDrag() {
  const pointer = spectrumPointer;
  spectrumPointer = null;
  if (spectrumFrame) cancelAnimationFrame(spectrumFrame);
  spectrumFrame = 0;
  pendingSpectrumPoint = lastSpectrumPoint = null;
  const canvas = spectrumCanvas.value;
  if (pointer !== null && canvas?.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
}

function onSpectrumDown(e) {
  if (spectrumPointer !== null || e.button !== 0) return;
  spectrumPointer = e.pointerId;
  e.currentTarget.focus?.({ preventScroll: true });
  e.currentTarget.setPointerCapture(e.pointerId);
  applySpectrumPoint(e);
  spectrumToolTipOpen.value = true;
}

function onSpectrumMove(e) {
  if (e.pointerId !== spectrumPointer) return;
  pendingSpectrumPoint = e;
  if (!spectrumFrame) spectrumFrame = requestAnimationFrame(() => {
    spectrumFrame = 0;
    const point = pendingSpectrumPoint;
    pendingSpectrumPoint = null;
    applySpectrumPoint(point);
  });
}

function onSpectrumUp(e) {
  if (e.pointerId !== spectrumPointer) return;
  applySpectrumPoint(e);
  endSpectrumDrag();
}

function onSpectrumCancel(e) {
  if (e.pointerId === spectrumPointer) endSpectrumDrag();
}

function onSpectrumFocus() {
  spectrumToolTipOpen.value = true;
}

function onSpectrumBlur() {
  endSpectrumDrag();
  spectrumToolTipOpen.value = false;
}

onBeforeUnmount(endSpectrumDrag);

function updateSpectrumFromEvent(e) {
 const rect=spectrumCanvas.value?.getBoundingClientRect();if(!rect?.width||!rect?.height)return;
 const ex=(e.clientX-rect.left)/rect.width*spectrumSize,ey=(e.clientY-rect.top)/rect.height*spectrumSize;
 let xf=clamp(ex/(spectrumSize-1),0,1),yf=clamp(ey/(spectrumSize-1),0,1);
 if(isRing.value){
  const dx=ex-spectrumSize/2,dy=ey-spectrumSize/2;
  xf=(Math.atan2(dy,dx)/(2*Math.PI)+1)%1;yf=1-clamp(Math.hypot(dx,dy)/(spectrumSize/2-2),0,1);
 }
 const [x,y]=axes.value;hsv[x]=fromAxis(x,xf);hsv[y]=fromAxis(y,yf);emitColor();
}

function onValueDown(e) {
  draggingValue = true;
  e.currentTarget.setPointerCapture(e.pointerId);
  updateValueFromEvent(e);
  const el = e.currentTarget;
  el.onpointermove = (ev) => { if (draggingValue) updateValueFromEvent(ev); };
  el.onpointerup = () => { draggingValue = false; el.onpointermove = null; };
}

function updateValueFromEvent(e) {
  const rect = valueTrack.value.getBoundingClientRect();
  const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
  hsv[thirdChannel.value] = fromFraction(thirdChannel.value,x / rect.width);
  emitColor();
}

function onAlphaDown(e) {
  draggingAlpha = true;
  e.currentTarget.setPointerCapture(e.pointerId);
  updateAlphaFromEvent(e);
  const el = e.currentTarget;
  el.onpointermove = (ev) => { if (draggingAlpha) updateAlphaFromEvent(ev); };
  el.onpointerup = () => { draggingAlpha = false; el.onpointermove = null; };
}

function updateAlphaFromEvent(e) {
  const rect = alphaTrack.value.getBoundingClientRect();
  const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
  alpha.value = x / rect.width;
  emitColor();
}

function applyRgbValue(channel, value) {
  let val = parseInt(value) || 0;
  val = Math.max(0, Math.min(255, val));
  const r = channel === 'r' ? val : rgb.value.r;
  const g = channel === 'g' ? val : rgb.value.g;
  const b = channel === 'b' ? val : rgb.value.b;
  const newHsv = rgbToHsv(r, g, b);
  hsv.h = newHsv.h;
  hsv.s = newHsv.s;
  hsv.v = newHsv.v;
  applyBounds();
  emitColor();
}

function onRgbValueInput(channel, value) {
  applyRgbValue(channel, value);
}

function onHsvValueInput(channel, value) {
  const numeric = Number(value) || 0;
  hsv[channel]=clamp(numeric/(channel==='h'?1:100),...ranges.value[channel]);
  emitColor();
}

function onOpacityInput(value) {
  const percent = Math.max(0, Math.min(100, Number(value) || 0));
  alpha.value = percent / 100;
  emitColor();
}

function onHexTextChanged(value) {
  hexInputText.value = value;
  if (value.replace('#', '').trim().length >= 6) {
    onHexInput(value);
  }
}

function onHexInput(source) {
  let val = String(source).replace('#', '').trim();
  if (val.length >= 6) {
    const { r, g, b, a } = parseColor(val);
    const newHsv = rgbToHsv(r, g, b);
    hsv.h = newHsv.h;
    hsv.s = newHsv.s;
    hsv.v = newHsv.v;
    if (IsAlphaEnabled.value) alpha.value = a;
    applyBounds();
    emitColor();
  }
}

function syncFromProp(hex) {
  const { r, g, b, a } = parseColor(hex);
  const newHsv = rgbToHsv(r, g, b);
  hsv.h = newHsv.h;
  hsv.s = newHsv.s;
  hsv.v = newHsv.v;
  if (IsAlphaEnabled.value) alpha.value = a;
  
}

watch(resolvedColor, (val) => {
  if (val && val.toLowerCase() !== currentHex.value.toLowerCase()) {
    syncFromProp(val);
    lastEmittedColor.value = val;
  }
});

watch([axes,ranges,isRing,IsColorSpectrumVisible,()=>hsv[thirdChannel.value]],()=>nextTick(drawSpectrum),{flush:'post'});
watch(ranges,()=>{const previous=currentHex.value;applyBounds();if(previous!==currentHex.value)emitColor();});


watch([spectrumToolTipContent, spectrumThumbStyle], () => {
  if (spectrumToolTipOpen.value) nextTick(() => spectrumToolTipRef.value?.updatePosition?.());
}, { deep: true });

onMounted(() => {
  syncFromProp(resolvedColor.value);
  applyBounds();
  nextTick(drawSpectrum);
  lastEmittedColor.value = resolvedColor.value;
});

const ButtonContent1 = ButtonContentComputed(() => t('text.more'));
</script>

<style>
  .win-color-picker {
    --cp-spectrum-size: 256px;
    --cp-preview-width: 44px;
    --cp-preview-gap: 12px;
    --cp-total-width: calc(var(--cp-spectrum-size) + var(--cp-preview-gap) + var(--cp-preview-width));
    display: inline-flex;
    flex-direction: column;
    gap: 0;
    min-width: 312px;
    max-width: 392px;
    padding: 0 4px;
    user-select: none;
  }

  .win-color-picker.cp-no-preview {
    --cp-total-width: var(--cp-spectrum-size);
  }

  .cp-visuals { display:flex;flex-direction:column; }
  .win-color-picker.cp-horizontal { flex-direction:row;align-items:flex-start;gap:16px;max-width:none; }
  .win-color-picker.cp-horizontal .cp-details-grid { width:var(--cp-total-width); }
  .win-color-picker.cp-no-spectrum .cp-spectrum-grid { grid-template-columns:1fr; width:var(--cp-total-width); }
  .win-color-picker.cp-no-spectrum .cp-preview-bar { flex-direction:row;width:100%; }
  .cp-spectrum-grid {
    display: grid;
    grid-template-columns: var(--cp-spectrum-size) auto;
    column-gap: var(--cp-preview-gap);
    width: var(--cp-total-width);
    margin: 0 0 16px;
  }

  .cp-spectrum-area {
    position: relative;
    width: var(--cp-spectrum-size);
    height: var(--cp-spectrum-size);
    border-radius: 4px;
    overflow: hidden;
  }

    .cp-spectrum-area.cp-ring {
      border-radius: 50%;
    }

  .cp-spectrum {
    display: block;
    width: var(--cp-spectrum-size);
    height: var(--cp-spectrum-size);
    cursor: crosshair;
    /* A two-axis color drag must not become a browser scroll gesture. */
    touch-action: none;
  }

  .cp-ring .cp-spectrum {
    border-radius: 50%;
  }

  .cp-spectrum-thumb {
    position: absolute;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    border: 2px solid var(--spectrum-thumb-color, white);
    box-shadow: 0 0 2px rgba(0,0,0,0.6);
    pointer-events: none;
    transform: translate(-50%, -50%);
  }

    .cp-spectrum-thumb::after {
      content: "";
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--thumb-inner, rgba(255,255,255,0.9));
    }

  .cp-preview-bar {
    display: flex;
    flex-direction: column;
    width: var(--cp-preview-width);
    gap: 0;
    align-self: stretch;
  }

  .cp-preview-current {
    flex: 1;
    border-radius: 4px;
    border: 1px solid var(--CardStrokeColorDefaultBrush);
    min-height: 44px;
  }

  .cp-preview-previous {
    flex: 1;
    border-radius: 4px;
    border: 1px solid var(--CardStrokeColorDefaultBrush);
  }

  .cp-sliders {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: var(--cp-total-width);
    margin: 0 0 16px;
  }

  .cp-slider-row {
    display: flex;
    align-items: center;
    position: relative;
    height: 20px;
    cursor: pointer;
    touch-action: none;
  }

  .cp-value-track {
    position: relative;
    width: 100%;
    height: 12px;
    border-radius: 8px;
    cursor: pointer;
    touch-action: none;
  }

  .cp-alpha-track {
    position: relative;
    width: 100%;
    height: 12px;
    border-radius: 8px;
    background: linear-gradient(to right, transparent, var(--alpha-color, #000)), repeating-conic-gradient(#ccc 0% 25%, #fff 0% 50%) 0 0 / 8px 8px;
    cursor: pointer;
    touch-action: none;
  }

  .cp-slider-thumb {
    position: absolute;
    top: 50%;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--ControlSolidFillColorDefaultBrush);
    border: 1px solid var(--ctrl-elevation-bottom);
    border-top-color: var(--ctrl-elevation-top);
    box-shadow: 0 1px 3px rgba(0,0,0,0.08);
    transform: translate(-50%, -50%);
    pointer-events: none;
    display: flex;
    align-items: center;
    justify-content: center;
  }

    .cp-slider-thumb::after {
      content: "";
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--TextFillColorPrimaryBrush);
      transition: transform var(--fast-duration) var(--fast-out-slow-in);
    }

  .cp-details-grid {
    width: var(--cp-total-width);
    display: grid;
    grid-template-columns: 120px 8px 1fr;
    column-gap: 0;
    row-gap: 12px;
    align-items: center;
  }

  .cp-details-grid > .win-combo-box {
    grid-column: 1;
  }

  .cp-details-grid > .win-number-box {
    grid-column: 1;
  }

  .cp-details-grid > .win-text-block {
    grid-column: 3;
    align-self: center;
  }

  .cp-hex-box {
    grid-column: 3;
    justify-self: end;
    width: 132px;
  }

  .cp-more-row {
    width: var(--cp-total-width);
    display: flex;
    justify-content: flex-end;
    margin: 0 0 12px;
  }

  .cp-more-button {
    min-width: 120px;
    height: 32px;
    padding: 0;
    justify-content: flex-end;
    gap: 0;
    background: transparent;
    border-color: transparent;
  }

  .cp-more-button::after {
    display: none;
  }

  .cp-more-button:hover {
    background: transparent;
    color: var(--TextFillColorSecondaryBrush);
  }

  .cp-more-button:active {
    background: transparent;
    color: var(--TextFillColorTertiaryBrush);
  }

  .cp-more-label {
    margin: 0 8px 0 0;
    line-height: 20px;
  }

  .cp-more-button .icon {
    font-size: 12px;
  }
</style>
