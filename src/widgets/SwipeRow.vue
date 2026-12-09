<template>
    <t-swipe-cell :key="gestureRevision" :opened="open" :disabled="!actions.length" @change="emit('open', $event === 'right')" @dragstart="startGesture" @dragend="finishGesture" @touchcancel="close">
        <div @click.capture="suppressSwipeClick"><slot /></div>
        <template v-if="props.actions.length" #right>
            <div class="swipe-actions" :aria-hidden="!open">
                <t-button v-for="action in actions" :key="action.id" :theme="action.danger ? 'danger' : 'primary'" :tabindex="open ? 0 : -1" @click.stop="select(action.id)">{{ action.label }}</t-button>
            </div>
        </template>
    </t-swipe-cell>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue'

const props = defineProps<{ open: boolean; actions: readonly { id: string; label: string; danger?: boolean }[] }>()
const emit = defineEmits<{ open: [value: boolean]; action: [id: string] }>()
const dragging = shallowRef(false)
const gestureRevision = shallowRef(0)
let gestureEnd = 0

function finishGesture() {
    dragging.value = false
    gestureEnd = performance.now()
}

function close() {
    gestureRevision.value++
    finishGesture()
    emit('open', false)
}

function startGesture() {
    dragging.value = true
    emit('open', false)
}

function select(id: string) {
    emit('open', false)
    emit('action', id)
}

function suppressSwipeClick(event: MouseEvent) {
    if (dragging.value || (event.detail > 0 && performance.now() - gestureEnd < 300)) {
        event.preventDefault()
        event.stopPropagation()
        gestureEnd = 0
    }
}
</script>

<style scoped>
.swipe-actions {
    display: flex;
    height: 100%;
}
.swipe-actions :deep(button) {
    height: 100%;
    flex: none;
    padding-inline: 10px;
    border-radius: 0;
}
</style>
