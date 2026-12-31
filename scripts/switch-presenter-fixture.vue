<script setup>
import {ref} from 'vue'
import {SwitchCase,CaseCollection} from '../src/components/switchPresenterRuntime'
const presenter=ref(), first=ref(), second=ref(), fallback=ref(), bound=ref('missing')
const external=ref(new CaseCollection(new SwitchCase('alpha','External Alpha'),new SwitchCase(null,'External fallback',true))),externalValue=ref('alpha'),externalPresenter=ref()
window.switchFixture={presenter,first,second,fallback,bound,external,externalValue,externalPresenter,SwitchCase,CaseCollection}
</script>
<template><Page><StackPanel Spacing="8">
 <SwitchPresenter ref="presenter" id="switch-demo" Value="{x:Bind bound, Mode=OneWay}">
  <SwitchPresenter.SwitchCases><CaseCollection>
    <Case ref="first" Value="A"><Case.Content><TextBlock Text="First A"/></Case.Content></Case>
    <Case ref="second" Value="A" Content="Second A"/>
    <Case ref="fallback" IsDefault="True"><TextBlock Text="Default fallback"/></Case>
  </CaseCollection></SwitchPresenter.SwitchCases>
 </SwitchPresenter>
 <SwitchPresenter ref="externalPresenter" id="external-demo" :SwitchCases="external" Value="{x:Bind externalValue, Mode=TwoWay}"/>
</StackPanel></Page></template>