<script setup>
import {ref} from 'vue'
const pb=ref(null),def=ref(null),small=ref(0.25),value=ref(20)
</script>
<template><Page><StackPanel Spacing="10">
 <ProgressBar id="default" ref="def" Width="200" Value="50"/>
 <ProgressBar id="step" ref="pb" Width="200" IsTabStop="True" :SmallChange="small" LargeChange="8" v-model:Value="value"/>
 <TextBlock id="default-values" :Text="def?def.SmallChange+'|'+def.LargeChange:''"/>
 <TextBlock id="configured" :Text="pb?pb.SmallChange+'|'+pb.LargeChange+'|'+pb.Value:''"/>
 <Button id="change" @Click="small=2;pb.LargeChange=15">Change</Button>
 <Button id="step-api" @Click="pb.Value+=pb.LargeChange">Advance explicitly</Button>
</StackPanel></Page></template>