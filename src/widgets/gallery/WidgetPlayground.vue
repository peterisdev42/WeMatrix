<template>
    <section class="playground" :data-widget-group-row="bare || undefined">
        <component :is="bare ? 'div' : WidgetCellGroup" :title="bare ? undefined : compact ? configuration.label : $t('widgets.preview')">
            <WidgetRenderer :key="epoch" :config="configuration" :state="state" :page-request="pageRequest" @intent="receive" />
        </component>
        <div v-if="!compact" class="playground-settings">
            <label
                >{{ $t('widgets.combination') }}
                <select :aria-label="$t('widgets.combination')" v-model.number="chosen">
                    <option v-for="(combo, index) in definition.supportedCombos" :key="index" :value="index">{{ combo.layout }} / {{ combo.editor }} {{ 'variant' in combo ? '/ ' + combo.variant : '' }}</option>
                </select>
            </label>
            <label
                >{{ $t('widgets.state') }}
                <select :aria-label="$t('widgets.state')" v-model="stateName">
                    <option v-for="item in definition.states" :key="item" :value="item">{{ $t('widgets.states.' + item) }}</option>
                </select>
            </label>
            <label v-if="definition.supportedCommitIntents.length > 1"
                >{{ $t('widgets.intent') }}
                <select :aria-label="$t('widgets.intent')" v-model="intent">
                    <option :value="undefined">{{ $t('widgets.default') }}</option>
                    <option v-for="item in definition.supportedCommitIntents" :key="item" :value="item">{{ item }}</option>
                </select>
            </label>
            <label
                >{{ $t('widgets.fixture') }}
                <select :aria-label="$t('widgets.fixture')" v-model="valueMode">
                    <option v-for="item in ['default', 'empty', 'invalid']" :key="item" :value="item">{{ $t('widgets.' + item) }}</option>
                </select>
            </label>
            <label>{{ $t('widgets.label') }} <input v-model="label" :aria-label="$t('widgets.label')" /></label>
            <Input :label="$t('widgets.description')" :value="description" @change="description = String($event)" />
            <label
                >{{ $t('widgets.icon') }}
                <select :aria-label="$t('widgets.icon')" v-model="icon">
                    <option value="">—</option>
                    <option v-for="item in ['info', 'edit', 'file', 'calendar', 'link']" :key="item">{{ item }}</option>
                </select>
            </label>
            <Input v-if="hasLimits" :label="$t('widgets.limit')" :value="constraint" @change="constraint = String($event)" />
            <Input v-if="options.length" :label="$t('widgets.options')" :value="optionsText" @change="optionsText = String($event)" />
            <label v-if="canEditFixture">
                {{ $t('widgets.fixtureValue') }}
                <input v-model="fixtureValue" :aria-label="$t('widgets.fixtureValue')" :placeholder="$t('widgets.fixtureValuePlaceholder')" />
            </label>
            <label v-if="selectionMode">
                {{ $t('widgets.modeSelect') }}
                <select v-model="variantValue" :aria-label="$t('widgets.modeSelect')">
                    <option :value="undefined">{{ $t('widgets.default') }}</option>
                    <option :value="false">{{ $t('widgets.singleMode') }}</option>
                    <option :value="true">{{ $t('widgets.multipleMode') }}</option>
                </select>
            </label>
            <label v-if="widget === 'action'"
                >{{ $t('widgets.confirmation') }}
                <select :aria-label="$t('widgets.confirmation')" v-model="confirmation">
                    <option v-for="item in ['none', 'confirm', 'destructive', 'typed-confirm', 'reauthenticate', 'custom']" :key="item">{{ item }}</option>
                </select>
            </label>
            <label
                >{{ $t('widgets.mode') }}
                <select :aria-label="$t('widgets.mode')" v-model="mode">
                    <option v-for="item in ['success', 'delay', 'error']" :key="item">{{ item }}</option>
                </select>
            </label>
            <div class="playground-actions">
                <Button v-if="state.writeStatus === 'pending'" @click="mock.cancelSave">{{ $t('widgets.cancelSave') }}</Button>
                <Button v-if="intent === 'on-submit'" @click="mock.submit">{{ $t('widgets.submit') }}</Button>
                <Button v-if="definition.kind === 'field'" @click="externalUpdate">{{ $t('widgets.externalUpdate') }}</Button>
                <Button v-if="asyncWidget" @click="mock.patch({ readStatus: 'failed' })">{{ $t('widgets.failRead') }}</Button>
                <Button @click="reset">{{ $t('widgets.reset') }}</Button>
            </div>
        </div>
        <Button v-if="operationPending" @click="cancel">{{ $t('widgets.cancelOperation') }}</Button>
        <div v-if="response" :role="response === 'error' ? 'alert' : 'status'">{{ $t(response === 'error' ? 'widgets.actionFailure' : response === 'canceled' ? 'widgets.actionCanceled' : 'widgets.actionSucceeded') }}</div>
        <div v-if="target" data-widget-mock-target>{{ target }}</div>
        <details v-if="!compact" open>
            <summary>{{ $t('widgets.inspector') }}</summary>
            <Tag>{{ $t(isWidgetConfig(configuration) ? 'widgets.validConfig' : 'widgets.invalidConfig') }}</Tag>
            <Button variant="text" @click="copyConfig">{{ $t('widgets.copyConfig') }}</Button>
            <pre data-widget-inspector>{{ inspector }}</pre>
            <h3>{{ $t('widgets.values') }}</h3>
            <pre data-widget-values>{{ output }}</pre>
            <h3>{{ $t('widgets.events') }}</h3>
            <ol data-widget-events>
                <li v-for="item in log" :key="item.sequence" :data-event="item.type">{{ item.sequence }} · {{ item.type }} · {{ item.requestId }} {{ item.summary === undefined ? '' : JSON.stringify(item.summary) }}</li>
            </ol>
        </details>
    </section>
</template>

<script setup lang="ts">
import { computed, provide, shallowRef, watch } from 'vue'
import { Button, Input, Tag } from 'tdesign-mobile-vue'
import { useI18n } from 'vue-i18n'
import { WidgetCellGroup, WidgetRenderer, widgetAdapters } from '..'
import type { Choice, CommitIntent, WidgetEvent, WidgetState } from '../core/contracts'
import { initialState } from '../core/contracts'
import { registry, type WidgetId } from '../core/registry'
import { isWidgetConfig } from '../core/validation'
import { inspectValue } from '../core/values'
import { galleryFixture } from './fixtures'
import { useMockWidget, waitForMock, type MockMode } from './mock'
import { useMockActions } from './mock-actions'

const props = defineProps<{ widget: WidgetId; initialCombo?: number; compact?: boolean; bare?: boolean; pageRequest?: string; preset?: string }>()
const emit = defineEmits<{ openPage: [requestId: string]; closePage: [requestId: string] }>()
const { t } = useI18n()
const definition = computed(() => registry[props.widget])
const chosen = shallowRef(props.initialCombo ?? 0)
const label = shallowRef(props.preset === 'language' ? t('widgets.longExample').repeat(3) : '')
const description = shallowRef('')
const icon = shallowRef<'' | 'info' | 'edit' | 'file' | 'calendar' | 'link'>('')
const mode = shallowRef<MockMode>(props.preset === 'async' ? 'delay' : 'success')
const permissions = new Map<string, string>([
    ['switch', 'disabled'],
    ['number', 'readonly'],
    ['external-link', 'unknown'],
])
const stateName = shallowRef(props.preset === 'permissions' ? (permissions.get(props.widget) ?? 'normal') : 'normal')
const intent = shallowRef<CommitIntent | undefined>(props.preset === 'draft' && definition.value.kind === 'field' ? 'on-submit' : undefined)
const constraint = shallowRef('')
const optionsText = shallowRef('')
const confirmation = shallowRef('confirm')
const variantValue = shallowRef<boolean>()
const selectionMode = computed(() => 'multiple' in fixture.value.props)
const valueMode = shallowRef('default')
const fixtureValue = shallowRef('')
const canEditFixture = computed(() => !definition.value.sensitive && !['media', 'action'].includes(definition.value.category))

const epoch = shallowRef(0)
const fixture = computed(() => galleryFixture(props.widget, label.value || t('widgets.names.' + props.widget), definition.value.supportedCombos[chosen.value]))
const mock = useMockWidget({ initial: () => fixture.value.value, secret: () => definition.value.sensitive, mode: () => mode.value })
const { value, draft, state, log } = mock
const { dispatch, cancel, reset: resetAction, pending: operationPending, response, target } = useMockActions(() => mode.value, mock.append)
const configuration = computed(() => {
    const base = fixture.value
    const properties: Record<string, unknown> = { ...base.props }
    if (constraint.value !== '' && Number.isSafeInteger(Number(constraint.value)) && Number(constraint.value) >= 0) {
        const limit = Number(constraint.value)
        if ('max' in properties) properties.max = limit
        if ('maxLength' in properties) properties.maxLength = limit
        if ('maxFiles' in properties) properties.maxFiles = limit
    }
    if (optionsText.value && 'options' in properties) properties.options = optionsText.value.split(',').map((item, index) => ({ value: index, label: item.trim() }))
    let current = value.value
    if (variantValue.value !== undefined && 'multiple' in properties) {
        properties.multiple = variantValue.value
        if (current !== undefined) current = variantValue.value ? (Array.isArray(current) ? current : [current]) : Array.isArray(current) ? current[0] : current
    }
    if (props.widget === 'action') {
        const message = t('widgets.demoConfirm')
        const policies = {
            none: { kind: 'none' },
            confirm: { kind: 'confirm', message },
            destructive: { kind: 'destructive', message },
            'typed-confirm': { kind: 'typed-confirm', message, text: 'DEMO' },
            reauthenticate: { kind: 'reauthenticate', message, extensionId: 'sample.auth' },
            custom: { kind: 'custom', message, extensionId: 'sample.custom' },
        }
        const policy = Object.entries(policies).find(([id]) => id === confirmation.value)?.[1]
        current = { actionId: 'sample.run', confirmation: policy }
    }
    if (valueMode.value === 'empty') current = undefined
    if (valueMode.value === 'invalid' || props.preset === 'invalid') {
        current = props.widget === 'json-editor' ? Array.from({ length: 14 }).reduce<unknown>((item) => [item], null) : { invalid: true }
    }
    return { ...base, props: properties, intent: intent.value ?? base.intent, value: current, description: description.value || undefined, icon: icon.value || undefined }
})
const inspector = computed(() => JSON.stringify({ ...configuration.value, value: inspectValue(configuration.value.value, definition.value.sensitive) }, null, 2))
const output = computed(() => JSON.stringify({ value: inspectValue(value.value, definition.value.sensitive), draft: inspectValue(draft.value, definition.value.sensitive) }, null, 2))
const options = computed(() => ('options' in fixture.value.props ? fixture.value.props.options : []))
const hasLimits = computed(() => 'max' in fixture.value.props || 'maxLength' in fixture.value.props || 'maxFiles' in fixture.value.props)
const asyncWidget = computed(() => ['autocomplete', 'entity-picker', 'file-upload', 'image-upload', 'avatar-upload'].includes(props.widget))
const selectStates: Record<string, Partial<WidgetState>> = {
    readonly: { access: 'readonly' },
    disabled: { access: 'disabled' },
    hidden: { visible: false },
    required: { required: true },
    focused: { focused: true },
    invalid: { validation: 'invalid' },
    loading: { readStatus: 'loading' },
    pending: { writeStatus: 'pending' },
    dirty: { dirty: true },
    saved: { writeStatus: 'saved' },
    failed: { writeStatus: 'failed' },
    unsupported: { availability: 'unsupported' },
    unknown: { availability: 'unknown' },
    conflict: { writeStatus: 'conflict' },
    warning: { feedback: [{ severity: 'warning', messageKey: 'widgets.warning' }] },
}
watch(stateName, (name) => mock.patch({ ...initialState, dirty: false, required: false, focused: false, feedback: [], ...selectStates[name] }), { immediate: true })
watch(fixtureValue, (text) => {
    if (!canEditFixture.value) return
    if (!text.trim()) {
        value.value = fixture.value.value
        return
    }
    let parsed: unknown
    try {
        parsed = JSON.parse(text)
    } catch (error) {
        if (!(error instanceof SyntaxError)) throw error
        return
    }
    const candidate = { ...configuration.value, value: parsed }
    if (isWidgetConfig(candidate)) value.value = parsed
})
watch(chosen, () => {
    epoch.value++
    mock.reset()
    stateName.value = 'normal'
})

provide(widgetAdapters, {
    openPage: (session) => emit('openPage', session.requestId),
    closePage: (id) => emit('closePage', id),
    async options(query, signal) {
        await waitForMock(mode.value === 'delay' ? 1000 : 50, signal)
        if (mode.value === 'error') throw new Error('Mock options failed')
        return (options.value as readonly Choice[]).filter((item) => item.label.toLocaleLowerCase().includes(query.toLocaleLowerCase()))
    },
    async upload(_file, { signal, progress }) {
        for (const percent of [25, 50, 75, 100]) {
            await waitForMock(mode.value === 'delay' ? 450 : 100, signal)
            progress(percent)
            if (percent === 50 && mode.value === 'error') throw new Error('Mock upload failed')
        }
        return 'sample.attachment'
    },
    async confirm(_policy, signal) {
        await waitForMock(100, signal)
        return mode.value !== 'error'
    },
})
function receive(event: WidgetEvent) {
    mock.receive(event)
    if (event.type === 'external-link' || event.type === 'navigate' || event.type === 'action') void dispatch(event)
}
function reset() {
    chosen.value = props.initialCombo ?? 0
    stateName.value = 'normal'
    label.value = ''
    description.value = ''
    icon.value = ''
    constraint.value = ''
    optionsText.value = ''
    mode.value = 'success'
    intent.value = undefined
    valueMode.value = 'default'
    fixtureValue.value = ''
    confirmation.value = 'confirm'
    variantValue.value = undefined
    resetAction()
    epoch.value++
    mock.reset()
}
function copyConfig() {
    void navigator.clipboard?.writeText(inspector.value).then(
        () => mock.append('copy', 'inspector'),
        () => mock.append('reject', 'inspector'),
    )
    if (!navigator.clipboard) mock.append('reject', 'inspector')
}
function externalUpdate() {
    const next = typeof value.value === 'string' ? value.value + ' · ' + t('widgets.updated') : typeof value.value === 'boolean' ? !value.value : fixture.value.value
    mock.conflict(next)
}
</script>

<style scoped>
.playground {
    display: grid;
    gap: 16px;
    min-width: 0;
}
.playground-settings {
    background: var(--surface);
    border-radius: var(--app-cell-card-radius);
    padding: 12px;
    display: grid;
    gap: 8px;
}
.playground-settings label {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    min-height: 44px;
}
.playground-settings select {
    max-width: 100%;
    min-height: 44px;
    font: inherit;
    color: var(--ink);
    background: var(--surface);
}
.playground-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}
details {
    min-width: 0;
    background: var(--surface);
    border-radius: var(--app-cell-card-radius);
    padding: 12px;
}
summary {
    min-height: 44px;
    cursor: pointer;
}
pre {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}
</style>
