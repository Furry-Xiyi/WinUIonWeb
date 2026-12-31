<script setup>
import {ref} from 'vue'
const engagement=ref(false), count=ref(0), focusEvents=ref(''), dialog=ref(null)
</script>
<template>
 <StackPanel Spacing="12">
 <StackPanel Orientation="Horizontal" Spacing="20" Width="380" XYFocusKeyboardNavigation="Enabled">
   <Button id="before" Width="90" Height="50">Before</Button>
   <Border id="engage" Width="120" Height="100" IsFocusEngagementEnabled="True" IsFocusEngaged="{x:Bind engagement,Mode=TwoWay}" RequiresPointer="WhenEngaged" @FocusEngaged="focusEvents='engaged'" @FocusDisengaged="focusEvents='disengaged'">
     <Button id="inside" Width="80" Height="50" HorizontalAlignment="Center" VerticalAlignment="Center" @Click="count++">Inside</Button>
   </Border>
   <Button id="after" Width="90" Height="50">After</Button>
 </StackPanel>
 <Border id="keys-engage" Width="160" Height="130" IsFocusEngagementEnabled="True">
   <StackPanel Spacing="8" XYFocusKeyboardNavigation="Enabled">
     <Button id="key-first" Content="First" Width="100"/>
     <Button id="key-second" Content="Second" Width="100"/>
   </StackPanel>
 </Border>
 <Button id="pad-dialog" Content="Open dialog" @Click="dialog.ShowAsync()"/>
 <ContentDialog ref="dialog" Title="Gamepad" CloseButtonText="Close"><ContentDialog.Content><CheckBox id="pad-check" Content="Option"/></ContentDialog.Content></ContentDialog>
 <TextBlock id="event" :Text="focusEvents"/>
 <TextBlock id="count" :Text="String(count)"/>
 </StackPanel>
</template>

