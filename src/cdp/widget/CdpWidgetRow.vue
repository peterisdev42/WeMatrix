<template>
    <CdpCell :class="{ 'cdp-cell--center-checkbox': widget.kind === 'checkbox' && !rowDescription, 'cdp-cell--single-line-note': widget.kind === 'textarea' }" :title="title" :href="href" :external="widget.kind === 'external-link'" :description="body" :has-description="Boolean(rowDescription)" :icon="widget.icon" :avatar="avatar" :avatar-position="'avatarPosition' in widget ? widget.avatarPosition : undefined" :avatar-badge="avatarBadge" :status="status" :status-inline="widget.kind === 'status' && widget.badgePlacement === 'inline'" :tags="tags" :tag-position="tagPosition" :avatar-size="widget.kind === 'navigation' && widget.accountAvatar ? '52px' : undefined" :aria-label="placeholder ? title : undefined" :note="noteContent" :right-icon="noteIcon" :arrow="arrow" :interactive="interactive && !readOnlyEditor" :disabled="disabled" :busy="pending" :danger="widget.kind === 'danger-action'" @activate="emit('activate')">
        <template v-if="choiceGroup" #description>
            <span v-if="rowDescription">{{ rowDescription }}</span>
            <CdpChoiceGroup :key="widget.id" :multiple="choiceGroup.kind === 'checkbox-group'" :label="resolveValue(choiceGroup.title ?? title)" :options="resolveValue(choiceGroup.options)" :value="value" :disabled="disabled || readonly" :pending="pending" confirm @change="emit('commit', $event)" />
        </template>
    </CdpCell>
</template>

<script setup lang="ts">
import { computed, h, shallowRef, watch } from 'vue'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import type { AvatarValue, WidgetConfig } from './types'
import { dateDisplay, pickerSummary, treeSummary } from './choices'
import { isDateRange, isNumber, isRange, isScalar, isSelection } from './models'

import { widgetRegistry } from './registry'
import CdpCell from './CdpCell.vue'
import CdpChoiceGroup from './CdpChoiceGroup.vue'
import CdpDirectControl from './CdpDirectControl.vue'
import type { EditorValue } from './models'

const props = defineProps<{ widget: WidgetConfig; value: unknown; interactive: boolean; disabled: boolean; unavailable: boolean; readonly: boolean; pending: boolean; revealed: boolean }>()
const emit = defineEmits<{ activate: []; commit: [value: EditorValue] }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const title = computed(() => runtime.title(props.widget))
const description = computed(() => {
    const text = resolveValue(props.widget.description ?? '')
    return text.trim() ? text : ''
})
const readOnlyEditor = computed(() => props.interactive && props.readonly && 'binding' in props.widget && props.widget.kind !== 'copy-text' && props.widget.kind !== 'secret')
const choiceGroup = computed(() => (props.widget.kind === 'radio-group' || props.widget.kind === 'checkbox-group' ? props.widget : undefined))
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
const sliderPreview = shallowRef<number | number[]>()
watch(
    () => props.value,
    () => {
        sliderPreview.value = undefined
    },
)
const belowTitle = computed(() => slider.value || direct.value?.kind === 'segmented')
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
const avatarBadge = computed(() => {
    const badge = props.widget.kind === 'avatar' ? props.widget.badge : undefined
    return badge ? { count: badge.count, maxCount: badge.maxCount, showZero: badge.showZero } : undefined
})
const tagPosition = computed(() => {
    const widget = props.widget
    if (widget.kind !== 'tag') return undefined
    if (widget.placement) return widget.placement === 'inline' ? 'label' : 'right'
    return widget.tagPosition
})
const tags = computed(() => {
    if (props.widget.kind !== 'tag') return undefined
    const value = props.widget.binding.read()
    return 'label' in value ? [value] : value
})
const noteIcon = computed(() => {
    switch (props.widget.kind) {
        case 'copy-text':
            return props.disabled ? undefined : 'file-copy'
        case 'secret':
            return props.disabled ? undefined : props.revealed ? 'browse-off' : 'browse'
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
    return ['navigation', 'swipe-navigation', 'swipe-avatar', 'form-dialog', 'form-page', 'swipe-form-page', 'action-menu', 'external-link', 'action', 'swipe-action', 'confirm-action', 'danger-action', 'download', 'share'].includes(kind) || (!direct.value && 'binding' in props.widget && props.interactive && !['copy-text', 'secret'].includes(kind))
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
    return resolveValue(widget.disabledReason ?? (props.unavailable ? t('cdp.unavailable') : ''))
})
const note = computed(() => {
    const { widget, value } = props
    if (widget.kind === 'password' || (widget.kind === 'secret' && (!props.revealed || props.disabled))) return value ? '••••••' : ''
    if (widget.kind === 'readonly-multiline' || avatar.value || tags.value || status.value || direct.value) return ''
    if (widget.kind === 'action' || widget.kind === 'swipe-action') return resolveValue(widget.actionLabel ?? '')
    if (widget.kind === 'picker' && isSelection(value)) {
        return pickerSummary(resolveValue(widget.columns), value, t('cdp.unknownValue'))
    }
    if ((widget.kind === 'cascader' || widget.kind === 'tree-select') && isSelection(value)) {
        return treeSummary(resolveValue(widget.options), value, t('cdp.unknownValue'))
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
    if (isDateRange(value)) return value.start && value.end ? dateDisplay(value.start) + ' – ' + dateDisplay(value.end) : ''
    if (typeof value === 'string' && ['calendar', 'date-picker', 'datetime-picker'].includes(widget.kind)) return dateDisplay(value)
    if (widget.kind === 'textarea' && typeof value === 'string') return value.split(/\r\n|\r|\n/u, 1)[0] ?? ''
    if (widget.kind === 'duration' && typeof value === 'number') return value + ' ' + t('cdp.milliseconds')
    return isScalar(value) ? String(value) : ''
})
const rowDescription = computed(() => [description.value, unavailable.value, !props.disabled && props.readonly && (readOnlyEditor.value || direct.value || choiceGroup.value) ? t('cdp.readOnly') : ''].filter(Boolean).join('\n'))
function renderControl() {
    return (
        direct.value &&
        h(CdpDirectControl, {
            config: direct.value,
            value: props.value,
            label: title.value,
            disabled: props.disabled || props.readonly || props.pending,
            onCommit: (value: EditorValue) => emit('commit', value),
            onPreview: (value?: number | number[]) => {
                sliderPreview.value = value
            },
        })
    )
}
const body = computed(() => {
    if (choiceGroup.value) return undefined
    if (belowTitle.value) return () => [rowDescription.value && h('span', rowDescription.value), renderControl()]
    if (props.widget.kind === 'readonly-multiline') return [rowDescription.value, props.value].filter(Boolean).join('\n')
    return rowDescription.value
})
const placeholder = computed(() => !note.value && !props.disabled && !props.readonly && props.interactive && widgetRegistry[props.widget.kind].pattern === 'popup-input')
const noteContent = computed(() => {
    if (direct.value && !belowTitle.value) return renderControl
    if (slider.value) {
        const value = sliderPreview.value ?? props.value
        return isRange(value) ? value.join(' – ') : isNumber(value) ? String(value) : ''
    }
    if (props.widget.kind === 'color-picker' && note.value) {
        return () => [h('span', note.value), h('span', { class: 'cdp-cell__swatch', style: { backgroundColor: note.value }, 'aria-hidden': 'true' })]
    }
    return note.value || (placeholder.value ? t('cdp.choose') : undefined)
})
</script>
