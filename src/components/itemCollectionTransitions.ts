import { computed, defineComponent, markRaw, nextTick, onBeforeUnmount, toRaw, type ComponentInternalInstance, type VNode } from 'vue'
import { getCollectionProperty, getVNodeChildren } from './CollectionProperties'
import { resolveXamlHandler, resolveXamlResourceObject, resolveXamlValue } from './xamlRuntime'

export enum ItemCollectionTransitionOperation { Add = 0, Remove = 1, Move = 2 }
export enum ItemCollectionTransitionTriggers { CollectionChangeAdd = 1, CollectionChangeRemove = 2, CollectionChangeReset = 4, LayoutTransition = 8 }
export interface ItemCollectionTransitionBounds { X: number; Y: number; Width: number; Height: number }
export interface ItemCollectionTransitionCompletedEventArgs { readonly Element: HTMLElement; readonly Transition: ItemCollectionTransition }
type CompletedHandler = (sender: ItemCollectionTransitionProvider, args: ItemCollectionTransitionCompletedEventArgs) => void
const noBounds = (): ItemCollectionTransitionBounds => ({ X: 0, Y: 0, Width: 0, Height: 0 })

export class ItemCollectionTransitionProgress {
  constructor(readonly Transition: ItemCollectionTransition, private readonly finish: () => void) {}
  get Element() { return this.Transition.Element }
  Complete() { this.finish() }
}

export class ItemCollectionTransition {
  private progress?: ItemCollectionTransitionProgress
  private released = false
  private completing = false
  private animation?: Animation
  private completed?: () => void
  constructor(
    readonly Operation: ItemCollectionTransitionOperation,
    readonly Triggers: ItemCollectionTransitionTriggers,
    readonly Element: HTMLElement,
    readonly OldBounds: ItemCollectionTransitionBounds,
    readonly NewBounds: ItemCollectionTransitionBounds,
    private readonly cleanup: () => void = () => {},
  ) {}
  get HasStarted() { return !!this.progress }
  get _isReleased() { return this.released }
  Start() {
    if (this.released) throw new Error('This collection transition has already completed or been released.')
    return this.progress ??= new ItemCollectionTransitionProgress(this, () => {
      if (this.released || this.completing) return
      this.completing = true
      try { this.completed?.() } finally { this._release() }
    })
  }
  /** The provider owns the lifetime of its actual animation. */
  _setAnimation(animation: Animation) { this.animation = animation }
  _onCompleted(handler: () => void) { this.completed = handler }
  _release() {
    if (this.released) return
    this.released = true
    this.animation?.cancel()
    this.animation = undefined
    this.cleanup()
  }
}

export class ItemCollectionTransitionProvider {
  private queue: ItemCollectionTransition[] = []
  private scheduled = false
  private handlers = new Set<CompletedHandler>()
  TransitionCompleted?: CompletedHandler
  ShouldAnimate(transition: ItemCollectionTransition) {
    return !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches && this.ShouldAnimateCore(transition)
  }
  protected ShouldAnimateCore(_transition: ItemCollectionTransition): boolean { return false }
  QueueTransition(transition: ItemCollectionTransition) {
    transition._onCompleted(() => {
      const args = { Element: transition.Element, Transition: transition }
      this.TransitionCompleted?.(this, args)
      for (const handler of [...this.handlers]) handler(this, args)
    })
    this.queue.push(transition)
    if (this.scheduled) return
    this.scheduled = true
    // Vue's layout commits before the next paint. Batch the queued operations in
    // this rendering turn instead of letting the final positions flash first.
    queueMicrotask(() => {
      this.scheduled = false
      const pending = this.queue.splice(0).filter(item => !item._isReleased)
      try { this.StartTransitions(pending) }
      catch (error) { for (const item of pending) item._release(); throw error }
      finally { for (const item of pending) if (!item.HasStarted) item._release() }
    })
  }
  protected StartTransitions(_transitions: ItemCollectionTransition[]): void {}
  addEventListener(type: 'TransitionCompleted' | 'transitioncompleted', handler: CompletedHandler) {
    if (type.toLowerCase() === 'transitioncompleted') this.handlers.add(handler)
  }
  removeEventListener(type: 'TransitionCompleted' | 'transitioncompleted', handler: CompletedHandler) {
    if (type.toLowerCase() === 'transitioncompleted') this.handlers.delete(handler)
  }
}

export class LinedFlowLayoutItemCollectionTransitionProvider extends ItemCollectionTransitionProvider {
  protected override ShouldAnimateCore(transition: ItemCollectionTransition) {
    return typeof transition.Element.animate === 'function'
  }
  protected override StartTransitions(transitions: ItemCollectionTransition[]) {
    for (const transition of transitions) {
      const progress = transition.Start()
      const element = progress.Element
      const old = transition.OldBounds, next = transition.NewBounds
      let keyframes: Keyframe[]
      if (transition.Operation === ItemCollectionTransitionOperation.Move) {
        keyframes = [
          { translate: (old.X - next.X) + 'px ' + (old.Y - next.Y) + 'px', scale: (old.Width / Math.max(1,next.Width)) + ' ' + (old.Height / Math.max(1,next.Height)), transformOrigin: '0px 0px' },
          { translate: '0px 0px', scale: '1 1', transformOrigin: '0px 0px' }
        ]
      } else if (transition.Operation === ItemCollectionTransitionOperation.Add) {
        keyframes = [{ opacity: 0, scale: '0.96' }, { opacity: 1, scale: '1' }]
      } else {
        keyframes = [{ opacity: 1 }, { opacity: 0 }]
      }
      try {
        const animation = element.animate(keyframes, { duration: transition.Operation === ItemCollectionTransitionOperation.Remove ? 150 : 220, easing: 'cubic-bezier(0.1,0.9,0.2,1)', fill: 'both' })
        transition._setAnimation(animation)
        void animation.finished.then(() => progress.Complete(), () => {})
      } catch { progress.Complete() }
    }
  }
}

type ProviderClass = new () => ItemCollectionTransitionProvider
const providerElement = (name: string, Constructor: ProviderClass) => defineComponent({
  name,
  __itemTransitionProvider: Constructor,
  __createXamlResource: (_read: (name: string) => unknown, context: { instance: ComponentInternalInstance; Node: () => VNode }) => {
    const provider = markRaw(new Constructor())
    provider.TransitionCompleted = (sender, args) => {
      const vnode = context.Node()
      resolveXamlHandler(vnode.props?.onTransitionCompleted ?? vnode.props?.TransitionCompleted, context.instance)?.(sender, args)
    }
    return provider
  },
  setup() { return () => null }
})
export const ItemCollectionTransitionProviderElement = providerElement('ItemCollectionTransitionProvider', ItemCollectionTransitionProvider)
export const LinedFlowLayoutItemCollectionTransitionProviderElement = providerElement('LinedFlowLayoutItemCollectionTransitionProvider', LinedFlowLayoutItemCollectionTransitionProvider)
// The class remains constructible in script; its Vue object projection enables
// an object element in local imports as well as globally registered XAML.
Object.defineProperty(ItemCollectionTransitionProvider, '__vccOpts', { value: ItemCollectionTransitionProviderElement })
Object.defineProperty(LinedFlowLayoutItemCollectionTransitionProvider, '__vccOpts', { value: LinedFlowLayoutItemCollectionTransitionProviderElement })

export const useItemTransitionProvider = (
  raw: () => unknown,
  nodes: () => VNode[],
  layout: () => string,
  instance: ComponentInternalInstance | null,
) => {
  const fallback = markRaw(new LinedFlowLayoutItemCollectionTransitionProvider())
  let inline: ItemCollectionTransitionProvider | undefined
  let inlineType: ProviderClass | undefined
  return computed<ItemCollectionTransitionProvider | null>(() => {
    const value = raw()
    if (value !== undefined) {
      const key = typeof value === 'string' ? (value.match(/^\{\s*StaticResource\s+([^}]+)\}$/i)?.[1] ?? value.match(/^var\(--([^,)]+)\)$/)?.[1]) : undefined
      const resolved = (key ? resolveXamlResourceObject(key, instance) : undefined) ?? resolveXamlValue(value, instance)
      return resolved instanceof ItemCollectionTransitionProvider ? resolved : null
    }
    const property = nodes().find(node => getCollectionProperty(node) === 'itemTransitionProvider')
    if (property) {
      const child = getVNodeChildren(property)[0]
      const Constructor = (child?.type as { __itemTransitionProvider?: ProviderClass } | undefined)?.__itemTransitionProvider
      if (!Constructor) return null
      if (inlineType !== Constructor) { inline = markRaw(new Constructor()); inlineType = Constructor }
      inline!.TransitionCompleted = (sender, args) => resolveXamlHandler(child.props?.onTransitionCompleted ?? child.props?.TransitionCompleted, instance)?.(sender, args)
      return inline!
    }
    return layout() === 'LinedFlowLayout' ? fallback : null
  })
}

type Snapshot = { element: HTMLElement; bounds: ItemCollectionTransitionBounds; viewport: DOMRect; clone?: HTMLElement }
const relativeBounds = (element: HTMLElement, root: HTMLElement): ItemCollectionTransitionBounds => {
  const e = element.getBoundingClientRect(), r = root.getBoundingClientRect()
  return { X: e.left - r.left, Y: e.top - r.top, Width: e.width, Height: e.height }
}
const visible = (rect: DOMRect, host: DOMRect) => rect.width > 0 && rect.height > 0 &&
  rect.bottom > Math.max(0, host.top) && rect.top < Math.min(innerHeight, host.bottom) &&
  rect.right > Math.max(0, host.left) && rect.left < Math.min(innerWidth, host.right)
const viewportFor = (root: HTMLElement) => {
  let left = 0, top = 0, right = innerWidth, bottom = innerHeight
  for (let host: HTMLElement | null = root; host; host = host.parentElement) {
    const style = getComputedStyle(host)
    const r = host.getBoundingClientRect()
    if (/(auto|scroll|hidden|clip)/.test(style.overflowX) && host.clientWidth) {
      left = Math.max(left, r.left + host.clientLeft)
      right = Math.min(right, r.left + host.clientLeft + host.clientWidth)
    }
    if (/(auto|scroll|hidden|clip)/.test(style.overflowY) && host.clientHeight) {
      top = Math.max(top, r.top + host.clientTop)
      bottom = Math.min(bottom, r.top + host.clientTop + host.clientHeight)
    }
  }
  return new DOMRect(left, top, Math.max(0,right-left), Math.max(0,bottom-top))
}
const removalSnapshot = (source: HTMLElement) => {
  const clone = source.cloneNode(true) as HTMLElement
  const src = [source, ...source.querySelectorAll<HTMLElement>('*')]
  const dst = [clone, ...clone.querySelectorAll<HTMLElement>('*')]
  for (let i = 0; i < dst.length; i++) {
    const el = dst[i]
    el.removeAttribute('id')
    el.removeAttribute('name')
    el.removeAttribute('tabindex')
    for (const attr of Array.from(el.attributes)) if (/^on/i.test(attr.name)) el.removeAttribute(attr.name)
    if (!src[i] || !el.style) continue
    const style = getComputedStyle(src[i])
    for (const property of Array.from(style)) el.style.setProperty(property, style.getPropertyValue(property))
  }
  clone.inert = true
  clone.setAttribute('aria-hidden', 'true')
  clone.classList.add('win-item-removal-snapshot')
  return clone
}
const match = (old: unknown[], next: unknown[]) => {
  const pools = new Map<unknown, number[]>()
  old.forEach((item, index) => { const key = toRaw(item); const list = pools.get(key) ?? []; list.push(index); pools.set(key, list) })
  const newToOld = next.map(item => pools.get(toRaw(item))?.shift() ?? -1)
  const oldToNew = new Map(newToOld.flatMap((oldIndex, newIndex) => oldIndex < 0 ? [] : [[oldIndex, newIndex]] as [number, number][]))
  return { newToOld, oldToNew }
}
const differs = (a: ItemCollectionTransitionBounds, b: ItemCollectionTransitionBounds) => Math.abs(a.X-b.X) > .5 || Math.abs(a.Y-b.Y) > .5 || Math.abs(a.Width-b.Width) > .5 || Math.abs(a.Height-b.Height) > .5
export const useItemCollectionTransitions = (
  root: () => HTMLElement | null,
  elements: () => Map<number, HTMLElement>,
  provider: () => ItemCollectionTransitionProvider | null,
) => {
  let frame = 0
  let generation = 0
  let pendingData = false
  let pendingLayout = false
  const active = new Set<ItemCollectionTransition>()
  const cancelActive = () => { for (const transition of active) transition._release(); active.clear() }
  const cancel = () => { generation++; pendingData = pendingLayout = false; cancelAnimationFrame(frame); cancelActive() }
  onBeforeUnmount(cancel)
  const capture = (previous: unknown[], next: unknown[], layoutOnly = false) => {
    if (layoutOnly && pendingData) { pendingLayout = true; return }
    const owner = root(), selected = provider()
    if (!owner || !selected || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { cancel(); return }
    const { oldToNew, newToOld } = match(previous, next)
    const oldSnapshots = new Map<number, Snapshot>()
    const clip = viewportFor(owner)
    for (const [index, element] of elements()) {
      if (index >= previous.length) continue
      const viewport = element.getBoundingClientRect()
      if (!visible(viewport, clip)) continue
      const snapshot: Snapshot = { element, viewport, bounds: relativeBounds(element, owner) }
      if (!oldToNew.has(index)) snapshot.clone = removalSnapshot(element)
      oldSnapshots.set(index, snapshot)
    }
    cancelActive()
    const current = ++generation
    pendingData = !layoutOnly
    pendingLayout = layoutOnly
    cancelAnimationFrame(frame)
    const added = newToOld.some(i => i < 0), removed = oldToNew.size < previous.length
    const baseTriggers = layoutOnly ? ItemCollectionTransitionTriggers.LayoutTransition
      : (added ? ItemCollectionTransitionTriggers.CollectionChangeAdd : 0) |
        (removed ? ItemCollectionTransitionTriggers.CollectionChangeRemove : 0) |
        (!added && !removed ? ItemCollectionTransitionTriggers.CollectionChangeReset : 0)
    const enqueue = (operation: ItemCollectionTransitionOperation, element: HTMLElement, oldBounds: ItemCollectionTransitionBounds, newBounds: ItemCollectionTransitionBounds, cleanup = () => {}) => {
      let transition: ItemCollectionTransition
      transition = new ItemCollectionTransition(operation, baseTriggers | (pendingLayout ? ItemCollectionTransitionTriggers.LayoutTransition : 0), element, oldBounds, newBounds, () => { cleanup(); active.delete(transition) })
      if (!selected.ShouldAnimate(transition)) { transition._release(); return }
      active.add(transition)
      selected.QueueTransition(transition)
    }
    void nextTick(() => {
      if (current !== generation) return
      // ItemsRepeater may take several Vue microtasks to measure and arrange.
      // Capture the final layout on the next rendering turn (never on scrolling alone).
      frame = requestAnimationFrame(() => {
        if (current !== generation || root() !== owner || provider() !== selected) return
        pendingData = false
        const newElements = elements(), newClip = viewportFor(owner)
        for (const [index, element] of newElements) {
          if (index >= next.length) continue
          const oldIndex = newToOld[index], old = oldSnapshots.get(oldIndex)
          const viewport = element.getBoundingClientRect()
          if (!visible(viewport, newClip)) continue
          const bounds = relativeBounds(element, owner)
          if (oldIndex < 0) enqueue(ItemCollectionTransitionOperation.Add, element, noBounds(), bounds)
          else if (old && differs(old.bounds, bounds)) enqueue(ItemCollectionTransitionOperation.Move, element, old.bounds, bounds)
        }
        for (const [index, snapshot] of oldSnapshots) {
          if (oldToNew.has(index) || !snapshot.clone) continue
          const clone = snapshot.clone, r = snapshot.viewport
          Object.assign(clone.style, {
            position: 'fixed', left: r.left + 'px', top: r.top + 'px', right: 'auto', bottom: 'auto',
            width: r.width + 'px', height: r.height + 'px', margin: '0', zIndex: '1000',
            pointerEvents: 'none', transform: 'none', translate: 'none', scale: 'none', transition: 'none', animation: 'none',
            clipPath: 'inset(' + Math.max(0, clip.top-r.top) + 'px ' + Math.max(0, r.right-clip.right) + 'px ' + Math.max(0, r.bottom-clip.bottom) + 'px ' + Math.max(0, clip.left-r.left) + 'px)'
          })
          document.body.append(clone)
          enqueue(ItemCollectionTransitionOperation.Remove, clone, snapshot.bounds, noBounds(), () => clone.remove())
        }
        pendingLayout = false
      })
    })
  }
  return { capture, cancel }
}
