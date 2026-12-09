<template>
    <t-dialog :visible="visible" role="dialog" aria-modal="true" :aria-label="title" tabindex="-1" :title="title" :cancel-btn="{ content: $t('common.cancel'), disabled: pending }" :confirm-btn="{ content: confirmLabel, disabled: pending, loading: pending }" :close-on-overlay-click="closeOnOverlay" destroy-on-close @opened="focusFirst" @confirm="emit('confirm')" @close="cancel" @keydown="handleKey">
        <template #content>
            <div ref="content"><slot /></div>
        </template>
    </t-dialog>
</template>

<script setup lang="ts">
import { onBeforeUnmount, useTemplateRef, watch } from 'vue'

const props = defineProps<{ visible: boolean; title?: string; confirmLabel: string; pending?: boolean; closeOnOverlay?: boolean }>()
const emit = defineEmits<{ cancel: []; confirm: [] }>()
const content = useTemplateRef<HTMLElement>('content')
const focusSelector = 'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex="0"]'

watch(content, focusFirst, { flush: 'post' })
watch(
    () => props.visible,
    (visible) => {
        if (!visible) releaseFocus()
    },
)
onBeforeUnmount(releaseFocus)

function releaseFocus() {
    const active = document.activeElement
    if (active instanceof HTMLElement && content.value?.closest('[role="dialog"]')?.contains(active)) active.blur()
}

function focusFirst() {
    const element = content.value
    if (!element || !props.visible) return
    const dialog = element.closest<HTMLElement>('[role="dialog"]')
    if (dialog?.contains(document.activeElement)) return
    const initial = element.querySelector<HTMLElement>('input:not([disabled]), textarea:not([disabled])') ?? dialog?.querySelector<HTMLElement>(focusSelector) ?? dialog
    initial?.focus()
}

function cancel() {
    if (!props.pending) emit('cancel')
}

function handleKey(event: KeyboardEvent) {
    if (event.key === 'Escape') {
        event.preventDefault()
        cancel()
        return
    }
    if (event.key !== 'Tab' || !(event.currentTarget instanceof HTMLElement)) return
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(focusSelector))
    const edge = event.shiftKey ? controls[0] : controls.at(-1)
    if (document.activeElement === edge) {
        event.preventDefault()
        const target = event.shiftKey ? controls.at(-1) : controls[0]
        target?.focus()
    }
}
</script>
