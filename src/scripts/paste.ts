export interface CapturedImage {
  blob: Blob
  fileName?: string
}

export type ImageCapturedHandler = (image: CapturedImage) => void

export async function readClipboardImage(onCapture: ImageCapturedHandler): Promise<void> {
  if (!navigator?.clipboard?.read)
    return

  const clipboardItems = await navigator.clipboard.read()

  if (!clipboardItems)
    return

  await parseClipboardItems(clipboardItems, onCapture)
}

async function parseClipboardItems(
  clipboardItems: ClipboardItem[],
  onCapture: ImageCapturedHandler,
) {
  for (const clipboardItem of clipboardItems) {
    for (const itemType of clipboardItem.types) {
      const itemGenericType = itemType.split('/')[0]

      if (itemGenericType !== 'image')
        continue

      const parsedItem = await clipboardItem.getType(itemType)
      onCapture({ blob: parsedItem })
      return
    }
  }
}

export function handlePasteEvent(
  event: ClipboardEvent,
  onCapture: ImageCapturedHandler,
) {
  const target = event.target as HTMLElement | null
  const isEditableTarget = Boolean(
    target?.closest('input, textarea, [contenteditable="true"]'),
  )

  const clipboardData = event.clipboardData
  if (!clipboardData)
    return

  const captured = extractImageFromDataTransfer(clipboardData.items)
  if (!captured) {
    // Allow normal text pasting inside inputs (e.g. renaming the file)
    if (!isEditableTarget) {
      event.preventDefault()
      event.stopPropagation()
    }
    return
  }

  event.preventDefault()
  event.stopPropagation()
  onCapture(captured)
}

function extractImageFromDataTransfer(
  clipboardItems: DataTransferItemList,
): CapturedImage | null {
  for (let i = 0; i < clipboardItems.length; i++) {
    const item = clipboardItems[i]
    const itemGenericType = item.type.split('/')[0]

    if (itemGenericType !== 'image')
      continue

    const parsedItem = item.getAsFile()
    if (parsedItem) {
      return {
        blob: parsedItem,
        fileName: parsedItem.name,
      }
    }
  }

  return null
}

export function downloadBlob(blob: Blob, fileName = 'pasted-image.png') {
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = fileName

  document.body.appendChild(link)
  link.click()
  link.remove()

  // Defer revocation slightly so the browser can start the download reliably
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
