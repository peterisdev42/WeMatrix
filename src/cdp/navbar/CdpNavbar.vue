<template>
    <header ref="root" class="cdp-navbar">
        <Navbar :left-arrow="true" :title="resolveValue(config.title)" :title-max-length="config.titleMaxLength" :right="config.right ? rightNode : undefined" :fixed="false" @left-click="back" @right-click="action" />
        <div v-if="error" role="alert" class="cdp-navbar__error">{{ error }}</div>
    </header>
</template>

<script setup lang="ts">
import { computed, h, onMounted, onUnmounted, useTemplateRef, watch } from 'vue'
import { Navbar } from 'tdesign-mobile-vue'
import { icons } from '@/icons'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import { useOperation } from '../runtime/operation'
import type { NavbarConfig } from './types'

const props = defineProps<{ config: NavbarConfig }>()
const runtime = useRuntime()
const { pending, error, run } = useOperation()
const root = useTemplateRef<HTMLElement>('root')
const backLabel = computed(() => runtime.adapters.value.translate('cdp.back'))
let backRegion: HTMLElement | null = null

function back() {
    void runtime.adapters.value.navigation.back(props.config.back?.fallback)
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
    backRegion = root.value?.querySelector('.t-navbar__left') ?? null
    backRegion?.setAttribute('role', 'button')
    backRegion?.setAttribute('tabindex', '0')
    backRegion?.setAttribute('aria-label', backLabel.value)
    backRegion?.addEventListener('keydown', key)
})
watch(backLabel, (name) => backRegion?.setAttribute('aria-label', name))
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
        right.kind === 'icon' ? [h(icons[right.icon], { 'aria-hidden': 'true' })] : name,
    )
}

function action() {
    const right = props.config.right
    if (!right || disabled.value) return
    const form = runtime.forms.get(right.actionId)
    if (form) form.submit()
    else void run((signal) => runtime.action(right.actionId, signal))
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
.cdp-navbar :deep(.cdp-navbar-button:focus-visible),
.cdp-navbar :deep(.t-navbar__left:focus-visible) {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
.cdp-navbar__error {
    color: var(--td-error-color);
    padding: 4px 16px;
}
</style>
