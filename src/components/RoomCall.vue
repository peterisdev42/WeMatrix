<template>
    <FeedbackDialog :visible="visible" :title="title" :message="!pending && !call?.local ? error : undefined" :confirm-button="confirmButton" :cancel-button="pending ? $t('common.cancel') : undefined" @close="close">
        <t-loading v-if="pending" loading :text="$t('call.preparing')" role="status" />
        <template v-else-if="call?.local">
            <video v-if="intent === 'm.video'" ref="preview" class="call-preview" :aria-label="$t('call.localVideo')" v-show="call.local.camera_enabled" playsinline muted autoplay />
            <InlineFeedback v-if="error" :message="error" />
            <InlineFeedback v-else theme="info" :message="call.memberships.length > 1 ? $t('call.joinedRoom') : $t('call.waiting')" />
            <ul v-if="call.memberships.length" class="call-members" :aria-label="$t('call.members')">
                <li v-for="member in call.memberships" :key="member.member.id">{{ matrix.nameFor(member.member.user_id) }}</li>
            </ul>
            <div class="call-controls">
                <t-button size="small" variant="outline" @click="toggleMedia('audio')">{{ call.local.microphone_enabled ? $t('call.muteMic') : $t('call.unmuteMic') }}</t-button>
                <t-button v-if="intent === 'm.video'" size="small" variant="outline" @click="toggleMedia('video')">{{ call.local.camera_enabled ? $t('call.disableCamera') : $t('call.enableCamera') }}</t-button>
            </div>
        </template>
    </FeedbackDialog>
</template>

<script setup lang="ts">
import { t } from '@/i18n'
import { computed, onBeforeUnmount, shallowRef, useTemplateRef, watch, watchPostEffect } from 'vue'
import { mediaError, useDeviceMedia } from '@/composables/use-device-media'
import type { RtcIntent } from '@/matrix/service'
import { useMatrixStore } from '@/stores/matrix'
import InlineFeedback from './InlineFeedback.vue'
import FeedbackDialog from './FeedbackDialog.vue'

const props = defineProps<{ roomId: string }>()
const matrix = useMatrixStore()
const call = computed(() => matrix.callFor(props.roomId))
const visible = shallowRef(false)
const pending = shallowRef(false)
const intent = shallowRef<RtcIntent>('m.audio')
const error = shallowRef('')
const preview = useTemplateRef<HTMLVideoElement>('preview')
const device = useDeviceMedia()
const title = computed(() => (intent.value === 'm.video' ? t('composer.videoCall') : t('composer.audioCall')))
const confirmButton = computed(() => (!pending.value && call.value?.local ? { content: t('call.hangUp'), theme: 'danger' as const } : undefined))
let generation = 0
let joining = false

watchPostEffect(() => {
    if (preview.value) preview.value.srcObject = device.stream.value ?? null
})

async function open(mode: RtcIntent) {
    if (visible.value || joining) return
    const current = ++generation
    const roomId = props.roomId
    intent.value = mode
    visible.value = true
    pending.value = true
    error.value = ''
    try {
        const media = await device.acquire({ audio: true, video: mode === 'm.video' })
        if (!media || current !== generation) return
        joining = true
        try {
            const result = await matrix.joinCall(roomId, mode, media)
            if (current !== generation) {
                if (result.ok) await matrix.leaveCall(roomId)
                return
            }
            if (!result.ok) {
                error.value = result.error
                device.release()
            }
        } finally {
            joining = false
        }
    } catch (cause) {
        if (current === generation) error.value = mediaError(cause, mode === 'm.video' ? t('device.cameraAndMic') : t('device.microphone'))
    } finally {
        if (current === generation) pending.value = false
    }
}

async function toggleMedia(kind: 'audio' | 'video') {
    const local = call.value?.local
    if (!local) return
    const result = await matrix.setCallMedia(props.roomId, kind, kind === 'audio' ? !local.microphone_enabled : !local.camera_enabled)
    error.value = result.ok ? '' : result.error
}

async function close() {
    const current = ++generation
    if (call.value?.local) {
        const result = await matrix.leaveCall(props.roomId)
        if (current !== generation) return
        if (!result.ok) {
            error.value = result.error
            return
        }
    }
    pending.value = false
    device.release()
    visible.value = false
}

watch(
    () => matrix.session,
    (session) => {
        if (!session) void close()
    },
    { flush: 'sync' },
)

onBeforeUnmount(() => {
    generation++
    device.release()
    if (call.value?.local) void matrix.leaveCall(props.roomId)
})

defineExpose({ open })
</script>

<style scoped>
.call-preview {
    width: 100%;
    max-height: 40vh;
    object-fit: cover;
    border-radius: 8px;
}
.call-members {
    margin: 8px 0;
    padding-inline-start: 20px;
    text-align: start;
}
.call-controls {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 12px;
}
</style>
