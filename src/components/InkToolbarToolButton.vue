<script setup lang="ts">
import { computed, inject, ref, useAttrs } from 'vue';
import Border from './Border.vue';
import Button from './Button.vue';
import Slider from './Slider.vue';
import { Path } from './Shapes';
import { penPalette, highlighterPalette, inkPreviewPath } from './inkToolbarVisuals';
import StackPanel from './StackPanel.vue';
import WrapPanel from './WrapPanel.vue';
import Flyout from './Flyout.vue';
import FontIcon from './FontIcon.vue';
import Grid from './Grid.vue';
import { inkToolbarKey, type InkToolbarTool } from './inkToolbarTools';

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<{ ToolKind: InkToolbarTool; IsExtensionGlyphShown?:boolean|string }>(),{IsExtensionGlyphShown:true});
const attrs = useAttrs();
const owner = inject(inkToolbarKey);
const anchor = ref<InstanceType<typeof Button>>();
const flyout = ref<InstanceType<typeof Flyout>>();
const glyphs = {BallpointPen:'\uE76D', FountainPen:'\uEDFB', Pencil:'\uED63', Highlighter:'\uE7E6', Eraser:'\uE75C'};
const colorGlyphs: Partial<Record<InkToolbarTool, string>> = { Highlighter:'\uE891', BallpointPen:'\uE88F', FountainPen:'\uF0C7', Pencil:'\uF0C6' };
const colorGlyph = computed(() => colorGlyphs[props.ToolKind]);
const title = computed(() => String(attrs['AutomationProperties.Name'] ?? owner?.label(props.ToolKind) ?? props.ToolKind));
const current = computed(() => owner?.setting(props.ToolKind));
const colors = computed(() => props.ToolKind === 'Highlighter' ? highlighterPalette : penPalette);
const minimumWidth = computed(() => props.ToolKind === 'Highlighter' ? 12 : 1);
const maximumWidth = computed(() => props.ToolKind === 'Highlighter' ? 64 : 24);
const expanded = ref(false);
const placementArrows: Record<string,string> = { Top: '\uE70E', Left: '\uE76B', Right: '\uE76C' };
const arrow = computed(() => placementArrows[owner?.placement() ?? ''] ?? '\uE70D');
const presenterStyle = { Setters: [{ Property:'Padding', Value:'16' },{ Property:'MaxWidth', Value:352 }] };
function invoke() {
  if (!owner) return;
  if (owner.active() === props.ToolKind) void flyout.value?.ShowAt(anchor.value?.Element, { Placement: owner.placement() });
  else owner.select(props.ToolKind);
}
</script>
<template>
  <StackPanel v-if="owner" class="ink-tool-wrap" :Visibility="attrs.Visibility === 'Collapsed' ? 'Collapsed' : 'Visible'">
    <Button ref="anchor" class="ink-tool-button" Style="{StaticResource SubtleButtonStyle}"
      Width="36" Height="36" MinWidth="36" MinHeight="36" Padding="0"
      :class="{ active: owner.active() === ToolKind }" :Background="owner.active() === ToolKind ? '{ThemeResource SubtleFillColorSecondaryBrush}' : undefined"
      v-bind="{ 'ToolTipService.ToolTip': title }" :aria-label="title" :aria-pressed="owner.active() === ToolKind"
      :aria-expanded="owner.active() === ToolKind ? expanded : undefined" @Click="invoke">
      <Grid v-if="colorGlyph" class="ink-tool-layered-glyph" :class="{ 'ink-tool-pencil-glyph': ToolKind === 'Pencil' }"
        Width="16" Height="16" IsHitTestVisible="False" aria-hidden="true">
        <FontIcon class="ink-tool-glyph-color" :Glyph="colorGlyph" :FontSize="16" :Foreground="current?.color" HorizontalAlignment="Center" VerticalAlignment="Center" />
        <FontIcon class="ink-tool-glyph-outline" :Glyph="glyphs[ToolKind]" :FontSize="16" HorizontalAlignment="Center" VerticalAlignment="Center" />
      </Grid>
      <FontIcon v-else :Glyph="glyphs[ToolKind]" :FontSize="16" />
      <FontIcon v-if="owner.active() === ToolKind && IsExtensionGlyphShown !== false && IsExtensionGlyphShown !== 'False'" :Glyph="arrow" :FontSize="8" class="ink-tool-arrow"
        Foreground="{ThemeResource AccentTextFillColorPrimaryBrush}" />
    </Button>
    <Flyout ref="flyout" :FlyoutPresenterStyle="presenterStyle" @Opened="expanded=true" @Closed="expanded=false">
      <StackPanel v-if="ToolKind !== 'Eraser' && current" class="ink-tool-options" Width="320" MaxWidth="100%" Padding="0,8,0,12">
        <TextBlock :Text="owner.label('Colors')" FontWeight="SemiBold" Margin="12,0,12,12" />
        <WrapPanel class="ink-tool-palette" Width="312" MaxWidth="100%" Margin="4,0,4,0" role="group" :aria-label="owner.label('Colors')">
          <Button v-for="paint in colors" :key="paint" class="ink-tool-swatch" Style="{StaticResource SubtleButtonStyle}"
            Width="52" Height="52" MinWidth="52" MinHeight="52" Padding="0"
            v-bind="{ 'ToolTipService.ToolTip': paint }" :aria-label="paint"
            :aria-pressed="paint === current.color" @Click="current.color = paint">
            <Border class="ink-tool-swatch-color" Width="36" Height="36" CornerRadius="18" :Background="paint" />
          </Button>
        </WrapPanel>
        <TextBlock :Text="owner.label('Size')" FontWeight="SemiBold" Margin="12,12,12,0" />
        <Border class="ink-preview-host" Height="62" Margin="12,0,12,0" IsHitTestVisible="False">
          <Path class="ink-preview-stroke" :Data="inkPreviewPath" :Stroke="current.color" :StrokeThickness="current.width"
            :Opacity="ToolKind === 'Highlighter' ? 0.32 : 1" Width="296" Height="62" MaxWidth="100%" Stretch="None"
            StrokeStartLineCap="Round" StrokeEndLineCap="Round" StrokeLineJoin="Round" aria-hidden="true" />
        </Border>
        <Slider :Minimum="minimumWidth" :Maximum="maximumWidth" :StepFrequency="1" v-model:Value="current.width"
          Height="44" Margin="12,0,12,0" :IsThumbToolTipEnabled="true" v-bind="{ 'AutomationProperties.Name': owner.label('Size') }" />
      </StackPanel>
      <Button v-else :Content="owner.label('EraseAll')" @Click="owner.clear(); flyout?.Hide()" />
    </Flyout>
  </StackPanel>
</template>
<style scoped>
.ink-tool-wrap { display: inline-flex; }
.ink-tool-button { position: relative; }
.ink-tool-button.active { background: var(--SubtleFillColorSecondaryBrush); }
.ink-tool-layered-glyph { pointer-events: none; isolation: isolate; }
/* Scale the matched pencil layers together without changing the button layout. */
.ink-tool-pencil-glyph { transform: translateY(-0.5px) scale(1.25); }
.ink-tool-glyph-outline { z-index: 1; }
.ink-tool-arrow { position: absolute; bottom: 1px; left: calc(50% - 4px); pointer-events: none; }
.ink-tool-palette { box-sizing: border-box; }
.ink-tool-swatch { box-sizing: border-box; background: transparent; border-color: transparent; }
.ink-tool-swatch-color { position: relative; overflow: visible; }
.ink-tool-swatch:hover .ink-tool-swatch-color { transform: scale(1.08); }
.ink-tool-swatch[aria-pressed='true'] .ink-tool-swatch-color::after {
  content: ''; position: absolute; inset: -2px; border-radius: 50%;
  border: 2px solid var(--TextFillColorPrimaryBrush);
}
.ink-preview-host { overflow: hidden; }
</style>