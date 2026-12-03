<template>
    <Popup
        :visible="true"
        :placement="placement"
        attach="body"
        :show-overlay="!page"
        :prevent-scroll-through="true"
        :close-on-overlay-click="!pending"
        :destroy-on-close="true"
        @visible-change="
            (visible) => {
                if (!visible && !pending) emit('cancel')
            }
        "
    >
        <section ref="panel" class="widget-editor" :class="{ 'widget-editor-page': page }" role="dialog" aria-modal="true" :aria-labelledby="requestId + '-title'" tabindex="-1" @keydown="onKey">
            <h2 :id="requestId + '-title'">{{ label }}</h2>
            <div class="widget-editor-body"><slot /></div>
            <footer class="widget-editor-actions">
                <Button variant="outline" :disabled="pending" @click="emit('cancel')">{{ $t('widgets.cancel') }}</Button>
                <Button v-if="!menu" :theme="destructive ? 'danger' : 'primary'" :disabled="pending || invalid" @click="emit('confirm')">{{ $t('widgets.confirm') }}</Button>
            </footer>
        </section>
    </Popup>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, useTemplateRef, watch } from 'vue'
import { Button, Popup } from 'tdesign-mobile-vue'
import type { Editor } from '../core/contracts'
const props = defineProps<{ requestId: string; label: string; editor: Editor; pending: boolean; invalid: boolean; destructive?: boolean; menu?: boolean }>()
const emit = defineEmits<{ cancel: []; confirm: [] }>()
const panel = useTemplateRef<HTMLElement>('panel')
const page = computed(() => props.editor === 'page')
const placement = computed(() => (props.editor === 'sheet' ? 'bottom' : 'center'))
const active = document.activeElement instanceof HTMLElement ? document.activeElement : undefined

function onKey(event: KeyboardEvent) {
    if (event.key === 'Escape') {
        event.preventDefault()
        if (!props.pending) emit('cancel')
    }
    if (event.key !== 'Tab' || !panel.value) return
    const elements = [...panel.value.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]):not([type=hidden]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex="0"]')].filter((item) => item.getClientRects().length)
    const first = elements[0]
    const last = elements[elements.length - 1]
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.value)) {
        event.preventDefault()
        last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
    }
}
watch(panel, (element) => element?.focus(), { flush: 'post' })
onBeforeUnmount(() => {
    void nextTick(() => {
        if (active?.isConnected) active.focus()
    })
})
</script>

<style scoped>
.widget-editor {
    display: flex;
    flex-direction: column;
    gap: 12px;
    color: var(--ink);
    width: min(92vw, 560px);
    max-height: 85dvh;
    min-width: 0;
    padding: 20px;
    box-sizing: border-box;
    background: var(--surface);
}
.widget-editor-page {
    min-height: 100dvh;
    min-width: 100vw;
    border-radius: 0;
}
.widget-editor h2 {
    margin: 0;
    font-size: 1.125rem;
    overflow-wrap: anywhere;
}
.widget-editor-body {
    overflow-y: auto;
    min-height: 0;
}
.widget-editor-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
}
</style>
