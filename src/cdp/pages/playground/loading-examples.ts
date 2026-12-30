import { computed, ref } from 'vue'
import { widgetRegistry, type DataSource, type PageAction, type RemoteBlock, type SkeletonLayout, type WidgetConfig, type WidgetKind } from '@/cdp'
import { widgetFixture } from './widget-fixtures'

export async function delay(ms: number, signal?: AbortSignal) {
    await new Promise<void>((resolve, reject) => {
        signal?.throwIfAborted()
        const timer = window.setTimeout(() => {
            signal?.removeEventListener('abort', abort)
            resolve()
        }, ms)
        function abort() {
            window.clearTimeout(timer)
            reject(signal?.reason)
        }
        signal?.addEventListener('abort', abort, { once: true })
    })
}

// These settings, record values and file lists can arrive from a remote read.
// Local-only editors and commands without a read dependency keep their own states.
const settingsAndRecords = new Set<WidgetKind>([
    'readonly', 'readonly-multiline', 'readonly-collapse', 'copy-text', 'secret', 'status', 'tag', 'avatar',
    'text', 'textarea', 'password', 'number', 'stepper', 'switch', 'checkbox', 'slider', 'range-slider', 'rate',
    'radio-group', 'checkbox-group', 'picker', 'color-picker',
    'swipe-navigation', 'swipe-avatar', 'swipe-status', 'swipe-action',
])
export function loadingKinds(control: WidgetKind): readonly WidgetKind[] {
    if (control === 'navigation') return ['navigation', 'action']
    if (control === 'image-upload') return ['image-upload', 'file-upload', 'avatar-upload']
    return settingsAndRecords.has(control) ? [control] : []
}

export function loadingExamples(translate: (text: string) => string) {
    const generation = ref(0)
    const replay: PageAction = { execute: () => { generation.value++; return { ok: true } } }
    function block<K extends WidgetKind>(kind: K, id: string, title: () => string, options: Partial<SkeletonLayout> = {}): RemoteBlock<K> {
        const template = widgetRegistry[kind].skeleton
        const layout: SkeletonLayout = {
            template,
            description: template === 'S2',
            lines: template === 'S5' ? 2 : undefined,
            ...options,
        }
        const count = 2
        // A replay starts a new mock source instance. An ordinary refresh of a
        // source uses CDP's existing retained-record path.
        const currentSource = computed<DataSource<WidgetConfig<K>>>(() => {
            const version = generation.value
            return {
                async load({ signal }) {
                    await delay(2400, signal)
                    const items = Array.from({ length: count }, (_, index) => {
                        const widget = widgetFixture(kind, id + '-' + version + '-' + (index + 1), { translate })
                        const label = 'label' in widget ? widget.label : undefined
                        return {
                            ...widget,
                            labelKey: undefined,
                            label: () => (typeof label === 'function' ? label() : label ?? '') + ' ' + (index + 1),
                            icon: layout.icon ? 'user' as const : undefined,
                            description: layout.description ? () => translate('Example description') : undefined,
                            ...(layout.avatarPosition ? { avatarPosition: layout.avatarPosition } : {}),
                        }
                    }) as WidgetConfig<K>[]
                    return { items, nextCursor: null }
                },
            }
        })
        return {
            kind: 'remote', id, rowKind: kind, pagination: 'none', group: { title },
            skeleton: { count, layout },
            get source() { return currentSource.value },
        } as RemoteBlock<K>
    }
    return { block, replay }
}
