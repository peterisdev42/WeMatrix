import { createApp, h, ref } from 'vue'
import { CdpPage, type PageAdapters, type PageConfig, type WidgetConfig } from '../index'
import { t } from '@/i18n'

export function mountDividerMatrix() {
    const visible = ref(true)
    const collapse: WidgetConfig<'readonly-collapse'> = {
        id: 'middle-collapse', kind: 'readonly-collapse', label: 'Detail to expand',
        description: 'Read-only records retain their description and their native divider.',
        binding: { read: () => ({ text: 'Detail body' }) },
    }
    const source = [
        { id: 'start', kind: 'readonly', label: 'First record', binding: { read: () => 'Present' } },
        collapse,
        {
            id: 'tail', kind: 'swipe-navigation', label: 'Last visible record', visible: () => visible.value,
            target: '/before', equivalent: '/actions', actions: [{ actionId: 'demo', label: 'Act' }],
        },
    ] satisfies WidgetConfig[]
    const config: PageConfig = {
        id: 'r5-dividers', navbar: { title: 'Card boundaries' },
        blocks: [
            { kind: 'group', id: 'mixed-card', title: 'Mixed card', widgets: source },
            { kind: 'group', id: 'one-collapse', title: 'Single collapse', widgets: [{ ...collapse, id: 'standalone', label: 'Single record' }] },
            { kind: 'group', id: 'disabled-collapse', title: 'Unavailable record', widgets: [{ ...collapse, id: 'disabled', label: 'Disabled details', disabled: true }] },
        ],
        actions: { demo: { execute: () => ({ ok: true }) } },
    }
    const adapters: PageAdapters = {
        navigation: { navigate: () => undefined, back: () => undefined },
        translate: t,
        browser: { copy: async () => undefined, open: () => undefined, canShare: () => false },
    }
    document.getElementById('app')?.setAttribute('hidden', '')
    const root = document.createElement('div')
    document.body.append(root)
    createApp(() => h(CdpPage, { config, adapters })).mount(root)
    return { showTail: (value: boolean) => { visible.value = value } }
}
