<template>
    <div ref="host" class="cdp-form" @compositionstart="composing = true" @compositionend="composing = false" :class="{ 'cdp-form--dialog': dialog }" :data-cdp-form="config.id" :aria-busy="pending || undefined" @submit.capture="beginSubmit">
        <p v-if="description">{{ description }}</p>
        <Form ref="form" class="cdp-form-surface" :id="config.id" :data="draft" :rules="rules" :disabled="pending" :show-error-message="true" scroll-to-first-error="smooth" @submit="handleSubmit">
            <CdpGroup class="cdp-form__card" :title="groupTitle" :bordered="false">
                <CdpFormField v-for="field in fields" :key="field.name" :field="field" :value="draft[field.name]" :required="(field.rules?.length ? field.rules : rules[field.name])?.some((rule) => rule.required)" :dialog="dialog" :edit-rules="field.kind === 'textarea' ? textareaRules(field.name) : undefined" :locked="pending || !runtime.actionAvailable(actionId)" @change="(value) => set(field.name, value)" @blur="validation.get(field.name)?.blur()" />
            </CdpGroup>
            <div v-if="submitLabel" class="cdp-form__submit">
                <Button type="submit" size="small" variant="outline" :loading="pending" :disabled="pending || !runtime.actionAvailable(actionId)" :content="resolveValue(submitLabel)" />
            </div>
        </Form>
        <p v-if="generalError" class="cdp-form__error" role="alert">{{ generalError }}</p>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, provide, ref, shallowReactive, shallowRef, useTemplateRef } from 'vue'
import { Button, Form } from 'tdesign-mobile-vue'
import type { FormInstanceFunctions, FormRule, FormRules, FormValidateMessage, SubmitContext } from 'tdesign-mobile-vue/es/form/type'
import type { FormConfig, FormData, FormFieldConfig, FormValue } from './types'
import CdpGroup from '../list/CdpGroup.vue'
import { cellGroupTitle } from '../list/group-context'
import { resolveValue, type LocalText } from '../core/values'
import { useRuntime } from '../runtime/context'
import { useOperation } from '../runtime/operation'
import { useFieldValidation, validationMessage } from '../components/field-validation'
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
const description = computed(() => resolveValue(props.config.description ?? '').trim())
const generalError = shallowRef('')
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
        return { ...rule, trigger: 'submit', ...(validator && { validator: (value: unknown) => validator(value, { formData: { ...draft }, name }) }) }
    })
}
function textareaRules(name: string) {
    const field = props.config.fields.find((field) => field.name === name)
    const fieldRules = field?.rules?.length ? field.rules : props.config.rules?.[name]
    return fieldRules?.map((rule) => {
        const { validator } = rule
        return { ...rule, trigger: 'submit' as const, ...(validator && {
            validator: (value: unknown) => validator(value, { formData: { ...draft, [name]: value }, name }),
        }) }
    })
}
const dirty = computed(() => Object.keys(draft).some((key) => draft[key] !== baseline.value[key]))
const composing = ref(false)
const validating = ref(false)
const pending = computed(() => validating.value || operation.pending.value)
const serverErrors = new Map<string, string>()
const edited = new Set<string>()
const validation = new Map(props.config.fields.map(({ name }) => [name, useFieldValidation(
    async () => {
        const result = await form.value?.validateOnly({ fields: [name] })
        const messages = result && result !== true ? result[name] : undefined
        if (!Array.isArray(messages)) return ''
        return messages.find((rule) => rule.result !== true && rule.message)?.message ?? ''
    },
    (message) => {
        const error = message || serverErrors.get(name)
        if (error) form.value?.setValidateMessage({ [name]: [{ type: 'error', message: error }] })
        else form.value?.clearValidate([name])
    },
    validationMessage,
)]))

function set(name: string, value: FormValue) {
    if (pending.value) return
    draft[name] = value
    edited.add(name)
    for (const field of edited) validation.get(field)?.change()
    generalError.value = ''
}
function submit() {
    if (props.submitLabel !== false && !pending.value && runtime.actionAvailable(actionId)) form.value?.submit()
}
function beginSubmit(event: Event) {
    if (props.submitLabel === false || composing.value || pending.value || !runtime.actionAvailable(actionId)) {
        event.preventDefault()
        event.stopImmediatePropagation()
        return
    }
    for (const field of validation.values()) field.invalidate()
    validating.value = true
}
async function handleSubmit(context: SubmitContext<FormData>) {
    validating.value = false
    if (context.validateResult !== true) {
        const messages: FormValidateMessage<FormData> = {}
        for (const [name, message] of serverErrors) {
            if (context.validateResult && !context.validateResult[name]) messages[name] = [{ type: 'error', message }]
        }
        if (Object.keys(messages).length) form.value?.setValidateMessage(messages)
        await nextTick()
        host.value?.querySelector<HTMLElement>('.t-form__item:has(.t-form__item--error) :is(input:not(:disabled), [tabindex="0"])')?.focus({ preventScroll: true })
        return
    }
    if (props.submitLabel === false || pending.value || !runtime.actionAvailable(actionId)) return
    generalError.value = ''
    const result = await operation.run((signal) => runtime.form(actionId, { ...draft }, signal))
    if (!result) {
        generalError.value = operation.error.value ?? ''
        return
    }
    if (result.ok) {
        serverErrors.clear()
        baseline.value = { ...draft }
        emit('saved')
    } else if (result.fields) {
        const messages: FormValidateMessage<FormData> = {}
        for (const { name } of props.config.fields) {
            const message = result.fields[name]
            if (message) {
                serverErrors.set(name, message)
                messages[name] = [{ type: 'error', message }]
            }
        }
        if (Object.keys(messages).length) form.value?.setValidateMessage(messages)
        if (!Object.values(result.fields).includes(result.error)) generalError.value = result.error
    } else {
        generalError.value = result.error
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
.cdp-form__error {
    color: var(--td-error-color);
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
.cdp-form--dialog :deep(.t-form__item-tips) {
    line-height: normal;
}
.cdp-form--dialog > p {
    margin: 0 0 var(--td-spacer, 8px);
    padding-inline: var(--td-cell-horizontal-padding, 16px);
    text-align: start;
}
</style>
