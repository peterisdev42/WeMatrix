<template>
    <Form ref="form" :show-error-message="true" class="cdp-form-surface cdp-textarea-sheet__form" :data="{ value }" @submit="!composing && emit('submit')">
        <CdpGroup class="cdp-textarea-sheet__card" :bordered="false">
            <FormItem name="value" :label-width="0" :rules="rules ? [...rules] : editorFeedbackRules">
                <Cell :bordered="false">
                    <template #note>
                        <Textarea ref="editor" v-field-name="{ label }" v-keyboard-focus autofocus class="cdp-textarea-sheet__input cdp-keyboard-focus" :value="value" :maxlength="maxlength" :indicator="Boolean(maxlength)" :allow-input-over-max="overLimit" :placeholder="placeholder" :disabled="disabled" :bordered="false" @beforeinput.capture="beforeInput" @paste.capture="paste" @compositionstart.capture="startComposition" @compositionend.capture="endComposition" @blur="emit('blur')" @change="emit('change', String($event))" />
                    </template>
                </Cell>
            </FormItem>
        </CdpGroup>
    </Form>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, useTemplateRef } from 'vue'
import { editorFeedbackRules, useEditorFeedback } from '../components/form-field-feedback'
import { vFieldName } from '../components/field-accessibility'
import { vKeyboardFocus } from '../components/keyboard-focus'
import CdpGroup from '../list/CdpGroup.vue'
import { Cell, Form, FormItem, Textarea, type FormInstanceFunctions, type FormRule } from 'tdesign-mobile-vue'

const props = defineProps<{ label: string; value: string; maxlength?: number; placeholder?: string; disabled?: boolean; descriptionId?: string; error?: string; rules?: readonly FormRule[] }>()
const emit = defineEmits<{ change: [value: string]; blur: []; submit: [] }>()
const form = useTemplateRef<FormInstanceFunctions>('form')
const editor = useTemplateRef<InstanceType<typeof Textarea>>('editor')
onMounted(() => {
    void nextTick(() => editor.value?.$el.querySelector('textarea')?.focus())
})
const errorId = useId()
const composing = ref(false)
const count = (text: string) => Array.from(text).length
const overLimit = computed(() => Boolean(props.maxlength && count(props.value) > props.maxlength))
let composition: { start: number; end: number; value: string } | undefined

useEditorFeedback(
    form,
    () => props.error,
    () => props.descriptionId,
    errorId,
)

function insert(event: Event, input: HTMLTextAreaElement, text: string) {
    if (!props.maxlength || !event.cancelable) return
    const { selectionStart, selectionEnd, value } = input
    const remaining = Math.max(props.maxlength, count(value)) - count(value.slice(0, selectionStart) + value.slice(selectionEnd))
    if (count(text) <= remaining) return
    event.preventDefault()
    if (remaining <= 0) return
    input.setRangeText(Array.from(text).slice(0, remaining).join(''), selectionStart, selectionEnd, 'end')
    input.dispatchEvent(new InputEvent('input', { bubbles: true }))
}
function beforeInput(event: InputEvent) {
    if (!composing.value && !event.isComposing && event.data && event.target instanceof HTMLTextAreaElement && event.inputType.startsWith('insert')) {
        insert(event, event.target, event.data)
    }
}
function paste(event: ClipboardEvent) {
    if (event.clipboardData && event.target instanceof HTMLTextAreaElement) {
        insert(event, event.target, event.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n'))
    }
}
function startComposition(event: CompositionEvent) {
    composing.value = true
    if (event.target instanceof HTMLTextAreaElement) {
        const { selectionStart: start, selectionEnd: end, value } = event.target
        composition = { start, end, value }
    }
}
function endComposition(event: CompositionEvent) {
    composing.value = false
    const previous = composition
    composition = undefined
    const input = event.target
    if (!props.maxlength || !previous || !(input instanceof HTMLTextAreaElement)) return
    const allowed = Math.max(props.maxlength, count(previous.value))
    if (count(input.value) <= allowed) return
    const start = previous.value.slice(0, previous.start)
    const end = previous.value.slice(previous.end)
    if (input.value.startsWith(start) && input.value.endsWith(end)) {
        const inserted = input.value.slice(start.length, input.value.length - end.length)
        const kept = Array.from(inserted)
            .slice(0, allowed - count(start + end))
            .join('')
        input.setRangeText(kept, start.length, start.length + inserted.length, 'end')
    }
}

async function validate(): Promise<string | undefined> {
    if (!props.rules?.length) return
    const result = await form.value?.validateOnly({ fields: ['value'] })
    if (!result || result === true) return
    const error = Array.isArray(result.value) ? result.value.find((rule) => rule.result !== true) : undefined
    return error?.message
}

defineExpose({ composing, validate })
</script>

<style scoped>
.cdp-textarea-sheet__form,
.cdp-textarea-sheet__card,
.cdp-textarea-sheet__card > :deep(div),
.cdp-textarea-sheet__card :deep(.t-cell-group--card),
.cdp-textarea-sheet__card :deep(.t-cell),
.cdp-textarea-sheet__card :deep(.t-cell__note),
.cdp-textarea-sheet__form :deep(.t-form__item),
.cdp-textarea-sheet__form :deep(.t-form__item-main),
.cdp-textarea-sheet__form :deep(.t-form__item-wrap),
.cdp-textarea-sheet__form :deep(.t-form__controls),
.cdp-textarea-sheet__form :deep(.t-form__controls-content) {
    display: flex;
    flex: 1;
    min-height: 0;
    min-width: 0;
}
.cdp-textarea-sheet__card :deep(.t-cell-group--card) {
    margin-inline: 0;
}
.cdp-textarea-sheet__form :deep(.t-form__item) {
    flex-direction: column;
    padding: 0;
}
.cdp-textarea-sheet__form :deep(.t-form__item-tips) {
    padding: 0 var(--td-spacer-2, 16px) var(--td-spacer, 8px);
    overflow-wrap: anywhere;
}
.cdp-textarea-sheet__form :deep(.t-form__label) {
    display: none;
}
.cdp-textarea-sheet__form :deep(.t-form__controls-content),
.cdp-textarea-sheet__form :deep(.t-form__item-main),
.cdp-textarea-sheet__card :deep(.t-cell__note) {
    align-items: stretch;
}
.cdp-textarea-sheet__input {
    flex: 1;
    min-height: 0;
    min-width: 0;
    /* Form resets the native Textarea padding. Restore it inside the Sheet. */
    padding: var(--td-textarea-padding, 16px);
}
/* TDesign 1.17.2 applies an inline one-row height with autosize disabled. */
.cdp-textarea-sheet__input :deep(.t-textarea__wrapper-inner) {
    height: auto !important;
    min-height: 0 !important;
}
</style>
