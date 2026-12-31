
export type ClipboardChangeListener = (types: readonly string[] | undefined) => void

function clipboard() {
  const value = globalThis.navigator?.clipboard
  if (!value) throw new DOMException('Clipboard access is unavailable.', 'NotSupportedError')
  return value
}

/** Call from a user gesture in a secure context. Browser permission errors are propagated. */
export async function writeClipboardText(text: string): Promise<void> {
  await clipboard().writeText(text)
}
export async function readClipboardText(): Promise<string> {
  return clipboard().readText()
}
export async function readClipboardItems(): Promise<ClipboardItem[]> {
  const value = clipboard()
  if (typeof value.read !== 'function') throw new DOMException('Clipboard formats are unavailable.', 'NotSupportedError')
  return value.read()
}
export async function writeClipboardData(data: Record<string, Blob | string | Promise<Blob | string>>): Promise<void> {
  const value = clipboard()
  if (typeof value.write !== 'function' || typeof ClipboardItem !== 'function') {
    throw new DOMException('Writing clipboard formats is unavailable.', 'NotSupportedError')
  }
  // Invoke write before awaiting data so the browser still sees the user gesture.
  await value.write([new ClipboardItem(data)])
}
export async function readClipboardData(preferredTypes: readonly string[]): Promise<Blob | undefined> {
  const items = await readClipboardItems()
  for (const type of preferredTypes) {
    const item = items.find(candidate => candidate.types.includes(type))
    if (item) return item.getType(type)
  }
}
export async function getClipboardFormats(): Promise<string[]> {
  return [...new Set((await readClipboardItems()).flatMap(item => item.types))]
}
export function getClipboardPasteFiles(event: ClipboardEvent): File[] {
  return Array.from(event.clipboardData?.files ?? [])
}
/** Replaces the current contents with empty text; it cannot clear OS clipboard history. */
export function clearClipboardContent(): Promise<void> {
  return writeClipboardText('')
}
export function supportsClipboardChange(): boolean {
  const value = globalThis.navigator?.clipboard
  return Boolean(value && 'onclipboardchange' in value)
}
/** Uses only the native browser event. It never polls or reads the clipboard in the background. */
export function subscribeClipboardChange(listener: ClipboardChangeListener): () => void {
  if (!supportsClipboardChange()) throw new DOMException('Clipboard change events are unavailable.', 'NotSupportedError')
  const value = clipboard()
  const handle = (event: Event) => listener((event as Event & { types?: readonly string[] }).types)
  value.addEventListener('clipboardchange', handle)
  return () => value.removeEventListener('clipboardchange', handle)
}


type ClipboardData = Record<string, Blob | string | Promise<Blob | string>>
const packageData = new WeakMap<DataPackage, ClipboardData>()

/** Browser-backed subset of Windows.ApplicationModel.DataTransfer.DataPackage. */
export class DataPackage {
  constructor() { packageData.set(this, Object.create(null)) }
  SetText(value: string): void { packageData.get(this)!['text/plain'] = value }
  SetBitmap(value: Blob | Promise<Blob>): void { packageData.get(this)!['image/png'] = value }
}

/** Reads are asynchronous and subject to the browser's clipboard permission. */
export class DataPackageView {
  GetTextAsync(): Promise<string> { return readClipboardText() }
  GetBitmapAsync(): Promise<Blob | undefined> {
    return readClipboardData(['image/png', 'image/jpeg', 'image/webp'])
  }
}

/** WinRT naming for the features that a browser can provide. Await writes. */
export class ClipboardContentOptions {
  IsAllowedInHistory = true
  IsRoamable = true
}
export class Clipboard {
  /** Only the explicit native host can implement Windows clipboard options.
   * Never fall back to an ordinary write (which could permit history/roaming). */
  static async SetContentWithOptions(content:DataPackage, options:ClipboardContentOptions, host?:NativeClipboardOptionsHost):Promise<boolean> {
    const data=packageData.get(content)
    if(!data||Object.keys(data).length!==1||typeof data['text/plain']!=='string'||!host?.CopyClipboardTextWithOptions)return false
    if(!await host.SupportsClipboardOptions?.())return false
    return host.CopyClipboardTextWithOptions(data['text/plain'],options.IsAllowedInHistory,options.IsRoamable)
  }
  static GetContent(): DataPackageView { return new DataPackageView() }

  static async SetContent(content: DataPackage): Promise<void> {
    const data = packageData.get(content) ?? {}
    if (Object.keys(data).length === 1 && typeof data['text/plain'] === 'string') {
      return writeClipboardText(data['text/plain'])
    }
    await writeClipboardData(data)
  }

  static Clear(): Promise<void> { return clearClipboardContent() }
}



/** Native file-list translation. The host must request files through its own
 * trusted system picker and return display names, never untrusted paths. */
export interface NativeClipboardFileHost {
  SupportsClipboardFiles?(): Promise<boolean>
  CopySelectedFiles?(): Promise<string[] | null>
  ReadClipboardFileNames?(): Promise<string[] | null>
}
export function createClipboardFileApi(host?:NativeClipboardFileHost) {
  return {
    IsSupportedAsync: async()=>Boolean(host?.CopySelectedFiles&&host?.ReadClipboardFileNames&&await host.SupportsClipboardFiles?.()),
    CopyFilesAsync: async()=>await host?.CopySelectedFiles?.()??null,
    GetFileNamesAsync: async()=>await host?.ReadClipboardFileNames?.()??null,
  }
}


export interface NativeClipboardOptionsHost {
  SupportsClipboardOptions?(): Promise<boolean>
  CopyClipboardTextWithOptions?(text:string,history:boolean,roaming:boolean): Promise<boolean>
}
export function createClipboardOptionsApi(host?:NativeClipboardOptionsHost){
  return {
    IsSupportedAsync: async()=>Boolean(host?.CopyClipboardTextWithOptions&&await host.SupportsClipboardOptions?.()),
    SetTextAsync: async(text:string,history:boolean,roaming:boolean)=>{
      const content=new DataPackage();content.SetText(text)
      const options=new ClipboardContentOptions();options.IsAllowedInHistory=history;options.IsRoamable=roaming
      return Clipboard.SetContentWithOptions(content,options,host)
    },
  }
}


export interface NativeClipboardMonitorHost {
  SupportsClipboardMonitor?():Promise<boolean>
  SetClipboardMonitorEnabled?(enabled:boolean):Promise<boolean>
  SubscribeClipboardMonitor?(callback:()=>void):()=>void
}
export function createClipboardMonitorApi(host?:NativeClipboardMonitorHost){
  return {
    IsSupportedAsync: async()=>Boolean(host?.SetClipboardMonitorEnabled&&host?.SubscribeClipboardMonitor&&await host.SupportsClipboardMonitor?.()),
    async SubscribeAsync(callback:()=>void):Promise<(()=>void)|undefined>{
      if(!host?.SetClipboardMonitorEnabled||!host.SubscribeClipboardMonitor||!await host.SupportsClipboardMonitor?.())return undefined
      const release=host.SubscribeClipboardMonitor(callback)
      try{
        if(!await host.SetClipboardMonitorEnabled(true)){release();return undefined}
      }catch(error){release();throw error}
      let stopped=false
      return ()=>{if(stopped)return;stopped=true;release();void host.SetClipboardMonitorEnabled?.(false).catch(()=>{})}
    }
  }
}
