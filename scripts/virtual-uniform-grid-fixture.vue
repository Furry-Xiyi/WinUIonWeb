<script setup lang="ts">
import { ref } from 'vue'
const rows=ref(Array.from({length:2000},(_,i)=>({key:`item-${i}`,title:`Title ${i}`})))
const selected=ref(rows.value[0]), suffix=ref('a'), width=ref(420), mounted=ref(true)
const key=(item:{key:string})=>item.key
const label=(item:{title:string})=>item.title
Object.assign(window,{virtualUniformFixture:{rows,selected,suffix,width,mounted}})
</script>
<template>
 <div v-if="mounted" :style="{width:width+'px',height:'400px'}">
  <VirtualizingUniformGrid id="generic" :items="rows" :item-key="key" :item-label="label" :selected-key="selected.key" :item-width="80" :item-height="60" :gap="8" :padding="12" @select="selected=$event" style="height:100%">
   <template #default="{item}"><span class="generic-title">{{ item.title }} {{ suffix }}</span><Button :Content="item.title" /></template>
  </VirtualizingUniformGrid>
 </div>
</template>
