<template>
    <SettingsChoice v-if="controlled && (widget.kind === 'picker' || widget.kind === 'action-sheet')" :label="label" :visible="visible" :presentation="widget.kind === 'picker' ? 'picker' : 'sheet'" :options="options" :value="choiceToken(widget.value)" :require-selection="true" :error="controlled.error" @select="selectControlled" @close="close" />
    <SettingsDialog v-else-if="controlled" :visible="visible" :title="label" :confirm-label="controlled.saveLabel" :pending="controlled.pending" close-on-overlay @confirm="saveControlled" @cancel="close">
        <InlineFeedback :message="controlled.error || validationError" />
        <SettingsTextEditor v-if="widget.kind === 'text' || widget.kind === 'textarea' || widget.kind === 'number'" :label="widget.ariaLabel ?? label" :name="widget.name" :input-type="widget.kind === 'textarea' ? 'textarea' : undefined" :inputmode="widget.inputMode ?? (widget.kind === 'number' ? 'decimal' : undefined)" :placeholder="widget.placeholder" :maxlength="widget.maxLength" :disabled="controlled.pending" :invalid="Boolean(validationError)" v-model="input" @submit="saveControlled" />
        <t-radio-group v-else-if="widget.kind === 'radio'" :value="choice" :options="options" :aria-label="widget.ariaLabel ?? label" :disabled="controlled.pending" @change="choice = String($event)" />
        <slot />
    </SettingsDialog>
    <t-dialog v-else-if="widget.kind === 'confirm-action' || widget.kind === 'danger-action'" :visible="visible" :title="label" :cancel-btn="$t('common.cancel')" :confirm-btn="{ content: $t('common.confirm'), theme: kind === 'danger-action' ? 'danger' : 'primary' }" close-on-overlay-click @confirm="confirm" @close="close">
        <template #content>
            <p>{{ widget.message }}</p>
        </template>
    </t-dialog>
    <t-popup v-else-if="kind === 'textarea'" class="widget-textarea-popup" :visible="visible" placement="bottom" destroy-on-close @update:visible="!$event && close()">
        <section class="widget-popup widget-textarea-sheet">
            <AppHeader :title="label" back @back="close">
                <template #action>
                    <t-button theme="primary" variant="text" @pointerdown.prevent @click="commit(input)">{{ $t('common.confirm') }}</t-button>
                </template>
            </AppHeader>
            <label ref="inputLabel" class="widget-textarea-sheet__editor" :aria-label="label">
                <t-textarea v-model="input" name="textarea" :maxlength="textareaMaxLength" :indicator="textareaMaxLength !== undefined" />
            </label>
        </section>
    </t-popup>
    <t-action-sheet v-else-if="kind === 'action-sheet' || kind === 'action-menu'" :visible="visible" :description="label" :items="sheetItems" align="left" :cancel-text="$t('common.cancel')" @selected="chooseSheet" @update:visible="!$event && close()" />
    <t-calendar v-else-if="kind === 'calendar' || kind === 'date-range'" :visible="visible" :title="label" :type="kind === 'calendar' ? 'single' : 'range'" :value="calendarDate" :min-date="minDate" :max-date="maxDate" :confirm-btn="$t('common.confirm')" switch-mode="month" @confirm="chooseDate" @close="$event !== 'confirm-btn' && close()" />
    <t-popup v-else-if="widget.kind === 'picker' || widget.kind === 'duration' || widget.kind === 'time' || widget.kind === 'datetime'" :visible="visible" placement="bottom" destroy-on-close @update:visible="!$event && close()">
        <div @pointerup="pickWithPointer">
            <t-picker v-if="widget.kind === 'picker' || widget.kind === 'duration'" :title="label" :columns="widget.kind === 'picker' ? [options] : [durationOptions]" :value="[widget.kind === 'picker' ? (choiceToken(widget.value) ?? '') : widget.value === null ? 'forever' : String(widget.value)]" :cancel-btn="$t('common.cancel')" :confirm-btn="$t('common.confirm')" @pick="recordPickerChoice" @confirm="choosePicker" @cancel="close" />
            <t-date-time-picker v-else :title="label" :value="widget.value" :mode="widget.kind === 'time' ? timeMode : ['date', 'minute']" :format="widget.kind === 'time' ? 'HH:mm' : 'YYYY-MM-DD HH:mm'" start="2026-01-01 00:00" end="2027-12-31 23:59" :cancel-btn="$t('common.cancel')" :confirm-btn="$t('common.confirm')" @confirm="chooseDateTime" @cancel="close" />
        </div>
    </t-popup>
    <t-cascader v-else-if="widget.kind === 'cascade'" :visible="visible" :title="label" :value="widget.value[1]" :options="branches" @change="chooseCascade" @close="close" @update:visible="!$event && close()" />
    <t-popup v-else-if="kind === 'radio' || kind === 'multi' || kind === 'tree' || kind === 'color' || isUpload" :visible="visible" placement="bottom" destroy-on-close @opened="colorPickerReady = true" @update:visible="!$event && close()">
        <section class="widget-popup" role="dialog" aria-modal="true" :aria-label="label">
            <h2 class="widget-popup__title">{{ label }}</h2>
            <div class="widget-popup__content">
                <t-radio-group v-if="kind === 'radio'" class="widget-choice-group" :value="choice" :options="options" :aria-label="label" @change="choice = String($event)" />
                <t-checkbox-group v-else-if="kind === 'multi'" class="widget-choice-group" :value="checked" :options="multiOptions" :aria-label="label" @change="chooseCheckboxes" />
                <t-tree-select v-else-if="kind === 'tree'" :value="path" :options="branches" :height="240" @change="chooseTree" />
                <div v-else-if="kind === 'color' && colorPickerReady" class="widget-color-editor" @pointerdown="forwardColorPointer" @pointermove="forwardColorPointer" @pointerup="forwardColorPointer" @pointercancel="forwardColorPointer">
                    <t-color-picker v-model="color" type="multiple" format="HEX" :enable-alpha="false" :swatch-colors="[]" fixed @palette-bar-change="color = $event.color.hex" />
                </div>
                <template v-else-if="isUpload">
                    <InlineFeedback :message="error" />
                    <t-upload :files="files" :theme="imageUpload ? 'grid' : 'list'" :accept="imageUpload ? imageTypes.join(',') : undefined" :max="uploadMax" :multiple="kind === 'image-upload'" :preview="imageUpload" :size-limit="{ size: fileLimit, unit: 'MB', message: $t('widgets.fileSize', { size: fileLimit }) }" :before-upload="beforeUpload" :request-method="uploadLocally" :use-mock-progress="false" @change="updateFiles" @select-change="beginUpload" @success="uploading = false" @fail="uploading = false" @validate="uploadValidation">
                        <template v-if="!imageUpload" #add-content
                            ><t-button theme="primary">{{ $t('widgets.upload') }}</t-button></template
                        >
                    </t-upload>
                </template>
            </div>
            <footer class="widget-popup__footer">
                <t-button variant="outline" block @click="close">{{ $t('common.cancel') }}</t-button>
                <t-button theme="primary" block :disabled="uploading || (kind === 'tree' && !selectionPath(branches, path[0], path[1]))" @click="confirmPopup">{{ $t('common.confirm') }}</t-button>
            </footer>
        </section>
    </t-popup>
</template>

<script setup lang="ts">
import { computed, h, nextTick, onMounted, onUnmounted, shallowRef, useTemplateRef, watch } from 'vue'
import { t } from '@/i18n'
import AppHeader from '@/components/AppHeader.vue'
import AppIcon from '@/components/AppIcon.vue'
import InlineFeedback from '@/components/InlineFeedback.vue'
import SettingsChoice from '@/components/SettingsChoice.vue'
import SettingsDialog from '@/components/SettingsDialog.vue'
import SettingsTextEditor from '@/components/SettingsTextEditor.vue'
import type { CalendarValue } from 'tdesign-mobile-vue/es/calendar/type'
import type { PickerValue } from 'tdesign-mobile-vue/es/picker/type'
import type { DateTimePickerMode, DateValue } from 'tdesign-mobile-vue/es/date-time-picker/type'
import type { TreeOptionData } from 'tdesign-mobile-vue/es/common'
import type { TreeSelectValue } from 'tdesign-mobile-vue/es/tree-select/type'
import type { CheckboxGroupValue, CheckboxOption } from 'tdesign-mobile-vue/es/checkbox/type'
import type { RequestMethodResponse, UploadFile, UploadValidateType } from 'tdesign-mobile-vue/es/upload/type'
import { choiceOptions, choiceToken, choiceValue, parseNumber, widgetLabel, dateValue, durations, imageTypes, localDate, selectionPath } from './format'
import { activateNativeButton, activeNativeEditor, adjustColorWithKeyboard, containEditorTab, forwardColorPointer, nameEditorControls, pickWithPointer } from './native-accessibility'
import type { Widget, WidgetAction, WidgetValue } from './types'

const props = defineProps<{ widget: Widget; controlled?: { saveLabel: string; pending?: boolean; error?: string } }>()
const emit = defineEmits<{ 'update:value': [value: WidgetValue]; action: [id: WidgetAction]; close: []; save: [id: string, value?: WidgetValue] }>()
const visible = shallowRef(false)
const label = computed(() => widgetLabel(props.widget))
const kind = computed(() => props.widget.kind)
const input = shallowRef(String(props.widget.value ?? ''))
const validationError = shallowRef('')
watch(input, () => {
    validationError.value = ''
})
const textareaMaxLength = computed(() => (props.widget.kind === 'textarea' ? props.widget.maxLength : undefined))
const inputLabel = useTemplateRef<HTMLLabelElement>('inputLabel')
const error = shallowRef('')
const rawOptions = computed(() => ('options' in props.widget ? props.widget.options : []))
const options = computed(() => choiceOptions(rawOptions.value))
const multiOptions = computed<CheckboxOption[]>(() => rawOptions.value.flatMap((option) => (typeof option.value === 'string' ? [{ ...option, value: option.value, icon: 'rectangle' as const }] : [])))
const durationOptions = computed(() => durations.map(({ value, key }) => ({ value, label: t('widgets.' + key) })))
const sheetItems = computed(() => {
    const widget = props.widget
    if (widget.kind === 'action-menu') return widget.actions.map(({ label }) => ({ label }))
    if (widget.kind !== 'action-sheet') return []
    return options.value.map(({ label, value, disabled }) => ({
        label,
        disabled,
        suffixIcon: choiceToken(widget.value) === value ? () => h(AppIcon, { name: 'check' }) : undefined,
    }))
})
const branches = computed(() => (props.widget.kind === 'tree' || props.widget.kind === 'cascade' ? props.widget.branches : []))
const minDate = localDate('2026-01-01')
const maxDate = localDate('2027-12-31')
// TDesign's time-only demo uses an omitted date mode. Its 1.17.2 declaration omits null.
const timeMode = [null, 'minute'] as DateTimePickerMode
const calendarDate = computed(() => {
    const widget = props.widget
    if (widget.kind === 'calendar' && widget.value) return localDate(widget.value)
    if (widget.kind === 'date-range' && widget.value.start && widget.value.end) return [localDate(widget.value.start), localDate(widget.value.end)]
    return undefined
})

const choice = shallowRef(props.widget.kind === 'radio' ? choiceToken(props.widget.value) : undefined)
const pickerSelection = shallowRef(props.widget.kind === 'picker' ? choiceToken(props.widget.value) : undefined)
const checked = shallowRef(props.widget.kind === 'multi' ? [...props.widget.value] : [])
const path = shallowRef<string[]>(props.widget.kind === 'tree' ? [...props.widget.value] : [])
const colorPickerReady = shallowRef(false)
const color = shallowRef(props.widget.kind === 'color' ? props.widget.value : '')

const isUpload = computed(() => kind.value === 'file-upload' || kind.value === 'image-upload' || kind.value === 'avatar-upload')
const imageUpload = computed(() => kind.value === 'image-upload' || kind.value === 'avatar-upload')
const uploadMax = computed(() => (kind.value === 'image-upload' ? 4 : 1))
const fileLimit = computed(() => (imageUpload.value ? 5 : 10))
const previewUrls = new Set<string>()
const files = shallowRef<UploadFile[]>(initialFiles())
const uploading = shallowRef(false)

function initialFiles(): UploadFile[] {
    const widget = props.widget
    const current = widget.kind === 'image-upload' ? widget.value : (widget.kind === 'file-upload' || widget.kind === 'avatar-upload') && widget.value ? [widget.value] : []
    return current.map((raw) => {
        const url = imageUpload.value ? URL.createObjectURL(raw) : undefined
        if (url) previewUrls.add(url)
        return { raw, name: raw.name, type: raw.type, size: raw.size, status: 'success', url }
    })
}

function close() {
    if (!visible.value) return
    if (!props.controlled) visible.value = false
    emit('close')
}

function commit(value: WidgetValue) {
    if (!visible.value) return
    emit('update:value', value)
    close()
}

function act(id: WidgetAction) {
    if (!visible.value) return
    emit('action', id)
    close()
}

function confirm() {
    if (!visible.value) return
    switch (kind.value) {
        case 'confirm-action':
        case 'danger-action':
            act(kind.value)
            break
    }
}

function chooseSheet(_item: unknown, index: number) {
    if (props.widget.kind === 'action-menu') {
        const action = props.widget.actions[index]
        if (action) act(action.id)
        return
    }
    const option = options.value[index]
    commitChoice(option?.value)
}

function choosePicker([value]: PickerValue[]) {
    if (kind.value === 'duration') {
        if (durationOptions.value.some((option) => option.value === value)) commit(value === 'forever' ? null : Number(value))
    } else if (pickerSelection.value === value) commitChoice(value)
}

function recordPickerChoice([token]: PickerValue[]) {
    if (props.widget.kind === 'picker' && choiceValue(props.widget.options, token) !== undefined && typeof token === 'string') pickerSelection.value = token
}

function commitChoice(token: unknown) {
    const value = choiceValue(rawOptions.value, token)
    if (value !== undefined) commit(value)
}

function selectControlled(token: unknown) {
    const value = choiceValue(rawOptions.value, token)
    if (value !== undefined && !props.controlled?.pending && !props.widget.disabled && !props.widget.readOnly) emit('save', props.widget.id, value)
}

function saveControlled() {
    const widget = props.widget
    if (props.controlled?.pending || widget.disabled || widget.readOnly) return
    if (widget.kind === 'number') {
        const value = parseNumber(input.value, widget.constraints)
        if (value !== undefined || (widget.constraints?.optional && !input.value.trim())) emit('save', widget.id, value)
        else validationError.value = t('widgets.invalidNumber')
    } else if (widget.kind === 'radio') selectControlled(choice.value)
    else if (widget.kind === 'text' || widget.kind === 'textarea') {
        emit('save', widget.id, input.value)
    } else emit('save', widget.id)
}

function chooseDate(value: CalendarValue) {
    if (kind.value === 'date-range' && Array.isArray(value)) {
        const [start, end] = value
        if (start !== undefined && end !== undefined) commit({ start: dateValue(new Date(start)), end: dateValue(new Date(end)) })
    } else if (kind.value === 'calendar' && !Array.isArray(value)) {
        commit(dateValue(new Date(value)))
    }
}

function chooseDateTime(value: DateValue) {
    if (typeof value === 'string') commit(value)
}

function chooseCascade(_leaf: string | number, options: TreeOptionData[]) {
    const fullPath = selectionPath(branches.value, options[0]?.value, options[1]?.value)
    if (fullPath) commit(fullPath)
}

function chooseTree(value: TreeSelectValue) {
    if (Array.isArray(value)) path.value = value.filter((entry): entry is string => typeof entry === 'string')
}

function chooseCheckboxes(value: CheckboxGroupValue) {
    checked.value = value.filter((entry): entry is string => typeof entry === 'string')
}

function confirmPopup() {
    switch (kind.value) {
        case 'radio':
            commitChoice(choice.value)
            break
        case 'multi':
            commit(checked.value)
            break
        case 'tree': {
            const validPath = selectionPath(branches.value, path.value[0], path.value[1])
            if (validPath) commit(validPath)
            break
        }
        case 'color':
            commit(color.value.toUpperCase())
            break
        case 'file-upload':
        case 'avatar-upload':
        case 'image-upload': {
            if (uploading.value) return
            const selected = files.value.flatMap(({ raw, status }) => (raw && status === 'success' ? [raw] : []))
            commit(kind.value === 'image-upload' ? selected : (selected[0] ?? null))
            break
        }
    }
}

function beginUpload() {
    error.value = ''
    uploading.value = true
}

function beforeUpload(file: UploadFile) {
    return !imageUpload.value || imageTypes.includes(file.raw?.type ?? '')
}

async function uploadLocally(value: UploadFile | UploadFile[]): Promise<RequestMethodResponse> {
    return { status: 'success', response: { files: Array.isArray(value) ? value : [value] } }
}

function updateFiles(value: UploadFile[]) {
    for (const url of previewUrls) {
        if (!value.some((file) => file.url === url)) {
            URL.revokeObjectURL(url)
            previewUrls.delete(url)
        }
    }
    files.value = value
}

function uploadValidation({ type }: { type: UploadValidateType }) {
    switch (type) {
        case 'FILE_OVER_SIZE_LIMIT':
            error.value = t('widgets.fileSize', { size: fileLimit.value })
            break
        case 'FILES_OVER_LENGTH_LIMIT':
            error.value = t('widgets.uploadCount', { count: uploadMax.value })
            break
        case 'CUSTOM_BEFORE_UPLOAD':
            error.value = t('widgets.uploadType')
            break
    }
    uploading.value = false
}

let overlay: HTMLElement | undefined
let observer: MutationObserver | undefined

function handleKey(event: KeyboardEvent) {
    if (!visible.value) return
    if (event.key === 'Escape') {
        event.preventDefault()
        close()
    } else if (overlay) {
        activateNativeButton(event)
        adjustColorWithKeyboard(event)
        containEditorTab(event, overlay)
    }
}

function connectEditor() {
    if (!visible.value) return
    const panel = activeNativeEditor()
    if (!panel) return
    observer?.disconnect()
    overlay = panel
    inputLabel.value?.querySelector('input, textarea')?.setAttribute('aria-label', label.value)
    nameEditorControls(panel, label.value)
    observer = new MutationObserver(() => nameEditorControls(panel, label.value))
    observer.observe(panel, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'type'] })
    panel.focus({ preventScroll: true })
}

onMounted(async () => {
    visible.value = true
    if (props.controlled) return
    window.addEventListener('keydown', handleKey, true)
    await nextTick()
    if (!visible.value) return
    connectEditor()
    if (!overlay) {
        // A bottom Popup can mount its teleported content after its visible prop changes.
        observer = new MutationObserver(connectEditor)
        observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] })
    }
})
onUnmounted(() => {
    window.removeEventListener('keydown', handleKey, true)
    observer?.disconnect()
    for (const url of previewUrls) URL.revokeObjectURL(url)
})
</script>

<style scoped>
:global(.t-popup.widget-textarea-popup) {
    bottom: var(--app-viewport-bottom, 0px);
    padding-bottom: 0;
    --td-popup-border-radius: 0px;
}
.widget-popup.widget-textarea-sheet {
    height: var(--app-viewport-height, 100dvh);
    max-height: none;
    padding-top: 0;
    --safe-top: env(safe-area-inset-top, 0px);
}
.widget-textarea-sheet__editor {
    display: flex;
    flex: 1;
    min-height: 0;
    padding: 16px 16px max(16px, var(--app-popup-safe-bottom, env(safe-area-inset-bottom, 0px)));
}
.widget-textarea-sheet__editor :deep(.t-textarea) {
    width: 100%;
    --td-textarea-padding: 0;
}
.widget-textarea-sheet__editor :deep(.t-textarea__wrapper) {
    min-height: 0;
}
.widget-textarea-sheet__editor :deep(.t-textarea__wrapper-inner) {
    flex: 1 1 0;
    min-height: 0;
}
.widget-textarea-sheet__editor :deep(.t-textarea__indicator) {
    flex: none;
}
.widget-popup :deep(input:focus),
.widget-popup :deep(textarea:focus) {
    outline: none;
    box-shadow: none;
}
.widget-popup {
    display: flex;
    flex-direction: column;
    max-height: 85dvh;
    padding-top: env(safe-area-inset-top, 0px);
    background: var(--td-bg-color-container);
    color: var(--td-text-color-primary);
}
.widget-color-editor {
    --td-color-picker-panel-width: 100%;
}
.widget-choice-group :deep(.t-radio:last-child > .t-radio__border),
.widget-choice-group :deep(.t-checkbox:last-child > .t-checkbox__border) {
    display: none;
}
.widget-popup__title {
    margin: 0;
    padding: 16px;
    font-size: 16px;
    text-align: center;
}
.widget-popup__content {
    min-height: 0;
    overflow: auto;
}
.widget-popup__footer {
    display: flex;
    gap: 12px;
    padding: 12px 16px max(12px, env(safe-area-inset-bottom, 0px));
}
</style>
