<script setup>
import {ref} from 'vue'
import ToolTipService from '../src/components/ToolTipService.vue'
const count=ref(0),scope=ref(null),target=ref(null),enabled=ref(true)
</script>
<template>
<ToolTipService/>
<StackPanel Spacing="12">
  <TextBlock id="target" ref="target" Width="120" HorizontalAlignment="Left" Text="KeyTip target" />
  <Button id="outside" AccessKey="A" :KeyTipTarget="target" KeyTipPlacementMode="Right" KeyTipHorizontalOffset="14" ExitDisplayModeOnAccessKeyInvoked="False" @Click="count++">Outer A</Button>
  <Grid id="scope" ref="scope" AccessKey="S" IsAccessKeyScope="True">
    <StackPanel Spacing="8"><Button id="nested" AccessKey="N" KeyTipPlacementMode="Top" KeyTipVerticalOffset="-3" @Click="count+=10">Nested N</Button></StackPanel>
  </Grid>
  <Button id="owned" :AccessKeyScopeOwner="scope" AccessKey="P" @Click="count+=100">Portal P</Button>
  <Button id="multi" AccessKey="MX" @Click="count+=1000">Multi</Button>
  <Button id="hidden-tip" AccessKey="H" KeyTipPlacementMode="Hidden" @Click="count+=10000">Hidden tip</Button>
  <Button v-if="enabled" id="gone" AccessKey="G">Removable</Button>
  <Button id="remove" @Click="enabled=false">Remove</Button>
  <MenuBar><MenuBarItem Title="File" AccessKey="F"><MenuFlyoutItem Text="Save" AccessKey="S" @Click="count+=100000"/></MenuBarItem></MenuBar>
  <Button id="accelerator" KeyboardAcceleratorPlacementMode="Auto" :KeyboardAcceleratorPlacementTarget="target">Accelerator<Button.KeyboardAccelerators><KeyboardAccelerator Key="S" Modifiers="Control"/></Button.KeyboardAccelerators></Button>
  <Button id="accelerator-hidden" KeyboardAcceleratorPlacementMode="Hidden">Hidden<Button.KeyboardAccelerators><KeyboardAccelerator Key="D" Modifiers="Control"/></Button.KeyboardAccelerators></Button>
  <Button id="accelerator-explicit" ToolTipService.ToolTip="Custom tip">Explicit<Button.KeyboardAccelerators><KeyboardAccelerator Key="F" Modifiers="Control"/></Button.KeyboardAccelerators></Button>
  <TextBlock id="count" :Text="String(count)"/>
</StackPanel>
</template>
