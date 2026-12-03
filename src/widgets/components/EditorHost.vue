<template>
    <Dialog v-if="editor === 'dialog'" visible class="widget-native-dialog" :title="label" :close-on-overlay-click="!pending" :cancel-btn="{ content: $t('widgets.cancel'), disabled: pending }" :confirm-btn="{ content: $t('widgets.confirm'), disabled: pending || invalid, theme: destructive ? 'danger' : 'primary' }" @cancel="emit('cancel')" @close="emit('cancel')" @confirm="emit('confirm')">
        <template #content
            ><div ref="content"><slot /></div
        ></template>
    </Dialog>
    <Popup
        v-else
        visible
        :placement="editor === 'sheet' ? 'bottom' : 'center'"
        :show-overlay="editor !== 'page'"
        :close-on-overlay-click="!pending"
        @visible-change="
            (visible) => {
                if (!visible && !pending) emit('cancel')
            }
        "
    >
        <section ref="content" class="widget-editor" :class="{ 'widget-editor-page': editor === 'page' }" role="dialog" aria-modal="true" :aria-label="label" tabindex="-1">
            <h2>{{ label }}</h2>
            <div class="widget-editor-body"><slot /></div>
            <footer class="widget-editor-actions">
                <Button variant="outline" :disabled="pending" @click="emit('cancel')">{{ $t('widgets.cancel') }}</Button>
                <Button :theme="destructive ? 'danger' : 'primary'" :disabled="pending || invalid" @click="emit('confirm')">{{ $t('widgets.confirm') }}</Button>
            </footer>
        </section>
    </Popup>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, useTemplateRef, watch } from 'vue'
import { Button, Dialog, Popup } from 'tdesign-mobile-vue'
import type { Editor } from '../core/contracts'

const props = defineProps<{ requestId: string; label: string; editor: Editor; pending: boolean; invalid: boolean; destructive?: boolean }>()
const emit = defineEmits<{ cancel: []; confirm: [] }>()
const content = useTemplateRef<HTMLElement>('content')
const active = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
watch(
    content,
    (element, _, cleanup) => {
        if (!element) return
        // Dialog applies its public class prop to its surface rather than forwarding role or tabindex.
        const dialog = element.closest<HTMLElement>('.widget-native-dialog') ?? element
        dialog.setAttribute('role', 'dialog')
        dialog.setAttribute('aria-modal', 'true')
        dialog.setAttribute('aria-label', props.label)
        dialog.tabIndex = -1
        dialog.focus()
        function keys(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                event.preventDefault()
                if (!props.pending) emit('cancel')
            }
            if (event.key !== 'Tab') return
            const items = [...dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]):not([type=hidden]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex="0"]')].filter((item) => item.getClientRects().length)
            const first = items[0]
            const last = items[items.length - 1]
            if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
                event.preventDefault()
                last?.focus()
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault()
                first?.focus()
            }
        }
        dialog.addEventListener('keydown', keys)
        cleanup(() => dialog.removeEventListener('keydown', keys))
    },
    { flush: 'post' },
)
onBeforeUnmount(() => {
    void nextTick(() => {
        if (active?.isConnected) active.focus()
    })
})
</script>

<style scoped>
.widget-editor {
    display: grid;
    gap: 12px;
    width: min(92vw, 560px);
    max-height: 85dvh;
    padding: 16px;
    box-sizing: border-box;
    background: var(--surface);
    color: var(--ink);
}
.widget-editor-page {
    min-width: 100vw;
    min-height: 100dvh;
    grid-template-rows: auto minmax(0, 1fr) auto;
}
.widget-editor h2 {
    margin: 0;
    font-size: 1.125rem;
}
.widget-editor-body {
    overflow: auto;
    min-height: 0;
}
.widget-editor-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}
</style>
