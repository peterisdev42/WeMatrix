import { locale, t } from '@/i18n'
import type { Widget } from './types'

export const imageTypes = ['image/png', 'image/jpeg', 'image/webp']
export const durations = [
    { value: '3600000', key: 'oneHour' },
    { value: '86400000', key: 'oneDay' },
    { value: '604800000', key: 'oneWeek' },
    { value: '2592000000', key: 'oneMonth' },
    { value: 'forever', key: 'forever' },
]

export function localDate(value: string) {
    return new Date(value + 'T00:00:00')
}

export function dateValue(date: Date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

function displayDate(value: string, short = false) {
    return new Intl.DateTimeFormat(locale.value, { year: short ? undefined : 'numeric', month: '2-digit', day: '2-digit' }).format(localDate(value))
}

export function parseNumber(input: string): number | undefined {
    const normalized = input.trim()
    if (!/^(?:\d+\.?\d{0,2}|\.\d{1,2})$/.test(normalized)) return
    const value = Number(normalized)
    if (Number.isFinite(value) && value >= 0 && value <= 1000) return value
}

export function selectionPath(parent: unknown, child: unknown): [string, string] | undefined {
    if ((parent === 'a' || parent === 'b') && (child === parent + '1' || child === parent + '2')) return [parent, child]
}

export function widgetNote(widget: Widget, revealed = false): string | undefined {
    switch (widget.kind) {
        case 'readonly':
        case 'copy-text':
        case 'text':
        case 'textarea':
        case 'time':
        case 'color':
            return widget.value
        case 'secret':
            return revealed ? widget.value : '••••••'
        case 'password':
            return widget.value ? '••••••' : undefined
        case 'number':
            return String(widget.value)
        case 'action-sheet':
        case 'picker':
        case 'radio':
            return widget.value ? t('settings.option', { count: widget.value }) : t('widgets.choose')
        case 'multi':
            return t('widgets.selected', { count: widget.value.length })
        case 'cascade':
        case 'tree': {
            const path = selectionPath(...widget.value)
            return path ? t(path[0] === 'a' ? 'widgets.pathA' : 'widgets.pathB') + ' / ' + t(path[1].endsWith('1') ? 'widgets.path1' : 'widgets.path2') : t('widgets.choose')
        }
        case 'calendar':
            return widget.value ? displayDate(widget.value) : t('widgets.choose')
        case 'date-range': {
            const { start, end } = widget.value
            return start && end ? displayDate(start, true) + ' – ' + displayDate(end, true) : t('widgets.choose')
        }
        case 'datetime': {
            const [date = '', time = ''] = widget.value.split(' ')
            return date && time ? displayDate(date) + ' ' + time : t('widgets.choose')
        }
        case 'duration': {
            const option = durations.find(({ value }) => value === (widget.value === null ? 'forever' : String(widget.value)))
            return option ? t('widgets.' + option.key) : t('widgets.choose')
        }
        case 'file-picker':
        case 'file-upload':
            return widget.value?.name
        case 'avatar-upload':
            return widget.value?.name ?? 'W'
        case 'image-upload':
            return widget.value.length ? t('widgets.selectedImages', { count: widget.value.length }) : undefined
        case 'slider':
            return widget.value + '%'
        case 'range-slider':
            return widget.value.join('–')
    }
}
