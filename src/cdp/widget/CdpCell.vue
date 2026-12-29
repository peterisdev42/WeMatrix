<template>
    <Cell class="cdp-cell" :class="{ 'cdp-cell--arrow': showArrow, 'cdp-cell--danger': danger, 'cdp-cell--center-avatar': centerAvatar, 'cdp-cell--trailing-tags': hasTags && tagPosition !== 'label' }" :title="href || labelTags || statusInline ? renderTitle : title" v-bind="descriptionProps" :note="(avatar && trailingAvatar) || (hasTags && tagPosition !== 'label') || (status && !statusInline) ? renderNote : note" :image="avatar && !trailingAvatar ? renderAvatar : undefined" :left-icon="icon ? renderLeftIcon : undefined" :right-icon="checked !== undefined || rightContent || busy || rightIcon ? renderRightIcon : undefined" align="middle" :hover="interactive && !disabled && !busy" :arrow="showArrow" :bordered="bordered ?? true" :required="required" :role="checked !== undefined ? (radio ? 'radio' : 'checkbox') : interactive && !href ? 'button' : undefined" :aria-checked="checked" :tabindex="interactive && !disabled && !busy && !href ? 0 : undefined" :aria-disabled="(disabled && !avatarPreview) || busy ? true : undefined" :aria-busy="busy || undefined" @click="activate" @keydown="key">
        <template v-if="slots.description" #description><slot name="description" /></template>
        <template v-if="slots.note" #note><slot name="note" /></template>
    </Cell>
</template>

<script setup lang="ts">
import { Avatar, Badge, Cell, Checkbox, Loading, Radio } from 'tdesign-mobile-vue'
import { computed, h, ref, watch } from 'vue'
import type { TNode } from 'tdesign-mobile-vue/es/common'
import CdpAccessibleDialog from '../components/CdpAccessibleDialog.vue'
import { t } from '@/i18n'
import CdpTags from './CdpTags.vue'
import { icons } from '@/icons'
import type { CdpIconName } from '../core/values'
import type { AvatarBadge, AvatarValue, StatusValue, TagValue } from './types'

const props = withDefaults(defineProps<{
    title?: string
    href?: string
    external?: boolean
    description?: string | TNode
    hasDescription?: boolean
    note?: string | TNode
    icon?: CdpIconName
    avatar?: AvatarValue
    avatarPreview?: boolean
    avatarBadge?: AvatarBadge
    status?: StatusValue
    statusInline?: boolean
    avatarSize?: string
    avatarPosition?: 'left' | 'right'
    tags?: readonly TagValue[]
    tagPosition?: 'right' | 'label'
    rightIcon?: CdpIconName
    rightContent?: TNode
    iconActionLabel?: string
    arrow?: boolean
    checked?: boolean
    radio?: boolean
    interactive?: boolean
    disabled?: boolean
    busy?: boolean
    danger?: boolean
    bordered?: boolean
    required?: boolean
}>(), { checked: undefined })
const slots = defineSlots<{ description?: () => unknown; note?: () => unknown }>()
const descriptionProps = computed(() => (typeof props.description === 'function' || props.description?.trim() ? { description: props.description } : {}))
const showArrow = computed(() => props.arrow && !props.rightContent && !props.rightIcon && props.checked === undefined && props.interactive && !props.disabled && !props.busy)
const trailingAvatar = computed(() => Boolean(props.avatar && (props.icon || props.avatarPosition === 'right')))
const centerAvatar = computed(() => Boolean(props.avatar && (!props.hasDescription || props.avatarSize)))
const hasTags = computed(() => Boolean(props.tags?.length))
const labelTags = computed(() => (hasTags.value && props.tagPosition === 'label' ? props.tags : undefined))

function renderTitle() {
    return h('span', { class: 'cdp-cell__heading' }, [
        props.href
            ? h(
                  'a',
                  {
                      class: 'cdp-cell__link',
                      href: !props.disabled && !props.busy ? props.href : undefined,
                      target: props.external ? '_blank' : undefined,
                      rel: props.external ? 'noopener noreferrer' : undefined,
                      onClick: (event: MouseEvent) => event.preventDefault(),
                  },
                  props.title,
              )
            : h('span', props.title),
        props.statusInline && renderStatus(true),
        labelTags.value && h(CdpTags, { tags: labelTags.value, label: props.title }),
    ])
}

const avatarOpen = ref(false)
let avatarOpener: HTMLElement | undefined
function closeAvatar() {
    avatarOpen.value = false
    avatarOpener?.focus({ preventScroll: true })
}
watch(() => props.avatarPreview, (allowed) => { if (!allowed) avatarOpen.value = false })
const failedAvatar = ref<string>()
watch(
    () => props.avatar?.src,
    () => {
        failedAvatar.value = undefined
        avatarOpen.value = false
    },
)

function renderAvatar() {
    const avatar = props.avatar
    if (!avatar) return
    const src = avatar.src
    const image = h(
        Avatar,
        {
            key: src,
            badgeProps: props.avatarBadge,
            image: failedAvatar.value === src ? undefined : src,
            size: props.avatarSize ?? '40px',
            onError: () => {
                if (props.avatar?.src === src) failedAvatar.value = src
            },
        },
        () => avatar.fallback,
    )
    if (!props.avatarPreview || !src || failedAvatar.value === src) return image
    return h('span', { class: 'cdp-avatar-preview' }, [
        h('button', {
            type: 'button',
            class: 'cdp-avatar-preview__trigger',
            'aria-label': t('cdp.previewImage') + ' ' + (props.title ?? ''),
            onClick: (event: MouseEvent) => {
                event.stopPropagation()
                avatarOpener = event.currentTarget instanceof HTMLElement ? event.currentTarget : undefined
                avatarOpen.value = true
            },
        }, [image]),
        avatarOpen.value && h(CdpAccessibleDialog, {
            visible: true,
            title: props.title ?? t('cdp.previewImage'),
            content: () => h('img', { class: 'cdp-avatar-preview__image', src, alt: props.title ?? '' }),
            confirmBtn: t('common.close'),
            dismissOnOverlay: true,
            onConfirm: closeAvatar,
            onCancel: closeAvatar,
        }),
    ])
}

const statusColors = { neutral: 'var(--td-text-color-secondary)', success: 'var(--td-success-color)', warning: 'var(--td-warning-color)', error: 'var(--td-error-color)' }
function renderStatus(inline = false) {
    const status = props.status
    if (!status) return
    return h('span', { class: 'cdp-cell__status', role: inline ? 'img' : undefined, 'aria-label': inline ? status.label : undefined }, [
        h(Badge, { dot: true, color: statusColors[status.tone], 'aria-hidden': 'true' }),
        !inline && h('span', { class: 'cdp-cell__status-text' }, status.label),
    ])
}

function renderNote() {
    if (props.status) return renderStatus()
    if (trailingAvatar.value) return renderAvatar()
    if (props.tags) return h(CdpTags, { tags: props.tags, label: props.title })
}

function renderLeftIcon() {
    return props.icon && h(icons[props.icon], { 'aria-hidden': 'true' })
}

function renderRightIcon() {
    if (props.checked !== undefined && !props.busy) {
        const indicator = { checked: props.checked, disabled: props.disabled, borderless: true, inert: true, 'aria-hidden': 'true', class: 'cdp-cell__check-mark' }
        return props.radio ? h(Radio, { ...indicator, icon: 'circle' }) : h(Checkbox, { ...indicator, icon: 'rectangle' })
    }
    if (props.rightContent) return props.rightContent(h)
    const icon = props.busy ? h(Loading, { size: '18px', 'aria-hidden': 'true' }) : props.rightIcon && h(icons[props.rightIcon], { 'aria-hidden': 'true' })
    if (!props.iconActionLabel || !icon) return icon
    return h(
        'button',
        {
            type: 'button',
            class: 'cdp-cell__icon-action',
            disabled: props.disabled || props.busy,
            'aria-label': props.iconActionLabel,
            onClick: (event: MouseEvent) => {
                event.stopPropagation()
                if (!props.disabled && !props.busy) emit('activate')
            },
        },
        [icon],
    )
}

const emit = defineEmits<{ activate: [] }>()

function activate() {
    if (props.interactive && !props.disabled && !props.busy) emit('activate')
}
function key(event: KeyboardEvent) {
    if (event.target !== event.currentTarget || !props.interactive || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    if (!event.repeat) activate()
}
</script>

<style scoped>
.cdp-cell {
    align-items: center;
}
.cdp-cell :deep(.t-cell__description),
.cdp-cell :deep(.t-cell__note),
.cdp-cell :deep(.t-cell__title-text) {
    overflow-wrap: anywhere;
}
.cdp-cell :deep(.t-cell__description) {
    white-space: pre-wrap;
}
.cdp-cell :deep(.t-cell__title),
.cdp-cell :deep(.t-cell__note) {
    min-width: 0;
}
.cdp-cell :deep(.t-cell__title-text),
.cdp-cell :deep(.t-cell__note:not(:has(> *))) {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}
.cdp-cell :deep(.t-cell__title-text:not(:has(> *))) {
    display: block;
}
.cdp-cell :deep(.t-cell__note:not(:has(> *))) {
    display: block;
    flex: 0 1 auto;
    max-width: 55%;
    text-align: end;
}
.cdp-cell--arrow:has(.t-cell__note) :deep(.t-cell__title:not(:has(.t-cell__description))) {
    flex: 0 0 auto;
    max-inline-size: 50%;
}
.cdp-cell--arrow :deep(.t-cell__note) {
    margin-inline-start: auto;
}
.cdp-cell--arrow:has(.t-cell__description) :deep(.t-cell__note:not(:has(.t-avatar))) {
    margin-inline-start: auto;
    align-self: flex-start;
    line-height: var(--td-line-height-body-large, 24px);
}
.cdp-cell--arrow:has(.t-cell__description) :deep(.t-cell__right) {
    align-self: flex-start;
    display: grid;
    place-items: center;
    min-block-size: var(--td-line-height-body-large, 24px);
}
.cdp-cell--arrow:has(.t-cell__description) :deep(.t-cell__title) {
    align-self: flex-start;
}
.cdp-cell :deep(.t-cell__right) {
    flex-shrink: 0;
}
.cdp-cell :deep(.cdp-cell__icon-action) {
    display: grid;
    place-items: center;
    min-width: 32px;
    min-height: 32px;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
}
.cdp-cell :deep(.cdp-cell__icon-action:focus-visible) {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
.cdp-cell--field :deep(.t-cell__title) {
    flex: 0 1 auto;
    max-width: 58%;
    min-width: 0;
}
.cdp-cell--field :deep(.t-cell__note) {
    flex: 1;
    max-width: none;
    min-width: 0;
}
.cdp-cell--untitled-field :deep(.t-cell__title:empty) {
    display: none;
}
.cdp-cell--untitled-field :deep(.t-cell__note) {
    flex-direction: column;
    align-items: stretch;
    width: 100%;
    max-width: none;
    margin-inline: 0;
    text-align: start;
}
.cdp-cell :deep(.cdp-avatar-preview__trigger) {
    display: flex;
    border: 0;
    padding: 0;
    background: transparent;
}
:global(.cdp-avatar-preview__image) {
    max-width: 100%;
    max-height: 60vh;
    object-fit: contain;
}
.cdp-cell--danger :deep(.t-cell__title-text) {
    color: var(--td-error-color);
}
/* The inline native badge leaves a baseline gap below loaded images. */
.cdp-cell--center-avatar :deep(.t-avatar__badge > .t-badge) {
    display: flex;
}
.cdp-cell--center-avatar :deep(.t-cell__left) {
    align-self: center;
}
.cdp-cell--center-checkbox {
    --td-checkbox-vertical-padding: 0px;
}
.cdp-cell--single-line-note :deep(.t-cell__note) {
    min-width: 0;
}
.cdp-cell--single-line-note :deep(.t-cell__note) {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.cdp-cell--single-line-note :deep(.t-cell__note) {
    flex: 0 1 auto;
    max-width: 60%;
    text-align: end;
}
.cdp-cell--center-avatar,
.cdp-cell--center-checkbox {
    align-items: center;
}
.cdp-cell--trailing-tags :deep(.t-cell__note) {
    flex: 0 1 60%;
    min-width: 0;
}
.cdp-cell :deep(.cdp-cell__heading) {
    display: flex;
    align-items: center;
    gap: var(--td-spacer, 8px);
    min-width: 0;
}
.cdp-cell :deep(.cdp-cell__heading:has(.cdp-tags) > span:first-child) {
    max-width: 52%;
}
.cdp-cell--trailing-tags :deep(.cdp-tags__visible) {
    justify-content: flex-end;
}
.cdp-cell :deep(.cdp-cell__status) {
    display: inline-flex;
    min-width: 0;
    max-width: 100%;
    align-items: center;
    gap: 4px;
}
.cdp-cell :deep(.cdp-cell__status-text),
.cdp-cell :deep(.cdp-cell__color-value) {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.cdp-cell :deep(.cdp-cell__link),
.cdp-cell :deep(.cdp-cell__heading > span:first-child) {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}
.cdp-cell :deep(.cdp-cell__link) {
    color: inherit;
    text-decoration: inherit;
}
.cdp-cell :deep(.cdp-cell__swatch) {
    display: inline-block;
    flex: none;
    width: 16px;
    height: 16px;
    margin-inline-start: 8px;
    border: 1px solid var(--td-component-border);
    border-radius: var(--td-radius-small, 3px);
}
/* An opener can still have TDesign's timed press feedback as its popup takes focus. */
.cdp-cell[inert] {
    --td-cell-hover-color: var(--td-cell-bg-color, var(--td-bg-color-container));
}
.cdp-cell:focus,
.cdp-cell :deep(.cdp-cell__link:focus) {
    outline: none;
}
.cdp-cell:focus-visible,
.cdp-cell:has(.cdp-cell__link:focus-visible) {
    background-color: var(--td-cell-hover-color, var(--td-bg-color-secondarycontainer));
}
.cdp-cell--secret {
    align-items: center;
}
.cdp-cell--secret :deep(.cdp-cell__icon-action) {
    align-self: stretch;
    min-height: 0;
}
.cdp-cell :deep(.cdp-cell__check-mark) {
    pointer-events: none;
    --td-checkbox-bg-color: transparent;
    --td-radio-bg-color: transparent;
    --td-radio-vertical-padding: 0px;
    --td-radio-horizontal-padding: 0px;
    --td-checkbox-horizontal-padding: 0px;
    --td-checkbox-vertical-padding: 0px;
}
.cdp-cell--slider {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: var(--td-spacer-2, 16px);
    align-items: baseline;
    position: relative;
}
.cdp-cell--slider :deep(.t-cell__left:empty) {
    display: none;
}
.cdp-cell--slider :deep(.t-cell__title) {
    display: contents;
}
.cdp-cell--slider :deep(.t-cell__description) {
    grid-column: 1 / -1;
    grid-row: 2;
    min-width: 0;
}
.cdp-cell--slider :deep(.t-cell__note) {
    grid-column: 2;
    grid-row: 1;
    max-width: none;
}
.cdp-cell--slider :deep(.t-cell__right) {
    position: absolute;
    inset-inline-end: var(--td-cell-horizontal-padding, 16px);
    inset-block-end: 4px;
    pointer-events: none;
}
.cdp-cell--slider:has(.t-cell__left-icon) {
    grid-template-columns: auto minmax(0, 1fr) auto;
}
.cdp-cell--slider:has(.t-cell__left-icon) :deep(.t-cell__note) {
    grid-column: 3;
}
</style>
