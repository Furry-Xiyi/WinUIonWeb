<script setup>
import {ref,shallowReactive,provide} from 'vue'
import {xamlNameScopeKey} from '../src/index'
const names=shallowReactive({});provide(xamlNameScopeKey,names)
const model=ref({Value:20, Min:0, Max:100, Step:1, Header:'Initial', Enabled:true, Mode:'Inline', Text:'12'})
const direct=ref(20),live=ref(20),write=ref(20)
window.bindFixture={names,model,direct,live,write}
</script>
<template>
<Page><StackPanel Width="450" Spacing="8">
<Slider id="sliderDefault" x:Name="sliderDefault" Value="{x:Bind direct}"/>
<Slider id="sliderLive" Value="{x:Bind live,Mode=OneWay}"/>
<Slider id="sliderWrite" Value="{x:Bind write,Mode=TwoWay}"/>
<StackPanel :DataContext="model">
<Slider id="sliderOne" x:Name="sliderOne" Header="{Binding Header, Mode=OneTime}" Minimum="{Binding Min, Mode=OneTime}" Maximum="{Binding Max, Mode=OneTime}" SmallChange="{Binding Step, Mode=OneTime}" Value="{Binding Value, Mode=OneTime}" IsEnabled="{Binding Enabled, Mode=OneTime}"/>
<NumberBox id="numberOne" x:Name="numberOne" Header="{Binding Header, Mode=OneTime}" Minimum="{Binding Min, Mode=OneTime}" Maximum="{Binding Max, Mode=OneTime}" SmallChange="{Binding Step, Mode=OneTime}" Value="{Binding Value, Mode=OneTime}" IsEnabled="{Binding Enabled, Mode=OneTime}" SpinButtonPlacementMode="{Binding Mode, Mode=OneTime}"/>
<NumberBox id="numberText" x:Name="numberText" Text="{Binding Text,Mode=OneTime}"/>
<NumberBox id="numberDefault" Value="{x:Bind direct}"/>
<NumberBox id="numberLive" Value="{x:Bind live,Mode=OneWay}"/>
<NumberBox id="numberWrite" Value="{x:Bind write,Mode=TwoWay}"/>
</StackPanel>
</StackPanel></Page>
</template>
