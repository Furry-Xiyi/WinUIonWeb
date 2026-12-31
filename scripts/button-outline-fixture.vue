<script setup>
import {ref} from 'vue'
const rounding=ref(true)
window.setRounding=v=>rounding.value=v
</script>
<template>
<div style="margin:17.3px 24.3px; display:grid; gap:3.7px; width:200px">
<Button id="first" Style="{StaticResource ButtonRevealStyle}" Width="146" Height="33">Reveal</Button>
<RepeatButton id="repeat" Style="{StaticResource RepeatButtonRevealStyle}" Width="146" Height="33">Repeat</RepeatButton>
<ToggleButton id="toggle" Style="{StaticResource ToggleButtonRevealStyle}" Width="146" Height="33">Toggle</ToggleButton>
<DropDownButton id="drop" Style="{StaticResource DropDownButtonRevealStyle}" Width="146" Height="33">Drop</DropDownButton>
<Button id="normal" Background="#FFFFFF" BorderBrush="#000000" Width="146" Height="33" :UseLayoutRounding="rounding">Normal</Button>
<Button id="asym" Background="#FFFFFF" BorderBrush="#000000" BorderThickness="1,2,3,4" CornerRadius="4,6,8,10" Width="146" Height="33">Asym</Button>
<Button id="rounding" :UseLayoutRounding="rounding" Style="{StaticResource ButtonRevealStyle}" Width="146" Height="33">Opt-out</Button>
</div>
</template>

