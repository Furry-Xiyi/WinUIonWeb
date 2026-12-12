
export interface ImageThumbnail {
  blob: Blob
  width: number
  height: number
}

/** Scales a browser-decodable image without cropping or enlarging it. */
export async function createImageThumbnail(image: Blob, maxSize: number): Promise<ImageThumbnail | undefined> {
  if (!Number.isFinite(maxSize) || maxSize < 1) throw new RangeError('Thumbnail size must be a positive number.')
  let bitmap: ImageBitmap
  try { bitmap = await createImageBitmap(image) } catch { return }
  try {
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) return
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve))
    if (blob) return { blob, width: canvas.width, height: canvas.height }
  } finally { bitmap.close() }
}

