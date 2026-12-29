<template>
    <CdpCell
        :class="{
            'cdp-cell--secret': widget.kind === 'secret',
            'cdp-cell--slider': slider,
            'cdp-cell--center-checkbox': widget.kind === 'checkbox' && !rowDescription,
            'cdp-cell--single-line-note': ['readonly', 'copy-text', 'textarea'].includes(widget.kind),
        }"
        :title="title"
        :href="href"
        :external="widget.kind === 'external-link'"
        :description="body"
        :has-description="Boolean(rowDescription)"
        :icon="accountHero ? undefined : widget.icon"
        :avatar="avatar"
        :avatar-preview="avatarPreview"
        :avatar-position="'avatarPosition' in widget ? widget.avatarPosition : undefined"
        :avatar-badge="avatarBadge"
        :status="status"
        :status-inline="widget.kind === 'status' && widget.badgePlacement === 'inline'"
        :tags="tags"
        :tag-position="tagPosition"
        :avatar-size="accountHero ? '52px' : undefined"
        :aria-label="placeholder || widget.kind === 'checkbox' ? title : undefined"
        :note="noteContent"
        :right-icon="noteIcon"
        :right-content="direct?.kind === 'switch' ? renderControl : undefined"
        :checked="widget.kind === 'checkbox' ? value === true : undefined"
        :icon-action-label="iconActionLabel"
        :arrow="arrow"
        :interactive="interactive && widget.kind !== 'secret' && !readOnlyEditor && !iconActionLabel && !((avatarPreview || accountHero) && disabled)"
        :disabled="disabled || (widget.kind === 'checkbox' && readonly)"
        :busy="pending"
        :danger="widget.kind === 'danger-action'"
        @activate="emit('activate')"
    />
</template>

<script setup lang="ts">
import { computed, h, shallowRef, watch } from 'vue'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import type { AvatarValue, WidgetConfig } from './types'
import { choiceSummary, dateDisplay, textareaSummary, pickerSummary, treeSummary } from './choices'
import { isDateRange, isNumber, isRange, isScalar, isSelection } from './models'

import { widgetRegistry } from './registry'
import CdpCell from './CdpCell.vue'
import CdpDirectControl from './CdpDirectControl.vue'
import type { EditorValue } from './models'
import { useCellDescription } from '../list/group-context'

const props = defineProps<{ widget: WidgetConfig; value: unknown; interactive: boolean; disabled: boolean; unavailable: boolean; noOptions?: boolean; readonly: boolean; pending: boolean; revealed: boolean }>()
const emit = defineEmits<{ activate: []; commit: [value: EditorValue] }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const title = computed(() => runtime.title(props.widget))
const describe = useCellDescription(() => title.value)
const readOnlyEditor = computed(() => props.interactive && props.readonly && 'binding' in props.widget && props.widget.kind !== 'copy-text' && props.widget.kind !== 'secret')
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
const trailingControl = computed(() => direct.value?.kind === 'switch' || direct.value?.kind === 'checkbox')
const iconActionLabel = computed(() => {
    if (props.widget.kind === 'secret' && !props.disabled) return t(props.revealed ? 'cdp.hide' : 'cdp.reveal') + ' ' + title.value
    return undefined
})
const slider = computed(() => direct.value?.kind === 'slider' || direct.value?.kind === 'range-slider')
const sliderPreview = shallowRef<number | number[]>()
watch(
    () => props.value,
    () => {
        sliderPreview.value = undefined
    },
)
const accountHero = computed(() => props.widget.kind === 'navigation' && Boolean(props.widget.accountAvatar))
const belowTitle = computed(() => slider.value || direct.value?.kind === 'segmented')
const avatar = computed<AvatarValue | undefined>(() => {
    const widget = props.widget
    if (widget.kind === 'avatar') return widget.binding.read()
    if (widget.kind === 'swipe-avatar' || widget.kind === 'avatar-upload') return resolveValue(widget.avatar)
    if (widget.kind === 'navigation' && widget.accountAvatar) return resolveValue(widget.accountAvatar)
    return undefined
})
const avatarPreview = computed(() => {
    const widget = props.widget
    if (widget.kind === 'avatar') return !props.disabled && resolveValue(widget.allowPreview ?? false)
    return widget.kind === 'avatar-upload' && (props.disabled || props.readonly) && resolveValue(widget.allowPreview ?? false)
})
const status = computed(() => {
    const widget = props.widget
    if (widget.kind === 'status' || widget.kind === 'swipe-status') return widget.binding.read()
    return undefined
})
const avatarBadge = computed(() => {
    const badge = props.widget.kind === 'avatar' ? props.widget.badge : undefined
    return badge && Number.isFinite(badge.count) && badge.count > 0 ? { count: badge.count, maxCount: badge.maxCount } : undefined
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
    if (props.disabled) return undefined
    switch (props.widget.kind) {
        case 'copy-text':
            return props.disabled ? undefined : 'file-copy'
        case 'secret':
            return props.disabled ? undefined : props.revealed ? 'browse-off' : 'browse'
        case 'external-link':
            return 'link'
        case 'action-menu':
            return 'ellipsis'
        case 'confirm-action':
            return 'check-rectangle'
        case 'danger-action':
            return 'delete'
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
    if (accountHero.value) return undefined
    if ('target' in widget && widget.target) return runtime.adapters.value.navigation.href?.(widget.target)
    return undefined
})
const unavailable = computed(() => {
    if (props.noOptions) return t('cdp.noOptions')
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
        return choiceSummary(resolveValue(widget.options), value, t('cdp.unknownValue'))
    }
    if (widget.kind === 'image-upload' && Array.isArray(value)) {
        const count = value.length
        return count ? t(count === 1 ? 'cdp.oneImage' : 'cdp.imageCount').replace('{count}', String(count)) : ''
    }
    if (value instanceof File) return value.name
    if (Array.isArray(value) && value.every((item) => item instanceof File)) return value.map((item) => item.name).join(', ')
    if (isDateRange(value)) return value.start && value.end ? dateDisplay(value.start) + ' – ' + dateDisplay(value.end) : ''
    if (typeof value === 'string' && ['calendar', 'date-picker', 'datetime-picker'].includes(widget.kind)) return dateDisplay(value)
    if (widget.kind === 'textarea' && typeof value === 'string') return textareaSummary(value)
    if (widget.kind === 'duration' && typeof value === 'number') {
        const unit = [...widget.units]
            .sort((a, b) => b.milliseconds - a.milliseconds)
            .find((unit) => widget.amounts.includes(value / unit.milliseconds))
        if (!unit) return value + ' ' + t('cdp.milliseconds')
        const unitKeys: Record<number, string> = { 1000: 'cdp.secondsShort', 60000: 'cdp.minutesShort', 3600000: 'cdp.hoursShort' }
        const unitKey = unitKeys[unit.milliseconds]
        return value / unit.milliseconds + ' ' + (unitKey ? t(unitKey) : resolveValue(unit.label))
    }
    return isScalar(value) ? String(value) : ''
})
const rowDescription = computed(() => describe(resolveValue(props.widget.description ?? ''), unavailable.value, !props.disabled && props.readonly && (readOnlyEditor.value || direct.value) ? t('cdp.readOnly') : ''))
function renderControl() {
    return (
        direct.value &&
        h(CdpDirectControl, {
            config: direct.value,
            value: props.value,
            label: title.value,
            disabled: props.disabled || props.readonly || props.pending,
            pending: props.pending,
            onCommit: (value: EditorValue) => emit('commit', value),
            onPreview: (value?: number | number[]) => {
                sliderPreview.value = value
            },
        })
    )
}
const body = computed(() => {
    if (belowTitle.value) return () => [rowDescription.value && h('span', rowDescription.value), renderControl()]
    if (props.widget.kind === 'readonly-multiline') return [rowDescription.value, props.value].filter(Boolean).join('\n')
    return rowDescription.value
})
const placeholder = computed(() => props.widget.kind !== 'action-menu' && !note.value && !props.disabled && !props.readonly && props.interactive && widgetRegistry[props.widget.kind].pattern === 'popup-input')
const noteContent = computed(() => {
    if (direct.value && !belowTitle.value && !trailingControl.value) return renderControl
    if (slider.value) {
        const value = sliderPreview.value ?? props.value
        return isRange(value) ? value.join(' – ') : isNumber(value) ? String(value) : ''
    }
    if (props.widget.kind === 'color-picker' && note.value) {
        return () => [h('span', { class: 'cdp-cell__color-value' }, note.value), h('span', { class: 'cdp-cell__swatch', style: { backgroundColor: note.value }, 'aria-hidden': 'true' })]
    }
    return note.value || (placeholder.value ? t('cdp.choose') : undefined)
})
</script>
