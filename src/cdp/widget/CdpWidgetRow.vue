<template>
    <CdpCell :class="{ 'cdp-cell--segmented': widget.kind === 'segmented' }" :title="title" :href="href" :external="widget.kind === 'external-link'" :description="[description, unavailable].filter(Boolean).join('\n')" :icon="widget.icon" :avatar="avatar" :avatar-position="'avatarPosition' in widget ? widget.avatarPosition : undefined" :title-tag="tag && widget.kind === 'tag' && widget.tagPosition === 'label' ? tag : undefined" :avatar-size="widget.kind === 'navigation' && widget.accountAvatar ? '52px' : undefined" :note="note" :right-icon="noteIcon" :arrow="arrow" :interactive="interactive" :disabled="disabled || (readonly && 'binding' in widget && !['copy-text', 'secret'].includes(widget.kind))" :busy="pending" :danger="widget.kind === 'danger-action'" @activate="emit('activate')">
        <template v-if="direct && !slider" #note>
            <CdpDirectControl :config="direct" :value="value" :label="title" :disabled="disabled || readonly || pending" @commit="emit('commit', $event)" />
        </template>
        <template v-else-if="status" #note>
            <Badge dot :color="statusColor[status.tone]" />
            {{ status.label }}
        </template>
        <template v-else-if="tag && widget.kind === 'tag' && widget.tagPosition !== 'label'" #note
            ><Tag :theme="tag.theme">{{ tag.label }}</Tag></template
        >
        <template v-if="direct && slider" #description>
            <span v-if="description">{{ description }}</span>
            <CdpDirectControl :config="direct" :value="value" :label="title" :disabled="disabled || readonly || pending" @commit="emit('commit', $event)" />
        </template>
        <template v-else-if="widget.kind === 'readonly-multiline'" #description>
            <span v-if="description">{{ description }}<br /></span>{{ value }}
        </template>
    </CdpCell>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Badge, Tag } from 'tdesign-mobile-vue'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import type { AvatarValue, WidgetConfig } from './types'
import { encode, treePath } from './choices'
import { isDateRange, isScalar, isSelection } from './models'

import CdpCell from './CdpCell.vue'
import CdpDirectControl from './CdpDirectControl.vue'
import type { EditorValue } from './models'

const props = defineProps<{ widget: WidgetConfig; value: unknown; interactive: boolean; disabled: boolean; readonly: boolean; pending: boolean; revealed: boolean }>()
const emit = defineEmits<{ activate: []; commit: [value: EditorValue] }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const title = computed(() => runtime.title(props.widget))
const description = computed(() => resolveValue(props.widget.description ?? ''))
const direct = computed(() => {
    switch (props.widget.kind) {
        case 'switch':
        case 'checkbox':
        case 'stepper':
        case 'slider':
        case 'range-slider':
        case 'rate':
        case 'segmented':
            return props.widget
        default:
            return undefined
    }
})
const slider = computed(() => direct.value?.kind === 'slider' || direct.value?.kind === 'range-slider')
const avatar = computed<AvatarValue | undefined>(() => {
    const widget = props.widget
    if (widget.kind === 'avatar') return widget.binding.read()
    if (widget.kind === 'swipe-avatar' || widget.kind === 'avatar-upload') return resolveValue(widget.avatar)
    if (widget.kind === 'navigation' && widget.accountAvatar) return resolveValue(widget.accountAvatar)
    return undefined
})
const status = computed(() => {
    const widget = props.widget
    if (widget.kind === 'status' || widget.kind === 'swipe-status') return widget.binding.read()
    return undefined
})
const tag = computed(() => (props.widget.kind === 'tag' ? props.widget.binding.read() : undefined))
const noteIcon = computed(() => {
    switch (props.widget.kind) {
        case 'copy-text':
            return 'file-copy'
        case 'secret':
            return props.revealed ? 'browse-off' : 'browse'
        case 'external-link':
            return 'link'
        case 'download':
            return 'download'
        case 'share':
            return 'share'
        default:
            return undefined
    }
})
const arrow = computed(() => {
    const kind = props.widget.kind
    return ['navigation', 'swipe-navigation', 'swipe-avatar', 'form-dialog', 'form-page', 'swipe-form-page'].includes(kind) || (!direct.value && 'binding' in props.widget && props.interactive && !['copy-text', 'secret'].includes(kind))
})
const href = computed(() => {
    const widget = props.widget
    if (widget.kind === 'external-link') {
        try {
            const url = new URL(resolveValue(widget.url))
            if (url.protocol === 'https:' || url.protocol === 'http:') return url.href
        } catch {
            return undefined
        }
    }
    if ('target' in widget) return runtime.adapters.value.navigation.href?.(widget.target)
    return undefined
})
const unavailable = computed(() => {
    if (!props.disabled) return ''
    const widget = props.widget
    if (widget.kind === 'share' && !runtime.adapters.value.browser.canShare()) return resolveValue(widget.unavailableReason)
    return resolveValue(widget.disabledReason ?? '')
})
const note = computed(() => {
    const { widget, value } = props
    if (widget.kind === 'password' || (widget.kind === 'secret' && !props.revealed)) return value ? '••••••' : ''
    if (widget.kind === 'readonly-multiline' || avatar.value || tag.value || status.value || direct.value) return ''
    if (widget.kind === 'action' || widget.kind === 'swipe-action') return resolveValue(widget.actionLabel ?? '')
    if (widget.kind === 'picker' && isSelection(value)) {
        const columns = resolveValue(widget.columns)
        return value
            .map((item, index) => {
                const match = columns[index]?.find((option) => option.value === item)
                return match ? resolveValue(match.label) : t('cdp.unknownValue')
            })
            .join(' / ')
    }
    if ((widget.kind === 'cascader' || widget.kind === 'tree-select') && isSelection(value)) {
        const options = resolveValue(widget.options)
        if (!treePath(options, value.map(encode))) return value.length ? t('cdp.unknownValue') : ''
        let level = options
        const labels = []
        for (const item of value) {
            const option = level.find((candidate) => candidate.value === item)
            if (!option) break
            labels.push(resolveValue(option.label))
            level = option.children ?? []
        }
        return labels.join(' / ')
    }
    if (widget.kind === 'action-sheet' || widget.kind === 'radio-group' || widget.kind === 'checkbox-group') {
        const options = resolveValue(widget.options)
        const keys = isSelection(value) ? value : isScalar(value) ? [value] : []
        return keys
            .map((key) => {
                const item = options.find((candidate) => candidate.value === key)
                return item ? resolveValue(item.label) : t('cdp.unknownValue')
            })
            .join(', ')
    }
    if (value instanceof File) return value.name
    if (Array.isArray(value) && value.every((item) => item instanceof File)) return value.map((item) => item.name).join(', ')
    if (isDateRange(value)) return value.start + ' – ' + value.end
    if (widget.kind === 'duration' && typeof value === 'number') return value + ' ms'
    return isScalar(value) ? String(value) : ''
})
const statusColor = { neutral: 'var(--td-text-color-secondary)', success: 'var(--td-success-color)', warning: 'var(--td-warning-color)', error: 'var(--td-error-color)' }
</script>
