<script setup>import {ref} from 'vue';const panel=ref(),h=ref(12),v=ref(8);window.wrapFixture={panel,h,v}</script>
<template><Page><WrapPanel ref="panel" id="wrap" Width="240" Height="200" :HorizontalSpacing="h" :VerticalSpacing="v">
<Border Width="90" Height="60" Background="LightBlue"/><Border Width="90" Height="60" Background="LightBlue"/><Border Width="90" Height="60" Background="LightBlue"/>
</WrapPanel></Page></template>