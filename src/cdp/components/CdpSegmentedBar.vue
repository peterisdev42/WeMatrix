<script setup lang="ts">
import { shallowRef, watchPostEffect } from 'vue'
import { Segmented } from 'tdesign-mobile-vue'
import type { SegmentedItem } from 'tdesign-mobile-vue/es/segmented/type'

const props = defineProps<{ label: string; options: SegmentedItem[] }>()
const value = defineModel<string | number>({ required: true })
const controlRef = shallowRef<InstanceType<typeof Segmented> | null>(null)
const tabs = () => Array.from(controlRef.value?.$el.querySelectorAll('.t-segmented__item') ?? []) as HTMLElement[]
const available = () => props.options.filter((item) => !item.disabled)

watchPostEffect(() => {
    for (const [index, item] of props.options.entries()) {
        const tab = tabs()[index]
        if (!tab) continue
        const selected = value.value === item.value
        tab.setAttribute('role', 'tab')
        tab.setAttribute('aria-selected', String(selected))
        tab.setAttribute('aria-disabled', String(Boolean(item.disabled)))
        const active = available().find((option) => option.value === value.value) ?? available()[0]
        tab.tabIndex = active === item ? 0 : -1
    }
})

function keyboard(event: KeyboardEvent) {
    const items = available()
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
    <Segmented ref="controlRef" class="cdp-segmented-bar" role="tablist" :aria-label="label" :options="options" :value="value" :disabled="!available().length" block @change="value = $event.value" @keydown="keyboard" />
</template>

<style scoped>
.cdp-segmented-bar {
    width: auto;
    margin: var(--td-spacer-2, 16px) var(--td-spacer-2, 16px) 0;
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
