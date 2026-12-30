<template>
    <CdpNavbarView class="cdp-navbar" :title="resolveValue(config.title)" :title-max-length="config.titleMaxLength" :root="config.back === false" :back-label="t('cdp.back')" :back="back" :action="rightLabel" :action-icon="rightIcon" :busy="pendingRight" :disabled="disabled && !pendingRight" @action="action" />
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import CdpNavbarView from '../components/CdpNavbarView.vue'
import { showToast } from '@/feedback'
import { icons } from '@/icons'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import { useOperation } from '../runtime/operation'
import type { NavbarConfig } from './types'

const props = defineProps<{ config: NavbarConfig }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const { pending, failure, run, cancel } = useOperation()

function back() {
    const config = props.config.back
    if (config !== false && !runtime.closeFormLayer()) void runtime.adapters.value.navigation.back(config?.fallback)
}

watch([
    () => props.config.right?.actionId,
    () => props.config.right?.kind,
    () => props.config.right?.kind === 'icon' ? props.config.right.icon : undefined,
    () => resolveValue(props.config.right?.disabled ?? false),
], cancel, { flush: 'sync' })

const pendingRight = computed(() => {
    const right = props.config.right
    return pending.value || Boolean(right && (resolveValue(right.pending ?? false) || runtime.forms.get(right.actionId)?.pending()))
})
const disabled = computed(() => {
    const right = props.config.right
    return right === undefined || pendingRight.value || resolveValue(right.disabled ?? false) || !runtime.actionAvailable(right.actionId)
})

const rightLabel = computed(() => {
    const right = props.config.right
    return right && resolveValue(right.kind === 'icon' ? right.ariaLabel : right.label)
})
const rightIcon = computed(() => props.config.right?.kind === 'icon' ? icons[props.config.right.icon] : undefined)

async function action() {
    const right = props.config.right
    if (!right || disabled.value) return
    const form = runtime.forms.get(right.actionId)
    if (form) form.submit()
    else {
        let actionSignal: AbortSignal | undefined
        const outcome = await run((signal) => {
            actionSignal = signal
            return runtime.action(right.actionId, signal)
        })
        if (actionSignal?.aborted) return
        if (outcome?.ok) showToast(runtime.adapters.value.translate('cdp.actionDone'), 'success', 1400)
        else runtime.reportFailure(failure.value)
    }
}
</script>
