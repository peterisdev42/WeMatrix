<template>
    <div ref="root" class="segmented-control" role="radiogroup" :aria-label="label" @keydown="keydown">
        <t-segmented block :options="options" :value="value" @change="change($event.value)" />
    </div>
</template>

<script setup lang="ts">
import { computed, h, nextTick, useTemplateRef } from 'vue'

const props = defineProps<{ value: string; label: string; options: readonly { value: string; label: string; disabled?: boolean }[] }>()
const emit = defineEmits<{ change: [value: string] }>()
const root = useTemplateRef('root')
const options = computed(() =>
    props.options.map((option) => ({
        ...option,
        label: () =>
            h(
                'button',
                {
                    type: 'button',
                    role: 'radio',
                    'aria-checked': option.value === props.value,
                    tabindex: option.value === props.value ? 0 : -1,
                    disabled: option.disabled,
                },
                option.label,
            ),
    })),
)

function change(value: string | number) {
    if (typeof value === 'string' && props.options.some((option) => option.value === value && !option.disabled)) emit('change', value)
}

function keydown(event: KeyboardEvent) {
    const available = props.options.filter((option) => !option.disabled)
    const current = available.findIndex((option) => option.value === props.value)
    if (current < 0) return
    const direction = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : undefined
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? available.length - 1 : direction === undefined ? undefined : (current + direction + available.length) % available.length
    if (next === undefined) return
    event.preventDefault()
    change(available[next]!.value)
    void nextTick(() => root.value?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus())
}
</script>

<style scoped>
.segmented-control :deep(.t-segmented__item) {
    min-width: 0;
    flex: 1;
}
.segmented-control :deep(button) {
    font: inherit;
    color: inherit;
    background: transparent;
    border: 0;
    cursor: pointer;
    padding: 4px 0;
}
</style>
