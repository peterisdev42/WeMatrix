<template>
    <div v-if="state.visible && !config" role="status" class="widget-error" data-widget-invalid>{{ $t('widgets.invalidConfig') }}</div>
    <div v-else-if="state.visible && config" :data-widget-id="config.widget" :data-widget-layout="config.combo.layout" :data-widget-editor="editor" :data-widget-variant="'variant' in config.combo ? config.combo.variant : undefined" :aria-busy="state.readStatus === 'loading' || state.writeStatus === 'pending'" :data-widget-focused="state.focused || undefined" :data-widget-required="state.required || undefined" :data-widget-dirty="state.dirty || undefined" @focusout="blur">
        <WidgetCell :label="config.label" :description="config.description" :icon="config.icon" :required="state.required" :layout="config.combo.layout" :interactive="trigger" :href="config.widget === 'external-link' && editable ? config.value : undefined" :indicator="indicator" @activate="activate">
            <template v-if="(config.combo.layout === 'cell' && native) || (inline && compact) || (!inline && field) || definition?.kind === 'information'" #note>
                <WidgetField v-if="inline" :config="config" :combo="config.combo" :value="current" :label="config.label" :disabled="!editable" :required="state.required" @change="change" @invalid="invalid = true" @search="request('search', session?.id, definition?.sensitive ? undefined : $event)" />
                <InformationWidget v-else-if="definition?.kind === 'information' && state.readStatus === 'idle'" :config="config" :enabled="editable" @copy="copy" />
                <span v-else-if="field && state.readStatus === 'idle'">{{ summary }}</span>
            </template>

            <template v-if="config.combo.layout !== 'cell' || native || (inline && !compact) || config.widget === 'swipe-action'" #default>
                <NativeFiles v-if="native && (config.widget === 'file-picker' || config.widget === 'media-picker')" :label="$t('widgets.chooseFile')" :limits="config.props" :multiple="config.widget === 'media-picker' || config.props.multiple" :disabled="!editable" @open="start" @cancel="close(true)" @files="nativeFiles" @invalid="invalid = true" />
                <WidgetField v-else-if="inline" :config="config" :combo="config.combo" :value="current" :label="config.label" :disabled="!editable" :required="state.required" @change="change" @invalid="invalid = true" @search="request('search', session?.id, definition?.sensitive ? undefined : $event)" />
                <InformationWidget v-else-if="definition?.kind === 'information' && state.readStatus === 'idle'" :config="config" :enabled="editable" @copy="copy" />
                <Button v-else-if="config.widget === 'action'" :disabled="!editable" :aria-label="config.label" @click="activate">{{ config.combo.variant === 'icon-button' ? '✓' : config.label }}</Button>
                <SwipeCell v-else-if="config.widget === 'swipe-action'" :disabled="!editable" :right="[{ text: config.label, onClick: activate }]">
                    <Button variant="text" :disabled="!editable" @click="activate">{{ config.label }}</Button>
                </SwipeCell>
                <span v-else-if="field && state.readStatus === 'idle'">{{ summary }}</span>
            </template>
        </WidgetCell>
        <div v-if="reason || invalid || conflict || state.validation === 'invalid' || state.readStatus !== 'idle' || state.writeStatus !== 'idle' || state.feedback?.length || state.dirty || (manual && editing)" class="widget-feedback">
            <div v-if="reason" role="status">{{ $t(reason) }}</div>
            <Loading v-if="state.readStatus === 'loading' || state.writeStatus === 'pending'" :text="$t('widgets.loading')" />
            <Button v-if="state.readStatus === 'failed'" variant="text" @click="request('retry-read')">{{ $t('widgets.retry') }}</Button>
            <div v-if="invalid || state.validation === 'invalid'" role="alert">{{ $t('widgets.invalid') }}</div>
            <div v-if="conflict || state.writeStatus === 'conflict'" role="alert">{{ $t('widgets.conflict') }}</div>
            <div v-else-if="state.writeStatus === 'failed'" role="alert">
                {{ $t('widgets.failed') }}
                <Button v-if="closedDraft && editable" variant="text" @click="send(closedDraft.value, closedDraft.requestId)">{{ $t('widgets.retry') }}</Button>
            </div>
            <div v-else-if="state.writeStatus === 'saved'" role="status">{{ $t('widgets.saved') }}</div>
            <div v-else-if="state.dirty && state.writeStatus === 'idle'" role="status">{{ $t('widgets.states.dirty') }}</div>
            <div v-for="message in state.feedback" :key="message.messageKey" :role="message.severity === 'error' ? 'alert' : 'status'">{{ $t(message.messageKey) }}</div>
            <Button v-if="manual && editing" :disabled="invalid || !requiredValid" @click="commit">{{ $t('widgets.save') }}</Button>
        </div>
        <NativeChoiceOverlay v-if="isModal && session && nativeChoice" :config="config" :menu="menu" :request-id="session.id" @select="chooseNative" @path="finishNative" @cancel="!confirmation && close(true)" />
        <EditorHost v-else-if="isModal && session" :request-id="session.id" :label="config.label" :editor="field ? editor : menu ? 'sheet' : 'dialog'" :pending="state.writeStatus === 'pending' || checking" :invalid="invalid || conflict || !requiredValid || (confirmation?.confirmation?.kind === 'typed-confirm' && typed !== confirmation.confirmation.text)" :destructive="confirmation?.confirmation?.kind === 'destructive' || confirmation?.confirmation?.kind === 'typed-confirm'" @cancel="close(true)" @confirm="field ? commit() : confirmAction()">
            <WidgetField v-if="field" :config="config" :combo="config.combo" :value="current" :label="config.label" :disabled="!editable" :required="state.required" @change="change" @invalid="invalid = true" @search="request('search', session.id, definition?.sensitive ? undefined : $event)" />
            <template v-else-if="confirmation?.confirmation">
                <p>{{ confirmation.confirmation.message }}</p>
                <Input v-if="confirmation.confirmation.kind === 'typed-confirm'" :label="$t('widgets.typeToConfirm', { text: confirmation.confirmation.text })" :value="typed" :disabled="checking" @change="typed = String($event)" />
            </template>
            <p v-if="invalid" role="alert">{{ $t('widgets.invalid') }}</p>
            <p v-if="conflict" role="alert">{{ $t('widgets.conflict') }}</p>
        </EditorHost>
    </div>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, shallowRef, watch } from 'vue'
import { Button, Input, Loading, SwipeCell } from 'tdesign-mobile-vue'
import { useI18n } from 'vue-i18n'
import type { Action, WidgetEvent, WidgetState } from '../core/contracts'
import { initialState } from '../core/contracts'
import { registry } from '../core/registry'
import { createSession, widgetRequestId } from '../core/session'
import { canEdit, hasValue, isWidgetConfig, validateValue } from '../core/validation'
import { action, cloneValue, equalValue, file, flattenChoices, object, scalar } from '../core/values'
import InformationWidget from '../implementations/InformationWidget.vue'
import NativeFiles from '../implementations/NativeFiles.vue'
import WidgetCell from './WidgetCell.vue'
import WidgetField from './WidgetField.vue'
import EditorHost from './EditorHost.vue'
import NativeChoiceOverlay from './NativeChoiceOverlay.vue'
import { widgetAdapters } from './adapters'

const props = defineProps<{ config: unknown; state?: WidgetState; pageRequest?: string }>()
const emit = defineEmits<{ intent: [event: WidgetEvent] }>()
const { t } = useI18n()
const adapters = inject(widgetAdapters, {})
const config = computed(() => (isWidgetConfig(props.config) ? props.config : undefined))
const definition = computed(() => (config.value ? registry[config.value.widget] : undefined))
const state = computed(() => props.state ?? initialState)
const editable = computed(() => Boolean(config.value) && canEdit(state.value))
const field = computed(() => definition.value?.kind === 'field' || definition.value?.kind === 'custom')
const editor = computed(() => config.value?.combo.editor ?? 'none')
const compact = computed(() => config.value?.combo.layout === 'cell' && ['switch', 'checkbox', 'stepper', 'duration'].some((id) => id === config.value?.widget))
const inline = computed(() => field.value && editor.value === 'inline' && canEdit({ ...state.value, writeStatus: 'idle' }))
const native = computed(() => field.value && editor.value === 'native' && editable.value)
const session = shallowRef<ReturnType<typeof createSession>>()
const closedDraft = shallowRef<{ value: unknown; requestId: string }>()
const draft = shallowRef<unknown>()
const editing = shallowRef(false)
const invalid = shallowRef(false)
const conflict = shallowRef(false)
const menu = shallowRef(false)
const confirmation = shallowRef<Action>()
const typed = shallowRef('')
const checking = shallowRef(false)
const locked = shallowRef(false)
let timer: ReturnType<typeof setTimeout> | undefined
const current = computed(() => {
    if (editing.value) return draft.value
    if (state.value.writeStatus === 'pending' && closedDraft.value) return closedDraft.value.value
    return config.value?.value
})
const summary = computed(() => {
    const value = current.value
    if (value === undefined || value === null) return t('widgets.empty')
    if (definition.value?.sensitive) return '••••••'
    if (typeof value === 'boolean') return t(value ? 'widgets.on' : 'widgets.off')
    const properties = config.value?.props
    if (properties && 'options' in properties) {
        const options = flattenChoices(properties.options)
        const label = (item: unknown) => options.find(({ option }) => option.value === item)?.option.label ?? String(item)
        if (scalar(value)) return label(value)
        if (Array.isArray(value) && value.every(scalar)) return value.map(label).join(' · ')
    }
    if (file(value)) return value.name
    if (Array.isArray(value)) {
        if (!value.length) return t('widgets.empty')
        if (value.every(file)) return value.map((item) => item.name).join('、')
        return t('widgets.itemCount', { count: value.length })
    }
    if (object(value)) {
        if (typeof value.start === 'string' && typeof value.end === 'string') return value.start + ' – ' + value.end
        if (typeof value.name === 'string') return value.name
        if (value.unlimited === true) return t('widgets.unlimited')
        return t('widgets.itemCount', { count: Object.keys(value).length })
    }
    return String(value)
})
const trigger = computed(() => editable.value && Boolean((field.value && ['dialog', 'sheet', 'page'].includes(editor.value)) || definition.value?.kind === 'navigation' || (definition.value?.kind === 'action' && config.value?.combo.layout === 'cell' && config.value.widget !== 'swipe-action')))
const indicator = computed(() => {
    switch (config.value?.widget) {
        case 'external-link':
            return 'link'
        case 'copy-action':
            return 'copy'
        case 'download-action':
            return 'download'
        case 'share-action':
            return 'share'
        default:
            return field.value || definition.value?.kind === 'navigation' || config.value?.widget === 'action-menu' ? 'arrow' : undefined
    }
})
const isModal = computed(() => Boolean(session.value) && (!field.value || ['dialog', 'sheet', 'page'].includes(editor.value)))
const nativeChoice = computed(() => {
    const record = config.value
    if (!record) return false
    return menu.value || record.widget === 'cascade-select' || record.widget === 'date-range' || ('variant' in record.combo && ((record.widget === 'single-select' && record.combo.variant === 'action-sheet') || (record.widget === 'date' && record.combo.variant === 'calendar')))
})
const page = computed(() => field.value && editor.value === 'page')
const manual = computed(() => inline.value && ['on-confirm', 'manual'].includes(config.value?.intent ?? 'none'))
const reason = computed(() => state.value.reasonKey || (state.value.availability !== 'available' ? 'widgets.' + state.value.availability : state.value.access !== 'editable' ? 'widgets.' + state.value.access : ''))
const requiredValid = computed(() => !state.value.required || hasValue(current.value))

function request(type: 'open' | 'cancel' | 'close' | 'retry-read' | 'search', id?: string, query?: string) {
    if (config.value) emit('intent', { type, requestId: id ?? widgetRequestId(config.value.id), query })
}
function start() {
    const record = config.value
    if (!record || !editable.value || locked.value || session.value) return
    if (page.value && !adapters.openPage) {
        invalid.value = true
        return
    }
    const active = createSession(record.id, record.value)
    session.value = active
    draft.value = record.value === undefined ? undefined : cloneValue(record.value)
    editing.value = true
    conflict.value = false
    invalid.value = false
    request('open', active.id)
    if (page.value) adapters.openPage?.({ requestId: active.id, label: record.label, signal: active.signal })
}
function close(cancel: boolean) {
    const active = session.value
    clearTimeout(timer)
    if (!active) return
    active.close()
    session.value = undefined
    editing.value = false
    draft.value = undefined
    typed.value = ''
    confirmation.value = undefined
    checking.value = false
    menu.value = false
    invalid.value = false
    conflict.value = false
    if (cancel) request('cancel', active.id)
    request('close', active.id)
    if (page.value) adapters.closePage?.(active.id)
}
function finishNative(value: unknown) {
    change(value)
    if (invalid.value) {
        close(true)
        invalid.value = true
    } else commit()
}
function chooseNative(index: number) {
    const record = config.value
    if (record?.widget === 'action-menu') {
        const item = record.value?.[index]
        if (item) pickAction(item)
    }
    if (record?.widget === 'single-select') {
        const option = record.props.options[index]
        if (option && !option.disabled) finishNative(option.value)
    }
}
function send(value: unknown, id: string) {
    const record = config.value
    if (!record || !editable.value || locked.value || record.intent === 'none' || conflict.value || (state.value.required && !hasValue(value)) || !validateValue(record, value, true)) return
    locked.value = true
    closedDraft.value = { value: cloneValue(value), requestId: id }
    emit('intent', { type: 'commit', requestId: id, value: cloneValue(value), intent: record.intent })
    void nextTick(() => {
        locked.value = false
    })
}
function change(value: unknown) {
    const record = config.value
    if (!record || !editable.value || locked.value || record.intent === 'none') return
    if (!session.value && equalValue(value, current.value)) return
    if (!session.value && !editing.value) start()
    if (!session.value) return
    const active = session.value
    active.set(value)
    draft.value = cloneValue(value)
    invalid.value = !validateValue(record, value, true)
    emit('intent', { type: 'draft', requestId: active.id, value: cloneValue(value), intent: record.intent })
    if (!inline.value && !native.value) return
    if (record.intent === 'immediate' || record.intent === 'on-submit' || native.value) commit()
    if (record.intent === 'debounced') {
        clearTimeout(timer)
        timer = setTimeout(commit, 350)
    }
}
function commit() {
    const active = session.value
    if (!active || !editable.value || invalid.value || conflict.value || !requiredValid.value) return
    if (active.dirty && active.submit()) send(active.draft, active.id)
    close(false)
}
function blur(event: FocusEvent) {
    if (config.value?.intent !== 'on-blur') return
    if (event.currentTarget instanceof HTMLElement && event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
    commit()
}
function perform(item: Action) {
    if (!config.value || !editable.value || locked.value) return
    locked.value = true
    emit('intent', { type: 'action', requestId: session.value?.id ?? widgetRequestId(config.value.id), action: cloneValue(item) })
    void nextTick(() => {
        locked.value = false
    })
    if (session.value) close(false)
}
function pickAction(item: Action) {
    if (item.confirmation && item.confirmation.kind !== 'none') {
        if (!session.value) start()
        confirmation.value = item
        menu.value = false
    } else perform(item)
}
async function confirmAction() {
    const item = confirmation.value
    const active = session.value
    if (!item || !active || !editable.value || checking.value) return
    const policy = item.confirmation
    if (policy?.kind === 'typed-confirm' && typed.value !== policy.text) return
    if (policy && 'extensionId' in policy) {
        checking.value = true
        try {
            if (!(await adapters.confirm?.(policy, active.signal)) || active.signal.aborted || session.value !== active) {
                if (session.value === active) {
                    close(true)
                    invalid.value = true
                }
                return
            }
        } catch (error) {
            if (session.value === active) {
                close(true)
                invalid.value = true
            }
            if (!(error instanceof Error)) throw error
            return
        } finally {
            if (session.value === active) checking.value = false
        }
    }
    perform(item)
}
function activate() {
    const record = config.value
    if (!record || !editable.value || locked.value) return
    const id = widgetRequestId(record.id)
    if (record.widget === 'navigation' && record.value) emit('intent', { type: 'navigate', requestId: id, targetId: record.value })
    else if (record.widget === 'external-link' && record.value) emit('intent', { type: 'external-link', requestId: id, url: record.value })
    else if (record.widget === 'action-menu') {
        start()
        menu.value = true
    } else if (action(record.value)) pickAction(record.value)
    else if (field.value) start()
}
function copy(value: string) {
    if (editable.value) perform({ actionId: 'sample.copy', payload: value })
}
function nativeFiles(files: File[]) {
    const record = config.value
    if (!native.value || !session.value || !record) return
    change(record.widget === 'file-picker' && !record.props.multiple ? files[0] : files)
}
watch(
    () => config.value?.value,
    (value, previous) => {
        if (equalValue(value, previous)) return
        if (session.value?.dirty) conflict.value = true
        else if (session.value) {
            session.value.set(value)
            draft.value = cloneValue(value)
        }
    },
)
watch([() => config.value?.id, () => config.value?.widget, () => config.value?.combo, () => state.value.visible, () => state.value.access, () => state.value.availability], () => {
    if (session.value) close(true)
    closedDraft.value = undefined
})
watch(
    () => props.pageRequest,
    (id, previous) => {
        if (page.value && session.value && previous === session.value.id && id !== previous) close(true)
    },
)
watch(
    () => state.value.writeStatus,
    (status) => {
        if (status === 'saved') closedDraft.value = undefined
    },
)
watch(
    config,
    (value) => {
        if (!value && props.config !== undefined && import.meta.env.DEV) console.warn('[WidgetRenderer] Invalid widget ID, props, value or editor tuple')
    },
    { immediate: true },
)
onBeforeUnmount(() => close(true))
</script>

<style scoped>
[data-widget-focused] {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
}
.widget-feedback,
.widget-error {
    padding: 8px 16px;
    overflow-wrap: anywhere;
}
.widget-feedback [role='alert'],
.widget-error {
    color: var(--td-error-color);
}
</style>
