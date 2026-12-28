<template>
    <div ref="root" class="cdp-choice-group" role="group" :aria-label="label">
        <CheckboxGroup v-if="props.multiple" :value="checkedKeys" :disabled="disabled" @change="choose">
            <CdpGroup>
                <CdpCell v-for="(option, index) in options" :key="option.id" class="cdp-cell--untitled-field cdp-choice-group__option" :bordered="index < options.length - 1">
                    <template #note>
                        <Checkbox icon="rectangle" :label="resolveValue(option.label)" :disabled="disabled || resolveValue(option.disabled ?? false)" :value="encode(option.value)" role="checkbox" :aria-label="resolveValue(option.label)" :aria-checked="checkedKeys.includes(encode(option.value))" :aria-disabled="disabled || resolveValue(option.disabled ?? false)" :tabindex="disabled || resolveValue(option.disabled ?? false) ? -1 : 0" />
                    </template>
                </CdpCell>
            </CdpGroup>
        </CheckboxGroup>
        <RadioGroup v-else :value="single" :disabled="disabled" @change="choose">
            <CdpGroup>
                <CdpCell v-for="(option, index) in options" :key="option.id" class="cdp-cell--untitled-field cdp-choice-group__option" :bordered="index < options.length - 1">
                    <template #note>
                        <Radio icon="circle" :label="() => renderLabel(option)" :disabled="disabled || resolveValue(option.disabled ?? false)" :value="encode(option.value)" />
                    </template>
                </CdpCell>
            </CdpGroup>
        </RadioGroup>
    </div>
</template>

<script setup lang="ts">
import { computed, h, onMounted, onUpdated, useTemplateRef } from 'vue'
import { Checkbox, CheckboxGroup, Radio, RadioGroup } from 'tdesign-mobile-vue'
import { resolveValue, type Option, type Scalar } from '../core/values'
import { encode, findOption } from './choices'
import { isScalar, isSelection } from './models'
import CdpCell from './CdpCell.vue'
import CdpGroup from '../list/CdpGroup.vue'
import { labelNativeRadios } from './native-events'

const props = defineProps<{
    multiple: boolean
    label: string
    options: readonly Option[]
    value: unknown
    disabled?: boolean
}>()
const emit = defineEmits<{ change: [value: Scalar | Scalar[]] }>()
const single = computed(() => (isScalar(props.value) ? encode(props.value) : undefined))
const checkedKeys = computed(() => (isSelection(props.value) ? props.value.map(encode) : []))

function renderLabel(option: Option) {
    const label = resolveValue(option.label)
    if (!option.colorSwatch || !/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/iu.test(option.colorSwatch)) return label
    return h('span', { class: 'cdp-choice-label' }, [
        h('span', { class: 'cdp-choice-swatch', style: { backgroundColor: option.colorSwatch }, 'aria-hidden': 'true' }),
        label,
    ])
}

function choose(next: unknown) {
    if (props.disabled) return
    if (!props.multiple) {
        const option = findOption(props.options, next)
        if (option) emit('change', option.value)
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
    emit('change', selected)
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
    max-height: 55vh;
    overflow-y: auto;
}
.cdp-choice-group :deep(.cdp-choice-label) {
    display: inline-flex;
    align-items: center;
    gap: var(--td-spacer, 8px);
}
.cdp-choice-group :deep(.cdp-choice-swatch) {
    flex: none;
    inline-size: 1em;
    block-size: 1em;
    border: 1px solid var(--td-component-border);
    border-radius: var(--td-radius-small);
}
.cdp-choice-group__option {
    padding: 0;
}
</style>
