<template>
    <input ref="photoInput" :disabled="!canSend || !allows('image')" type="file" accept="image/*" hidden @change="pickPhoto" />
    <input ref="fileInput" :disabled="!canSend || !allows('file')" type="file" hidden @change="pickFile" />
    <t-dialog :visible="Boolean(dialog)" :title="title" :confirm-btn="confirmLabel" :cancel-btn="$t('common.cancel')" @confirm="confirm" @close="close">
        <template #content>
            <InlineFeedback :message="error" />
            <template v-if="dialog === 'camera' || dialog === 'photo'">
                <img v-if="imagePreview" class="extra-preview" :src="imagePreview" :alt="$t('composer.photoPreview')" />
                <video v-else-if="camera.stream.value" ref="previewVideo" :aria-label="$t('composer.cameraView')" class="extra-preview" playsinline muted autoplay />
                <t-loading v-else-if="cameraPending" loading :text="$t('composer.openingCamera')" role="status" />
                <t-button v-if="dialog === 'camera' && photo" size="small" variant="outline" :disabled="!canSend" @click="openCamera">{{ $t('composer.retake') }}</t-button>
            </template>
            <template v-else-if="dialog === 'file'">
                <p>{{ file?.name }}</p>
            </template>
            <template v-else-if="dialog === 'sticker'">
                <img v-if="stickerPreview" class="extra-sticker" :src="stickerPreview" :alt="$t('composer.stickerPreview')" />
            </template>
            <template v-else-if="dialog === 'location'">
                <div class="extra-fields">
                    <t-button size="small" variant="outline" :loading="locating" @click="locate">{{ $t('composer.useLocation') }}</t-button>
                    <label>{{ $t('composer.latitude') }} <input v-model="latitude" inputmode="decimal" /></label>
                    <label>{{ $t('composer.longitude') }} <input v-model="longitude" inputmode="decimal" /></label>
                    <label>{{ $t('common.name') }} <input v-model="locationLabel" /></label>
                </div>
            </template>
            <template v-else-if="dialog === 'poll'">
                <div class="extra-fields">
                    <label>{{ $t('composer.pollQuestion') }} <input v-model="question" /></label>
                    <div v-for="(_answer, index) in answers" :key="index" class="poll-option">
                        <label>{{ $t('settings.option', { count: index + 1 }) }} <input v-model="answers[index]" /></label>
                        <t-button v-if="answers.length > 2" size="small" variant="text" :aria-label="$t('composer.removeOption', { count: index + 1 })" @click="answers.splice(index, 1)">{{ $t('composer.remove') }}</t-button>
                    </div>
                    <t-button v-if="answers.length < 20" size="small" variant="outline" @click="answers.push('')">{{ $t('composer.addOption') }}</t-button>
                </div>
            </template>
        </template>
    </t-dialog>
    <FeedbackDialog :visible="Boolean(deviceError)" :title="$t('device.unavailable')" :message="deviceError" @close="deviceError = ''" />
</template>

<script setup lang="ts">
import { t } from '@/i18n'
import { computed, onBeforeUnmount, ref, shallowRef, useTemplateRef, watch, watchPostEffect } from 'vue'
import { mediaError, useDeviceMedia } from '@/composables/use-device-media'
import type { MessageInput, StickerSnapshot } from '@/matrix/service'
import type { ComposerDraft, SubmitDraft } from '@/composables/composer-draft'
import type { MatrixActionResult } from '@/stores/matrix'
import InlineFeedback from './InlineFeedback.vue'
import FeedbackDialog from './FeedbackDialog.vue'

export type ComposerExtra = 'camera' | 'photo' | 'file' | 'sticker' | 'location' | 'poll'

const props = defineProps<{
    draft: ComposerDraft
    send: (input: MessageInput, send: SubmitDraft) => Promise<MatrixActionResult>
    captureSend: () => SubmitDraft
    canSend: boolean
    allows: (kind: MessageInput['kind']) => boolean
    sticker?: StickerSnapshot
}>()
const photoInput = useTemplateRef<HTMLInputElement>('photoInput')
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const previewVideo = useTemplateRef<HTMLVideoElement>('previewVideo')
const dialog = shallowRef<ComposerExtra>()
const photo = shallowRef<{ file: File; width?: number; height?: number }>()
const file = shallowRef<File>()
const imagePreview = shallowRef('')
const error = shallowRef('')
const deviceError = shallowRef('')
const cameraPending = shallowRef(false)
const sending = shallowRef(false)
const locating = shallowRef(false)
const latitude = shallowRef('')
const longitude = shallowRef('')
const locationLabel = shallowRef('')
const question = shallowRef('')
const answers = ref(['', ''])
const camera = useDeviceMedia()
let generation = 0
let submit: SubmitDraft | undefined

const titles: Record<ComposerExtra, string> = {
    get camera() {
        return t('composer.camera')
    },
    get photo() {
        return t('composer.photo')
    },
    get file() {
        return t('composer.sendFile')
    },
    get sticker() {
        return t('composer.sendSticker')
    },
    get location() {
        return t('composer.sendLocation')
    },
    get poll() {
        return t('composer.startPoll')
    },
}
const title = computed(() => (dialog.value ? titles[dialog.value] : ''))
const stickerPreview = computed(() => props.sticker?.preview)
const inputKind = (kind: ComposerExtra) => (kind === 'camera' || kind === 'photo' ? 'image' : kind)
const confirmLabel = computed(() => {
    const kind = dialog.value
    if (!kind) return null
    const content = kind === 'camera' && !photo.value ? t('composer.takePhoto') : t('common.send')
    return { content, disabled: !props.canSend || !props.allows(inputKind(kind)) || sending.value || cameraPending.value || (kind === 'photo' && !photo.value) }
})

const saved = props.draft.attachment
if (saved) {
    submit = saved.submit
    dialog.value = saved.dialog
    if (saved.input.kind === 'image') {
        photo.value = saved.input
        imagePreview.value = URL.createObjectURL(saved.input.file)
    } else file.value = saved.input.file
}

watchPostEffect(() => {
    if (previewVideo.value && camera.stream.value) previewVideo.value.srcObject = camera.stream.value
})

function clearPhoto() {
    if (imagePreview.value) URL.revokeObjectURL(imagePreview.value)
    imagePreview.value = ''
    photo.value = undefined
}

function reset() {
    generation++
    dialog.value = undefined
    locating.value = false
    cameraPending.value = false
    camera.release()
    clearPhoto()
    file.value = undefined
}

function close() {
    props.draft.setAttachment(undefined)
    submit = undefined
    reset()
}

onBeforeUnmount(reset)

watch(
    () => props.canSend,
    (allowed) => {
        if (allowed || (!cameraPending.value && !camera.stream.value)) return
        generation++
        cameraPending.value = false
        camera.release()
    },
    { flush: 'sync' },
)

async function openCamera() {
    if (!props.canSend || !props.allows('image')) return
    props.draft.setAttachment(undefined)
    clearPhoto()
    const current = ++generation
    cameraPending.value = true
    try {
        await camera.acquire({ video: { facingMode: { ideal: 'environment' } } })
    } catch (error) {
        if (current !== generation) return
        close()
        deviceError.value = mediaError(error, t('device.camera'))
    } finally {
        if (current === generation) cameraPending.value = false
    }
}

function open(kind: ComposerExtra) {
    if (sending.value || !props.canSend || !props.allows(inputKind(kind))) return
    close()
    submit = props.captureSend()
    error.value = ''
    if (kind === 'photo') {
        photoInput.value?.click()
        return
    }
    if (kind === 'file') {
        fileInput.value?.click()
        return
    }
    dialog.value = kind
    if (kind === 'camera') void openCamera()
    if (kind === 'location') {
        latitude.value = ''
        longitude.value = ''
        locationLabel.value = ''
    }
    if (kind === 'poll') {
        question.value = ''
        answers.value = ['', '']
    }
}

function selectedFile(event: Event) {
    const input = event.target as HTMLInputElement
    const selection = input.files?.[0]
    input.value = ''
    return selection
}

async function pickPhoto(event: Event) {
    const file = selectedFile(event)
    const captured = submit
    if (!file || !captured || !props.canSend || !props.allows('image')) return
    dialog.value = 'photo'
    const current = ++generation
    imagePreview.value = URL.createObjectURL(file)
    const image = new Image()
    image.src = imagePreview.value
    try {
        await image.decode()
        if (current === generation) {
            photo.value = { file, width: image.naturalWidth, height: image.naturalHeight }
            props.draft.setAttachment({ input: { kind: 'image', ...photo.value }, dialog: 'photo', submit: captured })
        }
    } catch {
        if (current === generation) error.value = t('composer.readPhotoFailed')
    }
}

function pickFile(event: Event) {
    const selection = selectedFile(event)
    const captured = submit
    if (!selection || !captured || !props.canSend || !props.allows('file')) return
    dialog.value = 'file'
    file.value = selection
    props.draft.setAttachment({ input: { kind: 'file', file: selection }, dialog: 'file', submit: captured })
}

function takePhoto() {
    const captured = submit
    if (!captured) return
    const video = previewVideo.value
    if (!video?.videoWidth || !video.videoHeight) {
        error.value = t('composer.cameraNotReady')
        return
    }
    const current = generation
    const canvas = document.createElement('canvas')
    const { videoWidth, videoHeight } = video
    canvas.width = videoWidth
    canvas.height = videoHeight
    const context = canvas.getContext('2d')
    if (!context) {
        error.value = t('composer.captureFailed')
        return
    }
    context.drawImage(video, 0, 0)
    cameraPending.value = true
    canvas.toBlob(
        (blob) => {
            if (current !== generation) return
            cameraPending.value = false
            if (!blob) {
                error.value = t('composer.savePhotoFailed')
                return
            }
            photo.value = { file: new File([blob], `${t('composer.photo')}-${Date.now()}.jpg`, { type: blob.type }), width: videoWidth, height: videoHeight }
            props.draft.setAttachment({ input: { kind: 'image', ...photo.value }, dialog: 'camera', submit: captured })
            imagePreview.value = URL.createObjectURL(blob)
            camera.release()
        },
        'image/jpeg',
        0.9,
    )
}

function locate() {
    if (!navigator.geolocation) {
        error.value = t('composer.locationUnsupported')
        return
    }
    const current = generation
    locating.value = true
    navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
            if (current !== generation) return
            locating.value = false
            latitude.value = String(coords.latitude)
            longitude.value = String(coords.longitude)
        },
        (failure) => {
            if (current !== generation) return
            locating.value = false
            if (failure.code === failure.PERMISSION_DENIED) deviceError.value = t('composer.locationDenied')
            else error.value = t('composer.locationFailed')
        },
        { timeout: 10000 },
    )
}

async function confirm() {
    const kind = dialog.value
    const send = submit
    if (!kind || !send || !props.canSend || !props.allows(inputKind(kind)) || sending.value || cameraPending.value) return
    error.value = ''
    if (dialog.value === 'camera' && !photo.value) {
        takePhoto()
        return
    }
    let input: MessageInput | undefined
    if ((dialog.value === 'camera' || dialog.value === 'photo') && photo.value) input = { kind: 'image', ...photo.value }
    if (dialog.value === 'file' && file.value) input = { kind: 'file', file: file.value }
    if (dialog.value === 'sticker' && props.sticker) input = { kind: 'sticker', uri: props.sticker.uri }
    if (dialog.value === 'location') {
        if (!latitude.value.trim() || !longitude.value.trim()) {
            error.value = t('composer.coordinatesRequired')
            return
        }
        input = { kind: 'location', latitude: Number(latitude.value), longitude: Number(longitude.value), label: locationLabel.value }
    }
    if (dialog.value === 'poll') input = { kind: 'poll', question: question.value, answers: [...answers.value] }
    if (!input) return
    const current = generation
    sending.value = true
    try {
        const result = await props.send(input, send)
        if (current !== generation) return
        if (result.ok) close()
        else error.value = result.error
    } finally {
        sending.value = false
    }
}

defineExpose({ open })
</script>

<style scoped>
.extra-fields {
    display: grid;
    gap: 10px;
    max-height: min(50dvh, 420px);
    overflow-y: auto;
}
.extra-fields label {
    display: grid;
    gap: 4px;
    flex: 1;
    text-align: left;
}
.extra-fields input {
    width: 100%;
    padding: 6px 8px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--surface);
    color: var(--ink);
}
.poll-option {
    display: flex;
    align-items: end;
    gap: 6px;
}
.extra-preview {
    max-width: 100%;
    max-height: 38vh;
    border-radius: 8px;
}
.extra-sticker {
    width: 96px;
    max-width: 100%;
}
</style>
