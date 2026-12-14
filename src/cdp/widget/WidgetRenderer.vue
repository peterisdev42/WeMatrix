<template>
    <div v-if="resolveValue(widget.visible ?? true)" ref="root" class="cdp-widget" :data-cdp-widget="widget.id" :data-testid="widget.id">
        <CdpCollapse v-if="widget.kind === 'readonly-collapse'" :widget="widget" />
        <CdpSwipeCell v-else-if="swipe" :id="widget.id" :actions="swipe.actions" :equivalent="swipe.equivalent" :disabled="disabled || pending" @action="actionOption">
            <CdpWidgetRow :widget="widget" :value="value" :interactive="!passive" :readonly="model.readonly.value" :disabled="disabled" :pending="pending" :revealed="revealed" @activate="activate" @commit="commit" />
        </CdpSwipeCell>
        <CdpWidgetRow v-else :widget="widget" :value="value" :interactive="!passive" :readonly="model.readonly.value" :disabled="disabled" :pending="pending" :revealed="revealed" @activate="activate" @commit="commit" />

        <input v-if="widget.kind === 'file-picker'" ref="file" type="file" hidden :accept="widget.accept" @change="chooseFile" />
        <CdpTextDialog v-if="open && textEditor" :config="textEditor" :label="title" :value="value" :pending="pending" :error="error" @commit="commit" @cancel="cancel" />
        <CdpSelector v-if="selector" :visible="open" :config="selector" :label="title" :value="value" :pending="pending" :error="error" @commit="commit" @cancel="cancel" />
        <CdpUploadDialog v-if="open && upload" :config="upload" :label="title" :value="value" :pending="pending" :error="error" @commit="commit" @cancel="cancel" />
        <Dialog v-if="open && formDialog" :visible="true" :title="resolveValue(formDialog.title)" :cancel-btn="{ content: t('cdp.cancel'), variant: 'text', disabled: formPending }" :confirm-btn="{ content: t('cdp.confirm'), variant: 'text', loading: formPending }" :close-on-overlay-click="!formPending" @confirm="form?.submit()" @close="cancel">
            <CdpForm ref="form" :config="formDialog" dialog @saved="close" />
        </Dialog>
        <ActionSheet v-if="open && widget.kind === 'action-menu'" :visible="true" :description="error || title" :items="choices.map((item) => ({ label: resolveValue(item.label), disabled: pending || resolveValue(item.disabled ?? false) || !runtime.actionAvailable(item.actionId) }))" :cancel-text="t('cdp.cancel')" @selected="(_item, index) => actionOption(choices[index])" @cancel="cancel" @close="cancel" />
        <Dialog v-if="confirmation" :visible="true" :title="resolveValue(confirmation.config.title)" :content="resolveValue(confirmation.config.message)" :close-on-overlay-click="!pending" :cancel-btn="{ content: t('cdp.cancel'), variant: 'text', disabled: pending }" :confirm-btn="{ content: resolveValue(confirmation.config.confirmLabel ?? t('cdp.confirm')), theme: confirmation.danger ? 'danger' : 'primary', variant: 'text', loading: pending, disabled: pending }" @confirm="() => confirmation && action(confirmation.actionId)" @close="cancel"
            ><p v-if="error" role="alert">{{ error }}</p></Dialog
        >
        <p v-if="error && !open && !confirmation" role="alert" class="cdp-widget__error">{{ error }}</p>
        <div v-if="feedback" role="status" class="cdp-widget__feedback">{{ feedback }}</div>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { ActionSheet, Dialog } from 'tdesign-mobile-vue'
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
import CdpSelector from './CdpSelector.vue'
import CdpSwipeCell from './CdpSwipeCell.vue'
import CdpTextDialog from './CdpTextDialog.vue'
import CdpUploadDialog from './CdpUploadDialog.vue'
import CdpWidgetRow from './CdpWidgetRow.vue'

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
const feedback = ref('')
const revealed = ref(false)
const open = ref(false)
let opener: HTMLElement | undefined
const confirmation = shallowRef<{ actionId: string; config: Confirmation; danger: boolean }>()

const passive = computed(() => spec.value.renderer === 'control' || ['readonly', 'readonly-multiline', 'readonly-collapse', 'status', 'swipe-status', 'tag', 'avatar'].includes(props.widget.kind))
const disabled = computed(() => {
    const widget = props.widget
    return model.disabled.value || (widget.kind === 'share' && !runtime.adapters.value.browser.canShare()) || ('actionId' in widget && !runtime.actionAvailable(widget.actionId))
})
const swipe = computed(() => ('equivalent' in props.widget ? props.widget : undefined))
const choices = computed(() => (props.widget.kind === 'action-menu' ? props.widget.actions : []))
const error = computed(() => model.error.value || operation.error.value)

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
    operation.cancel()
    close()
})
watch(
    () => props.widget.id,
    () => {
        revealed.value = false
        operation.cancel()
        close()
    },
)

function close() {
    open.value = false
    confirmation.value = undefined
    const focus = opener
    opener = undefined
    if (focus?.isConnected) void nextTick(() => focus.focus())
}

function prepare() {
    const active = document.activeElement
    opener = active instanceof HTMLElement && root.value?.contains(active) ? active : (root.value?.querySelector<HTMLElement>('.cdp-cell') ?? undefined)
    feedback.value = ''
}

async function action(id: string) {
    const result = await operation.run((signal) => runtime.action(id, signal))
    if (result?.ok) {
        feedback.value = t('cdp.actionDone')
        close()
    }
}

function actionOption(option: ActionOption | undefined) {
    if (!option || pending.value || disabled.value || resolveValue(option.disabled ?? false) || !runtime.actionAvailable(option.actionId)) return
    prepare()
    if (option.confirmation) {
        open.value = false
        confirmation.value = { actionId: option.actionId, config: option.confirmation, danger: true }
    } else void action(option.actionId)
}

function activate() {
    if (disabled.value || pending.value) return
    const widget = props.widget
    prepare()
    switch (widget.kind) {
        case 'secret':
            revealed.value = !revealed.value
            return
        case 'copy-text':
            void operation.run(async () => {
                await runtime.copy(widget.binding.read())
                feedback.value = t('cdp.copied')
                return { ok: true }
            })
            return
        case 'navigation':
        case 'swipe-navigation':
        case 'swipe-avatar':
        case 'form-page':
        case 'swipe-form-page':
            void operation.run(async () => {
                await runtime.adapters.value.navigation.navigate(widget.target)
                return { ok: true }
            })
            return
        case 'external-link':
            void operation.run(async () => {
                const url = new URL(resolveValue(widget.url))
                if (url.protocol !== 'https:' && url.protocol !== 'http:') return { ok: false, error: t('cdp.invalidLink') }
                await runtime.adapters.value.browser.open(url)
                return { ok: true }
            })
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

async function commit(value: EditorValue) {
    const result = await model.commit(value)
    if (result?.ok) close()
}

function chooseFile(event: Event) {
    if (!(event.target instanceof HTMLInputElement)) return
    const value = event.target.files?.[0]
    if (value) void commit(value)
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
        case 'action-sheet':
        case 'picker':
        case 'radio-group':
        case 'checkbox-group':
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
.cdp-widget__error,
.cdp-widget__feedback {
    margin: 0;
    padding: 4px 16px;
}
.cdp-widget__error {
    color: var(--td-error-color);
}
</style>
