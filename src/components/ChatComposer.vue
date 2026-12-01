<template>
    <footer class="composer">
        <div v-if="reply" class="composer__reply">
            <span>{{ reply }}</span>
            <t-button variant="text" shape="square" size="small" :aria-label="$t('composer.cancelReply')" @click="emit('cancelReply')">
                <template #icon><AppIcon name="close" size="18px" /></template>
            </t-button>
        </div>
        <InlineFeedback :message="feedback?.message" :theme="feedback?.theme" />
        <t-button v-if="retryAudio" size="small" variant="text" :disabled="sending || !canSend" @click="submitAudio(retryAudio.input, retryAudio.submit)">{{ $t('composer.retryVoice') }}</t-button>
        <div class="composer__bar">
            <t-button variant="text" shape="square" :disabled="!canSend" :aria-label="voice ? $t('composer.toKeyboard') : $t('composer.toVoice')" @click="switchMode">
                <template #icon><AppIcon :name="voice ? 'keyboard' : 'microphone-1'" size="24px" /></template>
            </t-button>
            <div ref="editor" class="composer__editor">
                <t-textarea v-if="!voice" v-model="text" name="message" :disabled="!decision.canEditDraft" :placeholder="$t('composer.message')" bordered :autosize="{ minRows: 1, maxRows: 5 }" @focus="panel = undefined" @keydown="keydown" @compositionstart="composing = true" @compositionend="composing = false" />
                <t-button v-else type="button" variant="outline" class="composer__voice" :disabled="!canSend" :aria-busy="voicePending || sending" :class="{ 'composer__voice--holding': holding }" @pointerdown.prevent="startVoice($event)" @pointermove="moveVoice" @pointerup="finishVoice()" @pointercancel="interruptPointer" @lostpointercapture="holding && interruptPointer()" @keydown.space.prevent="!$event.repeat && startVoice()" @keyup.space.prevent="finishVoice()" @keydown.enter.prevent="!$event.repeat && startVoice()" @keyup.enter.prevent="finishVoice()" @keydown.esc="finishVoice(true)">
                    {{ holding ? (cancelled ? $t('composer.releaseCancel') : $t('composer.releaseSend')) : $t('composer.holdToTalk') }}
                </t-button>
            </div>
            <t-button variant="text" shape="square" :aria-label="$t('composer.emoji')" :disabled="!decision.canEditDraft" :aria-expanded="panel === 'emoji'" @click="choosePanel('emoji')">
                <template #icon><AppIcon name="happy" size="24px" /></template>
            </t-button>
            <t-button variant="text" shape="square" :aria-label="$t('composer.more')" :disabled="!canSend" :aria-expanded="panel === 'more'" @click="choosePanel('more')">
                <template #icon><AppIcon name="add-circle" size="24px" /></template>
            </t-button>
        </div>
        <div v-if="panel" class="composer__panel">
            <VirtualList v-if="panel === 'emoji'" :rows="emojiRows" :label="$t('composer.emojiList')" :estimate="64" fixed>
                <template #default="{ row }">
                    <div class="composer__emoji-row">
                        <t-button v-for="(choice, index) in row.choices" :key="index" class="emoji-button" variant="text" @click="appendEmoji(choice)">{{ choice }}</t-button>
                    </div>
                </template>
            </VirtualList>
            <VirtualList v-else :rows="actionRows" :label="$t('composer.actionList')" :estimate="90" :padding-start="12" :padding-end="12" fixed>
                <template #default="{ row }">
                    <div class="composer__action-row">
                        <t-button v-for="action in row.buttons" :key="action.id" variant="text" :disabled="!canSend || !allows(actionKind(action.id))" @click="selectAction(action.id)">
                            <span class="composer__action"
                                ><span class="composer__action-icon"><AppIcon :name="action.icon" size="24px" /></span>{{ action.label }}</span
                            >
                        </t-button>
                    </div>
                </template>
            </VirtualList>
        </div>
        <ComposerExtras ref="extras" :draft="draft" :allows="allows" :can-send="canSend" :send="(input, send) => submitMessage(input, false, send)" :capture-send="captureSend" :sticker="sticker" />
        <FeedbackDialog :visible="Boolean(permissionError)" :title="$t('device.unavailable')" :message="permissionError" @close="permissionError = ''" />
    </footer>
</template>

<script setup lang="ts">
import { t } from '@/i18n'
import type { IconName } from '@/icons'
import AppIcon from './AppIcon.vue'
import { computed, nextTick, onBeforeUnmount, shallowRef, useTemplateRef, watch, watchPostEffect } from 'vue'
import { mediaError, useDeviceMedia } from '@/composables/use-device-media'
import type { MessageInput, RtcIntent, StickerSnapshot } from '@/matrix/service'
import type { ComposerDraft, SubmitDraft } from '@/composables/composer-draft'
import type { RoomComposerDecision } from '@/matrix/composer'
import ComposerExtras, { type ComposerExtra } from './ComposerExtras.vue'
import InlineFeedback from './InlineFeedback.vue'
import FeedbackDialog from './FeedbackDialog.vue'
import VirtualList from './VirtualList.vue'

const props = defineProps<{
    reply?: string
    sticker?: StickerSnapshot
    decision: RoomComposerDecision
    draft: ComposerDraft
    allows: (kind: MessageInput['kind'] | RtcIntent) => boolean
    captureSend: () => SubmitDraft
}>()
const emit = defineEmits<{ call: [intent: RtcIntent]; cancelReply: [] }>()
const draft = props.draft
const text = computed({ get: () => draft.text, set: (value) => draft.setText(value) })
const canSend = computed(() => props.decision.canSendMessage)
let mounted = true
const voice = shallowRef(false)
const holding = shallowRef(false)
const cancelled = shallowRef(false)
const composing = shallowRef(false)
const panel = shallowRef<'emoji' | 'more'>()
const feedback = shallowRef<{ message: string; theme: 'error' | 'info' }>()
const permissionError = shallowRef('')
const sending = computed(() => draft.sending)
const voicePending = shallowRef(false)
const retryAudio = computed(() => draft.audio)
const extras = useTemplateRef('extras')
const microphone = useDeviceMedia()
let recorder: MediaRecorder | undefined
let voiceGeneration = 0
const editor = useTemplateRef<HTMLDivElement>('editor')
const emoji = ['😀', '😂', '😊', '🥹', '😍', '🤔', '😄', '🙂', '🙌', '👍', '👋', '👏', '🎉', '❤️', '💚', '🌿', '☕', '✨', '🌙', '📷', '👀', '😎', '🥳', '🤍', '🍰', '🥰', '😴', '💬', '🎈', '🚲', '💡', '🙏', '🫶', '😅', '🤝', '🌈', '😆', '🍵', '🎵', '🐈', '💪', '🙋', '☀️', '⭐', '🌻', '💐', '🥳', '😌']
const emojiColumns = 7
const emojiRows = Array.from({ length: Math.ceil(emoji.length / emojiColumns) }, (_, index) => ({
    id: `emoji-${index}`,
    choices: emoji.slice(index * emojiColumns, (index + 1) * emojiColumns),
}))
const actions: { id: ComposerExtra | RtcIntent; label: string; icon: IconName }[] = [
    {
        id: 'camera',
        get label() {
            return t('composer.camera')
        },
        icon: 'camera',
    },
    {
        id: 'photo',
        get label() {
            return t('composer.photo')
        },
        icon: 'image',
    },
    {
        id: 'sticker',
        get label() {
            return t('composer.sticker')
        },
        icon: 'happy',
    },
    {
        id: 'location',
        get label() {
            return t('composer.location')
        },
        icon: 'location',
    },
    {
        id: 'm.audio',
        get label() {
            return t('composer.audioCall')
        },
        icon: 'call',
    },
    {
        id: 'm.video',
        get label() {
            return t('composer.videoCall')
        },
        icon: 'video-camera',
    },
    {
        id: 'file',
        get label() {
            return t('composer.file')
        },
        icon: 'file',
    },
    {
        id: 'poll',
        get label() {
            return t('composer.poll')
        },
        icon: 'chart-bar',
    },
]
const actionRows = [
    { id: 'actions-first', buttons: actions.slice(0, 4) },
    { id: 'actions-next', buttons: actions.slice(4) },
]

function field() {
    return editor.value?.querySelector('textarea')
}

watchPostEffect(() => {
    if (!voice.value) field()?.setAttribute('enterkeyhint', canSend.value ? 'send' : 'enter')
})

defineExpose({
    focus: () => {
        finishVoice(true)
        voice.value = false
        panel.value = undefined
        void nextTick(() => field()?.focus())
    },
})

function choosePanel(next: 'emoji' | 'more') {
    finishVoice(true)
    voice.value = false
    feedback.value = undefined
    if (panel.value === next) {
        panel.value = undefined
        void nextTick(() => field()?.focus())
    } else {
        panel.value = next
        field()?.blur()
    }
}

function switchMode() {
    if (!canSend.value) return
    finishVoice(true)
    voice.value = !voice.value
    composing.value = false
    panel.value = undefined
    feedback.value = undefined
    if (voice.value) field()?.blur()
    else void nextTick(() => field()?.focus())
}

function appendEmoji(value: string) {
    if (!props.decision.canEditDraft) return
    const control = field()
    const start = control?.selectionStart ?? text.value.length
    const end = control?.selectionEnd ?? start
    text.value = text.value.slice(0, start) + value + text.value.slice(end)
    void nextTick(() => field()?.setSelectionRange(start + value.length, start + value.length))
}

async function submitMessage(input: MessageInput, announceError = true, send = props.captureSend()) {
    if (!mounted || !canSend.value || !props.allows(input.kind)) return { ok: false as const, error: t('errors.permission') }
    if (sending.value) return { ok: false as const, error: t('composer.sending') }
    draft.setSending(true)
    feedback.value = undefined
    try {
        const result = await send(input)
        if (!result.ok && announceError) feedback.value = { message: result.error, theme: 'error' }
        return result
    } finally {
        draft.setSending(false)
    }
}

async function keydown(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229 || composing.value) return
    if (!canSend.value) return
    event.preventDefault()
    const body = draft.text
    const revision = draft.revision
    if (!body.trim()) return
    if ((await submitMessage({ kind: 'text', body })).ok) draft.clearText(revision)
}

function actionKind(action: ComposerExtra | RtcIntent): MessageInput['kind'] | RtcIntent {
    return action === 'camera' || action === 'photo' ? 'image' : action
}

function selectAction(id: ComposerExtra | RtcIntent) {
    if (!canSend.value || !props.allows(actionKind(id))) return
    panel.value = undefined
    if (id === 'm.audio' || id === 'm.video') emit('call', id)
    else extras.value?.open(id)
}

async function submitAudio(input: NonNullable<typeof retryAudio.value>['input'], send: SubmitDraft) {
    const retry = { input, submit: send }
    draft.setAudio(retry)
    if ((await submitMessage(input, true, send)).ok && retryAudio.value === retry) draft.setAudio(undefined)
}

async function startVoice(event?: PointerEvent) {
    if (!canSend.value || !props.allows('audio') || holding.value || voicePending.value || recorder || sending.value) return
    const send = props.captureSend()
    if (event && (!event.isPrimary || event.button !== 0)) return
    cancelled.value = false
    holding.value = true
    voicePending.value = true
    feedback.value = undefined
    const current = ++voiceGeneration
    if (event) (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
    try {
        if (typeof MediaRecorder === 'undefined') throw new Error(t('composer.audioUnsupported'))
        const stream = await microphone.acquire({ audio: true })
        if (!stream || current !== voiceGeneration) return
        if (!holding.value) {
            microphone.release()
            feedback.value = { message: t('composer.holdAgain'), theme: 'info' }
            return
        }
        const recording = new MediaRecorder(stream)
        recorder = recording
        const chunks: Blob[] = []
        const started = performance.now()
        recording.ondataavailable = ({ data }) => {
            if (data.size) chunks.push(data)
        }
        recording.onstop = () => {
            if (current !== voiceGeneration) return
            if (recorder === recording) recorder = undefined
            microphone.release()
            const type = recording.mimeType || chunks[0]?.type || 'audio/webm'
            const extension = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm'
            const file = new File(chunks, `${t('timeline.voice')}-${Date.now()}.${extension}`, { type })
            if (file.size) void submitAudio({ kind: 'audio', file, duration: Math.round(performance.now() - started) }, send)
            else feedback.value = { message: t('composer.audioEmpty'), theme: 'error' }
        }
        recording.onerror = () => {
            if (current !== voiceGeneration) return
            finishVoice(true)
            feedback.value = { message: t('composer.recordingFailed'), theme: 'error' }
        }
        recording.start(250)
    } catch (error) {
        if (current !== voiceGeneration) return
        holding.value = false
        microphone.release()
        recorder = undefined
        permissionError.value = mediaError(error, t('device.microphone'))
    } finally {
        if (current === voiceGeneration) voicePending.value = false
    }
}

function moveVoice(event: PointerEvent) {
    if (!holding.value) return
    const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect()
    cancelled.value = event.clientY < bounds.top - 16 || event.clientY > bounds.bottom + 16 || event.clientX < bounds.left - 16 || event.clientX > bounds.right + 16
}

function interruptPointer() {
    if (voicePending.value) {
        // The browser permission prompt can interrupt the press before resolving.
        holding.value = false
        return
    }
    finishVoice(true)
}

function finishVoice(cancel = false) {
    if (cancel || cancelled.value) {
        const wasRecording = holding.value || voicePending.value || Boolean(recorder)
        voiceGeneration++
        holding.value = false
        voicePending.value = false
        const recording = recorder
        recorder = undefined
        if (recording?.state === 'recording') recording.stop()
        microphone.release()
        if (wasRecording) feedback.value = { message: t('composer.voiceCancelled'), theme: 'info' }
        return
    }
    if (!holding.value) return
    holding.value = false
    if (recorder?.state === 'recording') recorder.stop()
}

watch(
    canSend,
    (allowed) => {
        if (allowed) return
        finishVoice(true)
        voice.value = false
        if (panel.value === 'more') panel.value = undefined
    },
    { flush: 'sync' },
)

onBeforeUnmount(() => {
    mounted = false
    finishVoice(true)
})
</script>

<style scoped>
.composer {
    flex: none;
    border-top: 1px solid var(--line);
    padding-bottom: var(--safe-bottom);
    background: var(--surface);
}
.composer__reply {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 4px 10px;
    background: var(--accent-soft);
    color: var(--ink);
    font-size: 13px;
}
.composer__reply span {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}
.composer__bar {
    display: flex;
    align-items: flex-end;
    padding: 8px;
}
.composer__bar :deep(.t-button--shape-square) {
    flex: none;
    width: 40px;
    min-width: 40px;
    height: 40px;
}
.composer__editor {
    flex: 1;
    min-width: 0;
    margin: 0 4px;
}
.composer__editor :deep(.t-textarea) {
    padding: 8px;
    min-height: 40px;
    border-radius: var(--td-radius-small);
}
.composer__editor :deep(textarea) {
    min-width: 0;
    font-size: 16px;
}
.composer__voice {
    width: 100%;
    height: 40px;
    font-weight: 600;
    touch-action: none;
    user-select: none;
}
.composer__voice--holding {
    background: var(--td-bg-color-secondarycontainer);
}
.composer__panel {
    display: flex;
    height: min(245px, 42vh);
    height: min(245px, 42dvh);
    border-top: 1px solid var(--line);
}
.composer__emoji-row,
.composer__action-row {
    height: 100%;
    display: grid;
    place-items: center;
    grid-template-columns: repeat(7, minmax(0, 1fr));
}
.emoji-button {
    width: 100%;
    height: 100%;
    padding: 0;
    font-size: clamp(22px, 7vw, 30px);
    touch-action: pan-y;
}
.composer__action-row {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    padding-inline: 12px;
}
.composer__action-row :deep(.t-button) {
    width: 100%;
    height: 100%;
    padding: 0;
}
.composer__action {
    display: grid;
    gap: 5px;
    place-items: center;
    font-size: 12px;
    color: var(--muted);
}
.composer__action-icon {
    display: grid;
    place-items: center;
    width: 60px;
    height: 60px;
    border-radius: 16px;
    background: var(--td-bg-color-secondarycontainer);
    color: var(--ink);
}
</style>
