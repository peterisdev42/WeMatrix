import { locale, t } from '@/i18n'
import type { ChoiceValue, NumberConstraints, Widget, WidgetBranch, WidgetLabel, WidgetOption } from './types'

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

export function parseNumber(input: string, constraints: NumberConstraints = {}): number | undefined {
    const normalized = input.trim()
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) return
    const value = Number(normalized)
    const { min = -Infinity, max = Infinity, step, integer } = constraints
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isSafeInteger(value))) return
    if (step !== undefined) {
        const units = (value - (constraints.min ?? 0)) / step
        if (!Number.isFinite(units) || step <= 0 || Math.abs(units - Math.round(units)) > 1e-9) return
    }
    return value
}

export function widgetLabel(widget: WidgetLabel) {
    return widget.label ?? t(widget.labelKey)
}

export function choiceToken(value: ChoiceValue | undefined) {
    if (typeof value === 'number') {
        if (!Number.isFinite(value)) return
        if (Object.is(value, -0)) return '-0'
    }
    return JSON.stringify(value)
}

export function choiceOptions(options: readonly WidgetOption[]) {
    const tokens = options.map(({ value }) => choiceToken(value))
    return options.flatMap(({ label, disabled }, index) => {
        const value = tokens[index]
        return value !== undefined && tokens.indexOf(value) === tokens.lastIndexOf(value) ? [{ value, label, disabled }] : []
    })
}

export function choiceValue(options: readonly WidgetOption[], token: unknown) {
    if (typeof token !== 'string' || !choiceOptions(options).some((option) => option.value === token && !option.disabled)) return
    return options.find(({ value }) => choiceToken(value) === token)?.value
}

export function selectionPath(branches: readonly WidgetBranch[], parent: unknown, child: unknown): [string, string] | undefined {
    const branch = branches.find(({ value }) => value === parent)
    const leaf = branch?.children.find(({ value }) => value === child)
    if (branch && leaf) return [branch.value, leaf.value]
}

export function widgetNote(widget: Widget, revealed = false): string | undefined {
    if (widget.note !== undefined) return widget.note
    switch (widget.kind) {
        case 'readonly':
        case 'copy-text':
        case 'textarea':
        case 'time':
        case 'color':
            return widget.value
        case 'secret':
            return revealed ? widget.value : '••••••'
        case 'action-sheet':
        case 'picker':
        case 'radio':
            return widget.options.find(({ value }) => Object.is(value, widget.value))?.label ?? (widget.value === undefined ? t('widgets.choose') : String(widget.value))
        case 'multi':
            return t('widgets.selected', { count: widget.value.length })
        case 'cascade':
        case 'tree': {
            const branch = widget.branches.find(({ value }) => value === widget.value[0])
            const leaf = branch?.children.find(({ value }) => value === widget.value[1])
            return branch && leaf ? branch.label + ' / ' + leaf.label : t('widgets.choose')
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
