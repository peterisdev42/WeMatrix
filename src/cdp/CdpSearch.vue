<template>
    <Search ref="native" v-keyboard-focus class="cdp-search cdp-keyboard-focus" v-model="query" :placeholder="resolveValue(config.placeholder ?? config.label)" :clearable="config.clearable ?? true" clear-trigger="always" @change="config.onChange?.($event)" @submit="config.onSubmit?.(query)" @keydown="activateClear" @clear="focusSearch" />
</template>

<script setup lang="ts">
import { useTemplateRef, watchPostEffect } from 'vue'
import { Search } from 'tdesign-mobile-vue'
import type { PageConfig } from './core/page'
import { resolveValue } from './core/values'
import { vKeyboardFocus } from './components/keyboard-focus'
import { useRuntime } from './runtime/context'

const props = defineProps<{ config: NonNullable<PageConfig['search']> }>()
const query = defineModel<string>({ required: true })
const native = useTemplateRef('native')
const runtime = useRuntime()
watchPostEffect(() => {
    const root = native.value?.$el as HTMLElement | undefined
    root?.querySelector('input')?.setAttribute('aria-label', resolveValue(props.config.label))
    // 1.17.2 renders its native clear affordance as a pointer-only span.
    const clear = query.value && root?.querySelector<HTMLElement>('.t-search__clear')
    if (!clear) return
    clear.tabIndex = 0
    clear.setAttribute('role', 'button')
    clear.setAttribute('aria-label', runtime.adapters.value.translate('cdp.clearSearch'))
})

function focusSearch() {
    const root = native.value?.$el as HTMLElement | undefined
    root?.querySelector('input')?.focus({ preventScroll: true })
}

function activateClear(event: KeyboardEvent) {
    if (!(event.target instanceof HTMLElement) || !event.target.matches('.t-search__clear') || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    event.target.click()
}
</script>


<style scoped>
.cdp-search {
    width: 100%;
    --td-search-height: max(40px, calc(var(--td-line-height-body-large, 24px) + var(--td-spacer, 8px)));
}
</style>
