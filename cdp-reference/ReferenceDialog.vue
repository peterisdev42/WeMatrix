<script setup lang="ts">
import { h, useId, watch, ref } from 'vue'
import type { TdDialogProps } from 'tdesign-mobile-vue/es/dialog/type'
import { trapTab } from './navigation'

const props = defineProps<{
    visible: boolean
    title: string
    content?: string
    cancelBtn?: TdDialogProps['cancelBtn']
    confirmBtn: TdDialogProps['confirmBtn']
    buttonLayout?: TdDialogProps['buttonLayout']
    busy?: boolean
}>()
const emit = defineEmits<{ cancel: []; confirm: [] }>()
const heading = ref<HTMLElement>()
const headingId = useId()
const titleNode = () =>
    h(
        'h2',
        {
            id: headingId,
            ref: (element: unknown) => {
                heading.value = element instanceof HTMLElement ? element : undefined
            },
        },
        props.title,
    )

watch(
    [() => props.visible, heading],
    ([visible, label], _, cleanup) => {
        const dialog = visible ? label?.closest<HTMLElement>('.t-dialog') : undefined
        if (!dialog) return
        dialog.setAttribute('role', 'dialog')
        dialog.setAttribute('aria-modal', 'true')
        dialog.setAttribute('aria-labelledby', headingId)
        dialog.tabIndex = -1
        // A destroy-on-close Dialog mounts one tick before its Popup is displayed.
        const frame = requestAnimationFrame(() => {
            const focus = dialog.querySelector<HTMLElement>('button:not(:disabled)') ?? dialog
            if (!dialog.contains(document.activeElement)) focus.focus({ preventScroll: true })
        })

        function keyboard(event: KeyboardEvent) {
            if (event.key === 'Escape' && !event.isComposing) {
                event.preventDefault()
                if (!props.busy) emit('cancel')
            }
            trapTab(event, dialog ?? null)
        }
        dialog.addEventListener('keydown', keyboard)
        cleanup(() => {
            cancelAnimationFrame(frame)
            dialog.removeEventListener('keydown', keyboard)
        })
    },
    { flush: 'post' },
)
</script>

<template>
    <t-dialog :visible="visible" class="reference-layer reference-dialog" :title="titleNode" :content="content" :cancel-btn="cancelBtn" :confirm-btn="confirmBtn" :button-layout="buttonLayout" destroy-on-close @cancel="!busy && emit('cancel')" @confirm="!busy && emit('confirm')" />
</template>
