<template>
  <ScrollViewer class="win-design-resource-table" HorizontalScrollBarVisibility="Auto" HorizontalScrollMode="Auto" VerticalScrollBarVisibility="Hidden">
    <StackPanel :Padding="isSpacing ? '12,24,12,12' : '0'" :MinWidth="isSpacing ? 452 : 762">
      <Grid :Margin="isSpacing ? '16,0,0,0' : '0,48,0,24'" HorizontalAlignment="Stretch">
        <Grid.ColumnDefinitions>
          <ColumnDefinition v-for="width in headerWidths" :key="width" :Width="width" :MaxWidth="isSpacing && width === '*' ? 400 : undefined" />
        </Grid.ColumnDefinitions>
        <TextBlock v-for="(key, index) in headings" :key="key" v-bind="{ 'Grid.Column': index }"
          :Margin="!isSpacing && index === 0 ? '16,0,0,0' : '0'"
          Foreground="{ThemeResource TextFillColorSecondaryBrush}" Style="{StaticResource CaptionTextBlockStyle}" :Text="localized(key)" />
      </Grid>
      <template v-if="isSpacing">
        <Grid v-for="(size, index) in spacingScale" :key="size" MinHeight="68" :Margin="index === 0 ? '0,24,0,0' : '0'"
          HorizontalAlignment="Stretch" CornerRadius="{ThemeResource ControlCornerRadius}" :Background="stripe(index)">
          <Grid.ColumnDefinitions><ColumnDefinition Width="86" /><ColumnDefinition Width="136" /><ColumnDefinition Width="*" /></Grid.ColumnDefinitions>
          <TextBlock Margin="16,0,0,0" VerticalAlignment="Center" :Text="size + 'epx'" />
          <Border Grid.Column="1" :Width="size" Height="20" HorizontalAlignment="Left" VerticalAlignment="Center"
            CornerRadius="{ThemeResource ControlCornerRadius}" Background="{ThemeResource AccentFillColorDefaultBrush}" />
          <TextBlock Grid.Column="2" VerticalAlignment="Center" TextWrapping="Wrap" Style="{StaticResource CaptionTextBlockStyle}" :Text="localized('epx' + size)" />
        </Grid>
      </template>
      <template v-else>
        <Grid v-for="([key, style], index) in typeRows" :key="key" MinHeight="68" Background="Transparent">
          <Grid Padding="0,12" HorizontalAlignment="Stretch" :Background="stripe(index)" CornerRadius="{ThemeResource ControlCornerRadius}">
            <Grid.ColumnDefinitions><ColumnDefinition Width="272" /><ColumnDefinition Width="136" /><ColumnDefinition Width="112" /><ColumnDefinition Width="194" /><ColumnDefinition Width="Auto" /></Grid.ColumnDefinitions>
            <TextBlock class="typography-sample-text" Margin="16,0,0,0" VerticalAlignment="Center" :Style="'{StaticResource ' + key + '}'" :Text="localized(typographyRole(key))" />
            <TextBlock Grid.Column="1" VerticalAlignment="Center" Style="{StaticResource CaptionTextBlockStyle}" :Text="localized(style.opticalSize === 'Display' ? 'displayOptical' : style.opticalSize.toLowerCase()) + ', ' + localized(style.fontWeight === 600 ? 'semibold' : 'regular')" />
            <TextBlock Grid.Column="2" VerticalAlignment="Center" Style="{StaticResource CaptionTextBlockStyle}" :Text="style.fontSize + '/' + style.lineHeight + ' epx'" />
            <TextBlock Grid.Column="3" VerticalAlignment="Center" FontFamily="Consolas" IsTextSelectionEnabled="True" Style="{StaticResource CaptionTextBlockStyle}" :Text="key" />
            <Button Grid.Column="4" Margin="4,2,8,0" Width="32" Height="32" MinWidth="0" MinHeight="0" Padding="0" Style="{StaticResource SubtleButtonStyle}" :aria-label="localized('copy')" v-bind:[tooltipKey]="localized('copy')" @Click="copy(key)">
              <CopyFeedbackIcon :sequence="copied[key] ?? 0" :size="16" />
            </Button>
          </Grid>
        </Grid>
      </template>
    </StackPanel>
  </ScrollViewer>
</template>

<script setup lang="ts">
import { computed, shallowReactive } from 'vue'
import Grid from './Grid.vue'
import ColumnDefinition from './ColumnDefinition.vue'
import StackPanel from './StackPanel.vue'
import ScrollViewer from './ScrollViewer.vue'
import Border from './Border.vue'
import Button from './Button.vue'
import TextBlock from './TextBlock.vue'
import CopyFeedbackIcon from './CopyFeedbackIcon.vue'
import { spacingScale, typographyRole, typographyStyles } from './typography'
import { writeClipboardText } from '../system/clipboard'
defineOptions({ name:'DesignResourceTable' })
const props = defineProps<{ Kind: 'Typography' | 'Spacing'; Text: (key: string) => string }>()
const isSpacing = computed(() => props.Kind === 'Spacing')
const headings = computed(() => isSpacing.value ? ['value','usage'] : ['example','font','metrics','style'])
const headerWidths = computed(() => isSpacing.value ? [206,'*'] : [272,136,112,164])
const localized = (key: string) => props.Text(key)
const typeRows = Object.entries(typographyStyles)
const stripe = (index: number) => index % 2 === 0 ? '{ThemeResource CardBackgroundFillColorDefaultBrush}' : 'Transparent'
const tooltipKey = 'ToolTipService.ToolTip'
const copied = shallowReactive<Record<string, number>>({})
async function copy(key: string) {
  try { await writeClipboardText(key); copied[key] = (copied[key] ?? 0) + 1 }
  catch { /* Host clipboard policy. */ }
}
</script>
<style scoped>
.win-design-resource-table :deep(.win-scroll-viewer-viewport) { overflow-y: hidden !important; overscroll-behavior-y: auto; }
</style>
