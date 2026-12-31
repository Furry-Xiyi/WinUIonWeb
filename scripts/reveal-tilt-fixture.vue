<script setup>
import {ref} from 'vue'
const count=ref(0),appbarCount=ref(0)
</script>
<template>
 <StackPanel Spacing="24" Width="400" HorizontalAlignment="Center">
   <Button id="reveal-tilt" Width="200" Height="60" Style="{StaticResource ButtonRevealStyle}" @Click="count++">Reveal</Button>
   <TextBlock id="count" :Text="String(count)"/>
   <Button id="normal" Width="200" Height="60">Normal</Button>
   <Button id="custom" Width="200" Height="60" Background="{ThemeResource SystemControlBackgroundBaseLowRevealBackgroundBrush}" BorderBrush="{ThemeResource SystemControlTransparentRevealBorderBrush}">Custom</Button>
   <ToggleButton id="checked" Width="200" Height="60" Style="{StaticResource ToggleButtonRevealStyle}" IsChecked="True">Accent</ToggleButton>
   <AppBarButton id="appbar" Width="140" Height="60" Style="{StaticResource AppBarButtonRevealStyle}" Label="AppBar" @Click="appbarCount++" />
   <TextBlock id="appbar-count" :Text="String(appbarCount)"/>
   <CommandBar id="commandbar" OverflowButtonVisibility="Visible" Style="{StaticResource CommandBarRevealStyle}" Width="300"><CommandBar.PrimaryCommands><AppBarButton Label="One" Icon="Add"/></CommandBar.PrimaryCommands><CommandBar.SecondaryCommands><AppBarButton Label="More item" /></CommandBar.SecondaryCommands></CommandBar>
   <CommandBar id="commandbar-no-overflow" OverflowButtonVisibility="Visible" DefaultLabelPosition="Right" Style="{StaticResource CommandBarRevealStyle}" Width="300"><AppBarButton Label="Upload" Icon="Upload"/></CommandBar>
 </StackPanel>
</template>
