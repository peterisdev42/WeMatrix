<template>
    <div ref="root" class="cdp-collapse">
        <Collapse :value="expanded" @change="change">
            <CollapsePanel :value="widget.id" :header="() => h('span', [h('span', title), desc ? h('span', { class: 'cdp-collapse__description' }, desc) : null])" :header-left-icon="widget.icon ? () => widget.icon && h(icons[widget.icon], { 'aria-hidden': 'true' }) : undefined" :disabled="disabled" :expand-icon="!disabled">
                <p v-if="'text' in value">{{ value.text }}</p>
                <dl v-else>
                    <template v-for="(item, index) in value.items" :key="index">
                        <dt>{{ item.label }}</dt>
                        <dd>{{ item.value }}</dd>
                    </template>
                </dl>
            </CollapsePanel>
        </Collapse>
    </div>
</template>

<script setup lang="ts">
import { computed, h, onMounted, onUnmounted, shallowRef, useTemplateRef, watch } from 'vue'
import { Collapse, CollapsePanel } from 'tdesign-mobile-vue'
import { icons } from '@/icons'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import type { WidgetConfig } from './types'
import { useCellDescription } from '../list/group-context'

const props = defineProps<{ widget: WidgetConfig<'readonly-collapse'> }>()
const runtime = useRuntime()
const root = useTemplateRef<HTMLElement>('root')
const value = computed(() => props.widget.binding.read())
const title = computed(() => runtime.title(props.widget))
const describe = useCellDescription(() => title.value)
const desc = computed(() => describe(resolveValue(props.widget.description ?? '')))
const disabled = computed(() => resolveValue(props.widget.disabled ?? false) || !resolveValue(props.widget.binding.available ?? true) || resolveValue(props.widget.binding.readonly ?? false))
const expanded = shallowRef<Array<string | number>>(props.widget.defaultExpanded ? [props.widget.id] : [])
let header: HTMLElement | null = null
function key(event: KeyboardEvent) {
    if (!disabled.value && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault()
        header?.click()
    }
}
onMounted(() => {
    header = root.value?.querySelector('.t-collapse-panel__header') ?? null
    header?.setAttribute('role', 'button')
    updateAvailability()
    header?.setAttribute('aria-expanded', String(expanded.value.includes(props.widget.id)))
    header?.addEventListener('keydown', key)
})
onUnmounted(() => header?.removeEventListener('keydown', key))
function updateAvailability() {
    header?.setAttribute('tabindex', disabled.value ? '-1' : '0')
    header?.setAttribute('aria-disabled', String(disabled.value))
}
watch(disabled, updateAvailability)
function change(next: Array<string | number>) {
    expanded.value = next
    header?.setAttribute('aria-expanded', String(next.includes(props.widget.id)))
}
</script>

<style scoped>
.cdp-collapse :deep(.cdp-collapse__description) {
    display: block;
    margin-top: 4px;
    color: var(--td-text-color-secondary);
    font: var(--td-cell-description-font, var(--td-font-body-medium));
}
.cdp-collapse :deep(.t-collapse-panel__header:focus-visible) {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
.cdp-collapse p,
.cdp-collapse dl {
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}
.cdp-collapse dd {
    margin: 0 0 4px;
}
</style>
