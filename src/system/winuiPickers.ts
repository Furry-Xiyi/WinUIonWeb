
import { chooseDirectory, chooseFiles, chooseSaveFile, type KnownDirectory, type PickerStartIn, type PickerType } from './storagePickers'

/** Microsoft.Windows.Storage.Pickers.PickerLocationId. Only browser-mapped locations are used. */
export enum PickerLocationId {
  DocumentsLibrary = 0,
  ComputerFolder = 1,
  Desktop = 2,
  Downloads = 3,
  MusicLibrary = 5,
  PicturesLibrary = 6,
  VideosLibrary = 7,
  Objects3D = 8,
  Unspecified = 9,
}

const locations: Partial<Record<PickerLocationId, KnownDirectory>> = {
  [PickerLocationId.Desktop]: 'desktop',
  [PickerLocationId.DocumentsLibrary]: 'documents',
  [PickerLocationId.Downloads]: 'downloads',
  [PickerLocationId.MusicLibrary]: 'music',
  [PickerLocationId.PicturesLibrary]: 'pictures',
  [PickerLocationId.VideosLibrary]: 'videos',
}

const extensionMimes: Record<string, string> = {
  '.txt': 'text/plain',
  '.md': 'text/markdown',
  '.json': 'application/json',
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
}

function pickerTypes(choices: ReadonlyMap<string, readonly string[]>): PickerType[] {
  const types: PickerType[] = []
  for (const [description, extensions] of choices) {
    if (extensions.includes('*') || extensions.includes('*.*')) return []
    const accept: Record<string, string[]> = {}
    for (const extension of extensions) {
      const suffix = extension.toLowerCase()
      if (!/^\.[a-z0-9+_-]{1,15}$/.test(suffix)) continue
      const mime = extensionMimes[suffix] ?? 'application/octet-stream'
      const accepted = accept[mime] ??= []
      if (!accepted.includes(suffix)) accepted.push(suffix)
    }
    if (Object.keys(accept).length) types.push({ description, accept })
  }
  return types
}

function isCanceled(error: unknown): boolean {
  return Boolean(error && typeof error === 'object' && 'name' in error && error.name === 'AbortError')
}

class PickerSettings {
  SettingsIdentifier = ''
  SuggestedStartLocation = PickerLocationId.Unspecified
  /** Web extension: browsers accept directory handles, not absolute Windows paths. */
  SuggestedDirectoryHandle?: FileSystemDirectoryHandle

  protected get PickerBaseOptions() {
    const startIn: PickerStartIn | undefined = this.SuggestedDirectoryHandle ?? locations[this.SuggestedStartLocation]
    return { id: this.SettingsIdentifier || undefined, startIn }
  }
}

/** Browser-safe result. Absolute Windows paths are not available. */
export interface WebPickFileResult {
  Name: string
  File?: File
  Handle?: FileSystemFileHandle
}
export interface WebPickFolderResult {
  Name: string
  Handle?: FileSystemDirectoryHandle
}

export class FileOpenPicker extends PickerSettings {
  readonly FileTypeFilter: string[] = []
  readonly FileTypeChoices = new Map<string, readonly string[]>()

  private async PickFiles(multiple: boolean): Promise<WebPickFileResult[]> {
    const types = pickerTypes(this.FileTypeChoices.size ? this.FileTypeChoices : new Map([['Files', this.FileTypeFilter]]))
    const native = typeof (window as import('./storagePickers').PickerWindow).showOpenFilePicker === 'function'
    try {
      const files = await chooseFiles({ ...this.PickerBaseOptions, multiple, types }, !native)
      return files.map(file => ({ Name: file.name, File: file.file, Handle: file.handle }))
    } catch (error) {
      if (isCanceled(error)) return []
      throw error
    }
  }

  async PickSingleFileAsync(): Promise<WebPickFileResult | null> {
    return (await this.PickFiles(false))[0] ?? null
  }

  PickMultipleFilesAsync(): Promise<WebPickFileResult[]> { return this.PickFiles(true) }
}

export class FolderPicker extends PickerSettings {
  async PickSingleFolderAsync(): Promise<WebPickFolderResult | null> {
    try {
      const result = await chooseDirectory(this.PickerBaseOptions.startIn, this.PickerBaseOptions.id)
      return result ? { Name: result.name, Handle: result.handle } : null
    } catch (error) {
      if (isCanceled(error)) return null
      throw error
    }
  }
}

export class FileSavePicker extends PickerSettings {
  readonly FileTypeChoices = new Map<string, readonly string[]>()
  SuggestedFileName = ''
  DefaultFileExtension = ''

  /** A real save handle requires browser picker support; saveFileContent can fall back to a download. */
  async PickSaveFileAsync(): Promise<WebPickFileResult | null> {
    const base = this.SuggestedFileName
    const extension = this.DefaultFileExtension
    const suggestedName = base && extension && !base.toLowerCase().endsWith(extension.toLowerCase()) ? base + extension : base
    try {
      const handle = await chooseSaveFile({ ...this.PickerBaseOptions, suggestedName, types: pickerTypes(this.FileTypeChoices) })
      return { Name: handle.name, Handle: handle }
    } catch (error) {
      if (isCanceled(error)) return null
      throw error
    }
  }
}

