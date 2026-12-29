import { createApp, h, ref } from 'vue'
import { CdpPage, type PageAdapters, type PageConfig, type RemoteBlock, type WidgetConfig } from '../index'
import { t } from '@/i18n'

function mount(config: PageConfig) {
    const root = document.createElement('div')
    document.getElementById('app')?.setAttribute('hidden', '')
    document.body.append(root)
    const adapters: PageAdapters = {
        navigation: { navigate: () => undefined, back: () => undefined },
        translate: (key) => t(key),
        browser: { copy: async () => undefined, open: () => undefined, canShare: () => false },
    }
    createApp(() => h(CdpPage, { config, adapters })).mount(root)
}

export function mountGroupedList() {
    const requests: { group: string; query: string; cursor: string | null }[] = []
    const waiting: (() => void)[] = []
    const firstError = new Set<string>()
    function group(id: string, empty: 'show' | 'hide'): RemoteBlock<'readonly'> {
        return {
            kind: 'remote', id, rowKind: 'readonly',
            group: { title: 'Group ' + id, empty }, emptyMessage: 'No records for ' + id,
            skeleton: { count: 1, layout: { template: 'S1' } },
            pagination: 'none',
            source: {
                async load({ query, cursor, signal }) {
                    requests.push({ group: id, query, cursor })
                    if (id === 'A' && query === 'hold') {
                        await new Promise<void>((resolve) => waiting.push(resolve))
                    }
                    signal.throwIfAborted()
                    if (id === 'A' && query === 'fail' && !firstError.has(query)) {
                        firstError.add(query)
                        throw new Error('Synthetic initial failure')
                    }
                    const none = query === 'none' || (id === 'A' && query === 'B only') || (id === 'B' && query === 'A only')
                    const row: WidgetConfig<'readonly'> = { kind: 'readonly', id: id + '-record', label: 'Record ' + id, binding: { read: () => '' } }
                    return { items: none ? [] : [row], nextCursor: null }
                },
            },
        }
    }
    mount({ id: 'group-fixture', navbar: { title: 'Grouped lists' }, search: { label: 'Find records' }, blocks: [group('A', 'show'), group('B', 'hide')] })
    return { requests, release: () => waiting.splice(0).forEach((resume) => resume()) }
}

export function mountColors() {
    const saved = ref('#0052d9')
    const writes: string[] = []
    const color: WidgetConfig<'color-picker'> = {
        id: 'color-retry', kind: 'color-picker', label: 'Accent', format: 'HEX8', enableAlpha: true,
        binding: {
            read: () => saved.value,
            write(value) {
                writes.push(value)
                if (writes.length === 1) return { ok: false, error: 'Synthetic color write failure' }
                saved.value = value
                return { ok: true }
            },
        },
    }
    mount({
        id: 'color-fixture', navbar: { title: 'Colors' },
        blocks: [{ kind: 'static', id: 'colors', widgets: [color, { ...color, id: 'color-opaque', label: 'Opaque accent', enableAlpha: false, format: 'HEX' }] }],
    })
    return { writes }
}
