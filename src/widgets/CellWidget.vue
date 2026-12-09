<template>
    <SettingsRow v-if="widget.kind !== 'radio' || widget.commit !== 'inline'" ref="row" :data-widget-id="widget.id" class="widget-row" :class="{ 'widget-row--inline-input': inlineInput, 'widget-row--title-badge': widget.titleBadge !== undefined, 'widget-row--avatar': kind === 'avatar', 'widget-row--icon-action': actionIcon, 'widget-row--danger': kind === 'danger-action' || (widget.kind === 'editor' && widget.danger) }" :bordered="extended ? false : undefined" :title="label" :icon="widget.icon" :note="note" :description="description" :aria-label="widget.ariaLabel" :action="arrow && !disabled" :arrow="arrow" :link="widget.kind === 'navigation'" :aria-disabled="disabled || undefined" :checkbox="widget.kind === 'checkbox' && !disabled ? { checked: widget.value } : undefined" @select="select" @keydown="activateNativeButton">
        <template v-if="$slots.avatar" #avatar><slot name="avatar" /></template>
        <template v-if="widget.titleBadge !== undefined" #title>
            <t-badge :count="widget.titleBadge" :offset="[4, 2]"
                ><span>{{ label }}</span></t-badge
            >
        </template>
        <template v-if="widget.kind === 'color'" #note>
            <span class="widget-color-note">{{ note }}<span class="widget-color-preview" :style="{ backgroundColor: widget.value }" aria-hidden="true" /></span>
        </template>
        <template v-if="widget.kind === 'switch'" #control>
            <t-switch :value="widget.value" :disabled="disabled" role="switch" :tabindex="disabled ? -1 : 0" :aria-label="widget.ariaLabel ?? label" :aria-checked="widget.value" @change="!disabled && emit('update:value', Boolean($event))" @keydown.space.prevent="!disabled && emit('update:value', !widget.value)" @keydown.enter.prevent="!disabled && emit('update:value', !widget.value)" />
        </template>
        <template v-else-if="widget.kind === 'checkbox'" #control>
            <span @click.stop @keydown.stop>
                <t-checkbox :checked="widget.value" :disabled="disabled" icon="rectangle" borderless aria-hidden="true" @change="!disabled && emit('update:value', $event)" />
            </span>
        </template>
        <template v-else-if="inlineInput && (widget.kind === 'text' || widget.kind === 'password' || widget.kind === 'number' || widget.kind === 'textarea')" #control>
            <div class="widget-inline-input">
                <textarea v-if="widget.kind === 'textarea'" :name="widget.name ?? widget.kind" :value="widget.value" :aria-label="widget.ariaLabel ?? label" :placeholder="widget.placeholder" :disabled="disabled" :maxlength="widget.maxLength" @input="updateInlineInput" />
                <input v-else :name="widget.name ?? widget.kind" :type="widget.kind === 'password' && !passwordVisible ? 'password' : 'text'" :value="widget.kind === 'number' ? (widget.draft ?? numberDraft ?? widget.value) : widget.value" :inputmode="widget.inputMode ?? (widget.kind === 'number' ? 'decimal' : undefined)" :aria-invalid="numberInvalid || undefined" :aria-label="widget.ariaLabel ?? label" :placeholder="widget.placeholder" :disabled="disabled" :maxlength="widget.maxLength" @input="updateInlineInput" @blur="finishInlineNumber" @keydown.enter.prevent="handleEnter" />
                <t-button v-if="widget.kind === 'password'" variant="text" shape="square" size="extra-small" :disabled="disabled" :aria-label="$t(passwordVisible ? 'widgets.hide' : 'widgets.reveal') + ' ' + label" @click="passwordVisible = !passwordVisible">
                    <template #icon><AppIcon :name="passwordVisible ? 'browse-off' : 'browse'" size="16px" /></template>
                </t-button>
            </div>
        </template>
        <template v-else-if="widget.kind === 'stepper' || widget.kind === 'status' || widget.kind === 'tag' || widget.kind === 'avatar' || actionIcon" #control>
            <span class="widget-right">
                <t-stepper v-if="widget.kind === 'stepper'" :value="widget.value" :min="0" :max="20" :step="1" size="large" integer :disabled="disabled" @change="!disabled && emit('update:value', Number($event))" />
                <t-tag v-else-if="widget.kind === 'status' || widget.kind === 'tag'" size="small" :theme="widget.kind === 'status' ? 'success' : 'default'" :variant="widget.kind === 'status' ? 'light' : undefined">{{ widget.value }}</t-tag>
                <t-avatar v-else-if="widget.kind === 'avatar'" shape="circle" size="32px">{{ widget.value }}</t-avatar>
                <t-button v-else-if="actionIcon" variant="text" shape="square" size="extra-small" :disabled="disabled" :aria-label="actionLabel" @click.stop="invoke">
                    <template #icon><AppIcon :name="actionIcon" size="16px" /></template>
                </t-button>
            </span>
        </template>
    </SettingsRow>
    <div v-if="extended" ref="extendedControl" class="widget-extended" @keydown="handleExtendedKey" @pointerdown="!disabled && forwardSliderPointer($event)" @pointermove="forwardSliderPointer" @pointerup="forwardSliderPointer" @pointercancel="forwardSliderPointer">
        <t-slider v-if="widget.kind === 'slider' || widget.kind === 'range-slider'" :value="widget.value" :range="widget.kind === 'range-slider'" :min="0" :max="100" :step="1" :label="false" :disabled="disabled" @change="updateSlider" />
        <t-segmented v-else-if="widget.kind === 'segmented'" :value="widget.value" :options="themeOptions" :disabled="disabled" block @change="!disabled && emit('update:value', String($event.value))" />
    </div>
    <div v-if="widget.kind === 'radio' && widget.commit === 'inline'" :data-widget-id="widget.id" class="widget-inline-radio">
        <t-radio-group :aria-label="widget.ariaLabel ?? label" :options="choiceOptions(widget.options)" :value="choiceToken(widget.value)" :disabled="disabled" @change="selectInlineChoice" />
    </div>
    <input v-if="widget.kind === 'file-picker'" ref="fileInput" type="file" hidden @change="chooseFile" />
    <CellWidgetEditor v-if="editor && !disabled" :widget="widget" @update:value="emit('update:value', $event)" @action="emit('action', $event)" @close="closeEditor" />
</template>

<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch, watchEffect } from 'vue'
import { t } from '@/i18n'
import { showToast } from '@/feedback'
import AppIcon from '@/components/AppIcon.vue'
import SettingsRow from '@/components/SettingsRow.vue'
import CellWidgetEditor from './CellWidgetEditor.vue'
import { choiceOptions, choiceToken, choiceValue, parseNumber, widgetLabel, widgetNote } from './format'
import { activateNativeButton, forwardSliderPointer, nativeButton, sliderBounds, sliderKey, sliderThumbs } from './native-accessibility'
import type { IconName } from '@/icons'
import type { Widget, WidgetAction, WidgetValue } from './types'

const props = defineProps<{ widget: Widget; disabled?: boolean }>()
const emit = defineEmits<{ 'update:value': [value: WidgetValue]; action: [id: WidgetAction]; begin: [id: string]; draft: [id: string, value: string]; submit: [id: string] }>()
const row = useTemplateRef('row')
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const editor = shallowRef(false)
const revealed = shallowRef(false)
const passwordVisible = shallowRef(false)
const numberDraft = shallowRef<string>()
const extendedControl = useTemplateRef<HTMLElement>('extendedControl')
const kind = computed(() => props.widget.kind)
const disabled = computed(() => props.disabled || props.widget.disabled || props.widget.readOnly)
const inlineInput = computed(() => props.widget.commit !== 'controlled' && (kind.value === 'text' || kind.value === 'password' || kind.value === 'number' || (kind.value === 'textarea' && props.widget.commit === 'inline')))
const note = computed(() => widgetNote(props.widget, revealed.value))
const label = computed(() => widgetLabel(props.widget))
const description = computed(() => [props.widget.description, props.widget.disabledReason].filter(Boolean).join(' · ') || undefined)
watch(disabled, (blocked) => {
    if (blocked) editor.value = false
})
const numberInvalid = computed(() => {
    const widget = props.widget
    if (widget.kind !== 'number') return false
    const raw = widget.draft ?? numberDraft.value
    return raw !== undefined && !(widget.constraints?.optional && !raw.trim()) && parseNumber(raw, widget.constraints) === undefined
})
const arrow = computed(() => {
    if (props.widget.commit === 'controlled') return true
    if (inlineInput.value) return false
    switch (kind.value) {
        case 'textarea':
        case 'action-sheet':
        case 'picker':
        case 'radio':
        case 'multi':
        case 'cascade':
        case 'tree':
        case 'color':
        case 'calendar':
        case 'date-range':
        case 'time':
        case 'datetime':
        case 'duration':
        case 'file-picker':
        case 'file-upload':
        case 'image-upload':
        case 'avatar-upload':
        case 'navigation':
        case 'action-menu':
        case 'confirm-action':
        case 'danger-action':
            return true
        default:
            return false
    }
})
const extended = computed(() => kind.value === 'slider' || kind.value === 'range-slider' || kind.value === 'segmented')
const actionIcon = computed<IconName | undefined>(() => {
    switch (kind.value) {
        case 'copy-text':
            return 'file-copy'
        case 'secret':
            return revealed.value ? 'browse-off' : 'browse'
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
const actionLabel = computed(() => {
    if (kind.value === 'copy-text') return t('widgets.copy')
    if (kind.value === 'secret') return t(revealed.value ? 'widgets.hide' : 'widgets.reveal') + ' ' + label.value
    return label.value
})
const themeOptions = computed(() => (props.widget.kind === 'segmented' ? props.widget.options : []))

function invoke() {
    if (disabled.value) return
    switch (kind.value) {
        case 'secret':
            revealed.value = !revealed.value
            break
        case 'copy-text':
        case 'external-link':
        case 'download':
        case 'share':
            emit('action', kind.value)
    }
}

function updateInlineInput(event: Event) {
    if (disabled.value || !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) return
    const value = event.target.value
    const widget = props.widget
    if (widget.kind === 'number') {
        if (widget.draft !== undefined) {
            emit('draft', widget.id, value)
            return
        }
        numberDraft.value = value
        const parsed = parseNumber(value, widget.constraints)
        if (parsed !== undefined || (widget.constraints?.optional && !value.trim())) emit('update:value', parsed)
    } else emit('update:value', value)
}

function handleEnter() {
    finishInlineNumber()
    emit('submit', props.widget.id)
}

function finishInlineNumber() {
    if (numberDraft.value === undefined) return
    if (numberInvalid.value) showToast(t('widgets.numberError'))
    numberDraft.value = undefined
}

function selectInlineChoice(token: unknown) {
    if (disabled.value || props.widget.kind !== 'radio') return
    const selected = choiceValue(props.widget.options, token)
    if (selected !== undefined) emit('update:value', selected)
}

function updateSlider(value: number | number[]) {
    if (disabled.value) return
    if (typeof value === 'number') emit('update:value', value)
    else if (value.length === 2 && value[0] !== undefined && value[1] !== undefined) emit('update:value', [value[0], value[1]])
}

watchEffect(
    () => {
        const widget = props.widget
        if (widget.kind === 'stepper') {
            const element: unknown = row.value?.$el
            if (!(element instanceof HTMLElement)) return
            const controls = element.querySelectorAll('.t-stepper__minus, .t-stepper__plus')
            controls.forEach((control, index) => nativeButton(control, t(index === 0 ? 'widgets.decrease' : 'widgets.increase'), Boolean(disabled.value) || widget.value === (index === 0 ? 0 : 20)))
            element.querySelector('.t-stepper input')?.setAttribute('aria-label', label.value)
        }
        if (widget.kind === 'segmented') {
            extendedControl.value?.querySelectorAll('.t-segmented__item').forEach((segment, index) => {
                nativeButton(segment, themeOptions.value[index]?.label, Boolean(disabled.value))
                segment.setAttribute('aria-pressed', String(themeOptions.value[index]?.value === widget.value))
            })
        }
        if (widget.kind !== 'slider' && widget.kind !== 'range-slider') return
        const values = widget.kind === 'slider' ? [widget.value] : widget.value
        sliderThumbs(extendedControl.value).forEach((thumb, index) => {
            const [min, max] = sliderBounds(values, index)
            thumb.tabIndex = disabled.value ? -1 : 0
            thumb.setAttribute('role', 'slider')
            thumb.setAttribute('aria-label', widget.kind === 'slider' ? label.value : label.value + ' · ' + t(index === 0 ? 'widgets.start' : 'widgets.end'))
            thumb.setAttribute('aria-valuemin', String(min))
            thumb.setAttribute('aria-valuemax', String(max))
            thumb.setAttribute('aria-valuenow', String(values[index] ?? min))
            thumb.setAttribute('aria-disabled', String(Boolean(disabled.value)))
        })
    },
    { flush: 'post' },
)

function handleExtendedKey(event: KeyboardEvent) {
    activateNativeButton(event)
    const widget = props.widget
    if (disabled.value || (widget.kind !== 'slider' && widget.kind !== 'range-slider') || !(event.target instanceof HTMLElement)) return
    const index = sliderThumbs(extendedControl.value).indexOf(event.target)
    const values = widget.kind === 'slider' ? [widget.value] : [...widget.value]
    const current = values[index]
    if (current === undefined) return
    const next = sliderKey(event, current, ...sliderBounds(values, index))
    if (next === undefined) return
    event.preventDefault()
    values[index] = next
    updateSlider(widget.kind === 'slider' ? next : values)
}

function select() {
    if (disabled.value) return
    if (props.widget.commit === 'controlled') {
        emit('begin', props.widget.id)
        return
    }
    switch (props.widget.kind) {
        case 'checkbox':
            emit('update:value', !props.widget.value)
            break
        case 'navigation':
            emit('action', 'navigation')
            break
        case 'file-picker':
            if (fileInput.value) {
                fileInput.value.value = ''
                fileInput.value.click()
            }
            break
        default:
            if (arrow.value) editor.value = true
    }
}

function chooseFile() {
    if (disabled.value) return
    const file = fileInput.value?.files?.[0]
    if (!file) return
    if (file.size > 10 * 1024 ** 2) {
        showToast(t('widgets.fileSize', { size: 10 }))
        return
    }
    emit('update:value', file)
}

async function closeEditor() {
    editor.value = false
    await nextTick()
    const element: unknown = row.value?.$el
    if (element instanceof HTMLElement) element.focus({ preventScroll: true })
}
</script>

<style scoped>
.widget-inline-radio,
.widget-inline-input textarea {
    min-width: 0;
    width: 100%;
}

.widget-row {
    --app-cell-note-max-width: min(45vw, 300px);
}
.widget-row--title-badge :deep(.t-cell__title-text) {
    overflow: visible;
}
.widget-row--avatar {
    --td-cell-vertical-padding: 12px;
}
.widget-row--icon-action {
    --td-button-extra-small-height: 24px;
}
.widget-row--danger {
    --td-cell-title-color: var(--td-error-color);
    --setting-icon-color: var(--td-error-color);
}
.widget-right {
    display: flex;
    align-items: center;
    line-height: 1;
}
.widget-row--inline-input :deep(.t-cell__title) {
    flex: 0 1 auto;
}
.widget-row--inline-input :deep(.t-cell__right) {
    flex: 1 1 0;
    min-width: 0;
}
.widget-row--inline-input :deep(.t-cell__right-icon) {
    width: 100%;
    min-width: 0;
}
.widget-inline-input {
    display: flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    max-width: 100%;
    --td-button-extra-small-height: 24px;
}
.widget-inline-input input {
    flex: 1;
    width: 0;
    min-width: 0;
    height: 28px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--td-text-color-primary);
    font-size: 16px;
    text-align: end;
}
.widget-inline-input input::placeholder {
    color: var(--td-text-color-placeholder);
}
.widget-row :deep(input:focus) {
    outline: none;
    box-shadow: none;
}
.widget-color-note {
    display: inline-flex;
    align-items: center;
    vertical-align: middle;
    gap: 6px;
}
.widget-color-preview {
    display: block;
    width: 18px;
    height: 18px;
    border: 1px solid var(--td-component-border);
    border-radius: 4px;
}
.widget-extended {
    background: var(--td-bg-color-container);
    padding: 0 16px 12px;
}
</style>
