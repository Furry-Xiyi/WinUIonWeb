<template>
  <div ref="root" class="win-xaml-window">
    <WindowDeclarations />
    <slot />
  </div>
</template>

<script lang="ts">
import { WindowSystemBackdrop } from './systemBackdropXaml'
export default { SystemBackdrop: WindowSystemBackdrop }
</script>

<script setup lang="ts">
import { Comment, Fragment, cloneVNode, computed, defineComponent, getCurrentInstance, inject, onBeforeUnmount, onMounted, ref, shallowRef, unref, useAttrs, useSlots, watch, type VNode } from 'vue'
import { xamlThemeKey } from './brushCore'
import { normalizeXamlNodes, resolveXamlHandler, resolveXamlValue, updateXamlBinding } from './xamlRuntime'
import { attachSystemBackdropWindow, systemBackdropHostAdapterKey, type SystemBackdropHostAdapter, type SystemBackdropTheme, type SystemBackdropWindowHandle } from './systemBackdropHostAdapter'

defineOptions({ name: 'Window' })
const props = defineProps<{ Title?: string; RequestedTheme?: string; SystemBackdrop?: unknown }>()
const emit = defineEmits(['update:SystemBackdrop','SizeChanged','VisibilityChanged'])
const instance = getCurrentInstance(), slots = useSlots(), attrs=useAttrs()
const adapter = inject<SystemBackdropHostAdapter | undefined>(systemBackdropHostAdapterKey, undefined)
const themeFromScope = inject(xamlThemeKey, null) ?? inject('winuiTheme', null)
const root = ref<HTMLElement>(), declaration = shallowRef<unknown>(), assigned = shallowRef<unknown>()
const resolve = (value: unknown) => resolveXamlValue(value, instance)
const theme = computed<SystemBackdropTheme>(() => {
  const candidate = resolve(props.RequestedTheme) ?? unref(themeFromScope)
  return candidate === 'Light' || candidate === 'light' ? 'Light' : candidate === 'Dark' || candidate === 'dark' ? 'Dark' : 'Default'
})
const SystemBackdrop = computed({
  get: () => assigned.value !== undefined ? assigned.value : props.SystemBackdrop !== undefined ? resolve(props.SystemBackdrop) : declaration.value,
  set: value => { assigned.value = value; updateXamlBinding(props.SystemBackdrop, value, instance); emit('update:SystemBackdrop', value) },
})
watch(() => props.SystemBackdrop, () => { assigned.value = undefined })
const nodes = (node: VNode): VNode[] => Array.isArray(node.children) ? node.children as VNode[] : (node.children as { default?: () => VNode[] })?.default?.() ?? []
const flatten = (items: VNode[]): VNode[] => items.flatMap(node => node.type === Fragment ? flatten(nodes(node)) : node.type === Comment ? [] : [node])
const WindowDeclarations = defineComponent({ setup: () => () => {
  const declarations = flatten(slots.default?.() ?? [])
    .filter(node => (node.type as { __systemBackdropProperty?: boolean }).__systemBackdropProperty)
    .flatMap(node => flatten(nodes(node)))
    .filter(node => (node.type as { __systemBackdropDeclaration?: boolean }).__systemBackdropDeclaration)
  if (declarations.length > 1) throw new TypeError('Window.SystemBackdrop accepts one SystemBackdrop.')
  return declarations[0] ? cloneVNode(normalizeXamlNodes(declarations, instance)[0]!, { ref: (value: unknown) => { declaration.value = value } }, true) : null
} })
const Handle = shallowRef<SystemBackdropWindowHandle>()
const Bounds=shallowRef({X:0,Y:0,Width:0,Height:0})
const Visible=ref(false)
let stopWindowMetrics: (()=>void)|undefined
const observeWindowMetrics=(element:HTMLElement)=>{
 const doc=element.ownerDocument,win=doc.defaultView
 if(!win)return ()=>{}
 const readSize=()=>({X:0,Y:0,Width:win.innerWidth,Height:win.innerHeight})
 Bounds.value=readSize()
 Visible.value=doc.visibilityState==='visible'
 const raise=(name:'SizeChanged'|'VisibilityChanged',args:Record<string,unknown>)=>{
   const sender=instance?.exposeProxy??instance?.proxy
   emit(name,sender,args)
   if(!instance?.vnode.props?.['on'+name])resolveXamlHandler(attrs[name],instance)?.(sender,args)
 }
 const resize=()=>{
   const old=Bounds.value,next=readSize()
   if(old.Width===next.Width&&old.Height===next.Height)return
   Bounds.value=next
   raise('SizeChanged',{Size:{Width:next.Width,Height:next.Height},Handled:false})
 }
 const visibility=()=>{
   const next=doc.visibilityState==='visible'
   if(next===Visible.value)return
   Visible.value=next
   raise('VisibilityChanged',{Visible:next,Handled:false})
 }
 win.addEventListener('resize',resize)
 doc.addEventListener('visibilitychange',visibility)
 return ()=>{win.removeEventListener('resize',resize);doc.removeEventListener('visibilitychange',visibility)}
}

const abort = new AbortController()
let stopWindowPaint: (() => void) | undefined
const showBehindWindow = (element: HTMLElement, handle: SystemBackdropWindowHandle) => {
  const owners = [element.ownerDocument.documentElement, element.ownerDocument.body].filter(Boolean).map(node => ({
    style: node.style, previous: '', priority: '', owned: false,
  }))
  const setVisible = (visible: boolean) => {
    for (const owner of owners) {
      const value = owner.style.getPropertyValue('background-color'), priority = owner.style.getPropertyPriority('background-color')
      const isOurs = value === 'transparent' && priority === 'important'
      if (visible) {
        if (!owner.owned || !isOurs) { owner.previous = value; owner.priority = priority }
        owner.owned = true
        owner.style.setProperty('background-color', 'transparent', 'important')
      } else if (owner.owned) {
        if (isOurs) {
          if (owner.previous) owner.style.setProperty('background-color', owner.previous, owner.priority)
          else owner.style.removeProperty('background-color')
        }
        owner.owned = false
      }
    }
  }
  const stop = handle.Subscribe(state => setVisible(state.Status === 'Active' && !!state.AppliedBackdrop))
  return () => { stop(); setVisible(false) }
}
const title = () => {
  const value = resolve(props.Title)
  if (typeof value === 'string' && root.value) root.value.ownerDocument.title = value
}
watch(() => props.Title, title)
watch(theme, value => { void Handle.value?.SetTheme(value) })
watch(SystemBackdrop, value => { void Handle.value?.SetSystemBackdrop(value) })
onMounted(async () => {
  title()
  if(root.value)stopWindowMetrics=observeWindowMetrics(root.value)
  try {
    // The Window owns this existing content; declarative XAML never opens a second window.
    const handle = await attachSystemBackdropWindow(root.value!, { theme: theme.value, backdrop: SystemBackdrop.value, adapter, signal: abort.signal })
    if (abort.signal.aborted) { await handle.Dispose(); return }
    Handle.value = handle
    stopWindowPaint = showBehindWindow(root.value!, handle)
    await handle.SetTheme(theme.value)
    await handle.SetSystemBackdrop(SystemBackdrop.value)
  } catch (error) { if (!abort.signal.aborted) console.error(error) }
})
onBeforeUnmount(() => { stopWindowMetrics?.(); stopWindowPaint?.(); abort.abort(); void Handle.value?.Dispose().catch(error => console.error(error)) })
defineExpose({ SystemBackdrop, Handle, Element: root, Bounds, Visible })
</script>

<style scoped>
.win-xaml-window { box-sizing: border-box; inline-size: 100%; min-inline-size: 0; min-block-size: 100vh; }
</style>

