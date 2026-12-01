<template>
    <figure v-if="(message.kind === 'image' || message.kind === 'sticker') && message.media" class="message-image" :class="{ 'message-image--sticker': message.kind === 'sticker' }">
        <button type="button" class="media-button" :aria-label="$t('timeline.preview', { name: message.body })" @click="emit('preview', message.media)">
            <t-image v-if="message.thumbnail" class="media-thumbnail" :src="message.thumbnail" :alt="message.body" lazy fit="cover" :style="{ aspectRatio: thumbnailAspect }" />
            <span v-else class="media-placeholder"><AppIcon name="image" size="24px" />{{ $t('timeline.viewImage') }}</span>
        </button>
        <figcaption v-if="message.kind === 'image'">{{ message.body }}</figcaption>
    </figure>
    <figure v-else-if="message.kind === 'video' && message.media" class="message-video">
        <video controls playsinline preload="metadata" :src="message.media" :aria-label="message.body">{{ $t('timeline.videoUnsupported') }}</video>
        <figcaption>{{ message.body }}</figcaption>
    </figure>
    <div v-else-if="message.kind === 'audio' && message.media" class="media-card">
        <strong>{{ message.body }}</strong>
        <audio controls preload="metadata" :src="message.media" :aria-label="message.body">{{ $t('timeline.audioUnsupported') }}</audio>
    </div>
    <a v-else-if="message.kind === 'file' && message.media" class="file-card" :href="message.media" :download="downloadName">
        <span class="file-icon"><AppIcon name="file" size="23px" /></span>
        <span
            ><strong>{{ message.body }}</strong
            ><small>{{ $t('timeline.downloadFile') }}</small></span
        >
        <AppIcon name="download" size="17px" />
    </a>
    <div v-else-if="message.kind === 'location'" class="location-card">
        <div class="location-card__map" aria-hidden="true"><AppIcon name="location" size="29px" /></div>
        <strong>{{ message.body }}</strong>
        <small>{{ coordinates }}</small>
    </div>
    <div v-else-if="message.kind === 'poll' && message.poll" class="poll-card">
        <strong>{{ message.body }}</strong>
        <t-tag class="poll-card__status" :theme="message.poll.closed ? 'default' : 'primary'" variant="light" size="small">{{ message.poll.closed ? $t('timeline.pollClosed') : $t('timeline.pollOpen') }}</t-tag>
        <div v-for="answer in message.poll.answers" :key="answer.id" class="poll-card__answer">
            <t-button v-if="canVote" type="button" size="small" variant="outline" :theme="message.poll.selected.includes(answer.id) ? 'primary' : 'default'" :aria-pressed="message.poll.selected.includes(answer.id)" :disabled="pollPending" @click.stop="vote(answer.id)">
                {{ answer.label }}
            </t-button>
            <span v-else>{{ answer.label }}</span>
            <small>{{ $t('timeline.votes', { count: answer.votes }) }}</small>
        </div>
        <t-button v-if="canEndPoll" size="small" variant="text" :disabled="pollPending" @click.stop="endPoll">{{ $t('timeline.endPoll') }}</t-button>
        <InlineFeedback :message="pollError" />
    </div>
    <p v-else-if="message.kind === 'verification' || message.kind === 'call'" class="message-status">
        <span class="message-status__icon"><AppIcon :name="message.kind === 'call' ? 'call' : 'secured'" size="18px" /></span><span>{{ message.body }}</span>
    </p>
    <p v-else-if="message.kind === 'server-notice'" class="message-status">
        <span class="message-status__icon"><AppIcon name="info-circle" size="18px" /></span><span>{{ message.body }}</span>
    </p>
    <p v-else class="message-text" :class="{ 'message-text--quiet': ['notice', 'encrypted', 'redacted', 'emote', 'unknown'].includes(message.kind) }">
        {{ message.body }}
    </p>
</template>

<script setup lang="ts">
import { pollEnd, pollResponse } from '@/matrix/room-state'
import { t } from '@/i18n'
import AppIcon from './AppIcon.vue'
import InlineFeedback from './InlineFeedback.vue'
import { computed, shallowRef } from 'vue'
import { useMatrixStore } from '@/stores/matrix'
import type { TimelineMessage } from '@/matrix/events'

const props = defineProps<{ message: TimelineMessage; roomId: string }>()
const emit = defineEmits<{ preview: [url: string] }>()
const coordinates = computed(() => props.message.geo?.replace(/^geo:/, '').split(';')[0]?.replace(',', '，'))
const downloadName = computed(() => props.message.body || t('timeline.attachment'))
const matrix = useMatrixStore()
const pollPending = shallowRef(false)
const pollError = shallowRef('')
const canVote = computed(() => matrix.maySendEvent(props.roomId, pollResponse) && props.message.poll?.closed === false)
const canEndPoll = computed(() => matrix.maySendEvent(props.roomId, pollEnd) && props.message.poll?.closed === false && props.message.sender === matrix.session?.user_id)

async function performPollAction(action: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    if (pollPending.value) return
    pollPending.value = true
    pollError.value = ''
    try {
        const result = await action()
        if (!result.ok) pollError.value = result.error
    } finally {
        pollPending.value = false
    }
}

function vote(answer: string) {
    return performPollAction(() => matrix.vote(props.roomId, props.message.id, answer))
}

function endPoll() {
    return performPollAction(() => matrix.endPoll(props.roomId, props.message.id))
}
const thumbnailAspect = computed(() => {
    const { w, h } = props.message.info ?? {}
    return w && h ? `${w} / ${h}` : '1 / 1'
})
</script>

<style scoped>
.message-image,
.message-video {
    max-width: min(335px, 100%);
}
.media-button {
    display: block;
    padding: 0;
    border: 0;
    background: transparent;
    border-radius: 8px;
    cursor: zoom-in;
}
.media-thumbnail {
    display: block;
    width: 240px;
    max-width: 100%;
    overflow: hidden;
    border-radius: 8px;
    background: var(--accent-soft);
}
.message-image--sticker .media-thumbnail {
    width: 124px;
}
.media-placeholder {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px;
}
.message-video video {
    width: 100%;
    display: block;
    aspect-ratio: 3 / 2;
    background: #13272b;
    border-radius: 8px;
}
figcaption {
    color: var(--muted);
    font-size: 12px;
    margin-top: 5px;
}
.media-card {
    display: grid;
    gap: 7px;
}
.media-card audio {
    display: block;
    width: min(255px, 100%);
    height: 39px;
}
.file-card {
    display: flex;
    align-items: center;
    gap: 9px;
    color: var(--ink);
    text-decoration: none;
}
.file-card > span:nth-child(2) {
    min-width: 0;
}
.file-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 34px;
    height: 36px;
    background: var(--accent-soft);
    color: var(--accent);
    border-radius: 8px;
}
.file-card small,
.location-card small {
    display: block;
    color: var(--muted);
}
.location-card {
    width: min(246px, 100%);
}
.location-card__map {
    display: grid;
    place-items: center;
    height: 72px;
    margin-bottom: 7px;
    border-radius: 7px;
    color: var(--accent);
    background: repeating-linear-gradient(30deg, transparent 0 21px, var(--line) 22px 24px), repeating-linear-gradient(125deg, var(--accent-soft) 0 22px, var(--surface) 23px 27px);
}
.poll-card {
    display: grid;
    min-width: min(185px, 100%);
    gap: 6px;
}
.poll-card__status {
    justify-self: start;
}
.poll-card__answer {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 5px 8px;
    border-radius: 6px;
    background: var(--canvas);
}
.poll-card__answer small {
    color: var(--muted);
    white-space: nowrap;
}
.message-status {
    display: flex;
    align-items: flex-start;
    gap: 6px;
}
.message-status__icon {
    display: grid;
    place-items: center;
    flex: none;
    height: 1.55em;
    height: 1lh;
    color: var(--accent);
}
.message-text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}
.message-text--quiet {
    color: var(--muted);
}
</style>
