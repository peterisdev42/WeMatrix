import { createApp, h, ref, shallowRef } from 'vue'
import { CdpPage, CdpSelectionPage, type DataSource, type FormConfig, type PageAdapters, type PageConfig, type RemoteBlock, type Scalar, type SelectionOption, type SelectionPageConfig, type WidgetConfig } from '../index'
import { t } from '@/i18n'

function install(render: () => ReturnType<typeof h>) {
    const root = document.createElement('div')
    document.getElementById('app')?.setAttribute('hidden', '')
    document.body.append(root)
    createApp({ render }).mount(root)
}

const adapters: PageAdapters = {
    navigation: { navigate: () => undefined, back: () => undefined },
    translate: (key) => t(key),
    browser: { copy: async () => undefined, open: () => undefined, canShare: () => false },
}

type RecordData = { id: string; hidden?: boolean; disabled?: boolean }
type Request = { id: number; block: string; query: string; cursor: string | null }
type Result = { rows?: RecordData[]; cursor?: string; error?: boolean }

function controlledSources() {
    const events: (Request & { transition: 'request' | 'abort' | 'success' | 'failure' })[] = []
    const pending = new Map<number, (result: Result) => void>()
    let count = 0
    function source<T>(block: string, toRow: (data: RecordData) => T): DataSource<T> {
        return {
            load: ({ query, cursor, signal }) => new Promise((resolve, reject) => {
                const request = { id: ++count, block, query, cursor }
                const abort = () => events.push({ ...request, transition: 'abort' })
                events.push({ ...request, transition: 'request' })
                signal.addEventListener('abort', abort, { once: true })
                pending.set(request.id, (result) => {
                    pending.delete(request.id)
                    signal.removeEventListener('abort', abort)
                    events.push({ ...request, transition: result.error ? 'failure' : 'success' })
                    if (result.error) reject(new Error('Synthetic read failure'))
                    else resolve({ items: (result.rows ?? []).map(toRow), nextCursor: result.cursor ?? null })
                })
            }),
        }
    }
    return { source, events, finish: (id: number, result: Result) => pending.get(id)?.(result) }
}

export function mountLists() {
    const remote = controlledSources()
    const row = ({ id, hidden }: RecordData): WidgetConfig<'readonly'> => ({
        id, label: id, kind: 'readonly', visible: !hidden, binding: { read: () => '' },
    })
    const sources = { A: remote.source('A', row), B: remote.source('B', row), C: remote.source('C', row) }
    type Mode = 'solo' | 'plain' | 'static' | 'reversed' | 'local' | 'keep' | 'hide' | 'description' | 'description-only'
    const mode = ref<Mode>('plain')
    const permitted = ref<boolean>()
    const override = shallowRef(false)
    const query = ref('')
    const configuredQuery = ref<string>()
    const refreshVersion = ref(0)
    function block(id: 'A' | 'B'): RemoteBlock<'readonly'> {
        const base: RemoteBlock<'readonly'> = {
            id, kind: 'remote', rowKind: 'readonly', pagination: 'cursor', paginationTrigger: 'manual',
            source: id === 'B' && override.value ? sources.C : sources[id],
            skeleton: { count: 3, layout: { template: 'S1' } },
            ...(id === 'B' && permitted.value !== undefined ? { visible: permitted.value } : {}),
        }
        if (id === 'A') return {
            ...base, refreshVersion: refreshVersion.value,
            ...(configuredQuery.value !== undefined ? { query: configuredQuery.value } : {}),
        }
        if (mode.value === 'keep' || mode.value === 'hide') {
            return { ...base, group: { title: 'Guest records', empty: mode.value === 'keep' ? 'show' : 'hide' }, emptyMessage: 'No guest records' }
        }
        if (mode.value === 'local') return { ...base, empty: 'show', emptyMessage: 'No guest records' }
        return base
    }
    function config(): PageConfig {
        const a = block('A')
        const b = block('B')
        const blocks: PageConfig['blocks'] = mode.value === 'description-only' ? []
            : mode.value === 'solo' || mode.value === 'description' ? [a]
            : mode.value === 'static' ? [{ kind: 'static', id: 'static', widgets: [row({ id: 'Static record' })] }, b]
            : mode.value === 'reversed' ? [b, a] : [a, b]
        return {
            id: 'r4-remote', navbar: { title: 'Record lists' }, search: { label: 'Find records' }, pullToRefresh: true,
            description: mode.value.startsWith('description') ? 'List introduction' : undefined,
            blocks,
        }
    }
    install(() => h(CdpPage, { config: config(), adapters, searchQuery: query.value, 'onUpdate:searchQuery': (value) => { query.value = value ?? '' } }))
    return {
        ...remote,
        setMode: (value: Mode) => { mode.value = value },
        permit: (value: boolean) => { permitted.value = value },
        replace: () => { override.value = true },
        refreshA: () => { refreshVersion.value++ },
        queryA: (value: string) => { configuredQuery.value = value },
    }
}

export function mountSelection() {
    const remote = controlledSources()
    const writes: Scalar[][] = []
    const closed = ref(false)
    const source = remote.source('selection', ({ id, disabled }): SelectionOption => ({ id, label: id, value: id, disabled }))
    const config: SelectionPageConfig = {
        mode: 'multiple', title: 'Choose records', search: { label: 'Find records' }, initial: [], source,
        write: (value) => { writes.push([...value]); return { ok: true } },
    }
    const page: PageConfig = { id: 'r4-selection', navbar: { title: 'Selection' }, blocks: [] }
    install(() => closed.value ? h('p', 'Selection complete') : h(CdpPage, { config: page, adapters }, {
        workflow: () => h(CdpSelectionPage, {
            config,
            back: () => { closed.value = true },
        }),
    }))
    return { ...remote, writes }
}

export function mountRadioForm() {
    const disabled = ref(false)
    const writes: unknown[] = []
    let complete: ((ok: boolean) => void) | undefined
    const form: FormConfig = {
        id: 'r4-radio', submitActionId: 'save', title: 'Choice form', initial: { mode: 0, empty: '', guard: 'ready' },
        fields: [
            { kind: 'radio-group', name: 'mode', label: 'Mode', options: [
                { id: 'number', label: 'Number zero', value: 0, disabled: () => disabled.value },
                { id: 'boolean', label: 'Boolean false', value: false, disabled: () => disabled.value },
                { id: 'string', label: 'String zero', value: '0', disabled: () => disabled.value },
                { id: 'blocked', label: 'Blocked', value: 'blocked', disabled: true },
            ], rules: [{ required: true }] },
            { kind: 'radio-group', name: 'empty', label: 'Optional mode', options: [{ id: 'empty-zero', label: 'Optional zero', value: 0 }] },
            { kind: 'text', name: 'guard', label: 'Dependent field', dependsOn: ['mode'], rules: [{
                validator: (_value, context) => context?.formData.mode !== '0', message: 'String zero needs a different mode',
            }] },
        ],
    }
    const closed = ref(false)
    const page: PageConfig = {
        id: 'r4-form', navbar: { title: 'Choice form' },
        blocks: [{ kind: 'form', id: 'form', presentation: 'sheet', form }],
        actions: { save: { kind: 'form', execute: (draft) => {
            writes.push(draft)
            return new Promise((resolve) => {
                complete = (ok) => resolve(ok ? { ok: true } : { ok: false, error: 'Synthetic write failure' })
            })
        } } },
    }
    install(() => closed.value ? h('p', 'Form closed') : h(CdpPage, { config: page, adapters: { ...adapters, navigation: { ...adapters.navigation, back: () => { closed.value = true } } } }))
    return { writes, disable: () => { disabled.value = true }, complete: (ok: boolean) => complete?.(ok) }
}

export function mountPasswordRows() {
    const disabled = ref(false)
    const form: FormConfig = {
        id: 'r4-password-rows', submitActionId: 'save', title: 'Single-line inputs',
        initial: { text: 'Sample', password: 'Synthetic', locked: 'Synthetic', number: 0 },
        fields: [
            { kind: 'text', name: 'text', label: 'Name' },
            { kind: 'password', name: 'password', label: 'Password', disabled: () => disabled.value },
            { kind: 'password', name: 'locked', label: 'Private password', allowReveal: false },
            { kind: 'number', name: 'number', label: 'Count' },
        ],
    }
    const config: PageConfig = {
        id: 'r4-password-rows', navbar: { title: 'Single-line inputs' },
        actions: { save: { kind: 'form', execute: () => ({ ok: true }) } },
        blocks: [{ kind: 'form', id: 'inputs', form }],
    }
    install(() => h(CdpPage, { config, adapters }))
    return { disable: () => { disabled.value = true } }
}
