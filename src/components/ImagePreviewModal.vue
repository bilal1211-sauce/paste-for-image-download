<script lang="ts" setup>
import {
  IMAGE_FORMATS,
  type ImageFormat,
  convertImageBlob,
  formatFileSize,
  getBaseFilename,
  sanitizeFilename,
} from '~/scripts/image'
import { downloadBlob } from '~/scripts/paste'

const props = defineProps<{
  imageBlob: Blob
  initialName?: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const { t } = useI18n()

const filename = ref(getBaseFilename(props.initialName))
const selectedFormat = ref<ImageFormat>('png')
const previewUrl = ref('')
const dimensions = ref<{ width: number; height: number } | null>(null)
const isConverting = ref(false)
const errorMessage = ref('')
const filenameInputRef = ref<HTMLInputElement | null>(null)

const selectedFormatOption = computed(() =>
  IMAGE_FORMATS.find(item => item.id === selectedFormat.value) || IMAGE_FORMATS[0],
)

const fileSizeLabel = computed(() => formatFileSize(props.imageBlob.size))

function revokePreviewUrl() {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = ''
  }
}

watch(
  () => props.imageBlob,
  (blob) => {
    revokePreviewUrl()
    dimensions.value = null
    errorMessage.value = ''
    filename.value = getBaseFilename(props.initialName)
    previewUrl.value = URL.createObjectURL(blob)
  },
  { immediate: true },
)

onMounted(async() => {
  await nextTick()
  filenameInputRef.value?.focus()
  filenameInputRef.value?.select()
})

onBeforeUnmount(() => {
  revokePreviewUrl()
})

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    event.preventDefault()
    handleCancel()
  }
})

function onImageLoad(event: Event) {
  const img = event.target as HTMLImageElement | null
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    dimensions.value = {
      width: img.naturalWidth,
      height: img.naturalHeight,
    }
  }
}

function handleCancel() {
  revokePreviewUrl()
  emit('close')
}

async function handleDownload() {
  if (isConverting.value || !previewUrl.value)
    return

  isConverting.value = true
  errorMessage.value = ''

  try {
    const cleanName = sanitizeFilename(filename.value)
    const option = selectedFormatOption.value
    const convertedBlob = await convertImageBlob(previewUrl.value, selectedFormat.value)

    downloadBlob(convertedBlob, `${cleanName}.${option.extension}`)
    revokePreviewUrl()
    emit('close')
  }
  catch (err) {
    errorMessage.value = err instanceof Error ? err.message : t('preview.error')
  }
  finally {
    isConverting.value = false
  }
}
</script>

<template>
  <div
    aria-modal="true"
    class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm"
    role="dialog"
    @click.self="handleCancel"
  >
    <div
      class="w-full max-w-md max-h-[calc(100vh-1.5rem)] flex flex-col rounded-xl bg-white dark:bg-[#1b1b1b] text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 shadow-2xl overflow-hidden"
    >
      <!-- Header -->
      <div class="shrink-0 flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-800">
        <div class="flex items-center gap-2 min-w-0">
          <div class="i-carbon-image text-xl text-fuchsia-600 shrink-0" />
          <h3 class="text-base font-semibold truncate">
            {{ t('preview.title') }}
          </h3>
        </div>

        <button
          :aria-label="t('preview.cancel')"
          :title="t('preview.cancel')"
          class="icon-btn p-1 rounded-md"
          type="button"
          @click="handleCancel"
        >
          <div class="i-carbon-close text-xl" />
        </button>
      </div>

      <!-- Body -->
      <div class="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5">
        <!-- Image Preview -->
        <div
          class="relative flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-[#121212] p-2.5 min-h-32 max-h-52 overflow-hidden"
        >
          <img
            v-if="previewUrl"
            :alt="t('preview.image_alt')"
            :src="previewUrl"
            class="max-h-44 w-auto max-w-full object-contain rounded shadow-sm"
            @load="onImageLoad"
          >
        </div>

        <!-- Metadata -->
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
          <span v-if="dimensions" class="inline-flex items-center gap-1.5 font-mono">
            <div class="i-carbon-fit-to-screen text-sm" />
            {{ dimensions.width }} × {{ dimensions.height }} px
          </span>
          <span class="inline-flex items-center gap-1.5 font-mono ml-auto">
            <div class="i-carbon-document text-sm" />
            {{ fileSizeLabel }}
          </span>
        </div>

        <!-- Filename Input -->
        <div class="space-y-1.5">
          <label class="block text-sm font-medium" for="export-filename">
            {{ t('preview.filename') }}
          </label>
          <div
            class="flex items-center rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#121212] focus-within:(border-fuchsia-600 ring-1 ring-fuchsia-600)"
          >
            <input
              id="export-filename"
              ref="filenameInputRef"
              v-model="filename"
              :placeholder="t('preview.filename_placeholder')"
              autocomplete="off"
              class="w-full bg-transparent px-3 py-2 text-sm outline-none"
              type="text"
              @keydown.enter.prevent="handleDownload"
            >
            <span
              class="px-3 py-2 text-xs font-mono text-gray-500 dark:text-gray-400 border-l border-gray-200 dark:border-gray-800 select-none"
            >
              .{{ selectedFormatOption.extension }}
            </span>
          </div>
        </div>

        <!-- Format Selector -->
        <div class="space-y-1.5">
          <span class="block text-sm font-medium">
            {{ t('preview.format') }}
          </span>
          <div
            :aria-label="t('preview.format')"
            class="grid grid-cols-3 gap-2"
            role="group"
          >
            <button
              v-for="option in IMAGE_FORMATS"
              :key="option.id"
              :aria-pressed="selectedFormat === option.id"
              :class="selectedFormat === option.id
                ? 'bg-fuchsia-600 text-white border-fuchsia-600'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700'"
              class="px-3 py-2 text-sm font-medium rounded-lg border transition cursor-pointer"
              type="button"
              @click="selectedFormat = option.id"
            >
              {{ option.label }}
            </button>
          </div>
        </div>

        <!-- Error Message -->
        <p v-if="errorMessage" class="text-xs text-rose-500">
          {{ errorMessage }}
        </p>
      </div>

      <!-- Footer Actions -->
      <div
        class="shrink-0 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 px-4 py-3 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#161616]"
      >
        <button
          class="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
          type="button"
          @click="handleCancel"
        >
          {{ t('preview.cancel') }}
        </button>

        <button
          :disabled="isConverting"
          class="btn py-2 px-5 text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2"
          type="button"
          @click="handleDownload"
        >
          <div class="i-carbon-download text-base" />
          <span>{{ isConverting ? t('preview.converting') : t('preview.download') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
