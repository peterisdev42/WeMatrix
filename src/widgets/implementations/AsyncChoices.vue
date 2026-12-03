<template>
    <Search :placeholder="label" :value="allowText && typeof value === 'string' ? value : query" :disabled="disabled" @change="search" @submit="emit('search', query)" />
    <Loading v-if="status === 'loading'" :text="$t('widgets.loading')" />
    <Button v-else-if="status === 'failed'" @click="revision++">{{ $t('widgets.retry') }}</Button>
    <Empty v-else-if="!options.length" :description="$t('widgets.empty')" />
    <List v-else>
        <Button v-for="option in options.slice(0, limit)" :key="option.value" variant="text" block :disabled="disabled || option.disabled" :aria-pressed="Array.isArray(value) ? value.includes(option.value) : value === option.value" @click="choose(option.value)"> {{ option.label }} {{ option.description }} {{ option.reason }} </Button>
        <Button v-if="limit < options.length" @click="limit += 12">{{ $t('widgets.more') }}</Button>
    </List>
</template>

<script setup lang="ts">
import { computed, inject, shallowRef, watch } from 'vue'
import { Button, Empty, List, Loading, Search } from 'tdesign-mobile-vue'
import type { Choice, Scalar } from '../core/contracts'
import { widgetAdapters } from '../components/adapters'
const props = defineProps<{ value: unknown; label: string; options: readonly Choice[]; disabled: boolean; allowText?: boolean; multiple?: boolean }>()
const emit = defineEmits<{ change: [value: unknown]; search: [query: string] }>()
const adapters = inject(widgetAdapters, {})
const query = shallowRef('')
const revision = shallowRef(0)
const remote = shallowRef<readonly Choice[]>()
const status = shallowRef<'idle' | 'loading' | 'failed'>('idle')
const limit = shallowRef(12)
const options = computed(() => remote.value ?? props.options.filter((item) => item.label.toLocaleLowerCase().includes(query.value.toLocaleLowerCase())))
watch(
    [query, revision],
    ([term], _, cleanup) => {
        limit.value = 12
        remote.value = undefined
        if (!adapters.options) return
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            try {
                const result = await adapters.options?.(term, controller.signal)
                if (!controller.signal.aborted) {
                    remote.value = result
                    status.value = 'idle'
                }
            } catch (error) {
                if (!controller.signal.aborted) status.value = 'failed'
                if (!(error instanceof Error)) throw error
            }
        }, 200)
        status.value = 'loading'
        cleanup(() => {
            controller.abort()
            clearTimeout(timer)
        })
    },
    { immediate: true },
)
function search(value: string) {
    query.value = value
    if (props.allowText) emit('change', value)
}
function choose(value: Scalar) {
    if (props.disabled) return
    if (!props.multiple) {
        emit('change', props.allowText ? String(value) : value)
        return
    }
    const selected: unknown[] = Array.isArray(props.value) ? props.value : []
    emit('change', selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value])
}
</script>
