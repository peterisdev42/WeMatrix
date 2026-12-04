import { t } from '@/i18n'
import type { Widget } from './types'

export function createGallery(): { id: string; titleKey: string; items: Widget[] }[] {
    return [
        {
            id: 'information',
            titleKey: 'widgets.information',
            items: [
                { id: 'readonly', kind: 'readonly', labelKey: 'settings.readonly', icon: 'info-circle', value: t('widgets.sampleValue') },
                { id: 'copy-text', kind: 'copy-text', labelKey: 'widgets.copy-text', icon: 'file-copy', value: '@demo:example.org' },
                { id: 'secret', kind: 'secret', labelKey: 'widgets.secret', icon: 'lock-on', value: 'DEMO-1234' },
                { id: 'status', kind: 'status', labelKey: 'widgets.status', icon: 'lock-checked', value: t('widgets.verified') },
                { id: 'tag', kind: 'tag', labelKey: 'widgets.tag', icon: 'flag', value: t('widgets.admin'), titleBadge: 3 },
                { id: 'avatar', kind: 'avatar', labelKey: 'widgets.avatar', icon: 'user', value: 'W' },
            ],
        },
        {
            id: 'input',
            titleKey: 'widgets.input',
            items: [
                { id: 'text', kind: 'text', labelKey: 'settings.textInput', icon: 'edit', value: '' },
                { id: 'textarea', kind: 'textarea', labelKey: 'settings.textarea', icon: 'edit', value: '' },
                { id: 'textarea-limited', kind: 'textarea', labelKey: 'widgets.textareaLimited', icon: 'edit', value: '', maxLength: 200 },
                { id: 'password', kind: 'password', labelKey: 'widgets.password', icon: 'lock-on', value: '' },
                { id: 'number', kind: 'number', labelKey: 'widgets.number', icon: 'chart-bar', value: 100 },
                { id: 'stepper', kind: 'stepper', labelKey: 'widgets.stepper', icon: 'chart-bar', value: 10 },
            ],
        },
        {
            id: 'selection',
            titleKey: 'widgets.selection',
            items: [
                { id: 'switch', kind: 'switch', labelKey: 'settings.switch', icon: 'setting', value: false },
                { id: 'checkbox', kind: 'checkbox', labelKey: 'settings.checkbox', icon: 'check-rectangle', value: false },
                { id: 'action-sheet', kind: 'action-sheet', labelKey: 'settings.actionSheet', icon: 'view-module', value: '1' },
                { id: 'picker', kind: 'picker', labelKey: 'settings.picker', icon: 'view-module', value: '1' },
                { id: 'radio', kind: 'radio', labelKey: 'widgets.radio', icon: 'check', value: '1' },
                { id: 'multi', kind: 'multi', labelKey: 'widgets.multi', icon: 'check-rectangle', value: ['1', '2'] },
                { id: 'cascade', kind: 'cascade', labelKey: 'widgets.cascade', icon: 'view-module', value: ['a', 'a1'] },
                { id: 'tree', kind: 'tree', labelKey: 'widgets.tree', icon: 'view-module', value: ['a', 'a1'] },
                { id: 'color', kind: 'color', labelKey: 'widgets.color', icon: 'palette', value: '#0052D9' },
            ],
        },
        {
            id: 'date-time',
            titleKey: 'widgets.dateTime',
            items: [
                { id: 'calendar', kind: 'calendar', labelKey: 'settings.calendar', icon: 'calendar', value: '2026-12-15' },
                { id: 'date-range', kind: 'date-range', labelKey: 'widgets.date-range', icon: 'calendar', value: { start: '2026-12-15', end: '2026-12-20' } },
                { id: 'time', kind: 'time', labelKey: 'widgets.time', icon: 'time', value: '09:30' },
                { id: 'datetime', kind: 'datetime', labelKey: 'settings.dateTime', icon: 'time', value: '2026-12-15 09:30' },
                { id: 'duration', kind: 'duration', labelKey: 'widgets.duration', icon: 'time', value: 7 * 24 * 60 * 60 * 1000 },
            ],
        },
        {
            id: 'files',
            titleKey: 'widgets.files',
            items: [
                { id: 'file-picker', kind: 'file-picker', labelKey: 'widgets.file-picker', icon: 'file', value: null },
                { id: 'file-upload', kind: 'file-upload', labelKey: 'widgets.file-upload', icon: 'file', value: null },
                { id: 'image-upload', kind: 'image-upload', labelKey: 'widgets.image-upload', icon: 'image', value: [] },
                { id: 'avatar-upload', kind: 'avatar-upload', labelKey: 'widgets.avatar-upload', icon: 'user', value: null },
            ],
        },
        {
            id: 'actions',
            titleKey: 'widgets.actions',
            items: [
                { id: 'navigation', kind: 'navigation', labelKey: 'settings.link', icon: 'link', value: undefined },
                { id: 'external-link', kind: 'external-link', labelKey: 'widgets.external-link', icon: 'link', value: undefined },
                { id: 'action-menu', kind: 'action-menu', labelKey: 'widgets.action-menu', icon: 'ellipsis', value: undefined },
                { id: 'confirm-action', kind: 'confirm-action', labelKey: 'settings.confirmAction', icon: 'check', value: undefined },
                { id: 'download', kind: 'download', labelKey: 'widgets.download', icon: 'download', value: undefined },
                { id: 'share', kind: 'share', labelKey: 'widgets.share', icon: 'share', value: undefined },
                { id: 'danger-action', kind: 'danger-action', labelKey: 'widgets.danger-action', icon: 'delete', value: undefined },
            ],
        },
        {
            id: 'extended',
            titleKey: 'widgets.extended',
            items: [
                { id: 'slider', kind: 'slider', labelKey: 'widgets.slider', icon: 'sound', value: 50 },
                { id: 'range-slider', kind: 'range-slider', labelKey: 'widgets.range-slider', icon: 'chart-bar', value: [25, 75] },
                { id: 'segmented', kind: 'segmented', labelKey: 'widgets.segmented', icon: 'palette', value: 'system' },
            ],
        },
    ]
}
