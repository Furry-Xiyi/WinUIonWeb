<template>
  <div
    ref="rootRef"
    class="win-animated-visual-player"
    :class="{ 'is-playing': IsPlaying, 'is-loaded': IsAnimatedVisualLoaded }"
    :style="rootStyle"
    role="img">
    <svg v-if="visualSource" class="win-animated-visual" :viewBox="visualViewBox" :preserveAspectRatio="aspectRatio" aria-hidden="true" v-html="visualFrame" />
    <img v-else-if="fallbackSource" class="win-animated-visual-fallback" :src="fallbackSource" alt="" />
    <svg v-else class="win-animated-visual" viewBox="0 0 375 667" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <rect class="lottie-background" x="0" y="0" width="375" height="667" />
      <g class="lottie-mark">
        <path class="mark-stroke mark-stroke-1" d="M112 333h151" />
        <path class="mark-stroke mark-stroke-2" d="M145 287v92" />
        <path class="mark-stroke mark-stroke-3" d="M188 268v131" />
        <path class="mark-stroke mark-stroke-4" d="M231 287v92" />
        <circle class="mark-dot mark-dot-1" cx="112" cy="333" r="10" />
        <circle class="mark-dot mark-dot-2" cx="145" cy="287" r="10" />
        <circle class="mark-dot mark-dot-3" cx="188" cy="268" r="10" />
        <circle class="mark-dot mark-dot-4" cx="231" cy="287" r="10" />
        <circle class="mark-dot mark-dot-5" cx="263" cy="333" r="10" />
      </g>
    </svg>
    <div v-if="!IsAnimatedVisualLoaded && $slots.FallbackContent" class="win-animated-visual-fallback-content">
      <slot name="FallbackContent" />
    </div>
  </div>
</template>

<script setup>
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { resolveXamlValue } from './xamlRuntime';
import { boolValue } from './layout';

const props = defineProps({
  Source: { type: [String, Object], default: null },
  FallbackContent: { type: [String, Object], default: null },
  AutoPlay: { type: [Boolean, String], default: true },
  AnimationOptimization: { type: String, default: 'Latency' },
  PlaybackRate: { type: [Number, String], default: 1 },
  Stretch: { type: String, default: 'Uniform' },
  Width: { type: [String, Number], default: '' },
  Height: { type: [String, Number], default: '' },
  MinWidth: { type: [String, Number], default: '' },
  MinHeight: { type: [String, Number], default: '' },
  MaxWidth: { type: [String, Number], default: '' },
  MaxHeight: { type: [String, Number], default: '' },
  HorizontalAlignment: { type: String, default: '' },
  VerticalAlignment: { type: String, default: '' }
});

const instance = getCurrentInstance();
const resolve = value => resolveXamlValue(value, instance);
const source = computed(() => resolve(props.Source));
const autoPlay = computed(() => boolValue(resolve(props.AutoPlay)));
const playbackRate = computed(() => { const value = Number(resolve(props.PlaybackRate)); return Number.isFinite(value) ? value : 1; });
const rootRef = ref(null);
const IsPlaying = ref(false);
const IsAnimatedVisualLoaded = ref(false);
const progress = ref(0);
const visualSource = computed(() => typeof source.value?.render === 'function' && source.value?.size ? source.value : null);
const Duration = computed(() => visualSource.value ? visualSource.value.duration * 1000 : 5967);
const visualViewBox = computed(() => "0 0 " + visualSource.value.size.width + " " + visualSource.value.size.height);
const aspectRatio = computed(() => resolve(props.Stretch) === 'Fill' ? 'none' : resolve(props.Stretch) === 'UniformToFill' ? 'xMidYMid slice' : 'xMidYMid meet');
const visualFrame = computed(() => visualSource.value?.render(progress.value));
let frame = 0;
let timeline = null;
let lastTime;
const clampProgress = value => Math.max(0, Math.min(1, Number(value) || 0));
const animate = (time) => {
  frame = 0;
  if (!timeline || !IsPlaying.value || !visualSource.value) return;
  const { from, to, looped } = timeline;
  const direction = Math.sign(to - from);
  const distance = Math.abs(to - from);
  const delta = lastTime === undefined ? 0 : (time - lastTime) * Math.abs(playbackRate.value) / Duration.value;
  lastTime = time;
  const total = Math.max(0, (progress.value - from) * direction) + delta;
  if (!distance || (!looped && total >= distance)) {
    progress.value = to;
    IsPlaying.value = false;
    clearPlayTimer();
    return;
  }
  progress.value = from + direction * (looped ? total % distance : total);
  frame = requestAnimationFrame(animate);
};
let playTimer = null;
let playResolve = null;

const cssLength = (value) => {
  if (value === '' || value === null || value === undefined) return undefined;
  return typeof value === 'number' || /^-?\d+(\.\d+)?$/.test(String(value).trim())
    ? `${value}px`
    : String(value);
};

const fallbackSource = computed(() => {
  if (typeof source.value === 'string') return source.value;
  if (source.value && typeof source.value === 'object') {
    return source.value.UriSource || '';
  }
  if (typeof resolve(props.FallbackContent) === 'string' && /^(https?:|data:|\/)/.test(resolve(props.FallbackContent))) {
    return resolve(props.FallbackContent);
  }
  return '';
});

const rootStyle = computed(() => ({
  width: cssLength(resolve(props.Width)),
  height: cssLength(resolve(props.Height)),
  minWidth: cssLength(resolve(props.MinWidth)),
  minHeight: cssLength(resolve(props.MinHeight)),
  maxWidth: cssLength(resolve(props.MaxWidth)),
  maxHeight: cssLength(resolve(props.MaxHeight)),
  justifySelf: ({ Left: 'start', Center: 'center', Right: 'end', Stretch: 'stretch' })[resolve(props.HorizontalAlignment)] || undefined,
  alignSelf: ({ Top: 'start', Center: 'center', Bottom: 'end', Stretch: 'stretch' })[resolve(props.VerticalAlignment)] || undefined,
  '--win-avp-rate': String(Math.abs(playbackRate.value) || 1),
  '--win-avp-direction': playbackRate.value < 0 ? 'reverse' : 'normal',
  '--win-avp-progress': String(progress.value)
}));

const clearPlayTimer = () => {
  cancelAnimationFrame(frame);
  frame = 0;
  timeline = null;
  lastTime = undefined;
  if (playTimer) window.clearTimeout(playTimer);
  playTimer = null;
  if (playResolve) {
    playResolve();
    playResolve = null;
  }
};

const Pause = () => {
  IsPlaying.value = false;
  cancelAnimationFrame(frame);
  frame = 0;
  lastTime = undefined;
  if (playTimer) {
    window.clearTimeout(playTimer);
    playTimer = null;
  }
};

const Resume = () => {
  if (playbackRate.value === 0 || IsPlaying.value || (visualSource.value && !timeline)) return;
  IsPlaying.value = true;
  if (visualSource.value) frame = requestAnimationFrame(animate);
};

const Stop = () => {
  clearPlayTimer();
  IsPlaying.value = false;
  progress.value = 0;
};

const PlayAsync = (fromProgress = 0, toProgress = 1, looped = false) => {
  clearPlayTimer();
  progress.value = Math.max(0, Math.min(1, Number(fromProgress)));
  IsPlaying.value = playbackRate.value !== 0;
  if (!IsPlaying.value) return Promise.resolve();
  return new Promise((resolve) => {
    playResolve = resolve;
    if (visualSource.value) {
      timeline = { from: progress.value, to: clampProgress(toProgress), looped };
      frame = requestAnimationFrame(animate);
      return;
    }
    if (looped) return;
    playTimer = window.setTimeout(() => {
      progress.value = Math.max(0, Math.min(1, Number(toProgress)));
      IsPlaying.value = false;
      playTimer = null;
      playResolve = null;
      resolve();
    }, Duration.value / Math.max(Math.abs(playbackRate.value), 0.01));
  });
};

const SetProgress = (value) => {
  progress.value = Math.max(0, Math.min(1, Number(value)));
};

onMounted(() => {
  IsAnimatedVisualLoaded.value = true;
  if (autoPlay.value) playbackRate.value < 0 ? PlayAsync(1, 0, true) : PlayAsync(0, 1, true);
});

watch(() => autoPlay.value, (value) => {
  if (value) PlayAsync(progress.value, playbackRate.value < 0 ? 0 : 1, true);
  else Pause();
});

watch(() => playbackRate.value, (value) => {
  if (value === 0) Pause();
});

watch(() => source.value, () => {
  Stop();
  IsAnimatedVisualLoaded.value = false;
  requestAnimationFrame(() => {
    IsAnimatedVisualLoaded.value = true;
    if (autoPlay.value) playbackRate.value < 0 ? PlayAsync(1, 0, true) : PlayAsync(0, 1, true);
  });
});

onBeforeUnmount(clearPlayTimer);

defineExpose({
  Diagnostics: null,
  Duration,
  IsAnimatedVisualLoaded,
  IsPlaying,
  ProgressObject: null,
  Pause,
  PlayAsync,
  Resume,
  SetProgress,
  Stop,
  rootRef
});
</script>

<style>
.win-animated-visual-player {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  min-height: 48px;
  overflow: hidden;
  color: #007a87;
}

.win-animated-visual,
.win-animated-visual-fallback {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: contain;
}

.win-animated-visual-fallback-content {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}

.lottie-mark {
  transform-origin: 187.5px 333.5px;
  transform: rotate(calc(var(--win-avp-progress, 0) * 360deg));
  animation: win-lottie-logo 5.967s linear infinite paused;
}

.is-playing .lottie-mark {
  animation-play-state: running;
  animation-duration: calc(5.967s / var(--win-avp-rate, 1));
  animation-direction: var(--win-avp-direction, normal);
}

.mark-stroke {
  fill: none;
  stroke: #007a87;
  stroke-linecap: round;
  stroke-width: 11;
  stroke-dasharray: 1 1;
  transform-box: fill-box;
  transform-origin: center;
  opacity: .78;
}

.mark-stroke-1 { stroke: #00d1c1; stroke-width: 9; }
.mark-stroke-2 { stroke-width: 14; }
.mark-stroke-3 { stroke: #fff; stroke-width: 16; }
.mark-stroke-4 { stroke-width: 14; }

.mark-dot { fill: #fff; }
.mark-dot-1,
.mark-dot-5 { fill: #00d1c1; }

.lottie-background { fill: #00d1c1; }

@keyframes win-lottie-logo {
  0% { transform: rotate(0deg) scale(.92); }
  45% { transform: rotate(180deg) scale(1); }
  100% { transform: rotate(360deg) scale(.92); }
}
</style>
