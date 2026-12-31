import type { InjectionKey } from 'vue'

/** Logical parent viewer with a verified DOM descendant relationship. Only direct pinch residuals chain. */
export interface ScrollZoomChain {
 apply(multiplier:number,center:{x:number;y:number},source:HTMLElement):boolean
 end(cancelled:boolean):void
}
export const scrollZoomChainKey:InjectionKey<ScrollZoomChain>=Symbol('WinUIonWeb.ScrollZoomChain')
