/** Measure the actual browser-shaped outer glyph ink for unwrapped, plain text.
 * This does not approximate per-line margins of wrapped or rich inline runs.
 */
const contexts=new WeakMap<Document,CanvasRenderingContext2D>()
export function plainTextOpticalMargins(element:HTMLElement,text:string):[number,number]{
 const doc=element.ownerDocument,view=doc.defaultView;if(!view||!text)return [0,0]
 let ctx=contexts.get(doc)
 if(!ctx){const c=doc.createElement('canvas').getContext('2d');if(!c)return [0,0];ctx=c;contexts.set(doc,c)}
 const css=view.getComputedStyle(element)
 ctx.font=css.font||`${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
 ctx.textAlign='left';ctx.direction=css.direction==='rtl'?'rtl':'ltr'
 if('fontKerning'in ctx)ctx.fontKerning=css.fontKerning as CanvasFontKerning
 if('letterSpacing'in ctx)ctx.letterSpacing=css.letterSpacing==='normal'?'0px':css.letterSpacing
 const m=ctx.measureText(text)
 const left=Math.max(0,-m.actualBoundingBoxLeft),right=Math.max(0,m.width-m.actualBoundingBoxRight)
 return [Number.isFinite(left)?Math.round(left*100)/100:0,Number.isFinite(right)?Math.round(right*100)/100:0]
}
