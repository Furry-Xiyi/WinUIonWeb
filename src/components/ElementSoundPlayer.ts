const assets = import.meta.glob('../assets/Sounds/*.wav', { query: '?url', import: 'default' })

export const ElementSoundPlayerState = { Auto: 0, Off: 1, On: 2 } as const
export type ElementSoundPlayerState = typeof ElementSoundPlayerState[keyof typeof ElementSoundPlayerState]

export const ElementSpatialAudioMode = { Auto: 0, Off: 1, On: 2 } as const
export type ElementSpatialAudioMode = typeof ElementSpatialAudioMode[keyof typeof ElementSpatialAudioMode]

export const ElementSoundKind = {
  Focus: 0, Invoke: 1, Show: 2, Hide: 3, MovePrevious: 4, MoveNext: 5, GoBack: 6,
} as const
export type ElementSoundKind = typeof ElementSoundKind[keyof typeof ElementSoundKind]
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
    const sound = soundNames[kind]
    if (!sound) throw new RangeError('Unknown ElementSoundKind.')
    if (this.State !== ElementSoundPlayerState.On || this.Volume === 0 || typeof AudioContext === 'undefined') {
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
    if (this.State !== ElementSoundPlayerState.On || this.Volume === 0) return false

    const source = audio.createBufferSource()
    source.buffer = buffer
    const gain = audio.createGain()
    gain.gain.value = this.Volume
    source.connect(gain)

    let panner: PannerNode | undefined
    if (this.SpatialAudioMode === ElementSpatialAudioMode.On) {
      // Explicit Play has no target element. Keep the source in front of the listener.
      panner = audio.createPanner()
      panner.panningModel = 'HRTF'
      panner.positionZ.value = -1
      gain.connect(panner)
      panner.connect(audio.destination)
    } else {
      gain.connect(audio.destination)
    }

    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      panner?.disconnect()
    }
    source.start()
    return true
  }
}
