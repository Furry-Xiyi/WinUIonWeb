<script setup>
import {ref,defineComponent,h,markRaw,onMounted,onBeforeUnmount,onActivated,onDeactivated} from 'vue'
import {Page,StackPanel,TextBlock,Button} from '../src/index.ts'
const frame=ref(null),navigated=ref(0),failed=ref(0),events=ref([]);let serial=0
const makePage=(name,mode)=>markRaw(defineComponent({name:'CachePage'+name,props:['Parameter','NavigationVersion','NavigationTransitionInfo'],setup(props){
 const count=ref(0),page=ref(null),id=++serial
 onMounted(()=>events.value.push(name+id+':mount'))
 onBeforeUnmount(()=>events.value.push(name+id+':unmount'))
 onActivated(()=>events.value.push(name+id+':activate'))
 onDeactivated(()=>events.value.push(name+id+':deactivate'))
 return ()=>h(Page,{ref:page,NavigationCacheMode:mode},{default:()=>h(StackPanel,{}, {default:()=>[h(TextBlock,{class:'active-demo',Text:[name,id,count.value,props.Parameter,props.NavigationVersion].join('|')}),h(Button,{class:'increment',onClick:()=>count.value++},()=>'+'),h(Button,{class:'disable-cache',onClick:()=>page.value.NavigationCacheMode='Disabled'},()=> 'Disable caching')]})})
}}))
const A=makePage('A','Enabled'),B=makePage('B','Enabled'),C=makePage('C','Disabled'),R=makePage('R','Required')
const Broken=markRaw(defineComponent({name:'BrokenPage',setup(){throw new Error('fixture navigation failure')}}))
const navigationFailed=(_s,args)=>{args.Handled=true;failed.value++}
const nav=(page,param)=>frame.value.Navigate(page,param)
const navigating=(_s,args)=>{if(args.Parameter==='cancel')args.Cancel=true}
</script>
<template><Page><StackPanel Spacing="10">
 <StackPanel Orientation="Horizontal" Spacing="8"><Button id="a" @Click="nav(A,'a')">A</Button><Button id="b" @Click="nav(B,'b')">B</Button><Button id="c" @Click="nav(C,'c')">C</Button><Button id="r" @Click="nav(R,'r')">R</Button><Button id="r2" @Click="nav(R,'r2')">R2</Button><Button id="broken" @Click="nav(Broken,'broken')">Broken</Button><Button id="cancel" @Click="nav(A,'cancel')">Cancel</Button><Button id="back" @Click="frame.GoBack()">Back</Button><Button id="forward" @Click="frame.GoForward()">Forward</Button><Button id="zero" @Click="frame.CacheSize=0">CacheSize0</Button></StackPanel>
 <Frame id="frame" ref="frame" CacheSize="1" Height="150" @Navigating="navigating" @NavigationFailed="navigationFailed" @Navigated="navigated++"/>
 <TextBlock id="failcount" :Text="String(failed)"/><TextBlock id="navcount" :Text="String(navigated)"/><TextBlock id="cache-size" :Text="String(frame?.CacheSize)"/><TextBlock id="events" :Text="events.join(',')"/>
 </StackPanel></Page></template>