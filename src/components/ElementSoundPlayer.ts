const assets = import.meta.glob('../assets/Sounds/*.wav', { query: '?url', import: 'default' })

export const ElementSoundPlayerState = { Auto: 0, Off: 1, On: 2 } as const
export type ElementSoundPlayerState = typeof ElementSoundPlayerState[keyof typeof ElementSoundPlayerState]

export const ElementSpatialAudioMode = { Auto: 0, Off: 1, On: 2 } as const
export type ElementSpatialAudioMode = typeof ElementSpatialAudioMode[keyof typeof ElementSpatialAudioMode]

export const ElementSoundKind = {
  Focus: 0, Invoke: 1, Show: 2, Hide: 3, MovePrevious: 4, MoveNext: 5, GoBack: 6,
} as const
export type ElementSoundKind = typeof ElementSoundKind[keyof typeof ElementSoundKind]
export const ElementSoundMode = { Default: 0, FocusOnly: 1, Off: 2 } as const
export type ElementSoundMode = typeof ElementSoundMode[keyof typeof ElementSoundMode]

const soundNames = ['Focus', 'Invoke', 'Show', 'Hide', 'MovePrevious', 'MoveNext', 'GoBack'] as const

let context: AudioContext | undefined
let focusIndex = 0
let volume = 1
const buffers = new Map<string, Promise<AudioBuffer>>()

async function readAsset(url: string) {
  if (url.startsWith('data:')) {
    const binary = atob(url.slice(url.indexOf(',') + 1))
    return Uint8Array.from(binary, char => char.charCodeAt(0)).buffer
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error('Unable to load the interaction sound.')
  return response.arrayBuffer()
}

function decode(audio: AudioContext, name: string) {
  let buffer = buffers.get(name)
  if (!buffer) {
    const loadAsset = assets[`../assets/Sounds/${name}.wav`]!
    buffer = loadAsset()
      .then(url => readAsset(url as string))
      .then(bytes => audio.decodeAudioData(bytes))
      .catch(error => {
        buffers.delete(name)
        throw error
      })
    buffers.set(name, buffer)
  }
  return buffer
}

/** WinUI interaction sounds using Web Audio. Auto is silent on the web. */
export class ElementSoundPlayer {
  static State: ElementSoundPlayerState = ElementSoundPlayerState.Auto
  static SpatialAudioMode: ElementSpatialAudioMode = ElementSpatialAudioMode.Auto

  static get Volume() { return volume }
  static set Volume(value: number) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError('Volume must be between 0 and 1.')
    }
    volume = value
  }

  private constructor() {}

  /** Call from a user gesture; returns whether a sound started on the web. */
  static async Play(kind: ElementSoundKind): Promise<boolean> {
    return play(kind)
  }
}

type SoundPosition = readonly [number, number, number]

async function play(kind: ElementSoundKind, position?: SoundPosition, waitForEnd = false): Promise<boolean> {
  const sound = soundNames[kind]
  if (!sound) throw new RangeError('Unknown ElementSoundKind.')
  if (ElementSoundPlayer.State !== ElementSoundPlayerState.On || ElementSoundPlayer.Volume === 0 || typeof AudioContext === 'undefined') {
    return false
  }

  const audio = context ??= new AudioContext()
  // Resume in the activating event, before importing or decoding the asset.
  if (audio.state !== 'running') await audio.resume()
  let name: string = sound
  if (kind === ElementSoundKind.Focus) {
    name += focusIndex
    focusIndex = (focusIndex + 1) % 5
  }
  const buffer = await decode(audio, name)
  if (ElementSoundPlayer.State !== ElementSoundPlayerState.On || ElementSoundPlayer.Volume === 0) return false

  const source = audio.createBufferSource()
  source.buffer = buffer
  const gain = audio.createGain()
  gain.gain.value = ElementSoundPlayer.Volume
  source.connect(gain)

  let panner: PannerNode | undefined
  if (ElementSoundPlayer.SpatialAudioMode === ElementSpatialAudioMode.On) {
    // Explicit Play has no target element. Keep the source in front of the listener.
    panner = audio.createPanner()
    panner.panningModel = 'HRTF'
    const [x, y, z] = position ?? [0, 0, -1]
    panner.positionX.value = x
    panner.positionY.value = y
    panner.positionZ.value = z
    gain.connect(panner)
    panner.connect(audio.destination)
  } else {
    gain.connect(audio.destination)
  }

  const ended = new Promise<void>(resolve => {
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      panner?.disconnect()
      resolve()
    }
  })
  source.start()
  if (waitForEnd) await ended
  return true
}

// WinUI chooses one cue per interaction: focus < invoke < show/hide < move < back.
const priority = [0, 1, 2, 2, 3, 3, 4]
let pending: { kind: ElementSoundKind; position?: SoundPosition; afterInvoke?: boolean } | undefined

export function requestElementSound(kind: ElementSoundKind, element: Element | null, mode: unknown, afterInvoke = false) {
  if (ElementSoundPlayer.State !== ElementSoundPlayerState.On || !ElementSoundPlayer.Volume || typeof AudioContext === 'undefined') return
  if (typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.hasBeenActive) return

  let selectedMode = mode
  if (selectedMode == null || selectedMode === '' || selectedMode === 'Default' || selectedMode === ElementSoundMode.Default) {
    const setting = element?.closest('[data-winui-fe-sound], [elementsoundmode="Off"], [elementsoundmode="FocusOnly"]')
    if (setting) selectedMode = setting.getAttribute('data-winui-fe-sound')??setting.getAttribute('elementsoundmode')
  }
  if (selectedMode === 'Off' || selectedMode === ElementSoundMode.Off) return
  if ((selectedMode === 'FocusOnly' || selectedMode === ElementSoundMode.FocusOnly) && kind !== ElementSoundKind.Focus) return

  if (pending && priority[pending.kind]! > priority[kind]!) return
  if (!pending) {
    // Unlock audio inside the user interaction while its browser activation is live.
    try {
      const audio = context ??= new AudioContext()
      if (audio.state !== 'running') void audio.resume().catch(() => {})
    } catch { return }
    requestAnimationFrame(() => {
      const sound = pending
      pending = undefined
      if (!sound) return
      const invoke = sound.afterInvoke ? play(ElementSoundKind.Invoke, sound.position, true) : Promise.resolve()
      void invoke.catch(() => {}).then(() => play(sound.kind, sound.position)).catch(() => {})
    })
  }

  let position: SoundPosition | undefined
  if (element?.isConnected && ElementSoundPlayer.SpatialAudioMode === ElementSpatialAudioMode.On) {
    const bounds = element.getBoundingClientRect()
    const view = element.ownerDocument.defaultView
    if (view?.innerWidth && view.innerHeight) {
      const x = (bounds.left + bounds.width / 2) / view.innerWidth
      const y = (bounds.top + bounds.height / 2) / view.innerHeight
      position = [(x - 0.5) * 4, 1 - y, (y - 1) * 4]
    }
  }
  pending = { kind, position, afterInvoke }
}
