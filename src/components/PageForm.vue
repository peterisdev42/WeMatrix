<template>
    <PageShell tone="plain">
        <template #header>
            <AppHeader :title="title" :back="back" @back="emit('back')">
                <template #action>
                    <t-button type="submit" :form="formId" theme="primary" variant="text" size="small" :loading="pending" :disabled="pending">{{ submitLabel }}</t-button>
                </template>
            </AppHeader>
        </template>
        <VirtualList :rows="rows" :estimate="320" :label="formLabel ?? title" restore-key="form">
            <template #default>
                <form :id="formId" class="page-form" novalidate @submit.prevent="!pending && emit('submit')">
                    <InlineFeedback :message="error" />
                    <div v-for="field in fields" :key="field.id" class="page-form__field" :data-form-field="field.id">
                        <div class="page-form__control" :class="{ 'page-form__control--password': field.kind === 'password' }">
                            <label class="page-form__label">
                                <span>{{ field.label }}</span>
                                <t-textarea v-if="field.kind === 'textarea'" :model-value="values[field.id]" :name="field.name ?? field.id" :placeholder="field.placeholder" :maxlength="field.maxlength" bordered :autosize="textareaAutosize" @update:model-value="update(field.id, $event)" @blur="emit('blur', field.id)" />
                                <t-input v-else :model-value="values[field.id]" :name="field.name ?? field.id" :placeholder="field.placeholder" :maxlength="field.maxlength" :inputmode="field.inputmode" :spell-check="field.spellCheck" :type="field.kind === 'password' && !showPasswords[field.id] ? 'password' : 'text'" @update:model-value="update(field.id, $event)" @blur="emit('blur', field.id)" />
                            </label>
                            <t-button v-if="field.kind === 'password'" type="button" class="page-form__password-toggle" variant="text" shape="square" :aria-label="showPasswords[field.id] ? $t('login.hidePassword') : $t('login.showPassword')" :aria-pressed="Boolean(showPasswords[field.id])" @click="showPasswords[field.id] = !showPasswords[field.id]">
                                <template #icon><AppIcon :name="showPasswords[field.id] ? 'browse-off' : 'browse'" size="19px" /></template>
                            </t-button>
                        </div>
                        <InlineFeedback :message="fieldErrors?.[field.id]" />
                    </div>
                    <slot name="footer" />
                </form>
            </template>
        </VirtualList>
    </PageShell>
</template>

<script lang="ts">
export type PageFormField<Name extends string = string> = {
    id: Name
    name?: string
    kind?: 'input' | 'password' | 'textarea'
    label: string
    placeholder: string
    maxlength?: number
    inputmode?: 'url'
    spellCheck?: boolean
}
</script>

<script setup lang="ts" generic="Name extends string">
import { reactive, useId } from 'vue'
import AppHeader from './AppHeader.vue'
import AppIcon from './AppIcon.vue'
import InlineFeedback from './InlineFeedback.vue'
import PageShell from './PageShell.vue'
import VirtualList from './VirtualList.vue'

defineProps<{ title: string; formLabel?: string; submitLabel: string; back?: boolean; pending?: boolean; fields: readonly PageFormField<Name>[]; fieldErrors?: Partial<Record<Name, string>>; error?: string }>()
const values = defineModel<Record<Name, string>>({ required: true })
const emit = defineEmits<{ submit: []; back: []; blur: [field: Name] }>()
const formId = useId()
const rows = [{ id: 'form' }]
// Keep the prop stable while the list measures and rerenders a newly mounted textarea.
const textareaAutosize = { minRows: 2, maxRows: 4 }
const showPasswords = reactive<Record<string, boolean>>({})

function update(field: Name, value: string | number) {
    values.value = { ...values.value, [field]: String(value) }
}
</script>

<style scoped>
.page-form {
    display: grid;
    gap: 16px;
    width: min(100%, 488px);
    margin-inline: auto;
    padding: 20px 16px;
}
.page-form__field,
.page-form__label {
    display: grid;
    gap: 6px;
    font-size: 14px;
}
.page-form__field :deep(.t-input) {
    border: 1px solid var(--td-component-border);
    border-radius: var(--td-radius-default);
}
.page-form__control--password {
    position: relative;
}
.page-form__control--password :deep(.t-input) {
    padding-inline-end: 48px;
}
.page-form__control--password :deep(.t-input__wrap--suffix-icon) {
    display: none;
}
.page-form__password-toggle {
    position: absolute;
    bottom: 5px;
    inset-inline-end: 4px;
}
</style>
