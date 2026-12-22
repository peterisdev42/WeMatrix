<template>
    <div ref="root" class="cdp-collapse" @keydown="key">
        <Collapse :value="expanded ? [id] : []" @change="expanded = $event.includes(id)">
            <CollapsePanel :value="id" :header="header" :header-left-icon="icon ? leftIcon : undefined" :disabled="disabled" :expand-icon="!disabled" destroy-on-collapse>
                <div :id="contentId"><slot /></div>
            </CollapsePanel>
        </Collapse>
    </div>
</template>

<script setup lang="ts">
import { h, useId, useTemplateRef, watchPostEffect } from 'vue'
import { Collapse, CollapsePanel } from 'tdesign-mobile-vue'
import { icons } from '@/icons'
import type { CdpIconName } from '../core/values'

const props = defineProps<{ id: string; title: string; description?: string; icon?: CdpIconName; disabled?: boolean }>()
const expanded = defineModel<boolean>({ required: true })
const root = useTemplateRef<HTMLElement>('root')
const contentId = useId()

const header = () => h('span', [
    props.title,
    props.description ? h('span', { class: 'cdp-collapse__description' }, props.description) : null,
])
const leftIcon = () => props.icon && h(icons[props.icon], { 'aria-hidden': 'true' })
const headerElement = () => root.value?.querySelector<HTMLElement>('.t-collapse-panel__header')
watchPostEffect(() => {
    const button = headerElement()
    if (!button) return
    button.setAttribute('role', 'button')
    button.tabIndex = props.disabled ? -1 : 0
    button.setAttribute('aria-disabled', String(Boolean(props.disabled)))
    button.setAttribute('aria-expanded', String(expanded.value))
    if (expanded.value) button.setAttribute('aria-controls', contentId)
    else button.removeAttribute('aria-controls')
})
function key(event: KeyboardEvent) {
    const button = headerElement()
    if (props.disabled || event.target !== button || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    button?.click()
}
</script>

<style scoped>
.cdp-collapse :deep(.cdp-collapse__description) {
    display: block;
    margin-top: 4px;
    color: var(--td-text-color-secondary);
    font: var(--td-cell-description-font, var(--td-font-body-medium));
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}
.cdp-collapse :deep(.t-collapse-panel__header:focus-visible) {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
</style>
