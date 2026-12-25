import { widgetFixture, widgetFixtureId } from '../pages/playground/widget-fixtures'
import { createApp, h, ref } from 'vue'
import { CdpPage, isWidgetKind, widgetRegistry } from '../index'
import type { PageAdapters, PageConfig, RemoteBlock, WidgetConfig } from '../index'
import { t } from '@/i18n'

export function mountBrowserFixture(name: string, kind?: string) {
    const root = document.createElement('div')
    document.getElementById('app')?.setAttribute('hidden', '')
    document.body.append(root)
    let finish: (() => void) | undefined
    let reject: (() => void) | undefined
    let config: PageConfig
    const base = { id: 'matrix-probe', navbar: { title: 'Native CDP test' } }
    const actions = {
        'fixture-action': { execute: () => ({ ok: true as const }) },
        'fixture-submit': { kind: 'form' as const, execute: () => ({ ok: true as const }) },
    }
    const wait = (signal: AbortSignal) =>
        new Promise<{ ok: true } | { ok: false; error: string }>((resolve) => {
            const settle = (result: { ok: true } | { ok: false; error: string }) => {
                signal.removeEventListener('abort', abort)
                finish = undefined
                reject = undefined
                resolve(result)
            }
            const abort = () => settle({ ok: false, error: 'Canceled' })
            signal.addEventListener('abort', abort, { once: true })
            finish = () => settle({ ok: true })
            reject = () => settle({ ok: false, error: 'Example write failed' })
        })
    const started = ref(0)
    const reviewCount = ref(1)
    const reviewDescription = ref('')
    const writes: unknown[] = []
    const calls = ref(0)
    const adapters: PageAdapters = {
        navigation: {
            navigate: () => {
                calls.value++
            },
            back: () => undefined,
        },
        browser: {
            copy: async (value) => {
                calls.value++
                if (value === 'fail') throw new Error('Copy failed')
            },
            open: async () => {
                calls.value++
            },
            canShare: () => true,
        },
        translate: t,
    }
    if (name === 'skeleton' && isWidgetKind(kind)) {
        const entry = widgetRegistry[kind]
        const description = entry.skeleton === 'S2' || entry.skeleton === 'S3' ? 'Example description' : undefined
        const block = {
            id: 'matrix-skeleton',
            kind: 'remote',
            rowKind: kind,
            pagination: 'none',
            skeleton: { count: 1, layout: { template: entry.skeleton, description: Boolean(description), avatar: entry.skeleton === 'S3' } },
            source: {
                async load({ signal }: { signal: AbortSignal }) {
                    await wait(signal)
                    return { items: [{ ...widgetFixture(kind), description }], nextCursor: null }
                },
            },
        } as RemoteBlock
        config = { ...base, actions, blocks: [block] }
    } else {
        let rows: WidgetConfig[]
        switch (name) {
            case 'selector-write':
                if (kind !== 'picker' && kind !== 'action-sheet') throw new Error('Invalid selector probe')
                rows = [
                    widgetFixture(kind, widgetFixtureId(kind) + '-saving', {
                        async write(signal) {
                            started.value++
                            return wait(signal)
                        },
                    }),
                ]
                break
            case 'stepper-burst': {
                const value = ref(3)
                rows = [{
                    id: 'stepper-burst',
                    kind: 'stepper',
                    label: 'Preview rows',
                    min: 0,
                    max: 6,
                    binding: {
                        read: () => value.value,
                        async write(next, signal) {
                            writes.push(next)
                            const result = await wait(signal)
                            if (result.ok) value.value = next
                            return result
                        },
                    },
                }]
                break
            }
            case 'stale-picker': {
                const value = ref<string[]>(['removed'])
                rows = [{
                    id: 'stale-picker',
                    kind: 'picker',
                    label: 'Reminder interval',
                    columns: [[{ id: 'first', label: 'First option', value: 'first' }, { id: 'next', label: 'Second option', value: 'next' }]],
                    binding: {
                        read: () => value.value,
                        write(next) {
                            writes.push(next)
                            value.value = next.map(String)
                            return { ok: true }
                        },
                    },
                }]
                break
            }
            case 'review-card':
                rows = [{
                    id: 'review-count', kind: 'avatar', label: 'Alice',
                    binding: { read: () => ({ fallback: 'A' }) },
                    badge: { placement: 'avatar', get count() { return reviewCount.value }, maxCount: 99, showZero: true },
                }]
                break
            case 'information-layout': {
                const wrap = 'A long tag wraps at narrow viewports'
                const tags = [wrap, wrap + ' 2', wrap + ' 3', wrap + ' 4'].map((label) => ({ label, theme: 'primary' as const }))
                rows = [
                    { id: 'cdp-avatar-icon', kind: 'avatar', label: 'Leading icon', icon: 'edit', binding: { read: () => ({ fallback: 'A' }) } },
                    { id: 'cdp-tags-right', kind: 'tag', label: 'Right tags', binding: { read: () => tags } },
                    { id: 'cdp-tags-label', kind: 'tag', label: 'Title tags', tagPosition: 'label', binding: { read: () => tags } },
                ]
                break
            }
            case 'copy':
                rows = [
                    { ...widgetFixture('copy-text', 'cdp-copy-text-disabled'), disabled: true },
                    { id: 'cdp-copy-text-error', kind: 'copy-text', label: 'Copy rejected', binding: { read: () => 'fail' } },
                ]
                break
            case 'secret':
                rows = [{ ...widgetFixture('secret', 'cdp-secret-disabled'), disabled: true }]
                break
            default:
                throw new Error('Unknown CDP browser fixture ' + name)
        }
        config = { ...base, actions, blocks: [{ kind: 'group', id: 'matrix-group', title: 'Native CDP fixtures', widgets: rows }] }
    }
    if (name === 'review-card') config.description = () => reviewDescription.value
    createApp({ render: () => h(CdpPage, { config, adapters }) }).mount(root)
    return { finish: () => finish?.(), reject: () => reject?.(), count: () => calls.value, started: () => started.value, writes: () => [...writes], setCount: (value: number) => { reviewCount.value = value }, setDescription: (value: string) => { reviewDescription.value = value } }
}
