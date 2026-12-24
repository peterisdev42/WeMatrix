<script setup lang="ts">
import { h, shallowRef, watchPostEffect } from 'vue'
import { Cell, CellGroup, Segmented } from 'tdesign-mobile-vue'
import type { SegmentedItem } from 'tdesign-mobile-vue/es/segmented/type'

const props = defineProps<{ label: string; options: SegmentedItem[] }>()
const value = defineModel<string | number>({ required: true })
const controlRef = shallowRef<InstanceType<typeof Segmented> | null>(null)
const tabs = () => Array.from(controlRef.value?.$el.querySelectorAll('.t-segmented__item') ?? []) as HTMLElement[]
const control = () => h(Segmented, {
    ref: (instance) => { controlRef.value = instance as InstanceType<typeof Segmented> | null },
    role: 'tablist',
    'aria-label': props.label,
    options: props.options,
    value: value.value,
    block: true,
    onChange: (event) => { value.value = event.value },
    onKeydown: keyboard,
})

watchPostEffect(() => {
    for (const [index, item] of props.options.entries()) {
        const tab = tabs()[index]
        if (!tab) continue
        const selected = value.value === item.value
        tab.setAttribute('role', 'tab')
        tab.setAttribute('aria-selected', String(selected))
        tab.setAttribute('aria-disabled', String(Boolean(item.disabled)))
        tab.tabIndex = selected && !item.disabled ? 0 : -1
    }
})

function keyboard(event: KeyboardEvent) {
    const items = props.options.filter((item) => !item.disabled)
    const index = items.findIndex((item) => item.value === value.value)
    const next = event.key === 'Home' ? items[0]
        : event.key === 'End' ? items.at(-1)
        : event.key === 'ArrowLeft' ? items[(index - 1 + items.length) % items.length]
        : event.key === 'ArrowRight' ? items[(index + 1) % items.length]
        : undefined
    if (!next) return
    event.preventDefault()
    value.value = next.value
    tabs()[props.options.indexOf(next)]?.focus()
}
</script>

<template>
    <CellGroup theme="card" class="cdp-segmented-bar">
        <Cell :title="control" :bordered="false" />
    </CellGroup>
</template>

<style scoped>
.cdp-segmented-bar {
    margin-block-start: var(--td-spacer-2, 16px);
}
.cdp-segmented-bar :deep(.t-cell__title) {
    min-width: 0;
}
.cdp-segmented-bar :deep(.t-segmented) {
    overflow-x: auto;
    overscroll-behavior-inline: contain;
}
.cdp-segmented-bar :deep(.t-segmented__group) {
    min-width: max-content;
}
.cdp-segmented-bar :deep(.t-segmented__item) {
    flex: 1 0 auto;
    padding-inline: var(--td-spacer, 8px);
}
</style>
