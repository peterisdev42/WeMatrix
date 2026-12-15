<template>
    <header ref="root" class="cdp-navbar">
        <Navbar :left-arrow="config.back !== false" :title="resolveValue(config.title)" :title-max-length="config.titleMaxLength" :right="config.right ? rightNode : undefined" :fixed="false" @left-click="back" @right-click="action" />
    </header>
</template>

<script setup lang="ts">
import { computed, h, onMounted, onUnmounted, useTemplateRef, watch } from 'vue'
import { Navbar } from 'tdesign-mobile-vue'
import { LoadingIcon } from 'tdesign-icons-vue-next'
import { showToast } from '@/feedback'
import { icons } from '@/icons'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import { useOperation } from '../runtime/operation'
import type { NavbarConfig } from './types'

const props = defineProps<{ config: NavbarConfig }>()
const runtime = useRuntime()
const { pending, error, run, cancel } = useOperation()
const root = useTemplateRef<HTMLElement>('root')
const backLabel = computed(() => runtime.adapters.value.translate('cdp.back'))
let backRegion: HTMLElement | null = null

function back() {
    const config = props.config.back
    if (config !== false) void runtime.adapters.value.navigation.back(config?.fallback)
}

function key(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    back()
}

onMounted(() => {
    const heading = root.value?.querySelector('.t-navbar__center-title')
    heading?.setAttribute('role', 'heading')
    heading?.setAttribute('aria-level', '1')
    if (props.config.back === false) return
    backRegion = root.value?.querySelector('.t-navbar__left') ?? null
    backRegion?.setAttribute('role', 'button')
    backRegion?.setAttribute('tabindex', '0')
    backRegion?.setAttribute('aria-label', backLabel.value)
    backRegion?.addEventListener('keydown', key)
})
watch(backLabel, (name) => backRegion?.setAttribute('aria-label', name))
watch(() => props.config.right, cancel)
onUnmounted(() => backRegion?.removeEventListener('keydown', key))

const pendingRight = computed(() => {
    const right = props.config.right
    return pending.value || Boolean(right && (resolveValue(right.pending ?? false) || runtime.forms.get(right.actionId)?.pending()))
})
const disabled = computed(() => {
    const right = props.config.right
    return right === undefined || pendingRight.value || resolveValue(right.disabled ?? false) || !runtime.actionAvailable(right.actionId)
})

function rightNode() {
    const right = props.config.right
    if (!right) return null
    const name = resolveValue(right.kind === 'icon' ? right.ariaLabel : right.label)
    return h(
        'button',
        {
            type: 'button',
            class: 'cdp-navbar-button',
            disabled: disabled.value,
            'aria-label': name,
            'aria-busy': pendingRight.value,
        },
        pendingRight.value ? [h(LoadingIcon, { class: 'cdp-loading-icon', size: '20px', 'aria-hidden': 'true' })] : right.kind === 'icon' ? [h(icons[right.icon], { 'aria-hidden': 'true' })] : name,
    )
}

async function action() {
    const right = props.config.right
    if (!right || disabled.value) return
    const form = runtime.forms.get(right.actionId)
    if (form) form.submit()
    else {
        const outcome = await run((signal) => runtime.action(right.actionId, signal))
        if (outcome?.ok) showToast(runtime.adapters.value.translate('cdp.actionDone'), 'success', 1400)
        else if (error.value) showToast(error.value, 'error', 1800)
    }
}
</script>

<style scoped>
.cdp-navbar :deep(.cdp-navbar-button) {
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    min-height: 44px;
    min-width: 44px;
    padding: 0 8px;
}
.cdp-navbar :deep(.cdp-navbar-button:disabled) {
    opacity: 0.55;
}
.cdp-navbar :deep(.cdp-navbar-button[aria-busy='true']) {
    opacity: 1;
}
.cdp-navbar :deep(.t-navbar__content) {
    display: grid;
    grid-template-columns: minmax(max-content, 1fr) minmax(0, auto) minmax(max-content, 1fr);
}
.cdp-navbar :deep(.t-navbar__left),
.cdp-navbar :deep(.t-navbar__right) {
    position: static;
    grid-row: 1;
}
.cdp-navbar :deep(.t-navbar__left) {
    grid-column: 1;
    justify-self: start;
}
.cdp-navbar :deep(.t-navbar__right) {
    grid-column: 3;
    justify-self: end;
}
.cdp-navbar :deep(.t-navbar__center),
.cdp-navbar :deep(.t-navbar__center-title) {
    min-width: 0;
}
.cdp-navbar :deep(.t-navbar__center) {
    grid-column: 2;
    grid-row: 1;
}
.cdp-navbar :deep(.t-navbar__center-title) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.cdp-navbar :deep(.cdp-navbar-button:focus-visible),
.cdp-navbar :deep(.t-navbar__left:focus-visible) {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
</style>
