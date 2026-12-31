<script setup>
import {ref} from 'vue'
const source=ref(null),a=ref(null),b=ref(null),count=ref(0),last=ref('')
const text='Alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty.'
</script>
<template><Page><StackPanel Spacing="8">
 <Button id="change" @Click="b.MaxLines=0">Unlimited</Button>
 <Button id="restore" @Click="b.MaxLines=1">One line</Button>
 <RichTextBlock id="source" ref="source" Width="240" Height="20" TextTrimming="CharacterEllipsis" :OverflowContentTarget="a"><Paragraph><Run :Text="text"/></Paragraph></RichTextBlock>
 <RichTextBlockOverflow id="a" ref="a" Width="240" Height="140" MaxLines="1" :OverflowContentTarget="b"/>
 <RichTextBlockOverflow id="b" ref="b" Width="240" Height="320" MaxLines="1" @IsTextTrimmedChanged="(_sender,args)=>{count++;last=String(args.IsTextTrimmed)}"/>
 <TextBlock id="status" :Text="count+'|'+last"/>
 <TextBlock id="flags" :Text="(a?.HasOverflowContent??false)+'|'+(a?.IsTextTrimmed??false)+'|'+(b?.HasOverflowContent??false)+'|'+(b?.IsTextTrimmed??false)"/>
 <TextBlock id="expected" :Text="text"/>
</StackPanel></Page></template>
