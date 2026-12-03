import { defaultConfig, registry, widgetIds, type WidgetId } from '../core/registry'
import type { Combo } from '../core/contracts'

const categoryOrder = ['information', 'input', 'selection', 'temporal', 'media', 'action', 'composite'] as const
const pageExamples = new Set<WidgetId>(['json-editor', 'key-value-editor', 'editable-list'])
const compactInline = new Set<WidgetId>(['switch', 'checkbox', 'stepper', 'duration'])

function examples(id: WidgetId) {
    const distinct = new Map<string, Combo>()
    for (const combo of registry[id].supportedCombos) {
        if (combo.layout === 'standalone' || (combo.editor === 'page' && !pageExamples.has(id))) continue
        const variant = 'variant' in combo ? combo.variant : undefined
        const key = [combo.editor, variant].join('/')
        const current = distinct.get(key)
        if (!current || (combo.layout === 'expanded' && !compactInline.has(id) && combo.editor === 'inline')) distinct.set(key, combo)
    }
    return [...distinct.values()].map((combo) => ({ widget: id, combo, id: [id, combo.layout, combo.editor, combo.variant].filter(Boolean).join('-'), alternate: distinct.size > 1 }))
}

export type GalleryExample = ReturnType<typeof examples>[number]
export const galleryGroups = categoryOrder.map((category) => ({ category, rows: widgetIds.filter((id) => registry[id].category === category).flatMap(examples) }))

export function galleryFixture(example: GalleryExample, label: string) {
    const { widget, combo, id } = example
    const config = defaultConfig(widget)
    const sampleImage = () => ({ src: new URL('/icons/icon-192.png', location.origin).href, label: 'WeMatrix' })
    let value: unknown = config.value
    if (widget === 'cascade-select') value = undefined
    if (widget === 'image') value = sampleImage()
    if (widget === 'image-gallery') value = [sampleImage(), sampleImage()]
    if (widget === 'secret-text') value = 'fictional-widget-demo-17'
    if (widget === 'action') value = { actionId: 'sample.run', confirmation: { kind: 'confirm', message: label } }
    return { ...config, id, label, combo, value, icon: iconFor(widget), intent: combo.editor === 'inline' || combo.editor === 'native' ? 'immediate' : config.intent }
}

function iconFor(widget: WidgetId) {
    switch (registry[widget].category) {
        case 'information':
            return 'info'
        case 'temporal':
            return 'calendar'
        case 'media':
            return 'file'
        case 'action':
            return 'link'
        default:
            return 'edit'
    }
}
