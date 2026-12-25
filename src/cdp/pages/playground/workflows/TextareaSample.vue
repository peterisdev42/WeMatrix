<script setup lang="ts">
import { vKeyboardFocus } from '@/cdp'
import { computed, nextTick, reactive, ref, useTemplateRef, watch } from 'vue'
import type { FormInstanceFunctions } from 'tdesign-mobile-vue'
import DiscardDialog from './DiscardDialog.vue'
import { CdpNavbarView } from '@/cdp'
import { fieldRules, useFieldError, vFieldName } from './fields'
import { activate, useDraftLeave, useLayer, useWorkflowBack } from './navigation'
import { feedback, record, useRequest } from './adapter'
import { initialBio as createInitialBio, labels, sampleTitles as createSampleTitles, t } from './text'

const sampleTitles = createSampleTitles()
const initialBio = createInitialBio()

const standalone = ref(initialBio)
const committed = ref(initialBio)
const formDraft = reactive({ bio: initialBio })
const draft = reactive({ bio: '' })
const { pending, send } = useRequest()
const outside = useRequest()
const { layer, open, close } = useLayer(() => pending.value)
const { asking, discard } = useDraftLeave(
    () => formDraft.bio !== committed.value,
    () => pending.value || outside.pending.value,
)
const form = useTemplateRef<FormInstanceFunctions>('form')
const editor = useTemplateRef<HTMLElement>('editor')
const limit = 280
const required = t('简介不能为空', 'Enter a room description')
const tooLong = t('简介最多 280 个字符，请缩短后再试。', 'Use at most 280 characters. Shorten the description and try again.')
const { error, change, blur, reset, validate } = useFieldError(form, 'bio', () => (!draft.bio.trim() ? required : draft.bio.length > limit ? tooLong : ''))
const count = computed(() => draft.bio.length)
const summary = (value: string) =>
    value
        .split('\n')
        .find((line) => line.trim())
        ?.trim() || t('请输入简介', 'Enter a description')
let composing = false
function compositionStart() {
    composing = true
}
function compositionEnd() {
    composing = false
}
const rules = fieldRules(() => error.value)

function focus() {
    void nextTick(() => editor.value?.querySelector('textarea')?.focus({ preventScroll: true }))
}
function edit(mode: 'standalone' | 'draft', trigger: EventTarget | null) {
    if (asking.value || (mode === 'draft' && outside.pending.value)) return
    draft.bio = mode === 'draft' ? formDraft.bio : standalone.value
    reset()
    void open(mode, trigger)
}
watch(layer, (value) => {
    if (!value) reset()
})

async function confirm() {
    if (pending.value || composing || !layer.value) return
    record('bio.confirm', layer.value)
    if (!validate()) return focus()
    if (layer.value === 'draft') {
        formDraft.bio = draft.bio
        close()
    } else if (draft.bio === standalone.value) {
        close()
    } else {
        const next = draft.bio
        const result = await send('bio', next)
        if (result === 'ok') {
            standalone.value = next
            close()
        } else if (result !== 'aborted') {
            feedback(labels.failure, 'top')
            focus()
        }
    }
}

async function save() {
    if (pending.value || outside.pending.value || layer.value || formDraft.bio === committed.value) return
    const result = await outside.send('room-profile', formDraft.bio)
    if (result === 'ok') committed.value = formDraft.bio
    else if (result !== 'aborted') feedback()
}
const backToDirectory = useWorkflowBack()
</script>

<template>
    <main class="reference-page">
        <CdpNavbarView :back="backToDirectory" :inert="Boolean(layer) || asking" :title="sampleTitles[5]!" :short-title="t('房间简介', 'About')" :action="labels.save" :busy="outside.pending.value" :disabled="formDraft.bio === committed" @action="save" />
        <t-list class="reference-list bio-list" :inert="Boolean(layer) || asking">
            <t-cell-group theme="card" :title="t('当前房间', 'Current room')">
                <t-cell class="reference-value" :title="t('房间简介', 'About')" :description="t('在编辑器中直接保存。', 'Save in editor.')" :note="summary(standalone)" arrow hover role="button" tabindex="0" @keydown="activate" @click="edit('standalone', $event.e.currentTarget)" />
            </t-cell-group>
            <t-form class="cdp-form-surface" :data="formDraft" :label-width="0" @submit="save">
                <t-cell-group theme="card" :title="t('房间资料', 'Room profile')">
                    <t-form-item name="bio" class="reference-field" :label-width="0">
                        <t-cell class="reference-value" :title="t('房间简介', 'About')" :description="t('先存入草稿，再从页顶保存。', 'Draft. Save on page.')" :note="summary(formDraft.bio)" :arrow="!outside.pending.value" :hover="!outside.pending.value" :role="outside.pending.value ? undefined : 'button'" :tabindex="outside.pending.value ? undefined : 0" @keydown="!outside.pending.value && activate($event)" @click="edit('draft', $event.e.currentTarget)" />
                    </t-form-item>
                </t-cell-group>
            </t-form>
        </t-list>
        <t-popup :visible="Boolean(layer)" placement="bottom" class="reference-layer reference-sheet" destroy-on-close :close-on-overlay-click="!pending" @close="close()" @opened="focus">
            <section role="dialog" aria-modal="true" aria-labelledby="bio-heading">
                <div class="reference-sheet-header">
                    <t-button variant="text" :disabled="pending" @click="close()">{{ labels.cancel }}</t-button>
                    <h2 id="bio-heading">{{ layer === 'draft' ? t('编辑简介草稿', 'Edit description draft') : labels.room }}</h2>
                    <t-button variant="text" theme="primary" :loading="pending" @click="confirm">{{ layer === 'draft' ? labels.confirm : labels.save }}</t-button>
                </div>
                <t-form class="cdp-form-surface" ref="form" :data="draft" :label-width="0" show-error-message @submit="confirm">
                    <t-cell-group theme="card">
                        <t-form-item name="bio" :rules="rules" class="reference-field" :label-width="0">
                            <t-cell :bordered="false" class="bio-editor-cell">
                                <div ref="editor" class="bio-editor" @compositionstart="compositionStart" @compositionend="compositionEnd">
                                    <t-textarea v-keyboard-focus class="cdp-keyboard-focus" v-model="draft.bio" v-field-name="{ label: labels.room, error, errorId: 'bio-error' }" :autosize="{ minRows: 3, maxRows: 10 }" :bordered="false" :readonly="pending" :placeholder="t('请输入简介', 'Enter a description')" @change="change" @blur="blur" />
                                    <div class="bio-count" aria-live="off">{{ count }}/{{ limit }}</div>
                                </div>
                            </t-cell>
                        </t-form-item>
                    </t-cell-group>
                </t-form>
            </section>
        </t-popup>
        <DiscardDialog v-model="asking" @discard="discard" />
    </main>
</template>

<style scoped>
.bio-list :deep(.reference-value .t-cell__title) {
    max-width: 66%;
}
.bio-list :deep(.t-cell__description) {
    overflow-wrap: normal;
}
@container (width < 14em) {
    .bio-list :deep(.reference-value) {
        display: grid;
        grid-template-columns: fit-content(50%) minmax(0, 1fr) auto;
        column-gap: var(--td-spacer-2, 16px);
        align-items: start;
    }
    .bio-list :deep(.reference-value .t-cell__left:empty) {
        display: none;
    }
    .bio-list :deep(.reference-value .t-cell__title) {
        display: contents;
    }
    .bio-list :deep(.reference-value .t-cell__description) {
        grid-area: 2 / 1 / 3 / -1;
    }
    .bio-list :deep(.reference-value .t-cell__note) {
        grid-area: 1 / 2;
    }
    .bio-list :deep(.reference-value .t-cell__right) {
        grid-area: 1 / 3;
        margin-inline-start: 0;
    }
}
.bio-editor-cell :deep(.t-cell__note) {
    width: 100%;
    max-width: none;
    text-align: start;
}
.bio-count {
    text-align: end;
    color: var(--td-text-color-placeholder);
    font: var(--td-font-body-small);
}
</style>
