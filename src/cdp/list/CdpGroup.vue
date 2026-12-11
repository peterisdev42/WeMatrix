<template>
    <section class="cdp-group">
        <CellGroup :title="resolveValue(title)" theme="card">
            <template #title>
                <h2 class="cdp-group__title">{{ resolveValue(title) }}</h2>
                <p v-if="description" class="cdp-group__description">{{ resolveValue(description) }}</p>
            </template>
            <slot />
        </CellGroup>
    </section>
</template>

<script setup lang="ts">
import { CellGroup } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import type { LocalText } from '../core/values'

defineProps<{ title: LocalText; description?: LocalText }>()
</script>

<style scoped>
.cdp-group__title {
    margin: 0;
    font-size: inherit;
    font-weight: 600;
}
.cdp-group__description {
    margin: 4px 0 0;
}
</style>
