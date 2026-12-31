import { isKeyboardFocusVisible } from './focusInput'
import { shallowRef, watchEffect, type ObjectDirective } from 'vue'
import { clampOpacity, cssColor, isSolidColorBrush } from './brushCore'
import { attachedRevealState, isRevealBrush, isSystemRevealBrush, RevealBrush, type RevealBrushState } from './RevealBrush'
import { uiSettings } from './uiSettings'
import { connectRevealTilt, revealPressBounds } from './revealTilt'
import './reveal.css'

type Surface = {
  background?: unknown
  border?: unknown
  state?: unknown
  disabled?: boolean
  button?: string
  checked?: boolean
}
export function revealStyle(style: unknown) {
  return String(style).match(/\b(AppBarToggleButton|AppBarButton|DropDownButton|RepeatButton|ToggleButton|Button)RevealStyle\b/)?.[1]
}

export function buttonReveal(
  style: string | undefined, state: string | undefined, checked: unknown,
  resolve: (name: string) => unknown, background?: unknown, border?: unknown, attached?: unknown
): Surface | undefined {
  const disabled = state === 'Disabled'
  if (!style && !isRevealBrush(background) && !isRevealBrush(border)) return
  const isChecked = checked === true || checked === 'true'
  const prefix = (style === 'RepeatButton' || style === 'DropDownButton' ? 'Button' : style) + 'Reveal'
  const suffix = (isChecked ? 'Checked' : checked === 'mixed' ? 'Indeterminate' : '') + (state ?? '')
  const get = (key: string, local: unknown) => style && (suffix || !local)
    ? resolve(`{ThemeResource ${prefix}${key}${suffix}}`) : local
  return {
    button: style, checked: isChecked, disabled,
    state: attached ?? (disabled ? 'Normal' : state),
    background: get('Background', background), border: get('BorderBrush', border)
  }
}

// One pointer source per document, including events in the gaps between targets.
// Batch geometry reads before writing element-local light coordinates.
function pointerSource(doc: Document) {
  const win = doc.defaultView!
  const targets = new Set<HTMLElement>()
  const abort = new AbortController()
  const options = { capture: true, passive: true, signal: abort.signal }
  let point: { clientX: number; clientY: number } | undefined
  let frame = 0
  function layout() {
    frame = 0
    const updates: (() => void)[] = []
    for (const root of targets) {
      if (!root.isConnected) continue
      // Pointer lighting must use the same fixed logical region as press input.
      // The perspective-transformed silhouette can exclude a stationary corner.
      const rect = revealPressBounds(root) ?? root.getBoundingClientRect()
      const x = point ? point.clientX - rect.left : Infinity
      const y = point ? point.clientY - rect.top : Infinity
      const near = rect.width > 0 && rect.height > 0 && x >= -78 && y >= -78 && x <= rect.width + 78 && y <= rect.height + 78
      const inside = near && x >= 0 && y >= 0 && x <= rect.width && y <= rect.height
      if (!near && root.dataset.revealState === 'Normal') {
        if (root.hasAttribute('data-reveal-near')) updates.push(() => root.removeAttribute('data-reveal-near'))
        continue
      }
      const keyboard = root.dataset.revealState === 'Pressed' && isKeyboardFocusVisible(root)
      const width = root.offsetWidth, height = root.offsetHeight
      const px = x * width / rect.width, py = y * height / rect.height
      updates.push(() => {
        root.toggleAttribute('data-reveal-near', near)
        if (near) {
          root.style.setProperty('--rv-x', px + 'px')
          root.style.setProperty('--rv-y', py + 'px')
          // Direct SVG straight-edge paint uses the same pointer-local gradient
          // centers as the CSS fallback. No independent input listener.
          for(const gradient of root.querySelectorAll(':scope > .win-button-reveal-outline [data-win-reveal-outline-light]')){
            gradient.setAttribute('cx',String(px));gradient.setAttribute('cy',String(py))
          }

        }
        if (root.dataset.revealState !== 'Normal') {
          root.style.setProperty('--rv-hx', inside && !keyboard ? px + 'px' : '50%')
          root.style.setProperty('--rv-hy', inside && !keyboard ? py + 'px' : '50%')
          root.style.setProperty('--rv-size', Math.min(512, Math.max(16, Math.max(width, height) + 12)) + 'px')
        }
      })
    }
    updates.forEach(write => write())
  }
  function schedule() { frame ||= win.requestAnimationFrame(layout) }
  function reset() { point = undefined; schedule() }
  function move(event: PointerEvent) {
    if (!event.isPrimary) return
    if (event.type === 'pointercancel' || (event.type === 'pointerup' && event.pointerType !== 'mouse')
      || (event.type === 'pointerout' && !event.relatedTarget)) return reset()
    point = { clientX: event.clientX, clientY: event.clientY }
    schedule()
  }
  for (const name of ['pointerover', 'pointermove', 'pointerdown', 'pointerup', 'pointercancel', 'pointerout'] as const) {
    doc.addEventListener(name, move, options)
  }
  win.addEventListener('blur', reset, { signal: abort.signal })
  win.addEventListener('scroll', schedule, options)
  win.addEventListener('resize', schedule, options)
  const sizes = new ResizeObserver(schedule)
  return {
    schedule,
    add(root: HTMLElement) { targets.add(root); sizes.observe(root); schedule() },
    remove(root: HTMLElement) {
      targets.delete(root)
      sizes.unobserve(root)
      if (!targets.size) {
        abort.abort()
        win.cancelAnimationFrame(frame)
        sources.delete(doc)
      }
    }
  }
}
const sources = new WeakMap<Document, ReturnType<typeof pointerSource>>()

function connect(root: HTMLElement, value: Surface) {
  const doc = root.ownerDocument
  let source: ReturnType<typeof pointerSource> | undefined
  let press: Animation | undefined
  let previous: RevealBrushState = 'Normal'
  const surface = shallowRef(value)
  const tilt=root.tagName==='BUTTON'?connectRevealTilt(root):undefined
  const forced = doc.defaultView!.matchMedia('(forced-colors: active)')
  const reduced = doc.defaultView!.matchMedia('(prefers-reduced-transparency: reduce)')
  const policy = shallowRef(0)
  const invalidate = () => policy.value++
  forced.addEventListener('change', invalidate)
  reduced.addEventListener('change', invalidate)
  let tracking = false
  const stop = watchEffect(() => {
    void policy.value
    const { background, border, button, state, disabled, checked } = surface.value
    const contrast = forced.matches || uiSettings.IsHighContrast
    const fallback = contrast || reduced.matches || !RevealBrush.IsEnabled || !uiSettings.AdvancedEffectsEnabled
      || !uiSettings.AreEffectsFast || uiSettings.EnergySaverStatus
    const requested = attachedRevealState(root) ?? state
    const current: RevealBrushState = !disabled && (requested === 'Pressed' || requested === 'PointerOver') ? requested : 'Normal'
    if (root.dataset.revealState !== current) root.dataset.revealState = current
    tilt?.update(current==='Pressed',!disabled)
    root.toggleAttribute('data-reveal-button', Boolean(button))
    root.toggleAttribute('data-reveal-checked', Boolean(checked))
    root.toggleAttribute('data-reveal-contrast', contrast)
    function paint(part: 'fill' | 'edge', brush: unknown) {
      const reveal = isRevealBrush(brush)
      const active = reveal && !fallback && !disabled && !brush.AlwaysUseFallback && brush.Opacity > 0
      const opacity = reveal || isSolidColorBrush(brush) ? clampOpacity(brush.Opacity) : 1
      const base = cssColor(reveal ? (active ? brush.Color : brush.FallbackColor)
        : isSolidColorBrush(brush) ? brush.Color : brush || 'transparent')
      root.toggleAttribute('data-reveal-' + part, reveal || Boolean(button))
      root.toggleAttribute('data-reveal-' + part + '-lit', active)
      root.style.setProperty('--rv-' + part, opacity === 1 ? base : `color-mix(in srgb, ${base} ${opacity * 100}%, transparent)`)
      root.style.setProperty('--rv-' + part + '-opacity', String(opacity))
      if (part === 'edge') root.style.setProperty('--rv-edge-rgb', reveal && !isSystemRevealBrush(brush)
        ? brush.TargetTheme === 'Light' ? '0 0 0' : '255 255 255' : 'var(--reveal-rgb)')
      return active
    }
    const fill = paint('fill', background)
    const edge = paint('edge', border)
    if (isRevealBrush(border) && !button) {
      for (const side of ['top', 'right', 'bottom', 'left']) {
        root.style.setProperty('--rv-' + side, root.style.getPropertyValue('border-' + side + '-width') || '0px')
      }
    }
    if (!fill || !root.animate || doc.defaultView!.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      press?.cancel()
    } else if (previous !== current && (previous === 'Pressed' || current === 'Pressed')) {
      const down = current === 'Pressed'
      const old = getComputedStyle(root)
      const size = down ? '47.25px' : old.getPropertyValue('--rv-radius')
      const alpha = down ? '0' : old.getPropertyValue('--rv-alpha')
      press?.cancel()
      // Fast taps finish with the short release. Holding lets the cone spread and fade slowly.
      press = root.animate([
        { '--rv-radius': size, '--rv-alpha': alpha, easing: down ? 'linear' : 'ease-out' },
        { '--rv-radius': size, '--rv-alpha': down ? '1' : alpha, offset: down ? 66 / 1566 : 0, easing: 'cubic-bezier(.33,0,.67,1)' },
        { '--rv-radius': '209.79px', '--rv-alpha': '0' }
      ], down ? 1566 : 266)
    }
    previous = current
    if (tracking !== (fill || edge)) {
      tracking = !tracking
      if (tracking) {
        source = sources.get(doc) ?? pointerSource(doc)
        sources.set(doc, source)
        source.add(root)
      } else { source?.remove(root); root.removeAttribute('data-reveal-near') }
    }
    if (tracking) source?.schedule()
  })
  return {
    surface,
    dispose() {
      stop()
      forced.removeEventListener('change', invalidate)
      reduced.removeEventListener('change', invalidate)
      press?.cancel()
      tilt?.dispose()
      if (tracking) source?.remove(root)
      for (const key of ['state', 'button', 'checked', 'contrast', 'fill', 'fill-lit', 'edge', 'edge-lit', 'near']) {
        root.removeAttribute('data-reveal-' + key)
      }
      for (const key of Array.from(root.style)) if (key.startsWith('--rv-')) root.style.removeProperty(key)
    }
  }
}
const connections = new WeakMap<HTMLElement, ReturnType<typeof connect>>()
function detach(root: HTMLElement) {
  connections.get(root)?.dispose()
  connections.delete(root)
}
function update(root: HTMLElement, { value }: { value?: Surface }) {
  const entry = connections.get(root)
  if (!value || !(value.button || isRevealBrush(value.background) || isRevealBrush(value.border))) {
    if (entry) detach(root)
  } else if (entry) entry.surface.value = value
  else connections.set(root, connect(root, value))
}
export const vReveal: ObjectDirective<HTMLElement, Surface | undefined> = { mounted: update, updated: update, beforeUnmount: detach }
