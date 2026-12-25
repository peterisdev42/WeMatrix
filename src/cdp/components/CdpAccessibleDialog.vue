<script setup lang="ts">
import { h, useId, watch, ref } from 'vue'
import type { TdDialogProps } from 'tdesign-mobile-vue/es/dialog/type'
import { trapTab } from './keyboard'

const props = defineProps<{
    visible: boolean
    title: string
    content?: TdDialogProps['content']
    focusEditor?: boolean
    dismissOnOverlay?: boolean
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
            class: 'cdp-dialog-heading',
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
            if (dialog.contains(document.activeElement)) return
            const editor = props.focusEditor ? dialog.querySelector<HTMLElement>('input:not(:disabled), textarea:not(:disabled)') : undefined
            const focus = editor ?? dialog.querySelector<HTMLElement>('button:not(:disabled)') ?? dialog
            focus.focus({ preventScroll: true })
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
    <t-dialog :visible="visible" class="cdp-accessible-dialog" :title="titleNode" :content="content" :cancel-btn="cancelBtn" :confirm-btn="confirmBtn" :button-layout="buttonLayout" :close-on-overlay-click="dismissOnOverlay && !busy" destroy-on-close @overlay-click="dismissOnOverlay && !busy && emit('cancel')" @cancel="!busy && emit('cancel')" @confirm="!busy && emit('confirm')">
        <template v-if="$slots.default" #default><slot /></template>
    </t-dialog>
</template>

<style scoped>
:global(.cdp-accessible-dialog) {
    max-width: calc(100vw - 2 * var(--td-spacer-2, 16px));
}
:global(.cdp-dialog-heading) {
    margin: 0;
    font: inherit;
}
</style>
