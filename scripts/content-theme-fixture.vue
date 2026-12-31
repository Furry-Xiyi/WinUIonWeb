<script setup>
import {ref} from 'vue'
const value=ref('First'), count=ref(0)
</script>
<template><Page><StackPanel Spacing="12">
<Button id="update" @Click="value=value==='First'?'Second':'First'">Update</Button>
<ContentPresenter id="presenter" :Content="value" Background="#eeeeee"><ContentPresenter.ContentTransitions><TransitionCollection><ContentThemeTransition HorizontalOffset="50" VerticalOffset="12"/></TransitionCollection></ContentPresenter.ContentTransitions></ContentPresenter>
<Button id="button" :Content="value" @Click="count++"><Button.ContentTransitions><ContentThemeTransition HorizontalOffset="-30"/></Button.ContentTransitions></Button>
<CheckBox id="checkbox" :Content="value"><CheckBox.ContentTransitions><ContentThemeTransition HorizontalOffset="20"/></CheckBox.ContentTransitions></CheckBox>
<RadioButton id="radio" :Content="value"><RadioButton.ContentTransitions><ContentThemeTransition HorizontalOffset="-20"/></RadioButton.ContentTransitions></RadioButton>
<TextBlock id="count"  :Text="String(count)"/>
</StackPanel></Page></template>
