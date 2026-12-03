import { defaultConfig, registry, type WidgetId } from '../core/registry'
import type { Combo } from '../core/contracts'

const sampleImage = () => ({ src: new URL('/icons/icon-192.png', location.origin).href, label: 'WeMatrix' })
export function galleryFixture(widget: WidgetId, label: string, combo?: Combo) {
    const definition = registry[widget]
    const record = defaultConfig(widget)
    const tuple = combo ?? record.combo
    const props = record.props
    let value: unknown = record.value
    if (widget === 'image') value = sampleImage()
    if (widget === 'image-gallery') value = [sampleImage(), sampleImage()]
    if (widget === 'password' || widget === 'secret-text') value = 'fictional-widget-demo-17'
    if (widget === 'file-picker' && 'multiple' in props && props.multiple) value = []
    return {
        ...record,
        label,
        value,
        combo: tuple,
        intent: tuple.editor === 'inline' && definition.kind === 'field' ? (widget === 'checkbox' || definition.category === 'media' ? 'manual' : 'immediate') : tuple.editor === 'inline' && definition.kind === 'custom' ? 'immediate' : record.intent,
    }
}

export const infrastructure = {
    layout: ['shell', 'cells', 'form', 'list', 'virtual-list', 'collapse', 'divider', 'grid', 'stack', 'tabs', 'sidebar', 'steps', 'sticky', 'footer'],
    presentation: ['inline', 'cell', 'expanded', 'dialog', 'sheet', 'action-sheet', 'wheel', 'popover', 'dropdown', 'page', 'native'],
    feedback: ['inline-feedback', 'notice', 'message', 'toast', 'loading', 'skeleton', 'empty', 'result', 'progress', 'confirmation', 'explanation', 'overlay'],
} as const

export const scenarios = {
    mixed: ['display-text', 'switch', 'single-select', 'progress', 'navigation'],
    draft: ['text', 'textarea', 'checkbox', 'action'],
    async: ['autocomplete', 'entity-picker', 'file-upload'],
    conflict: ['text', 'multi-select'],
    permissions: ['switch', 'number', 'external-link'],
    language: ['display-text', 'textarea', 'table'],
    composite: ['editable-list', 'key-value-editor', 'repeater', 'sortable-list', 'entity-picker', 'json-editor', 'custom'],
    media: ['file-picker', 'avatar-upload', 'image-upload', 'media-picker'],
    invalid: ['switch', 'external-link', 'custom'],
} as const satisfies Record<string, readonly WidgetId[]>

export const migrated = [
    ['display-text', 0],
    ['navigation', 0],
    ['switch', 0],
    ['single-select', 0],
    ['single-select', 1],
    ['date', 0],
    ['datetime', 0],
    ['checkbox', 0],
    ['text', 0],
    ['textarea', 1],
    ['file-picker', 0],
    ['action', 0],
] as const satisfies readonly (readonly [WidgetId, number])[]

export const deferredCatalog = [
    { id: 'rating', priority: 'R2', category: 'selection', reason: 'rating' },
    { id: 'image-cropper', priority: 'R2', category: 'media', reason: 'crop' },
    { id: 'camera-capture', priority: 'R2', category: 'media', reason: 'camera' },
    { id: 'qr-scanner', priority: 'R2', category: 'media', reason: 'camera' },
    { id: 'member-picker', priority: 'D', category: 'composite', reason: 'matrix' },
    { id: 'room-picker', priority: 'D', category: 'composite', reason: 'matrix' },
    { id: 'space-picker', priority: 'D', category: 'composite', reason: 'matrix' },
    { id: 'permission-editor', priority: 'D', category: 'composite', reason: 'matrix' },
    { id: 'join-rule-editor', priority: 'D', category: 'composite', reason: 'matrix' },
    { id: 'server-acl-editor', priority: 'D', category: 'composite', reason: 'matrix' },
    { id: 'alias-editor', priority: 'D', category: 'composite', reason: 'matrix' },
    { id: 'relation-editor', priority: 'D', category: 'composite', reason: 'matrix' },
] as const
