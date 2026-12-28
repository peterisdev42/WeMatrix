<script setup lang="ts">
import { useRoute } from 'vue-router'

const route = useRoute()

function setOutgoing(element: Element) {
    element.setAttribute('inert', '')
    element.setAttribute('aria-hidden', 'true')
}

function resetOutgoing(element: Element) {
    element.removeAttribute('inert')
    element.removeAttribute('aria-hidden')
}
</script>

<template>
    <Transition :name="route.meta.transition ?? 'page-instant'" :css="route.meta.transition === 'page-forward' || route.meta.transition === 'page-back'" @before-leave="setOutgoing" @leave-cancelled="resetOutgoing">
        <slot />
    </Transition>
</template>

<style scoped>
:slotted(.reference-page.page-forward-leave-active),
:slotted(.reference-page.page-back-leave-active) {
    position: absolute;
    inset: 0;
}
</style>
