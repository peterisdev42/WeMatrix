<script setup lang="ts">
import { h, nextTick, reactive, ref, useTemplateRef, watch } from 'vue'
import type { FormInstanceFunctions } from 'tdesign-mobile-vue'
import { CdpNavbarView } from '@/cdp'
import { CdpTextField as TextField } from '@/cdp'
import { nicknameError, useFieldError } from './fields'
import { feedback, fixture, record, useRequest } from './adapter'
import { activate, useLayer, useWorkflowBack } from './navigation'
import { labels, sampleTitles as createSampleTitles, t } from './text'

const sampleTitles = createSampleTitles()

const saved = reactive({ personal: t('小林', 'Lin'), room: t('小林', 'Lin') })
const draft = reactive({ nickname: '' })
const form = useTemplateRef<FormInstanceFunctions>('form')
const field = useTemplateRef<InstanceType<typeof TextField>>('field')
const { pending, send, abort } = useRequest()
const { layer, open, close } = useLayer(() => pending.value)
const { error, change, blur, reset, validate, set } = useFieldError(form, 'nickname', () => nicknameError(draft.nickname))
const checking = ref(false)
const firstAttempt = { personal: true, room: true }
const editable = ref(true)
fixture<boolean>('nickname-edit', (allowed) => {
    editable.value = allowed
    if (!allowed) {
        abort()
        close(true)
    }
})
const vDialogTitle = {
    mounted(element: HTMLElement) {
        const dialog = element.closest('.t-dialog')
        dialog?.setAttribute('role', 'dialog')
        dialog?.setAttribute('aria-modal', 'true')
        dialog?.setAttribute('aria-labelledby', 'nickname-heading')
    },
}
const title = () => h('h2', { id: 'nickname-heading' }, sampleTitles[1])
const visible = () => layer.value === 'personal' || layer.value === 'room'

function edit(key: keyof typeof saved, trigger: EventTarget | null) {
    if (!editable.value) return
    draft.nickname = saved[key]
    reset()
    void open(key, trigger)
}
watch(layer, async (value) => {
    if (!value) reset()
    else {
        await nextTick()
        field.value?.focus()
    }
})
async function confirm() {
    if (!editable.value || pending.value || checking.value || !visible() || field.value?.composing()) return
    const key = layer.value === 'personal' ? 'personal' : 'room'
    record('dialog.confirm')
    if (!validate()) {
        field.value?.focus()
        return
    }
    const next = draft.nickname.trim()
    if (next === saved[key]) {
        close()
        return
    }
    checking.value = true
    try {
        const result = await send('nickname', next, firstAttempt[key] ? 'network' : 'ok')
        firstAttempt[key] = false
        if (result === 'ok') {
            saved[key] = next
            close()
        } else if (result === 'duplicate') {
            set(t('该昵称已被使用', 'This nickname is already in use'))
            field.value?.focus()
        } else if (result !== 'aborted') {
            feedback(labels.failure, 'top')
            field.value?.focus()
        }
    } finally {
        checking.value = false
    }
}
const backToDirectory = useWorkflowBack()
</script>

<template>
    <main class="reference-page">
        <CdpNavbarView :back="backToDirectory" :inert="visible()" :title="t('个人资料', 'Profile')" />
        <t-list class="reference-list" :inert="visible()">
            <t-cell-group theme="card" :title="t('账户', 'Account')">
                <t-cell class="reference-value" :title="labels.nickname" :note="saved.personal" :arrow="editable" :hover="editable" :role="editable ? 'button' : undefined" :tabindex="editable ? 0 : undefined" @click="edit('personal', $event.e.currentTarget)" @keydown="editable && activate($event)" />
            </t-cell-group>
            <t-cell-group theme="card" :title="t('房间资料', 'Room profile')">
                <t-cell class="reference-value" :title="labels.nickname" :note="saved.room" :arrow="editable" :hover="editable" :role="editable ? 'button' : undefined" :tabindex="editable ? 0 : undefined" @click="edit('room', $event.e.currentTarget)" @keydown="editable && activate($event)" />
            </t-cell-group>
        </t-list>
        <t-dialog :visible="visible()" class="reference-dialog reference-layer" :title="title" :confirm-btn="{ content: labels.confirm, variant: 'text', loading: pending }" :cancel-btn="{ content: labels.cancel, variant: 'text', disabled: pending }" close-on-overlay-click @overlay-click="close()" @cancel="close()" @confirm="confirm">
            <div v-dialog-title>
                <p v-if="layer === 'room'" class="nickname-help">{{ labels.nicknameHelp }}</p>
                <t-form ref="form" :data="draft" :label-width="0" show-error-message @submit="confirm">
                    <t-cell-group theme="card">
                        <TextField ref="field" v-model="draft.nickname" name="nickname" error-id="nickname-error" :label="labels.nickname" :placeholder="labels.nicknamePlaceholder" :error="error" :readonly="pending" untitled last @change="record('field.change', 'nickname'); change()" @blur="record('field.blur', 'nickname'); blur()" @confirm="confirm" />
                    </t-cell-group>
                </t-form>
            </div>
        </t-dialog>
    </main>
</template>

<style scoped>
.nickname-help {
    margin: 0 0 var(--td-spacer, 8px);
}
</style>
