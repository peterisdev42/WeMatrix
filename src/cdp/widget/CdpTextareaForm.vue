<template>
    <Form class="cdp-textarea-sheet__form" :data="{ value }" @submit="emit('submit')">
        <CdpGroup class="cdp-textarea-sheet__card" :bordered="false">
            <FormItem name="value" :label-width="0">
                <Cell :bordered="false">
            <Textarea ref="textarea" v-keyboard-focus autofocus class="cdp-textarea-sheet__input cdp-keyboard-focus" :aria-label="label" :value="value" :maxlength="maxlength" :indicator="Boolean(maxlength)" :placeholder="placeholder" :disabled="disabled" :bordered="false" @change="emit('change', String($event))" />
                </Cell>
            </FormItem>
        </CdpGroup>
    </Form>
</template>

<script setup lang="ts">
import { nextTick, onMounted, useTemplateRef } from 'vue'
import { vKeyboardFocus } from '../components/keyboard-focus'
import CdpGroup from '../list/CdpGroup.vue'
import { Cell, Form, FormItem, Textarea } from 'tdesign-mobile-vue'

const props = defineProps<{ label: string; value: string; maxlength?: number; placeholder?: string; disabled?: boolean }>()
const emit = defineEmits<{ change: [value: string]; submit: [] }>()
const textarea = useTemplateRef('textarea')
onMounted(() => {
    void nextTick(() => {
        const root: unknown = textarea.value?.$el
        if (!(root instanceof HTMLElement)) return
        const editor = root.querySelector('textarea')
        editor?.setAttribute('aria-label', props.label)
        editor?.focus()
    })
})
</script>

<style scoped>
.cdp-textarea-sheet__form {
    display: flex;
    flex: 1;
    min-height: 0;
    --td-form-item-arrow-align: stretch;
}
.cdp-textarea-sheet__card,
.cdp-textarea-sheet__card :deep(.t-cell-group--card),
.cdp-textarea-sheet__card :deep(.t-cell),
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
.cdp-textarea-sheet__card :deep(.t-cell__left:empty),
.cdp-textarea-sheet__card :deep(.t-cell__title:empty),
.cdp-textarea-sheet__card :deep(.t-cell__right:empty) {
    display: none;
}
.cdp-textarea-sheet__form :deep(.t-form__item) {
    padding: 0;
}
.cdp-textarea-sheet__form :deep(.t-form__label) {
    display: none;
}
.cdp-textarea-sheet__form :deep(.t-form__controls-content) {
    align-items: stretch;
}
.cdp-textarea-sheet__input {
    display: flex;
    flex: 1;
    min-height: 0;
    --td-textarea-padding: 0px;
}
.cdp-textarea-sheet__input :deep(.t-textarea__wrapper),
.cdp-textarea-sheet__input :deep(.t-textarea__wrapper-inner) {
    flex: 1;
    min-height: 0;
}
</style>
