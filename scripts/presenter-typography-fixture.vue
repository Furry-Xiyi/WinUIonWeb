<script setup>
import {ref} from 'vue'
const p=ref(null),value=ref('A fairly long piece of text that wraps to a second and third line'),font=ref(20)
</script>
<template><Page><StackPanel Spacing="12">
 <Button id="update" @Click="font=24;value='Updated words for a two line layout'">Update</Button>
 <Button id="api" @Click="p.FontSize=28;p.Content='API value updated'">API</Button>
 <ContentPresenter id="presenter" ref="p" Width="220" :Content="value" :FontSize="font" FontFamily="Arial" FontStyle="Italic" FontWeight="Bold" CharacterSpacing="100" FontStretch="SemiExpanded" LineHeight="32" LineStackingStrategy="BlockLineHeight" MaxLines="2" TextWrapping="WrapWholeWords" IsTextScaleFactorEnabled="False"/>
 <ContentPresenter id="direct" FontSize="40"><TextBlock FontSize="16" Text="Explicit child"/></ContentPresenter>
 <ContentPresenter id="optical" Content="LITTLE" FontSize="36" FontFamily="Arial" OpticalMarginAlignment="TrimSideBearings" TextWrapping="NoWrap" HorizontalAlignment="Left"/>
 <ContentPresenter id="normal" Content="LITTLE" FontSize="36" FontFamily="Arial" OpticalMarginAlignment="None" TextWrapping="NoWrap" HorizontalAlignment="Left"/>
 <ContentPresenter id="baseline" Content="Tall glyphs" FontSize="30" TextLineBounds="TrimToBaseline"/>
 <ContentPresenter id="tight" Content="Tall glyphs" FontSize="30" TextLineBounds="Tight"/>
</StackPanel></Page></template>
