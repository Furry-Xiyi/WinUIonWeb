import { defineComponent, h, type InjectionKey } from 'vue';
import InkToolbarToolButton from './InkToolbarToolButton.vue';

export type InkToolbarTool = 'BallpointPen' | 'FountainPen' | 'Pencil' | 'Highlighter' | 'Eraser';
export interface InkToolSettings { tool: InkToolbarTool; color: string; width: number }
export const inkToolbarKey: InjectionKey<{
  active: () => InkToolbarTool; select: (tool: InkToolbarTool) => void;
  placement: () => string; setting: (tool: InkToolbarTool) => InkToolSettings;
  label: (key: string) => string; clear: () => void;
}> = Symbol('InkToolbar');
const button = (name: string, ToolKind: InkToolbarTool) => defineComponent({
  name, inheritAttrs: false,
  setup(_, {attrs}) { return () => h(InkToolbarToolButton, { ...attrs, ToolKind }); }
});
export const InkToolbarBallpointPenButton = button('InkToolbarBallpointPenButton','BallpointPen');
export const InkToolbarFountainPenButton = button('InkToolbarFountainPenButton','FountainPen');
export const InkToolbarPencilButton = button('InkToolbarPencilButton','Pencil');
export const InkToolbarHighlighterButton = button('InkToolbarHighlighterButton','Highlighter');
export const InkToolbarEraserButton = button('InkToolbarEraserButton','Eraser');
export const InkToolbarChildren = defineComponent({name:'InkToolbar.Children', setup(_, {slots}) { return () => slots.default?.(); }});
