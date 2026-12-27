<script lang="ts" setup>
import { type CapturedImage, handlePasteEvent, readClipboardImage } from '~/scripts/paste'

const { t } = useI18n()

const capturedImage = ref<CapturedImage | null>(null)

function onImageCaptured(image: CapturedImage) {
  capturedImage.value = image
}

function onClickPaste(event: Event) {
  event.preventDefault()
  event.stopPropagation()
  readClipboardImage(onImageCaptured)
}

function onWindowPaste(event: ClipboardEvent) {
  handlePasteEvent(event, onImageCaptured)
}

function clearCapturedImage() {
  capturedImage.value = null
}

onMounted(() => {
  document.body.addEventListener('paste', onWindowPaste)
})

onBeforeUnmount(() => {
  document.body.removeEventListener('paste', onWindowPaste)
})
</script>

<template>
  <div class="p-6">
    <!-- Download box -->
    <button
      class="w-full h-100vh max-h-70vh border-3 border-gray-400 border-dashed rounded-lg outline-none p-5 flex flex-col justify-center items-center
      hover:(border-gray-600 dark:border-gray-200)
      focus-visible:(border-gray-600 dark:border-gray-200)"
      type="button"
      @click="onClickPaste"
    >
      <div class="flex-auto grid items-center">
        <div class="flex flex-col items-center gap-4">
          <h1 class="text-center text-4xl uppercase font-semibold">
            {{ t('index.title') }}
          </h1>

          <div class="block i-carbon-document-download text-5xl" />
        </div>
      </div>

      <h2 class="text-center text-sm italic font-semibold">
        {{ t('index.subtitle') }}
      </h2>
    </button>
  </div>

  <div class="px-6">
    <p class="text-center">
      Use the <code class="text-transparent bg-clip-text bg-gradient-to-br from-rose-400 to-fuchsia-600">CTRL+V</code>
      key combination to paste an image from your clipboard.
    </p>
  </div>

  <ImagePreviewModal
    v-if="capturedImage"
    :image-blob="capturedImage.blob"
    :initial-name="capturedImage.fileName"
    @close="clearCapturedImage"
  />
</template>
