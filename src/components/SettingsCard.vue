<template>
  <component
    :is="IsClickEnabled ? 'button' : 'div'"
    class="win-settings-card"
    :class="{
      clickable: IsClickEnabled,
      'content-left': ContentAlignment === 'Left',
      'content-vertical': ContentAlignment === 'Vertical',
      'has-header-content': hasHeaderContent
    }"
    :style="rootStyle"
    @click="handleClick"
    :type="IsClickEnabled ? 'button' : undefined"
    :role="IsClickEnabled ? undefined : 'group'"
    v-bind="ActionIconToolTip ? { 'tooltipservice.tooltip': ActionIconToolTip } : {}">
    <div class="win-settings-card-surface">
      <div v-if="ContentAlignment !== 'Left'" class="win-settings-card-header">
        <span v-if="hasHeaderIcon" class="win-settings-card-icon icon" aria-hidden="true">
          <slot name="HeaderIcon">
            <span v-if="isHeaderIconMarkup" v-html="resolvedHeaderIcon"></span>
            <template v-else>{{ resolvedHeaderIcon }}</template>
          </slot>
        </span>
        <div class="win-settings-card-text">
          <slot name="Header">
            <TextBlock
              v-if="resolvedHeader"
              class="win-settings-card-title"
              :Text="resolvedHeader"
              FontSize="14"
              LineHeight="20"
              TextWrapping="Wrap" />
          </slot>
          <slot name="Description">
            <TextBlock
              v-if="resolvedDescription"
              class="win-settings-card-desc"
              :Text="resolvedDescription"
              FontSize="var(--SettingsCardDescriptionFontSize, 12px)"
              LineHeight="16"
              Foreground="{ThemeResource TextFillColorSecondaryBrush}"
              TextWrapping="Wrap" />
          </slot>
        </div>
      </div>
      <div class="win-settings-card-content">
        <slot name="Content"><slot></slot></slot>
      </div>
      <span
        v-if="IsClickEnabled && IsActionIconVisible"
        class="win-settings-card-action-icon icon"
        aria-hidden="true">
        <slot name="ActionIcon">
          <span v-if="isActionIconMarkup" v-html="resolvedActionIcon"></span>
          <template v-else>{{ resolvedActionIcon }}</template>
        </slot>
      </span>
    </div>
  </component>
</template>

<script setup>
import { computed, getCurrentInstance, useSlots } from 'vue';
import TextBlock from './TextBlock.vue';
import { resolveXamlValue } from './xamlRuntime';

const props = defineProps({
  Header: { type: [String, Number], default: '' },
  Description: { type: [String, Number], default: '' },
  HeaderIcon: { type: String, default: '' },
  ActionIcon: { type: String, default: '\uE974' },
  ActionIconToolTip: { type: String, default: '' },
  IsClickEnabled: { type: Boolean, default: false },
  ContentAlignment: { type: String, default: 'Right' },
  IsActionIconVisible: { type: Boolean, default: true },
  Height: { type: [String, Number], default: '' },
  Width: { type: [String, Number], default: '' }
});

const emit = defineEmits(['Click']);

const slots = useSlots();
const instance = getCurrentInstance();
const resolvedHeader = computed(() => resolveXamlValue(props.Header, instance));
const resolvedDescription = computed(() => resolveXamlValue(props.Description, instance));
const resolvedHeaderIcon = computed(() => resolveXamlValue(props.HeaderIcon, instance));
const resolvedActionIcon = computed(() => resolveXamlValue(props.ActionIcon, instance));
const hasHeaderIcon = computed(() => Boolean(resolvedHeaderIcon.value) || Boolean(slots.HeaderIcon));
const hasHeaderContent = computed(() => Boolean(resolvedHeader.value) || Boolean(resolvedDescription.value) || hasHeaderIcon.value || Boolean(slots.Header) || Boolean(slots.Description));
const isHeaderIconMarkup = computed(() => String(resolvedHeaderIcon.value || '').trim().startsWith('<'));
const isActionIconMarkup = computed(() => String(resolvedActionIcon.value || '').trim().startsWith('<'));
const cssLength = (value) => {
  if (value === '' || value === undefined || value === null) return '';
  if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value.trim()))) {
    return `${Number(value.trim())}px`;
  }
  return typeof value === 'number' ? `${value}px` : value;
};

const rootStyle = computed(() => {
  const style = {};
  if (props.Height !== '') style.minHeight = cssLength(props.Height);
  if (props.Width !== '') style.width = cssLength(props.Width);
  return style;
});

const handleClick = (e) => {
  if (props.IsClickEnabled) {
    emit('Click', e);
  }
};
</script>

<style>
  .win-settings-card {
    width: 100%;
    border: 1px solid var(--CardStrokeColorDefaultBrush);
    border-radius: 4px;
    margin-bottom: 4px;
    padding: 0;
    display: block;
    min-height: 68px;
    background: transparent;
    color: var(--TextFillColorPrimaryBrush);
    font: inherit;
    text-align: left;
    --settings-card-fill: var(--CardBackgroundFillColorDefaultBrush);
  }

  .win-settings-card-surface {
    position: relative;
    isolation: isolate;
    width: 100%;
    background: transparent;
    border-radius: 4px;
    padding: 16px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    color: var(--TextFillColorPrimaryBrush);
    font: inherit;
    text-align: left;
  }

  .win-settings-card-surface::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    border-radius: inherit;
    background: var(--settings-card-fill);
    transition: background var(--faster-duration, 83ms) linear;
  }

  .win-settings-card.clickable {
    cursor: pointer;
  }

  .win-settings-card.clickable .win-settings-card-surface {
    cursor: pointer;
  }

  .win-settings-card.clickable:hover:not(:active) {
    color: var(--TextFillColorPrimaryBrush);
    --settings-card-fill: var(--ControlFillColorSecondaryBrush);
  }

  .win-settings-card.clickable:hover:not(:active) {
    border-color: var(--ControlStrokeColorDefaultBrush);
  }

  .win-settings-card.clickable:active {
    color: var(--TextFillColorSecondaryBrush);
    --settings-card-fill: var(--ControlFillColorTertiaryBrush);
  }

  .win-settings-card.clickable:active {
    border-color: var(--ControlStrokeColorDefaultBrush);
  }

  .win-settings-card.clickable:active .win-settings-card-icon,
  .win-settings-card.clickable:active .win-settings-card-title,
  .win-settings-card.clickable:active .win-settings-card-desc {
    color: var(--TextFillColorSecondaryBrush);
  }

  html.theme-light .win-settings-card.clickable:hover:not(:active),
  html[data-theme='light'] .win-settings-card.clickable:hover:not(:active) {
    border-bottom-color: var(--ControlStrokeColorSecondaryBrush);
  }

  html.theme-dark .win-settings-card.clickable:hover:not(:active),
  html[data-theme='dark'] .win-settings-card.clickable:hover:not(:active) {
    border-top-color: var(--ControlStrokeColorSecondaryBrush);
  }

  @media (prefers-color-scheme: light) {
    html:not(.theme-dark):not([data-theme='dark']) .win-settings-card.clickable:hover:not(:active) {
      border-bottom-color: var(--ControlStrokeColorSecondaryBrush);
    }
  }

  @media (prefers-color-scheme: dark) {
    html:not(.theme-light):not([data-theme='light']) .win-settings-card.clickable:hover:not(:active) {
      border-top-color: var(--ControlStrokeColorSecondaryBrush);
    }
  }

  .win-settings-card.content-left .win-settings-card-surface {
    justify-content: flex-start;
    align-items: center;
  }

  .win-settings-card.content-left .win-settings-card-content {
    flex: 1;
    justify-content: flex-start;
  }

  .win-settings-card.content-vertical .win-settings-card-surface {
    flex-direction: column;
    align-items: stretch;
  }

  .win-settings-card.content-vertical .win-settings-card-content {
    width: 100%;
    justify-content: flex-start;
  }

  .win-settings-card-header {
    display: flex;
    align-items: center;
    gap: 0;
    min-width: 0;
    flex: 1;
  }

  .win-settings-card-icon {
    width: 20px;
    height: 20px;
    max-width: 20px;
    max-height: 20px;
    margin: 0 20px 0 2px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--TextFillColorSecondaryBrush);
    flex-shrink: 0;
    font-size: 20px;
    line-height: 20px;
  }

  .win-settings-card-text {
    display: flex;
    flex-direction: column;
    gap: 0;
    min-width: 0;
  }

  .win-settings-card-title {
    font-size: var(--winui-font-Body-size);
    color: var(--TextFillColorPrimaryBrush);
    line-height: var(--winui-font-Body-line);
  }

  .win-settings-card-desc {
    font-size: var(--SettingsCardDescriptionFontSize, 12px);
    color: var(--TextFillColorSecondaryBrush);
    margin-top: 0;
    line-height: 16px;
  }

  .win-settings-card-content {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  /* Match CommunityToolkit's RightAlignedCompactToggleSwitchStyle without changing standalone switches. */
  .win-settings-card-content > .win-switch-root {
    min-width: 0;
    align-items: flex-end;
  }

  .win-settings-card-content > .win-switch-root > .win-switch-wrap {
    min-height: 36px;
    justify-content: flex-end;
  }

  .win-settings-card-content > .win-switch-root > .win-switch-wrap > .win-switch-label {
    order: -1;
    min-width: 0;
    text-align: end;
  }

  .win-settings-card-action-icon {
    margin-left: -2px;
    color: var(--TextFillColorSecondaryBrush);
    font-size: 13px;
    flex-shrink: 0;
  }

  @media (max-width: 640px) {
    .win-settings-card.has-header-content:not(.content-left) .win-settings-card-surface {
      flex-direction: column;
      align-items: stretch;
    }

    .win-settings-card.has-header-content:not(.content-left) .win-settings-card-content {
      justify-content: flex-start;
    }
  }
</style>
