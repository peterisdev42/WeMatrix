<template>
    <div ref="root" class="cdp-choice-group" role="group" :aria-label="label" :aria-busy="pending || undefined" @keydown="keyboard">
        <CheckboxGroup v-if="props.multiple" :value="checkedKeys" :disabled="locked" @change="choose">
            <Checkbox v-for="option in options" :key="option.id" icon="rectangle" :label="resolveValue(option.label)" :disabled="locked || resolveValue(option.disabled ?? false)" :value="encode(option.value)" role="checkbox" :aria-label="resolveValue(option.label)" :aria-checked="checkedKeys.includes(encode(option.value))" :aria-disabled="locked || resolveValue(option.disabled ?? false)" :tabindex="locked || resolveValue(option.disabled ?? false) ? -1 : 0" />
        </CheckboxGroup>
        <RadioGroup v-else :value="single" :disabled="locked" @change="choose">
            <Radio v-for="option in options" :key="option.id" icon="circle" :label="resolveValue(option.label)" :disabled="locked || resolveValue(option.disabled ?? false)" :value="encode(option.value)" />
        </RadioGroup>
        <div v-if="confirm && !disabled" class="cdp-choice-group__actions">
            <Button type="button" size="small" variant="text" :disabled="pending" :content="t('cdp.cancel')" @click="reset" />
            <Button type="button" size="small" variant="text" theme="primary" :disabled="pending || !valid" :loading="pending" :content="t('cdp.confirm')" @click="commit" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUpdated, shallowRef, useTemplateRef, watch } from 'vue'
import { Button, Checkbox, CheckboxGroup, Radio, RadioGroup } from 'tdesign-mobile-vue'
import { resolveValue, type Option, type Scalar } from '../core/values'
import { useRuntime } from '../runtime/context'
import { encode, findOption } from './choices'
import { isScalar, isSelection } from './models'
import { labelNativeRadios, nativeButtonKey } from './native-events'

const props = defineProps<{
    multiple: boolean
    label: string
    options: readonly Option[]
    value: unknown
    disabled: boolean
    pending?: boolean
    confirm?: boolean
}>()
const emit = defineEmits<{ change: [value: Scalar | Scalar[]] }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const draft = shallowRef<Scalar | Scalar[]>()
const value = computed(() => draft.value ?? props.value)
const single = computed(() => (isScalar(value.value) ? encode(value.value) : undefined))
const checkedKeys = computed(() => (isSelection(value.value) ? value.value.map(encode) : []))
const locked = computed(() => props.disabled || props.pending)
const valid = computed(() => (props.multiple ? isSelection(value.value) : single.value !== undefined && !!findOption(props.options, single.value)))

function reset() {
    draft.value = undefined
}
watch([() => props.value, () => props.options, () => props.disabled], reset)

function choose(next: unknown) {
    if (locked.value) return
    if (!props.multiple) {
        const option = findOption(props.options, next)
        if (option) update(option.value)
        return
    }
    if (!Array.isArray(next)) return
    // Disabled choices already present in the value may be retained.
    const selected: Scalar[] = []
    for (const key of next) {
        const option = findOption(props.options, key) ?? props.options.find(({ value }) => encode(value) === key && checkedKeys.value.includes(key))
        if (!option) return
        selected.push(option.value)
    }
    if (props.options.some(({ value, disabled }) => resolveValue(disabled ?? false) && checkedKeys.value.includes(encode(value)) && !next.includes(encode(value)))) return
    update(selected)
}

function update(value: Scalar | Scalar[]) {
    if (props.confirm) draft.value = value
    else emit('change', value)
}
function commit() {
    if (!locked.value && valid.value && (isScalar(value.value) || isSelection(value.value))) emit('change', value.value)
}

function keyboard(event: KeyboardEvent) {
    if (locked.value) return
    if (props.confirm && event.key === 'Escape') {
        event.preventDefault()
        reset()
    } else {
        nativeButtonKey(event)
    }
}

const root = useTemplateRef<HTMLElement>('root')
function describeRadios() {
    if (root.value && !props.multiple) labelNativeRadios(root.value)
}
onMounted(describeRadios)
onUpdated(describeRadios)
</script>

<style scoped>
.cdp-choice-group {
    min-width: 0;
}
.cdp-choice-group__actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-block-start: 8px;
}
</style>
