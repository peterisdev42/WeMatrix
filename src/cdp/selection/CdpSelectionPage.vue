<template>
    <section class="cdp-selection-page">
        <CdpPageHeader>
            <CdpNavbarView :title="title" :short-title="resolveValue(config.shortTitle ?? title)" :action="resolveValue(config.confirmLabel ?? t('cdp.confirm'))" :busy="operation.pending.value" :disabled="!canConfirm" :back="back" @action="confirm" />
            <template v-if="config.search" #search><CdpSearch v-model="query" :config="config.search" /></template>
            <template v-if="config.segmented" #tools><CdpConfiguredSegmented :config="config.segmented" /></template>
        </CdpPageHeader>
        <main class="cdp-selection-content">
            <List ref="list" :async-loading="footer" @load-more="remote.next">
                <CdpGroup v-if="remote.state.value === 'initial' || options.length">
                    <CdpSkeleton v-if="remote.state.value === 'initial'" :count="3" :layout="{ template: 'S1' }" row-kind="readonly" />
                    <div v-else :role="multiple ? 'group' : 'radiogroup'" :aria-label="title">
                        <CdpCell v-for="option in options" :key="option.id" :title="resolveValue(option.label)" :description="resolveValue(option.description ?? '')" :avatar="option.avatar" :checked="picked.includes(option.value)" :radio="!multiple" :interactive="enabled(option)" :disabled="!enabled(option) || locked" :tabindex="!enabled(option) || locked ? undefined : multiple || option === tabStop ? 0 : -1" :data-choice="option.id" @activate="choose(option)" @keydown.capture="radioKey($event, option)" />
                    </div>
                </CdpGroup>
                <CdpListStatus v-if="failedIntent && failedIntent !== 'next'" kind="error" :message="statusMessage" :pending="retryPending" :retry-label="t('cdp.retry')" @retry="remote.retry" />
                <CdpListStatus v-else-if="remote.state.value === 'ready' && !options.length && !remote.canLoadMore.value" kind="empty" :message="resolveValue(config.emptyMessage ?? t(query.trim() ? 'cdp.noMatchingResults' : 'cdp.noOptions'))" />
            </List>
        </main>
    </section>
</template>

<script setup lang="ts">
import { computed, h, ref, shallowReactive, shallowRef, useTemplateRef, watch } from 'vue'
import { List } from 'tdesign-mobile-vue'
import CdpConfiguredSegmented from '../components/CdpConfiguredSegmented.vue'
import CdpNavbarView from '../components/CdpNavbarView.vue'
import CdpPageHeader from '../components/CdpPageHeader.vue'
import CdpSearch from '../CdpSearch.vue'
import { resolveValue, type Scalar } from '../core/values'
import CdpGroup from '../list/CdpGroup.vue'
import CdpListStatus from '../list/CdpListStatus.vue'
import CdpSkeleton from '../list/CdpSkeleton.vue'
import { useNativeLoadMore } from '../list/native-load-more'
import { failureMessage, useDataSource } from '../list/remote'
import { useRuntime } from '../runtime/context'
import { useOperation } from '../runtime/operation'
import CdpCell from '../widget/CdpCell.vue'
import type { SelectionOption, SelectionPageConfig } from './types'

const props = defineProps<{ config: SelectionPageConfig; back: () => void }>()
const emit = defineEmits<{ change: [readonly Scalar[]] }>()
const runtime = useRuntime()
const t = runtime.adapters.value.translate
const operation = useOperation()
const title = computed(() => resolveValue(props.config.title))
const multiple = computed(() => props.config.mode === 'multiple')
const initial = props.config.mode === 'multiple' ? [...props.config.initial] : props.config.initial === null ? [] : [props.config.initial]
const picked = shallowRef<Scalar[]>(initial)
const saved = ref(false)
const query = ref('')
const list = useTemplateRef('list')
const remote = useDataSource(() => ({ source: props.config.source, pagination: true, clearOnQueryChange: true, queryDelay: 300 }), () => query.value)
useNativeLoadMore(() => list.value?.$el, () => Boolean(remote.canLoadMore.value), () => t('cdp.loadMore'))
const local = computed(() => resolveValue(props.config.options ?? []))
const options = computed(() => {
    if (props.config.source) return remote.rows.value
    const filter = query.value.trim().toLocaleLowerCase()
    return local.value.filter((option) => (resolveValue(option.label) + ' ' + resolveValue(option.description ?? '')).toLocaleLowerCase().includes(filter))
})
const enabled = (option: SelectionOption) => !resolveValue(option.disabled ?? false)
const visibleEnabled = computed(() => options.value.filter(enabled))
const tabStop = computed(() => visibleEnabled.value.find((option) => picked.value.includes(option.value)) ?? visibleEnabled.value[0])
const locked = computed(() => saved.value || operation.pending.value || resolveValue(props.config.disabled ?? false))
const known = shallowReactive(new Map<Scalar, SelectionOption>())
watch(() => props.config.source, () => known.clear(), { flush: 'sync' })
watch(options, (items) => items.forEach((item) => known.set(item.value, item)), { immediate: true })
const canConfirm = computed(() => {
    if (locked.value || (!multiple.value && !picked.value.length)) return false
    const candidates = props.config.source ? [...known.values()] : local.value
    return candidates.some(enabled) && picked.value.every((value) => candidates.some((option) => option.value === value && enabled(option)) || (multiple.value && initial.includes(value)))
})
const failedIntent = remote.failedIntent
const retryPending = computed(() => Boolean(failedIntent.value) && remote.state.value !== 'error')
const statusMessage = computed(() => retryPending.value ? t('cdp.retrying') : failedIntent.value ? t(failureMessage[failedIntent.value]) : '')
const footer = computed(() => {
    if (failedIntent.value === 'next') {
        return () => h(CdpListStatus, { kind: 'inline-error', scope: 'block', message: statusMessage.value, pending: retryPending.value, retryLabel: t('cdp.retry'), retryDescription: t('cdp.retryLoadMore'), onRetry: remote.retry })
    }
    if (remote.state.value === 'paging' || remote.state.value === 'refresh') return 'loading'
    if (remote.canLoadMore.value) return 'load-more'
    return undefined
})

function choose(option: SelectionOption) {
    if (locked.value || !enabled(option) || (!multiple.value && picked.value[0] === option.value)) return
    picked.value = multiple.value
        ? picked.value.includes(option.value) ? picked.value.filter((value) => value !== option.value) : [...picked.value, option.value]
        : [option.value]
    emit('change', picked.value)
}

function radioKey(event: KeyboardEvent, option: SelectionOption) {
    if (multiple.value || locked.value || !['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
    const items = visibleEnabled.value
    const index = items.indexOf(option)
    if (index < 0) return
    event.preventDefault()
    const step = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1
    const next = event.key === 'Home' ? items[0] : event.key === 'End' ? items.at(-1) : items[(index + step + items.length) % items.length]
    if (!next) return
    choose(next)
    const group = (event.currentTarget as HTMLElement).closest('[role="radiogroup"]')
    group?.querySelector<HTMLElement>('[data-choice="' + CSS.escape(next.id) + '"]')?.focus()
}

async function confirm() {
    if (!canConfirm.value) return
    const config = props.config
    const value = picked.value[0]
    const result = await operation.run((signal) => config.mode === 'multiple'
        ? config.write([...picked.value], signal)
        : value === undefined ? { ok: false, error: t('cdp.invalidValue') } : config.write(value, signal))
    if (result?.ok) {
        saved.value = true
        props.back()
    } else runtime.reportFailure(operation.failure.value)
}
function back() {
    if (!operation.pending.value) props.back()
}
</script>

<style scoped>
.cdp-selection-page {
    height: 100%;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    background: var(--td-bg-color-page);
}
.cdp-selection-content {
    overflow: auto;
    min-height: 0;
    padding-block: var(--td-spacer-2, 16px) calc(var(--td-spacer-2, 16px) + var(--safe-bottom, 0px));
}
</style>
