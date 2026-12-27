import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_FILENAME,
  convertImageBlob,
  formatFileSize,
  getBaseFilename,
  sanitizeFilename,
} from '../src/scripts/image'

describe('image filename utilities', () => {
  it('sanitizes invalid filename characters', () => {
    expect(sanitizeFilename('my<file>:name/test?.png')).toBe('myfilenametest.png')
    expect(sanitizeFilename('  ..hello\\world*|"  ')).toBe('helloworld')
  })

  it('falls back to default filename when empty or invalid', () => {
    expect(sanitizeFilename('')).toBe(DEFAULT_FILENAME)
    expect(sanitizeFilename('   ...   ')).toBe(DEFAULT_FILENAME)
    expect(sanitizeFilename('<>:"/\\|?*')).toBe(DEFAULT_FILENAME)
  })

  it('strips image extensions in getBaseFilename', () => {
    expect(getBaseFilename('screenshot.png')).toBe('screenshot')
    expect(getBaseFilename('photo.JPEG')).toBe('photo')
    expect(getBaseFilename('graphic.webp')).toBe('graphic')
    expect(getBaseFilename(undefined)).toBe(DEFAULT_FILENAME)
  })

  it('formats file sizes cleanly', () => {
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(2048)).toBe('2.0 KB')
    expect(formatFileSize(1024 * 1024 * 1.5)).toBe('1.50 MB')
  })
})

describe('convertImageBlob', () => {
  const originalImage = globalThis.Image

  afterEach(() => {
    globalThis.Image = originalImage
    vi.restoreAllMocks()
  })

  function setupCanvasMock() {
    const fillRect = vi.fn()
    const drawImage = vi.fn()
    const ctx = {
      fillStyle: '',
      fillRect,
      drawImage,
    }

    const toBlob = vi.fn((cb: BlobCallback, type?: string, quality?: number) => {
      cb(new Blob([`mock-${type}-${quality ?? 'default'}`], { type: type || 'image/png' }))
    })

    const originalCreateElement = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: () => ctx,
          toBlob,
        } as unknown as HTMLCanvasElement
      }
      return originalCreateElement(tagName)
    })

    globalThis.Image = class MockImage {
      naturalWidth = 200
      naturalHeight = 100
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      private _src = ''
      get src() {
        return this._src
      }

      set src(value: string) {
        this._src = value
        setTimeout(() => this.onload?.(), 0)
      }
    } as unknown as typeof Image

    return { ctx, fillRect, drawImage, toBlob }
  }

  it('converts to PNG without filling a white background', async() => {
    const { fillRect, drawImage, toBlob } = setupCanvasMock()
    const blob = await convertImageBlob('blob:mock-url', 'png')

    expect(fillRect).not.toHaveBeenCalled()
    expect(drawImage).toHaveBeenCalledOnce()
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/png', undefined)
    expect(blob.type).toBe('image/png')
  })

  it('fills white background before drawing when converting to JPEG', async() => {
    const { ctx, fillRect, drawImage, toBlob } = setupCanvasMock()
    const blob = await convertImageBlob('blob:mock-url', 'jpeg')

    expect(ctx.fillStyle).toBe('#FFFFFF')
    expect(fillRect).toHaveBeenCalledWith(0, 0, 200, 100)
    expect(drawImage).toHaveBeenCalledOnce()
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.92)
    expect(blob.type).toBe('image/jpeg')
  })

  it('converts to WebP at 0.92 quality', async() => {
    const { fillRect, toBlob } = setupCanvasMock()
    const blob = await convertImageBlob('blob:mock-url', 'webp')

    expect(fillRect).not.toHaveBeenCalled()
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/webp', 0.92)
    expect(blob.type).toBe('image/webp')
  })
})
