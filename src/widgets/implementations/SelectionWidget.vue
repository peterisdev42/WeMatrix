<template>
    <Switch v-if="config.widget === 'switch'" :value="value === true" :disabled="disabled" :aria-label="label" class="widget-toggle" role="switch" :tabindex="disabled ? -1 : 0" :aria-checked="value === true" :aria-disabled="disabled" @keydown.space.prevent="toggleBoolean" @keydown.enter.prevent="toggleBoolean" @change="emit('change', $event)" />
    <Checkbox v-else-if="config.widget === 'checkbox'" :checked="value === true" :disabled="disabled" :aria-label="label" class="widget-toggle" role="checkbox" :tabindex="disabled ? -1 : 0" :aria-checked="value === true" :aria-disabled="disabled" @keydown.space.prevent="toggleBoolean" @keydown.enter.prevent="toggleBoolean" @change="emit('change', $event)" />
    <div v-else-if="config.widget === 'color-picker'">
        <ColorPicker :value="color(value) ? value : '#0052d9'" :disabled="disabled" format="HEX" enable-alpha @change="emit('change', $event)" />
        <Input :value="typeof value === 'string' ? value : ''" :label="label" :name="config.id" :disabled="disabled" @change="(next) => emit('change', String(next))" />
    </div>
    <Segmented v-else-if="config.widget === 'segmented'" :value="current" :options="[...options]" :disabled="disabled" @change="emit('change', $event.value)" />
    <div v-else-if="config.widget === 'cascade-select'">
        <RadioGroup v-for="(level, index) in cascade" :key="index" :value="level.value" :aria-label="label + ' ' + (index + 1)" @change="chooseBranch(index, $event)">
            <Radio v-for="option in level.options" :key="option.value" :value="option.value" :label="option.label" :disabled="disabled || option.disabled" />
        </RadioGroup>
    </div>
    <div v-else-if="config.widget === 'tree-select'" class="widget-tree" :role="multiple ? 'group' : 'radiogroup'" :aria-label="label">
        <template v-for="item in tree" :key="item.option.value">
            <span v-if="item.option.children?.length" class="widget-tree-heading" :style="{ paddingInlineStart: 16 * item.depth + 'px' }">{{ item.option.label }}</span>
            <Button v-else variant="text" block :role="multiple ? 'checkbox' : 'radio'" :aria-checked="multiple ? selected.includes(item.option.value) : current === item.option.value" :disabled="disabled || item.disabled" :style="{ paddingInlineStart: 16 * item.depth + 'px' }" @click="toggle(item.option.value)">{{ item.option.label }} {{ item.option.description }} {{ item.option.reason }}</Button>
        </template>
    </div>
    <div v-else-if="config.widget === 'tag-select'" class="widget-options">
        <CheckTag v-for="option in options" :key="option.value" :checked="multiple ? selected.includes(option.value) : current === option.value" :disabled="disabled || option.disabled" role="button" :aria-pressed="multiple ? selected.includes(option.value) : current === option.value" :tabindex="disabled || option.disabled ? -1 : 0" @keydown.enter.prevent="!disabled && !option.disabled && toggle(option.value)" @keydown.space.prevent="!disabled && !option.disabled && toggle(option.value)" @change="toggle(option.value)">{{ option.label }}</CheckTag>
    </div>
    <template v-else-if="combo.variant === 'wheel'">
        <Picker :value="wheelValue" :columns="[wheelOptions]" :cancel-btn="false" :confirm-btn="false" @pick="chooseWheel"
            ><template #header><span /></template
        ></Picker>
        <div class="widget-options" :aria-label="label">
            <Button v-for="option in options" :key="option.value" variant="outline" :disabled="disabled || option.disabled" :aria-pressed="current === option.value" @click="toggle(option.value)">{{ option.label }}</Button>
        </div>
    </template>

    <div v-else-if="combo.variant === 'action-sheet' || combo.variant === 'list'" class="widget-options" :aria-label="label">
        <Button v-for="option in options" :key="option.value" block variant="text" :aria-pressed="current === option.value" :disabled="disabled || option.disabled" @click="toggle(option.value)">{{ option.label }} {{ option.description }} {{ option.reason }}</Button>
    </div>
    <CheckboxGroup v-else-if="multiple" :value="selected" :disabled="disabled" :aria-label="label" @change="emit('change', $event)">
        <Checkbox v-for="option in options" :key="option.value" :value="option.value" :label="option.label" :disabled="option.disabled" />
    </CheckboxGroup>
    <RadioGroup v-else :value="current" :disabled="disabled" :aria-label="label" @change="emit('change', $event)">
        <Radio v-for="option in options" :key="option.value" :value="option.value" :label="option.label" :disabled="option.disabled" />
    </RadioGroup>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Button, Checkbox, CheckboxGroup, CheckTag, ColorPicker, Input, Picker, Radio, RadioGroup, Segmented, Switch } from 'tdesign-mobile-vue'
import { array, color, flattenChoices, scalar } from '../core/values'
import type { FieldProps } from './field'
import type { Choice, Scalar } from '../core/contracts'

const props = defineProps<FieldProps>()
const emit = defineEmits<{ change: [value: unknown]; invalid: []; search: [value: string] }>()
const options = computed(() => ('options' in props.config.props ? props.config.props.options : []))
const tree = computed(() => (props.config.widget === 'tree-select' ? flattenChoices(options.value) : []))
const multiple = computed(() => ['multi-select', 'checkbox-group'].includes(props.config.widget) || ('multiple' in props.config.props && props.config.props.multiple))
const selected = computed(() => (array(scalar)(props.value) ? props.value : []))
const current = computed(() => (scalar(props.value) ? props.value : undefined))
const cascade = computed(() => {
    const levels: { options: readonly Choice[]; value: Scalar | undefined }[] = []
    let nodes = options.value
    for (let level = 0; nodes.length && level < 9; level++) {
        const value = selected.value[level]
        levels.push({ options: nodes, value })
        nodes = nodes.find((option) => option.value === value)?.children ?? []
    }
    return levels
})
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
function chooseBranch(index: number, value: unknown) {
    const option = cascade.value[index]?.options.find((item) => item.value === value)
    if (!option || option.disabled || props.disabled) return
    emit('change', [...selected.value.slice(0, index), option.value])
}
</script>

<style scoped>
.widget-tree-heading {
    display: block;
    padding-block: 8px;
    font-weight: 650;
}
.widget-tree button {
    justify-content: flex-start;
    min-height: 44px;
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
