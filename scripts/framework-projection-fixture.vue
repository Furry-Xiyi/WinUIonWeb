<script setup>
import {ref} from 'vue'
const angle=ref(45),active=ref(true)
</script>
<template>
 <StackPanel Spacing="30">
  <Button id="change" @click="angle=60">Rotate</Button>
  <Button id="clear" @click="active=false">Clear</Button>
  <Border id="projected" Width="120" Height="60" Background="Red">
   <Border.Projection v-if="active"><PlaneProjection :RotationY="angle" /></Border.Projection>
  </Border>
  <Border id="matrix" Width="120" Height="60" Background="Blue" :Projection="{Kind:'Matrix3DProjection',ProjectionMatrix:'1,0,0,0,0,1,0,0,0,0,1,0,20,10,0,1'}" />
  <Grid id="scene" Width="240" Height="120" Background="Gray">
   <Grid.Transform3D v-if="active"><PerspectiveTransform3D Depth="500" OffsetX="20"/></Grid.Transform3D>
   <Border id="spatial" Width="120" Height="60" Background="Green" HorizontalAlignment="Center" VerticalAlignment="Center">
    <Border.Transform3D><CompositeTransform3D TranslateZ="100" CenterX="60" CenterY="30" /></Border.Transform3D>
   </Border>
  </Grid>
 </StackPanel>
</template>
