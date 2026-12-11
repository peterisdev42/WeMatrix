<template>
    <div v-if="available.length" tabindex="0" role="group" :aria-label="runtime.adapters.value.translate('cdp.swipeActions')" @click.capture="tap" @touchcancel.capture="cancel" @keydown="keyboard">
        <SwipeCell :opened="open" :disabled="disabled" @change="change" @dragstart="canceled = false" @dragend="gestureEnd">
            <slot />
            <template #right>
                <div class="cdp-swipe-actions" :inert="!open" :aria-hidden="!open ? true : undefined">
                    <Button v-for="option in available" :key="option.actionId" :theme="option.confirmation ? 'danger' : 'primary'" shape="square" @click.stop="action(option)">{{ resolveValue(option.label) }}</Button>
                </div>
            </template>
        </SwipeCell>
    </div>
    <slot v-else />
</template>

<script setup lang="ts">
import { computed, nextTick, onUnmounted } from 'vue'
import { Button, SwipeCell } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import type { ActionOption, NavigationTarget } from '../runtime/actions'
import { useSwipeGroup } from './swipe-context'

const props = defineProps<{ id: string; actions: readonly ActionOption[]; equivalent: NavigationTarget; disabled?: boolean }>()
const emit = defineEmits<{ action: [option: ActionOption] }>()
const runtime = useRuntime()
const active = useSwipeGroup()
const open = computed(() => active.value === props.id)
const available = computed(() => props.actions.filter((action) => !resolveValue(action.disabled ?? false) && runtime.actionAvailable(action.actionId)))
let suppressUntil = 0
let canceled = false

function close() {
    if (open.value) active.value = undefined
}
function change(value?: string) {
    if (value !== 'right') {
        close()
        return
    }
    active.value = props.id
    if (canceled) void nextTick(close)
}
function cancel() {
    canceled = true
    suppressUntil = Date.now() + 400
    void nextTick(close)
}
function tap(event: MouseEvent) {
    if (event.target instanceof Element && event.target.closest('.cdp-swipe-actions')) return

    if (!open.value && Date.now() > suppressUntil) return
    event.stopPropagation()
    event.preventDefault()
    close()
}
function gestureEnd() {
    suppressUntil = Date.now() + 400
}
function keyboard(event: KeyboardEvent) {
    if (event.key === 'Escape' && open.value) {
        event.preventDefault()
        close()
    }
    if ((event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) && available.value.length && !props.disabled) {
        event.preventDefault()
        void runtime.adapters.value.navigation.navigate(props.equivalent)
    }
}
function action(option: ActionOption) {
    close()
    emit('action', option)
}
onUnmounted(close)
</script>

<style scoped>
.cdp-swipe-actions {
    height: 100%;
    display: flex;
}
.cdp-swipe-actions :deep(.t-button) {
    height: 100%;
    border-radius: 0;
}
</style>
