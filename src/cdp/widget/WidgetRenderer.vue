<template>
    <div v-if="resolveValue(widget.visible ?? true)" ref="root" class="cdp-widget" :data-cdp-widget="widget.id" :data-testid="widget.id">
        <CdpCollapse v-if="widget.kind === 'readonly-collapse'" :widget="widget" />
        <CdpSwipeCell v-else-if="swipe" :id="widget.id" :actions="swipe.actions" :equivalent="swipe.equivalent" :disabled="disabled" :busy="rowPending" @action="actionOption">
            <CdpWidgetRow :inert="open || Boolean(confirmation)" :widget="widget" :value="stepper?.preview.value ?? value" :interactive="!passive" :readonly="model.readonly.value" :disabled="disabled" :unavailable="unavailable" :no-options="noOptions" :pending="rowPending" :revealed="revealed" @activate="activate" @commit="commitControl" />
        </CdpSwipeCell>
        <CdpWidgetRow v-else :inert="open || Boolean(confirmation)" :widget="widget" :value="stepper?.preview.value ?? value" :interactive="!passive" :readonly="model.readonly.value" :disabled="disabled" :unavailable="unavailable" :no-options="noOptions" :pending="rowPending" :revealed="revealed" @activate="activate" @commit="commitControl" />

        <input v-if="widget.kind === 'file-picker'" ref="file" type="file" hidden :accept="widget.accept" @change="chooseFile" />
        <CdpTextDialog v-if="open && textEditor" :config="textEditor" :label="title" :value="value" :pending="pending" :error="error" @commit="commit" @cancel="cancel" />
        <CdpSelector v-if="selector" :visible="open" :config="selector" :label="title" :value="value" :pending="pending" @commit="commit" @cancel="cancel" />
        <CdpUploadDialog v-if="open && upload" :config="upload" :label="title" :value="value" :error="error" :pending="pending" @commit="commit" @cancel="cancel" />
        <CdpAccessibleDialog v-if="open && formDialog" dismiss-on-overlay :busy="formPending" :visible="true" :title="resolveValue(formDialog.title)" :cancel-btn="{ content: t('cdp.cancel'), variant: 'text', disabled: formPending }" :confirm-btn="{ content: t('cdp.confirm'), variant: 'text', loading: formPending }" @confirm="form?.submit()" @cancel="cancel">
            <CdpForm ref="form" :config="formDialog" dialog @saved="close" />
        </CdpAccessibleDialog>
        <ActionSheet v-if="open && widget.kind === 'action-menu'" :visible="true" :description="title" :items="menuItems" :show-cancel="!pending" :cancel-text="t('cdp.cancel')" @selected="(_item, index) => actionOption(choices[index])" @cancel="cancel" @close="(event) => !isActionSheetSelection(event) && cancel()" />
        <CdpAccessibleDialog v-if="confirmation" dismiss-on-overlay :busy="pending" :visible="true" :title="resolveValue(confirmation.config.title)" :content="confirmationContent" :cancel-btn="{ content: t('cdp.cancel'), variant: 'text', disabled: pending }" :confirm-btn="{ content: resolveValue(confirmation.config.confirmLabel ?? t('cdp.confirm')), theme: confirmation.danger ? 'danger' : 'primary', variant: 'text', loading: pending, disabled: pending }" @confirm="confirmAction" @cancel="cancel" />
    </div>
</template>

<script setup lang="ts">
import CdpAccessibleDialog from '../components/CdpAccessibleDialog.vue'
import { showToast } from '@/feedback'
import { computed, h, inject, nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { matchedRouteKey, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import { useStepperBatch } from './stepper-batch'
import { ActionSheet } from 'tdesign-mobile-vue'
import { LoadingIcon } from 'tdesign-icons-vue-next'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import { useOperation } from '../runtime/operation'
import type { ActionOption, Confirmation } from '../runtime/actions'
import type { WidgetConfig } from './types'
import { widgetRegistry } from './registry'
import { useWidgetModel } from './models'
import type { EditorValue } from './models'
import CdpCollapse from './CdpCollapse.vue'
import CdpForm from '../form/CdpForm.vue'
import { canSelect } from './choices'
import CdpSelector from './CdpSelector.vue'
import CdpSwipeCell from './CdpSwipeCell.vue'
import CdpTextDialog from './CdpTextDialog.vue'
import CdpUploadDialog from './CdpUploadDialog.vue'
import CdpWidgetRow from './CdpWidgetRow.vue'
import { isActionSheetSelection } from './native-events'
import { acceptsFile } from './file-accept'

const props = defineProps<{ widget: WidgetConfig }>()
const runtime = useRuntime()
const t = (key: string) => runtime.adapters.value.translate(key)
const title = computed(() => runtime.title(props.widget))
const spec = computed(() => widgetRegistry[props.widget.kind])
const root = useTemplateRef<HTMLElement>('root')
const form = useTemplateRef<{ submit: () => void; pending: boolean }>('form')
const file = useTemplateRef<HTMLInputElement>('file')
const model = useWidgetModel(
    computed(() => props.widget),
    t,
)
const operation = useOperation()
const value = model.value
const pending = computed(() => model.pending.value || operation.pending.value)
const revealed = ref(false)
const open = ref(false)
let opener: HTMLElement | undefined
const confirmation = shallowRef<{ actionId: string; config: Confirmation; danger: boolean; option?: ActionOption }>()

const rowPending = computed(() => pending.value && !open.value && !confirmation.value)
watch(open, (visible, _, cleanup) => {
    if (!visible || props.widget.kind !== 'textarea') return
    runtime.formLayers.add(cancel)
    cleanup(() => runtime.formLayers.delete(cancel))
}, { flush: 'sync' })

const accountCanNavigate = computed(() => {
    const widget = props.widget
    if (widget.kind !== 'navigation' || !widget.accountAvatar) return true
    return Boolean(widget.target && (runtime.adapters.value.navigation.canNavigate?.(widget.target) ?? true))
})
const passive = computed(() => !accountCanNavigate.value || (spec.value.renderer === 'control' && props.widget.kind !== 'checkbox') || ['readonly', 'readonly-multiline', 'readonly-collapse', 'status', 'swipe-status', 'tag', 'avatar'].includes(props.widget.kind))
const availableText = computed(() => typeof value.value === 'string' && value.value.length > 0)
const unavailable = computed(() => {
    const widget = props.widget
    return model.unavailable.value || (widget.kind === 'copy-text' && runtime.adapters.value.browser.canCopy?.() === false) || (widget.kind === 'share' && !runtime.adapters.value.browser.canShare()) || ('actionId' in widget && !runtime.actionAvailable(widget.actionId))
})
const noOptions = computed(() => !canSelect(props.widget, (id) => runtime.actionAvailable(id)))
const disabled = computed(() => {
    const widget = props.widget
    return noOptions.value || model.disabled.value || unavailable.value || ((widget.kind === 'copy-text' || widget.kind === 'secret') && !availableText.value)
})
const stepper = props.widget.kind === 'stepper' ? useStepperBatch({
    read: () => value.value,
    enabled: () => props.widget.kind === 'stepper' && !disabled.value && !model.readonly.value && resolveValue(props.widget.visible ?? true),
    write: commit,
}) : undefined
if (stepper && inject(matchedRouteKey, null)) {
    onBeforeRouteLeave(stepper.flush)
    onBeforeRouteUpdate(stepper.flush)
}
const swipe = computed(() => ('equivalent' in props.widget ? props.widget : undefined))
const choices = computed(() => (props.widget.kind === 'action-menu' ? props.widget.actions : []))
const activeChoice = shallowRef<string>()
const menuItems = computed(() =>
    choices.value.map((item) => ({
        label: resolveValue(item.label),
        color: item.confirmation ? 'var(--td-error-color)' : undefined,
        disabled: pending.value || resolveValue(item.disabled ?? false) || !runtime.actionAvailable(item.actionId),
        suffixIcon: pending.value && item.actionId === activeChoice.value ? () => h(LoadingIcon, { class: 'cdp-loading-icon', 'aria-hidden': 'true' }) : undefined,
    })),
)
const error = computed(() => model.error.value || operation.error.value)
const confirmationContent = () => {
    if (!confirmation.value) return
    const message = resolveValue(confirmation.value.config.message)
    return error.value ? [message, h('div', { role: 'alert', class: 'cdp-dialog-operation-error' }, error.value)] : message
}

watch(
    () => resolveValue(props.widget.visible ?? true),
    (visible) => {
        if (visible) return
        revealed.value = false
        operation.cancel()
        model.reset()
        close()
    },
)

watch(disabled, (disabled) => {
    if (!disabled) return
    revealed.value = false
    operation.cancel()
    close()
})
watch(
    [() => props.widget.id, () => ('binding' in props.widget ? props.widget.binding : undefined)],
    () => {
        stepper?.clear()
        revealed.value = false
        operation.cancel()
        close()
    },
    { flush: 'sync' },
)
watch(model.readonly, (readonly) => {
    if (readonly && open.value) close()
})

function close() {
    open.value = false
    confirmation.value = undefined
    const focus = opener
    opener = undefined
    if (focus?.isConnected) void nextTick(() => focus.focus({ preventScroll: true }))
}

function prepare() {
    const active = document.activeElement
    opener = active instanceof HTMLElement && root.value?.contains(active) ? active : (root.value?.querySelector<HTMLElement>('.cdp-cell') ?? undefined)
}

async function action(id: string) {
    const result = await operation.run((signal) => runtime.action(id, signal))
    if (result?.ok) {
        showToast(t('cdp.actionDone'), 'success', 1400)
        close()
    } else if (!confirmation.value) toastOperationError()
}

function toastOperationError() {
    if (operation.error.value) showToast(operation.error.value, 'error', 1800)
}

function confirmAction() {
    const next = confirmation.value
    if (!next) return
    if (next.option && (resolveValue(next.option.disabled ?? false) || !runtime.actionAvailable(next.actionId))) {
        close()
        return
    }
    void action(next.actionId)
}

function actionOption(option: ActionOption | undefined) {
    if (!option || pending.value || disabled.value || resolveValue(option.disabled ?? false) || !runtime.actionAvailable(option.actionId)) return
    prepare()
    if (option.confirmation) {
        open.value = false
        confirmation.value = { actionId: option.actionId, config: option.confirmation, danger: true, option }
    } else {
        activeChoice.value = option.actionId
        void action(option.actionId)
    }
}

function activate() {
    if (disabled.value || pending.value || open.value || confirmation.value || !accountCanNavigate.value) return
    const widget = props.widget
    prepare()
    switch (widget.kind) {
        case 'checkbox':
            if (!model.readonly.value) void commit(value.value !== true)
            return
        case 'secret':
            revealed.value = !revealed.value
            return
        case 'copy-text':
            void operation.run(async (signal) => {
                try {
                    await runtime.copy(widget.binding.read())
                    if (!signal.aborted) showToast(t('cdp.copied'), 'success', 1400)
                } catch {
                    if (!signal.aborted) showToast(t('cdp.copyFailed'), 'error', 1400)
                }
                return { ok: true }
            })
            return
        case 'navigation':
        case 'swipe-navigation':
        case 'swipe-avatar':
        case 'form-page':
        case 'swipe-form-page':
            if (!widget.target) return
            const target = widget.target
            void operation
                .run(async () => {
                    await runtime.adapters.value.navigation.navigate(target)
                    return { ok: true }
                })
                .then(toastOperationError)
            return
        case 'external-link':
            void operation
                .run(async () => {
                    const url = new URL(resolveValue(widget.url))
                    if (url.protocol !== 'https:' && url.protocol !== 'http:') return { ok: false, error: t('cdp.invalidLink') }
                    await runtime.adapters.value.browser.open(url)
                    return { ok: true }
                })
                .then(toastOperationError)
            return
        case 'action':
        case 'swipe-action':
        case 'download':
        case 'share':
            void action(widget.actionId)
            return
        case 'confirm-action':
        case 'danger-action':
            confirmation.value = { actionId: widget.actionId, config: widget.confirmation, danger: widget.kind === 'danger-action' }
            return
        case 'file-picker':
            if (!model.readonly.value && file.value) {
                file.value.value = ''
                file.value.click()
            }
            return
        default:
            if (!model.readonly.value) {
                model.reset()
                operation.cancel()
                open.value = true
            }
    }
}

function commitControl(value: EditorValue) {
    if (stepper && typeof value === 'number') stepper.queue(value)
    else void commit(value)
}

async function commit(value: EditorValue) {
    const result = await model.commit(value)
    if (result?.ok) {
        if (props.widget.kind === 'textarea') showToast(t('cdp.saved'), 'success', 1400)
        close()
    } else if (model.error.value && !upload.value && !textEditor.value) {
        showToast(model.error.value, 'error', 2200, selector.value ? 'top' : 'middle')
    }
    return result?.ok === true
}

function chooseFile(event: Event) {
    if (!(event.target instanceof HTMLInputElement)) return
    const value = event.target.files?.[0]
    if (!value || disabled.value || model.readonly.value || pending.value || props.widget.kind !== 'file-picker') return
    if (!acceptsFile(value, props.widget.accept)) {
        showToast(t('cdp.invalidFile'), 'error', 1800)
        return
    }
    void commit(value)
}

const textEditor = computed(() => {
    switch (props.widget.kind) {
        case 'text':
        case 'textarea':
        case 'password':
        case 'number':
            return props.widget
        default:
            return undefined
    }
})
const selector = computed(() => {
    switch (props.widget.kind) {
        case 'radio-group':
        case 'checkbox-group':
        case 'action-sheet':
        case 'picker':
        case 'cascader':
        case 'tree-select':
        case 'calendar':
        case 'date-range':
        case 'date-picker':
        case 'time-picker':
        case 'datetime-picker':
        case 'color-picker':
        case 'duration':
            return props.widget
        default:
            return undefined
    }
})
const upload = computed(() => {
    switch (props.widget.kind) {
        case 'file-upload':
        case 'image-upload':
        case 'avatar-upload':
            return props.widget
        default:
            return undefined
    }
})
const formDialog = computed(() => (props.widget.kind === 'form-dialog' ? props.widget.form : undefined))
const formPending = computed(() => Boolean(form.value?.pending))
function cancel() {
    if (!pending.value && !formPending.value) close()
}
</script>

<style scoped>
/* TDesign hides its divider on the last Cell. Match that rule at the Widget boundary. */
.cdp-widget:not(:last-child) :deep(.cdp-cell::after) {
    display: block;
}
</style>

<style scoped>
:global(.cdp-dialog-operation-error) {
    color: var(--td-error-color);
    margin-block-start: var(--td-spacer, 8px);
}
</style>
