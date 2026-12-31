<script setup>
import {ref} from 'vue'
const items=[{Meta:{Id:'a',Label:'Alpha'}},{Meta:{Id:'b',Label:'Beta'}},{Meta:{Id:'c',Label:'Gamma'}}],value=ref('b'),flip=ref(null),always=ref(false)
</script>
<template><Page><StackPanel Spacing="10">
 <Button id="next" @Click="flip.MoveNext()">Next</Button>
 <Button id="api" @Click="flip.SelectedValue='a'">API</Button>
 <Button id="flipall" @Click="always=true;flip.SelectedValue='c'">All animations</Button>
 <Button id="missing" @Click="value='missing'">Missing</Button>
 <Button id="set" @Click="value='b'">Set</Button>
 <FlipView id="flip" ref="flip" Width="260" Height="140" :ItemsSource="items" DisplayMemberPath="Meta.Label" SelectedValuePath="Meta.Id" v-model:SelectedValue="value" :UseTouchAnimationsForAllNavigation="always"/>
 <TextBlock id="result" :Text="value"/>
 <FlipView id="plain" Width="240" Height="120" :ItemsSource="['Plain A','Plain B']"/>
</StackPanel></Page></template>
