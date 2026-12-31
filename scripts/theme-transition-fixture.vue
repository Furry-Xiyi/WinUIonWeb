<script setup>
import {ref} from 'vue'
const show=ref(false),shift=ref(false)
</script>
<template>
 <Page><StackPanel Spacing="8">
 <Button id="show" @Click="show=true">Show</Button>
 <Button id="shift" @Click="shift=!shift">Shift</Button>
 <Grid Width="320" Height="150" HorizontalAlignment="Left" Background="LightGray">
  <Border v-if="show" id="moving" Background="Red" Width="80" Height="50" HorizontalAlignment="Left" VerticalAlignment="Top" :Margin="shift?'120,30,0,0':'20,30,0,0'" Opacity="0.6">
   <Border.Transitions><TransitionCollection><EntranceThemeTransition FromHorizontalOffset="60" FromVerticalOffset="0"/><RepositionThemeTransition /></TransitionCollection></Border.Transitions>
  </Border>
 </Grid>
 </StackPanel></Page>
</template>
