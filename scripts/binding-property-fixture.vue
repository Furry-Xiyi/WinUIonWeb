<script setup>
import {ref,shallowReactive,provide} from 'vue'
import {xamlNameScopeKey} from '../src/index'
const names=shallowReactive({});provide(xamlNameScopeKey,names)
const label=ref('Initial'), ctx=ref({Msg:'hello',Explicit:'e0',Blur:'b0',Immediate:'i0',Checked:false}), color=ref('#FF0000')
window.fixture={names,label,ctx,color}
</script>
<template><Page><StackPanel Width="550" Spacing="8">
<Button id="fg" Content="Brush"><Button.Foreground><SolidColorBrush x:Name="fgBrush" Color="{x:Bind color,Mode=OneWay}" Opacity="0.5"/></Button.Foreground></Button>
<Button id="bg" Content="Background"><Button.Background><SolidColorBrush Color="Red" Opacity="0.25"/></Button.Background></Button>
<Button id="border" Content="Border"><Button.BorderBrush><SolidColorBrush Color="Blue"/></Button.BorderBrush></Button>
<Button id="oneButton" Content="{x:Bind label,Mode=OneTime}"/>
<TextBlock id="one" Text="{x:Bind label,Mode=OneTime}"/>
<TextBlock id="live" Text="{x:Bind label,Mode=OneWay}"/>
<StackPanel :DataContext="ctx">
<TextBox id="oneInput" Text="{Binding Msg,Mode=OneTime}"/>
<CheckBox id="oneCheck" Content="{Binding Msg,Mode=OneTime}" IsChecked="{Binding Checked,Mode=OneTime}"/>
<RadioButton id="oneRadio" Content="{Binding Msg,Mode=OneTime}" IsChecked="{Binding Checked,Mode=OneTime}"/>
<ToggleSwitch id="oneSwitch" Header="{Binding Msg,Mode=OneTime}" IsOn="{Binding Checked,Mode=OneTime}"/>
<TextBox id="liveInput" Text="{x:Bind label,Mode=OneWay}"/>
<TextBox id="frozenInput" Text="{x:Bind label,Mode=OneTime}"/>
<TextBlock id="object"><TextBlock.Text><Binding Path="Msg"/></TextBlock.Text></TextBlock>
<TextBlock id="frozen"><TextBlock.Text><Binding Path="Msg" Mode="OneTime"/></TextBlock.Text></TextBlock>
<TextBlock id="markup" Text="{Binding Msg, Mode=OneTime}"/>
<TextBox id="explicit" x:Name="explicit" Text="{Binding Explicit, Mode=TwoWay, UpdateSourceTrigger=Explicit}"/><TextBox id="blur" Text="{Binding Blur, Mode=TwoWay, UpdateSourceTrigger=LostFocus}"/><TextBox id="immediate" Text="{Binding Immediate, Mode=TwoWay, UpdateSourceTrigger=PropertyChanged}"/><TextBlock id="str"><TextBlock.Text><x:String>Literal text</x:String></TextBlock.Text></TextBlock>
</StackPanel>
</StackPanel></Page></template>
