<script setup>
import {shallowReactive, onMounted, provide, nextTick} from 'vue'
import {xamlNameScopeKey} from '../src'
const names=shallowReactive({})
provide(xamlNameScopeKey,names)
onMounted(async()=>{
 await nextTick()
 window.inspectRoot=()=>{const a=names.A.XamlRoot,b=names.B.XamlRoot,other=names.C.XamlRoot
 return {same:a===b,different:a!==other,size:a.Size,dpr:a.RasterizationScale,visible:a.IsHostVisible,content:a.Content.id}}
 const root=names.A.XamlRoot
 window.rootChanges=[]
 const changed=(sender)=>window.rootChanges.push(sender.Size)
 root.add_Changed(changed)
 window.removeRootChanged=()=>root.remove_Changed(changed)
 window.openDialog=()=>names.DialogA.ShowAsync()
 window.openExplicit=()=>{names.DialogB.XamlRoot=names.A.XamlRoot;return names.DialogB.ShowAsync()}
})
</script>
<template>
 <Page><StackPanel>
 <Grid id="root-one" data-xaml-root Width="400" Height="320" HorizontalAlignment="Left">
  <Button x:Name="A">A</Button><Border x:Name="B" Width="40" Height="40"/>
  <ContentDialog x:Name="DialogA" Title="Implicit" CloseButtonText="Close"/>
  <ContentDialog x:Name="DialogB" Title="Explicit" CloseButtonText="Close"/>
 </Grid>
 <Grid id="root-two" data-xaml-root Width="300" Height="120" HorizontalAlignment="Left">
  <Button x:Name="C">C</Button>
 </Grid>
 </StackPanel></Page>
</template>
