import type { InjectionKey } from 'vue'
import type { InkToolbarTool } from './inkToolbarTools'

/** Native hosts can provide contact haptics without changing how InkCanvas draws. */
export interface InkHapticsHost {
  Begin(stroke: number, tool: InkToolbarTool): void
  End(stroke: number): void
}
export const inkHapticsHostKey: InjectionKey<InkHapticsHost> = Symbol('InkHapticsHost')

let nextStroke = 0
export const inkHapticsStrokeId = () => nextStroke = (nextStroke % 0xffffffff) + 1
