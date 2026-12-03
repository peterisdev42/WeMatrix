<template>
    <Switch v-if="config.widget === 'switch'" :value="value === true" :disabled="disabled" :aria-label="label" class="widget-toggle" role="switch" :tabindex="disabled ? -1 : 0" :aria-checked="value === true" :aria-disabled="disabled" @keydown.space.prevent="toggleBoolean" @keydown.enter.prevent="toggleBoolean" @change="emit('change', $event)" />
    <Checkbox v-else-if="config.widget === 'checkbox'" :checked="value === true" :disabled="disabled" :aria-label="label" class="widget-toggle" role="checkbox" :tabindex="disabled ? -1 : 0" :aria-checked="value === true" :aria-disabled="disabled" @keydown.space.prevent="toggleBoolean" @keydown.enter.prevent="toggleBoolean" @change="emit('change', $event)" />
    <ColorPicker v-else-if="config.widget === 'color-picker'" :value="color(value) ? value : '#0052d9'" :disabled="disabled" format="HEX" enable-alpha @change="emit('change', $event)" />
    <Segmented v-else-if="config.widget === 'segmented'" :value="current" :options="[...options]" :disabled="disabled" @change="emit('change', $event.value)" />
    <TreeSelect v-else-if="config.widget === 'tree-select'" :value="treeValue" :options="treeOptions" :multiple="multiple" :inert="disabled" @change="chooseTree" />
    <div v-else-if="config.widget === 'tag-select'" class="widget-options">
        <CheckTag v-for="option in options" :key="option.value" :checked="multiple ? selected.includes(option.value) : current === option.value" :disabled="disabled || option.disabled" role="button" :aria-pressed="multiple ? selected.includes(option.value) : current === option.value" :tabindex="disabled || option.disabled ? -1 : 0" @keydown.enter.prevent="!disabled && !option.disabled && toggle(option.value)" @keydown.space.prevent="!disabled && !option.disabled && toggle(option.value)" @change="toggle(option.value)">{{ option.label }}</CheckTag>
    </div>
    <Picker v-else-if="combo.variant === 'wheel'" class="widget-wheel" :value="wheelValue" :columns="[wheelOptions]" :cancel-btn="false" :confirm-btn="false" @pick="chooseWheel">
        <template #option="option">
            <button type="button" class="widget-wheel-option" :aria-pressed="wheelValue[0] === option.value" :disabled="disabled || option.disabled" @click="chooseWheel([option.value])">{{ option.label }}</button>
        </template>
    </Picker>
    <CheckboxGroup v-else-if="multiple" :value="selected" :disabled="disabled" :aria-label="label" @change="emit('change', $event)">
        <Checkbox v-for="option in options" :key="option.value" :value="option.value" :label="option.label" :disabled="option.disabled" />
    </CheckboxGroup>
    <RadioGroup v-else :value="current" :disabled="disabled" :aria-label="label" @change="emit('change', $event)">
        <Radio v-for="option in options" :key="option.value" :value="option.value" :label="option.label" :disabled="option.disabled" />
    </RadioGroup>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Checkbox, CheckboxGroup, CheckTag, ColorPicker, Picker, Radio, RadioGroup, Segmented, Switch, TreeSelect } from 'tdesign-mobile-vue'
import { array, color, equalValue, scalar } from '../core/values'
import type { FieldProps } from './field'
import type { Choice, Scalar } from '../core/contracts'

const props = defineProps<FieldProps>()
const emit = defineEmits<{ change: [value: unknown]; invalid: []; search: [value: string] }>()
const options = computed(() => ('options' in props.config.props ? props.config.props.options : []))
const multiple = computed(() => ['multi-select', 'checkbox-group'].includes(props.config.widget) || ('multiple' in props.config.props && props.config.props.multiple))
const selected = computed(() => (array(scalar)(props.value) ? props.value : []))
const current = computed(() => (scalar(props.value) ? props.value : undefined))
type TreeNode = Omit<Choice, 'children'> & { children?: TreeNode[] }
const treeOptions = computed(() => toTree(options.value))
function toTree(options: readonly Choice[], disabled = false): TreeNode[] {
    return options.map(({ children, ...option }) => ({
        ...option,
        disabled: disabled || option.disabled,
        ...(children?.length ? { children: toTree(children, disabled || option.disabled) } : {}),
    }))
}
function paths(options: readonly TreeNode[], prefix: Scalar[] = []): { route: Scalar[]; option: TreeNode }[] {
    return options.flatMap((option) => (option.children?.length ? paths(option.children, [...prefix, option.value]) : [{ route: prefix, option }]))
}
const leaves = computed(() => paths(treeOptions.value))
const branch = shallowRef<Scalar[]>()
const treeValue = computed(() => {
    const leaf = leaves.value.find(({ option }) => !option.disabled && (multiple.value ? selected.value.includes(option.value) : option.value === current.value))
    const active = branch.value ?? leaf?.route ?? leaves.value[0]?.route ?? []
    const siblings = leaves.value.filter(({ route }) => equalValue(route, active))
    const ids = siblings.filter(({ option }) => selected.value.includes(option.value)).map(({ option }) => option.value)
    return multiple.value ? [...active, ids] : [...active, leaf && equalValue(active, leaf.route) ? leaf.option.value : (siblings.find(({ option }) => !option.disabled)?.option.value ?? '')]
})
function chooseTree(next: unknown, level: number) {
    if (props.disabled || !Array.isArray(next)) return
    const path = next.slice(0, -1)
    if (!path.every(scalar)) return
    branch.value = path
    if (level < next.length - 1) return
    const allowed = new Set(leaves.value.filter(({ route, option }) => !option.disabled && equalValue(route, path)).map(({ option }) => option.value))
    const value: unknown = next[next.length - 1]
    if (multiple.value && array(scalar)(value)) {
        emit('change', [...selected.value.filter((item) => !allowed.has(item)), ...value.filter((item) => allowed.has(item))])
    } else if (!multiple.value && scalar(value) && allowed.has(value)) emit('change', value)
}
const wheelOptions = computed(() => options.value.map((option, index) => ({ ...option, value: String(index) })))
const wheelValue = computed(() => [String(options.value.findIndex((option) => option.value === current.value))])
function chooseWheel(next: readonly unknown[]) {
    const option = options.value[Number(next[0])]
    if (option && !option.disabled && !props.disabled) toggle(option.value)
}
function toggle(value: Scalar) {
    emit('change', multiple.value ? (selected.value.includes(value) ? selected.value.filter((item) => item !== value) : [...selected.value, value]) : value)
}
function toggleBoolean() {
    if (!props.disabled) emit('change', props.value !== true)
}
</script>

<style scoped>
.widget-wheel :deep(.t-picker__toolbar:has(:only-child)) {
    display: none;
}
.widget-wheel-option {
    width: 100%;
    height: 100%;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
}
.widget-toggle {
    min-height: 44px;
    min-width: 44px;
}
.widget-options {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}
.widget-options > * {
    min-height: 44px;
}
</style>
