<template>
    <div v-if="hasActions" :tabindex="swipeEnabled ? 0 : undefined" :role="swipeEnabled ? 'group' : undefined" :aria-label="swipeEnabled ? runtime.adapters.value.translate('cdp.swipeActions') : undefined" @click.capture="tap" @touchcancel.capture="cancel" @keydown="keyboard">
        <SwipeCell class="cdp-swipe-cell" :opened="open" :disabled="!swipeEnabled" @change="change" @dragstart="canceled = false" @dragend="gestureEnd">
            <slot />
            <template v-if="swipeEnabled" #right>
                <div class="cdp-swipe-actions" :inert="!open" :aria-hidden="!open ? true : undefined">
                    <Button v-for="option in options" :key="option.actionId" :theme="option.confirmation ? 'danger' : 'primary'" :content="resolveValue(option.label)" :disabled="optionDisabled(option)" @click.stop="action(option)" />
                </div>
            </template>
        </SwipeCell>
    </div>
    <slot v-else />
</template>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, watch } from 'vue'
import { Button, SwipeCell } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import type { ActionOption, NavigationTarget } from '../runtime/actions'
import { useSwipeGroup } from './swipe-context'

const props = defineProps<{ id: string; actions: readonly ActionOption[]; equivalent: NavigationTarget; disabled?: boolean; busy?: boolean }>()
const emit = defineEmits<{ action: [option: ActionOption] }>()
const runtime = useRuntime()
const active = useSwipeGroup()
const identity = Symbol(props.id)
const open = computed(() => active.value === identity)
const optionDisabled = (action: ActionOption) => resolveValue(action.disabled ?? false)
const options = computed(() => props.actions.filter((action) => runtime.actionAvailable(action.actionId)))
const hasActions = computed(() => !props.disabled && options.value.some((action) => !optionDisabled(action)))
const swipeEnabled = computed(() => hasActions.value && !props.busy)
watch(swipeEnabled, (enabled) => {
    if (!enabled) close()
})
let suppressUntil = 0
let canceled = false

function close() {
    if (open.value) active.value = undefined
}
function change(value?: string) {
    if (!swipeEnabled.value || value !== 'right') {
        close()
        return
    }
    active.value = identity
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
    if ((event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) && swipeEnabled.value) {
        event.preventDefault()
        void runtime.adapters.value.navigation.navigate(props.equivalent)
    }
}
function action(option: ActionOption) {
    if (!swipeEnabled.value || optionDisabled(option) || !runtime.actionAvailable(option.actionId)) return
    close()
    emit('action', option)
}
onUnmounted(close)
</script>

<style scoped>
.cdp-swipe-cell :deep(.t-swipe-cell__right) {
    /* SwipeCell measures clientWidth on each gesture but also sets an inline width from the previous measurement. */
    min-width: max-content;
    max-width: max-content;
}
.cdp-swipe-actions {
    height: 100%;
    display: flex;
}
.cdp-swipe-actions :deep(.t-button) {
    flex: none;
    height: 100%;
    border-radius: 0;
}
</style>
