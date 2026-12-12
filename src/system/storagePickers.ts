export type KnownDirectory = 'desktop' | 'documents' | 'downloads' | 'music' | 'pictures' | 'videos'
export type PickerType = { description: string; accept: Record<string, string[]> }
export type PickerStartIn = KnownDirectory | FileSystemDirectoryHandle
export type StoragePickerOptions = { id?: string; startIn?: PickerStartIn; types?: PickerType[] }
export interface PickerWindow extends Window {
  showOpenFilePicker?: (options: StoragePickerOptions & { multiple?: boolean }) => Promise<FileSystemFileHandle[]>
  showSaveFilePicker?: (options: StoragePickerOptions & { suggestedName?: string }) => Promise<FileSystemFileHandle>
  showDirectoryPicker?: (options: { id?: string; startIn?: PickerStartIn; mode: 'read' }) => Promise<FileSystemDirectoryHandle>
}

function localFileInput(input: HTMLInputElement) {
  return new Promise<File[]>((resolve, reject) => {
    input.hidden = true
    document.body.append(input)
    function finish(files: File[]) { input.remove(); resolve(files) }
    input.addEventListener('change', () => finish(Array.from(input.files ?? [])), { once: true })
    input.addEventListener('cancel', () => finish([]), { once: true })
    try {
      if (typeof input.showPicker === 'function') input.showPicker()
      else input.click()
    }
    catch (error) { input.remove(); reject(error) }
  })
}

export interface PickedStorageFile { name: string; file?: File; handle?: FileSystemFileHandle }

export async function chooseFiles(options: StoragePickerOptions & { multiple?: boolean } = {}, readFile = true): Promise<PickedStorageFile[]> {
  const browser = window as PickerWindow
  if (typeof browser.showOpenFilePicker === 'function') {
    const handles = await browser.showOpenFilePicker(options)
    return Promise.all(handles.map(async handle => ({ name: handle.name, handle, file: readFile ? await handle.getFile() : undefined })))
  }
  const input = document.createElement('input')
  input.type = 'file'
  input.multiple = Boolean(options.multiple)
  input.accept = options.types?.flatMap(type => Object.values(type.accept).flat()).join(',') ?? ''
  return (await localFileInput(input)).map(file => ({ name: file.name, file: readFile ? file : undefined }))
}

export async function chooseDirectory(startIn?: PickerStartIn, id?: string): Promise<{ name: string; handle?: FileSystemDirectoryHandle } | undefined> {
  const browser = window as PickerWindow
  if (typeof browser.showDirectoryPicker === 'function') {
    const handle = await browser.showDirectoryPicker({ id, startIn, mode: 'read' })
    return { name: handle.name, handle }
  }
  const input = document.createElement('input')
  input.type = 'file'
  if (!('webkitdirectory' in input)) throw new DOMException('Directory picker unavailable.', 'NotSupportedError')
  input.setAttribute('webkitdirectory', '')
  const [file] = await localFileInput(input)
  const name = file?.webkitRelativePath.split('/')[0]
  if (name) return { name }
}

export function saveDownload(fileName: string, content: BlobPart, mime = "application/octet-stream") {
  const url = URL.createObjectURL(new Blob([content], { type: (typeof content === 'string' && mime.startsWith('text/') ? mime + ';charset=utf-8' : mime) }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.hidden = true
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}


export async function chooseSaveFile(options: StoragePickerOptions & { suggestedName?: string }): Promise<FileSystemFileHandle> {
  const browser = window as PickerWindow
  if (typeof browser.showSaveFilePicker !== 'function') throw new DOMException('Save picker unavailable.', 'NotSupportedError')
  return browser.showSaveFilePicker(options)
}

export interface StorageSaveOptions extends StoragePickerOptions { suggestedName: string }
export interface StorageSaveResult {
  name: string
  downloaded: boolean
  handle?: FileSystemFileHandle
}

/** Saves through the native picker when available, otherwise requests a browser download. */
export async function saveFileContent(options: StorageSaveOptions, content: BlobPart, mime?: string): Promise<StorageSaveResult> {
  const browser = window as PickerWindow
  if (typeof browser.showSaveFilePicker !== 'function') {
    saveDownload(options.suggestedName, content, mime)
    return { name: options.suggestedName, downloaded: true }
  }
  const handle = await chooseSaveFile(options)
  const writable = await handle.createWritable()
  try {
    await writable.write(typeof content === 'string' ? content : new Blob([content], { type: mime }))
    await writable.close()
  } catch (error) {
    await writable.abort().catch(() => {})
    throw error
  }
  return { name: handle.name, downloaded: false, handle }
}

