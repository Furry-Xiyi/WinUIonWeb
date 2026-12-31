<script setup>
import {ref} from 'vue'
const first=ref(null),second=ref(null),third=ref(null),state=ref(null),events=ref([])
window.radioFixture={first,second,third,state,events}
const onState=(_sender,e)=>events.value.push(e.RoutedEvent)
</script>
<template><Page><StackPanel Spacing="10">
 <RadioButton ref="first" id="first" GroupName="test" Content="First" IsThreeState="True" :IsChecked="state" @Indeterminate="onState" @Checked="onState" @Unchecked="onState"/>
 <RadioButton ref="second" id="second" GroupName="test" Content="Second"/>
 <RadioButton ref="third" id="third" GroupName="other" Content="Third" IsThreeState="False"/>
</StackPanel></Page></template>
