<script setup>
import {ref} from 'vue'
const stack=ref(null),scroll=ref(null),hstack=ref(null),hscroll=ref(null),spacing=ref(10),changes=ref(0),report=ref('')
const measure=()=>{report.value=JSON.stringify({regular:stack.value.GetRegularSnapPoints('Vertical','Near'),near:stack.value.GetIrregularSnapPoints('Vertical','Near'),center:stack.value.GetIrregularSnapPoints('Vertical','Center'),far:stack.value.GetIrregularSnapPoints('Vertical','Far'),horizontal:hstack.value.GetIrregularSnapPoints('Horizontal','Center')})}
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="measure" @Click="measure">Measure</Button>
 <Button id="space" @Click="spacing=20">Spacing</Button>
 <Button id="off" @Click="scroll.VerticalSnapPointsType='None'">Off</Button>
 <Button id="optional" @Click="scroll.VerticalSnapPointsType='OptionalSingle';scroll.VerticalSnapPointsAlignment='Far'">Optional</Button>
 <Button id="api" @Click="scroll.VerticalSnapPointsType='MandatorySingle';scroll.VerticalSnapPointsAlignment='Center'">API</Button>
 <TextBlock id="result" :Text="report"/>
 <TextBlock id="changes" :Text="String(changes)"/>
 <ScrollViewer id="vertical" ref="scroll" Width="220" Height="100" VerticalSnapPointsType="Mandatory" VerticalSnapPointsAlignment="Near">
  <StackPanel ref="stack" :Spacing="spacing" AreScrollSnapPointsRegular="True" @VerticalSnapPointsChanged="changes++">
   <Border v-for="i in 8" :key="i" Height="90" Background="#eeeeee"><TextBlock :Text="String(i)"/></Border>
  </StackPanel>
 </ScrollViewer>
 <ScrollViewer id="horizontal" ref="hscroll" Width="100" Height="100" HorizontalScrollMode="Enabled" HorizontalScrollBarVisibility="Hidden" VerticalScrollMode="Disabled" VerticalScrollBarVisibility="Disabled" HorizontalSnapPointsType="MandatorySingle" HorizontalSnapPointsAlignment="Center">
  <StackPanel ref="hstack" Orientation="Horizontal" Spacing="10"><Border v-for="i in 8" :key="i" Width="90" Height="90" Background="#dddddd"><TextBlock :Text="String(i)"/></Border></StackPanel>
 </ScrollViewer>
</StackPanel></Page></template>
