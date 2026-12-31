import type {InjectionKey} from 'vue'
export type NavigationCacheMode='Disabled'|'Enabled'|'Required'
export const pageCacheMode=(value:unknown):NavigationCacheMode=>value==='Required'||value===2||value==='2'?'Required':value==='Enabled'||value===1||value==='1'?'Enabled':'Disabled'
export const framePageCacheRegistrationKey:InjectionKey<((mode:NavigationCacheMode)=>void)|undefined>=Symbol('FramePageCacheRegistration')
