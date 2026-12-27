export type ImageFormat = 'png' | 'jpeg' | 'webp'

export interface ImageFormatOption {
  id: ImageFormat
  label: string
  mimeType: string
  extension: string
  quality?: number
}

export const IMAGE_FORMATS: ImageFormatOption[] = [
  {
    id: 'png',
    label: 'PNG',
    mimeType: 'image/png',
    extension: 'png',
  },
  {
    id: 'jpeg',
    label: 'JPG',
    mimeType: 'image/jpeg',
    extension: 'jpg',
    quality: 0.92,
  },
  {
    id: 'webp',
    label: 'WebP',
    mimeType: 'image/webp',
    extension: 'webp',
    quality: 0.92,
  },
]

export const DEFAULT_FILENAME = 'pasted-image'

// eslint-disable-next-line no-control-regex
const INVALID_FILENAME_CHARS = /[<>:"/\\|?*\x00-\x1F]/g
const IMAGE_EXTENSION_REGEX = /\.(png|jpe?g|webp|gif|bmp|svg|avif)$/i

/**
 * Removes invalid filesystem characters and falls back to a default name when empty.
 */
export function sanitizeFilename(name: string, fallback = DEFAULT_FILENAME): string {
  const cleaned = name
    .replace(INVALID_FILENAME_CHARS, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '')
    .trim()

  return cleaned || fallback
}

/**
 * Extracts a sanitized base filename without its image extension.
 */
export function getBaseFilename(fileName?: string, fallback = DEFAULT_FILENAME): string {
  if (!fileName)
    return fallback

  const withoutExtension = fileName.replace(IMAGE_EXTENSION_REGEX, '')
  return sanitizeFilename(withoutExtension, fallback)
}

/**
 * Formats a byte count into a human-readable file size string.
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024)
    return `${bytes} B`
  if (bytes < 1024 * 1024)
    return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

/**
 * Loads an image from a URL and resolves with the HTMLImageElement.
 */
export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to load image for conversion.'))
    img.src = url
  })
}

/**
 * Converts an image URL to the requested format using an HTML5 canvas.
 * Fills a white background before drawing when exporting to JPEG so transparent areas do not turn black.
 */
export async function convertImageBlob(sourceUrl: string, format: ImageFormat): Promise<Blob> {
  const option = IMAGE_FORMATS.find(item => item.id === format)
  if (!option)
    throw new Error(`Unsupported image format: ${format}`)

  const img = await loadImage(sourceUrl)
  const width = img.naturalWidth || img.width
  const height = img.naturalHeight || img.height

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')
  if (!ctx)
    throw new Error('Could not acquire 2D canvas context.')

  if (format === 'jpeg') {
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, width, height)
  }

  ctx.drawImage(img, 0, 0, width, height)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Failed to convert image to ${option.label}.`))
          return
        }
        resolve(blob)
      },
      option.mimeType,
      option.quality,
    )
  })
}
