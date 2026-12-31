import { computed, onBeforeUnmount, shallowReactive, watch, type ComponentInternalInstance, type VNode } from 'vue'
import { getLayoutDescriptor } from './CollectionProperties'
import { originalXamlProps, resolveXamlValue, updateXamlBinding, xamlNameScopeKey } from './xamlRuntime'

// A layout is consumed by its host, not mounted as a visual Vue component.
// Publish a stable object for x:Name while keeping the actual inputs reactive.
export function useWrapLayout(read: () => VNode | undefined, instance: ComponentInternalInstance | null) {
  const names = instance?.provides?.[xamlNameScopeKey] as Record<string,unknown> | undefined
  const node = computed(() => {
    const candidate = read()
    return candidate && getLayoutDescriptor([candidate])?.Type === 'WrapLayout' ? candidate : undefined
  })
  const inputs = computed(() => node.value ? originalXamlProps(node.value) : {})
  const name = computed(() => inputs.value['x:Name'] ?? inputs.value['x:name'] ?? inputs.value.Name)
  const assigned = shallowReactive<Record<string,unknown>>({})
  function property(key:string, fallback:unknown) {
    const input = computed(() => resolveXamlValue(inputs.value[key], instance))
    watch(input, () => {delete assigned[key]}, {flush:'sync'})
    return {
      enumerable:true,
      get: () => key in assigned ? assigned[key] : input.value ?? fallback,
      set: (value:unknown) => {
        assigned[key] = value
        updateXamlBinding(inputs.value[key], value, instance)
      }
    }
  }
  const layout = Object.defineProperties({ Type:'WrapLayout' }, {
    HorizontalSpacing: property('HorizontalSpacing',0),
    VerticalSpacing: property('VerticalSpacing',0),
    Orientation: property('Orientation','Horizontal')
  })
  const remove = (key:unknown) => {
    if (names && typeof key === 'string' && names[key] === layout) delete names[key]
  }
  watch(name,(next,old) => {
    remove(old)
    for(const key of Object.keys(assigned))delete assigned[key]
    if (names && typeof next === 'string' && next) names[next] = layout
  },{immediate:true,flush:'post'})
  onBeforeUnmount(()=>remove(name.value))
  return computed(() => node.value && name.value ? layout : undefined)
}
