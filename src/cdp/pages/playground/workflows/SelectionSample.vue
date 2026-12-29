<script lang="ts">
const savedExamples = { single: 'alice', multiple: ['alice'] }
</script>

<script setup lang="ts">
import { useRoute } from 'vue-router'
import { CdpSelectionPage, type SelectionPageConfig } from '@/cdp'
import { record, requestOutcome } from './adapter'
import { useWorkflowBack } from './navigation'
import { people, t } from './text'

const route = useRoute()
const multiple = route.query.scenario === 'multiple-selection'
const back = useWorkflowBack()
const common = {
    title: () => multiple ? t('独立多选页面', 'Standalone multi-select') : t('独立单选页面', 'Standalone single-select'),
    shortTitle: () => multiple ? t('多选', 'Multi') : t('单选', 'Single'),
    search: { label: () => t('搜索成员', 'Find people') },
    emptyMessage: () => t('没有匹配的成员', 'No matching members'),
    options: () => people().map((option) => ({ ...option, value: option.id, description: option.disabled ? t('访客不可选', 'Guests cannot be selected') : option.description })),
} as const
const config: SelectionPageConfig = multiple ? {
    ...common,
    mode: 'multiple',
    initial: savedExamples.multiple,
    write: (value, signal) => save(value.map(String), signal),
} : {
    ...common,
    mode: 'single',
    initial: savedExamples.single,
    write: (value, signal) => save(String(value), signal),
}
async function save(value: string | string[], signal: AbortSignal) {
    const unchanged = typeof value === 'string' ? value === savedExamples.single : value.length === savedExamples.multiple.length && value.every((entry) => savedExamples.multiple.includes(entry))
    if (unchanged) return { ok: true } as const
    const outcome = await requestOutcome('selection.confirm', value, signal, 'ok', 250)
    if (outcome !== 'ok' || signal.aborted) return { ok: false, error: t('选择保存失败，请重试。', 'Could not save the selection. Try again.'), kind: outcome === 'business' ? 'business' as const : 'toast' as const } as const
    if (typeof value === 'string') savedExamples.single = value
    else savedExamples.multiple = value
    record('selection.confirm', value)
    return { ok: true } as const
}
</script>

<template>
    <CdpSelectionPage :config="config" :back="back" @change="record('selection.change', $event)" />
</template>
