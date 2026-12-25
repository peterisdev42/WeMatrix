<template>
    <div ref="host" class="cdp-form" :class="{ 'cdp-form--dialog': dialog }" :data-cdp-form="config.id" :aria-busy="pending || undefined">
        <p v-if="dialog && operation.error.value" class="cdp-text-dialog__description cdp-text-dialog__error" role="alert">{{ operation.error.value }}</p>
        <p v-else-if="config.description" :class="{ 'cdp-text-dialog__description': dialog }">{{ resolveValue(config.description) }}</p>
        <Form ref="form" class="cdp-form__fields" :id="config.id" :data="draft" :rules="rules" :disabled="pending" :show-error-message="true" scroll-to-first-error="smooth" @submit="handleSubmit">
            <CdpGroup class="cdp-form__card" :title="groupTitle" :bordered="false">
                <CdpFormField v-for="field in fields" :key="field.name" :field="field" :value="draft[field.name]" :required="(field.rules?.length ? field.rules : rules[field.name])?.some((rule) => rule.required)" :dialog="dialog" :locked="pending || !runtime.actionAvailable(actionId)" @change="(value) => set(field.name, value)" />
            </CdpGroup>
            <div v-if="submitLabel" class="cdp-form__submit">
                <Button type="submit" size="small" variant="outline" :loading="pending" :disabled="pending || !runtime.actionAvailable(actionId)" :content="resolveValue(submitLabel)" />
            </div>
        </Form>
        <p v-if="!dialog && operation.error.value" role="alert">{{ operation.error.value }}</p>
    </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, provide, shallowReactive, shallowRef, useTemplateRef } from 'vue'
import { Button, Form } from 'tdesign-mobile-vue'
import type { FormInstanceFunctions, FormRule, FormRules, FormValidateMessage, SubmitContext } from 'tdesign-mobile-vue/es/form/type'
import type { FormConfig, FormData, FormFieldConfig, FormValue } from './types'
import CdpGroup from '../list/CdpGroup.vue'
import { cellGroupTitle } from '../list/group-context'
import { resolveValue, type LocalText } from '../core/values'
import { useRuntime } from '../runtime/context'
import { useOperation } from '../runtime/operation'
import CdpFormField from './CdpFormField.vue'

const props = withDefaults(defineProps<{ config: FormConfig; dialog?: boolean; groupTitle?: LocalText; submitLabel?: LocalText | false }>(), { submitLabel: undefined })
if (props.dialog) provide(cellGroupTitle, () => '')
const emit = defineEmits<{ saved: [] }>()
const runtime = useRuntime()
const operation = useOperation()
const form = useTemplateRef<FormInstanceFunctions<FormData>>('form')
const host = useTemplateRef<HTMLElement>('host')
const baseline = shallowRef({ ...(props.config.initial ?? props.config.read()) })
const draft = shallowReactive<FormData>({ ...baseline.value })
const actionId = props.config.submitActionId
const fields = computed(() =>
    props.config.fields.map((field) => {
        const rules = rulesForField(field)
        return rules ? { ...field, rules: bindRules(field.name, rules) } : field
    }),
)
const rules = computed<FormRules<FormData>>(() => Object.fromEntries(Object.entries(props.config.rules ?? {}).flatMap(([name, rules]) => (rules ? [[name, bindRules(name, rules)]] : []))))

function rulesForField(field: FormFieldConfig): readonly FormRule[] | undefined {
    if (field.kind !== 'number') return field.rules
    // A nonempty FormItem rule list takes precedence over the Form rules.
    const configured = field.rules?.length ? field.rules : (props.config.rules?.[field.name] ?? [])
    const min = field.min ?? -Infinity
    const max = field.max ?? Infinity
    return [
        ...configured,
        {
            validator: (value: unknown) => {
                const input = [...(host.value?.querySelectorAll<HTMLInputElement>('input[type=number]') ?? [])].find(({ name }) => name === field.name)
                return !input?.validity.badInput && (value === null || value === undefined || (typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max))
            },
            message: runtime.adapters.value.translate('cdp.invalidNumber'),
        },
    ]
}

function bindRules(name: string, rules: readonly FormRule[]): FormRule[] {
    return rules.map((rule) => {
        const { validator } = rule
        // TDesign 1.17.2 invokes custom rules with only their field value.
        return validator ? { ...rule, validator: (value: unknown) => validator(value, { formData: { ...draft }, name }) } : rule
    })
}
const dirty = computed(() => Object.keys(draft).some((key) => draft[key] !== baseline.value[key]))
const pending = operation.pending

function set(name: string, value: FormValue) {
    if (pending.value) return
    draft[name] = value
}
function submit() {
    if (props.submitLabel !== false && !pending.value && runtime.actionAvailable(actionId)) form.value?.submit()
}
async function handleSubmit(context: SubmitContext<FormData>) {
    if (props.submitLabel === false || context.validateResult !== true || pending.value) return
    const result = await operation.run((signal) => runtime.form(actionId, { ...draft }, signal))
    if (!result) return
    if (result.ok) {
        baseline.value = { ...draft }
        emit('saved')
    } else if (result.fields) {
        const messages: FormValidateMessage<FormData> = {}
        for (const { name } of props.config.fields) {
            const message = result.fields[name]
            if (message) messages[name] = [{ type: 'error', message }]
        }
        form.value?.setValidateMessage(messages)
    }
}
const handle = { submit, dirty: () => dirty.value, pending: () => pending.value }
if (!props.dialog) runtime.forms.set(actionId, handle)
onUnmounted(() => {
    if (runtime.forms.get(actionId) === handle) runtime.forms.delete(actionId)
})
defineExpose({ submit, dirty, pending })
</script>

<style scoped>
.cdp-form__fields {
    background-color: transparent;
}
.cdp-form__submit {
    padding: 8px 16px 12px;
}
.cdp-form > p {
    padding: 0 16px;
}
.cdp-form--dialog .cdp-form__card :deep(.t-cell-group--card) {
    margin-inline: 0;
}
.cdp-form--dialog > p {
    margin: 0 0 var(--td-spacer, 8px);
    padding-inline: var(--td-cell-horizontal-padding, 16px);
    text-align: start;
}
</style>
