import { createApp, h, ref } from 'vue'
import { CdpPage, CdpSelectionPage, type SelectionOption, type SelectionPageConfig } from '../index'
import { t } from '@/i18n'

export function mountSelectionFixture(mode: 'remote' | 'local') {
    const root = document.createElement('div')
    document.getElementById('app')?.setAttribute('hidden', '')
    document.body.append(root)
    const log: { cursor: string | null; query: string }[] = []
    const writes: unknown[] = []
    const closed = ref(false)
    let rejected = false
    const devices: SelectionOption[] = [
        { id: 'd-1', value: 101, label: 'Desk radio', description: 'Wired', avatar: { fallback: 'DR' } },
        { id: 'd-2', value: 102, label: 'Mobile radio', description: 'Portable' },
        { id: 'd-3', value: 103, label: 'Retired radio', disabled: true },
    ]
    const config: SelectionPageConfig = mode === 'remote' ? {
        title: 'Choose devices',
        search: { label: 'Find devices' },
        mode: 'multiple',
        initial: [101],
        source: {
            async load({ cursor, query, signal }) {
                log.push({ cursor, query })
                await new Promise((resolve) => setTimeout(resolve, 80))
                signal.throwIfAborted()
                if (cursor && !rejected) {
                    rejected = true
                    throw new Error('Synthetic paging failure')
                }
                const options = devices.filter(({ label }) => String(label).toLowerCase().includes(query.toLowerCase()))
                const offset = cursor ? Number(cursor) : 0
                return { items: options.slice(offset, offset + 1), nextCursor: options.length > offset + 1 ? String(offset + 1) : null }
            },
        },
        write: (value) => { writes.push(value); return { ok: true } },
    } : {
        title: 'Choose a file label',
        mode: 'single',
        initial: 'obsolete',
        options: [
            { id: 'draft', value: 'draft', label: 'Draft', description: 'Work in progress' },
            { id: 'published', value: 'published', label: 'Published' },
        ],
        write: (value) => { writes.push(value); return { ok: true } },
    }
    const adapters = {
        navigation: { navigate: () => undefined, back: () => undefined },
        translate: (key: string) => t(key),
        browser: { copy: async () => undefined, open: () => undefined, canShare: () => false },
    }
    createApp({
        render: () => closed.value ? h('p', 'Selection complete') : h(CdpPage, {
            config: { id: 'selection-fixture', navbar: { title: 'Selection fixture' }, blocks: [] },
            adapters,
        }, { workflow: () => h(CdpSelectionPage, { config, back: () => { closed.value = true } }) }),
    }).mount(root)
    return { log, writes }
}
