<script>
import {createApp,h,nextTick} from 'vue'
import Button from '../src/components/Button.vue'
import '../src/styles/typography.css'
import '../src/components/frameworkElementBase.css'
import {installAppPageZoomPolicy} from '../src/components/appPageZoomPolicy'
const Root={render:()=>h('main',{id:'surface'},[
 h('div',{id:'scroll',style:'height:80px;overflow:auto;'},[h('div',{style:'height:800px'},'Scroll')]),
 h('input',{id:'editor'}),h('div',{id:'optout','data-winui-browser-interaction':''},'Opt out'),
 h('div',{id:'custom',onWheel:e=>{if(e.ctrlKey){window.childZoomHandled=(window.childZoomHandled||0)+1;e.preventDefault()}}},'Control content zoom'),
 h(Button,{id:'scaled-button',style:'width:180px;height:38px'},()=> 'Example'),
 h('div',{id:'normal-text',style:'font-size:var(--winui-font-Body-size);line-height:var(--winui-font-Body-line)'},'Normal'),
 h('div',{'data-winui-fe-textscale':'off'},[
 h('div',{id:'off-text',style:'font-size:var(--winui-font-Body-size);height:20px;width:80px'},'Off'),
 h('div',{id:'on-text','data-winui-fe-textscale':'on',style:'font-size:var(--winui-font-Body-size)'},'On')]),
 h('span',{id:'glyph',style:'display:block;font-size:20px;height:20px;width:20px'},'•'),
 h('div',{id:'fixed-box',style:'font-size:var(--winui-font-Body-size);height:30px;width:80px'},'Fixed'),
 ])}
createApp(Root).mount('#app')
const outside=document.createElement('div');outside.id='outside';outside.textContent='Outside';document.body.append(outside)
const popup=document.createElement('div');popup.id='popup';popup.textContent='Popup';document.body.append(popup)
window.installPolicy=()=>window.disposePolicy=installAppPageZoomPolicy(document.querySelector('#surface'),{inSurface:target=>target instanceof Element && !target.closest('[data-winui-browser-interaction]') && Boolean(target.closest('#surface,#popup'))})
</script>