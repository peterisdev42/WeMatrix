import { shallowRef } from 'vue'
import type { MessageInput } from '@/matrix/service'
import type { MatrixActionResult } from '@/stores/matrix'

export type SubmitDraft = (input: MessageInput) => Promise<MatrixActionResult>
type AudioDraft = Extract<MessageInput, { kind: 'audio' | 'file' | 'image' }>
export type AttachmentDraft = { input: AudioDraft; submit: SubmitDraft; dialog: 'camera' | 'photo' | 'file' }

export function createComposerDraft() {
    const text = shallowRef('')
    const audio = shallowRef<{ input: AudioDraft; submit: SubmitDraft }>()
    const attachment = shallowRef<AttachmentDraft>()
    const sending = shallowRef(false)
    let revision = 0
    return {
        get text() {
            return text.value
        },
        get revision() {
            return revision
        },
        setText(value: string) {
            revision++
            text.value = value
        },
        clearText(sentRevision: number) {
            if (revision !== sentRevision) return
            revision++
            text.value = ''
        },
        get audio() {
            return audio.value
        },
        setAudio(draft: typeof audio.value) {
            audio.value = draft
        },
        get attachment() {
            return attachment.value
        },
        setAttachment(draft: AttachmentDraft | undefined) {
            attachment.value = draft
        },
        get sending() {
            return sending.value
        },
        setSending(value: boolean) {
            sending.value = value
        },
    }
}

export type ComposerDraft = ReturnType<typeof createComposerDraft>
