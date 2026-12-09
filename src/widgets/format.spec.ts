import { describe, expect, it } from 'vitest'
import { createGallery } from './gallery'
import { dateValue, localDate, parseNumber, selectionPath, widgetNote } from './format'
import { locale, setLocale } from '@/i18n'

describe('Widget Gallery values', () => {
    it('keeps examples independent across Gallery instances', () => {
        const first = createGallery()
        const second = createGallery()
        const one = first.flatMap(({ items }) => items).find((widget) => widget.kind === 'multi')
        const two = second.flatMap(({ items }) => items).find((widget) => widget.kind === 'multi')
        expect(one?.value).toEqual(['1', '2'])
        one?.value.push('3')
        expect(two?.value).toEqual(['1', '2'])
    })

    it.each([
        ['0', 0],
        ['.25', 0.25],
        ['1000.00', 1000],
        ['1000.01', undefined],
        ['0.001', undefined],
        ['  ', undefined],
        ['-1', undefined],
        ['Infinity', undefined],
        ['1e2', undefined],
        ['0x10', undefined],
    ])('converts decimal input %s', (raw, value) => {
        expect(parseNumber(raw, { min: 0, max: 1000, step: 0.01 })).toBe(value)
    })

    it('interprets dates as local calendar components', () => {
        const date = localDate('2026-12-15')
        expect(date.getHours()).toBe(0)
        expect(date.getMonth()).toBe(11)
        expect(dateValue(date)).toBe('2026-12-15')
    })

    it('accepts complete paths from the selected parent only', () => {
        const tree = createGallery()
            .flatMap(({ items }) => items)
            .find((widget) => widget.kind === 'tree')!
        expect(selectionPath(tree.branches, 'b', 'b2')).toEqual(['b', 'b2'])
        expect(selectionPath(tree.branches, 'a', 'b1')).toBeUndefined()
        expect(selectionPath(tree.branches, 'a', '')).toBeUndefined()
    })

    it('formats range and duration locally and leaves inline values to their inputs', () => {
        const oldLocale = locale.value
        try {
            setLocale('zh-CN')
            expect(widgetNote({ id: 'date-range', kind: 'date-range', icon: 'calendar', labelKey: 'widgets.date-range', value: { start: '2026-12-15', end: '2026-12-20' } })).toBe('12/15 – 12/20')
            expect(widgetNote({ id: 'duration', kind: 'duration', icon: 'time', labelKey: 'widgets.duration', value: null })).toBe('永久')
            setLocale('en-US')
            expect(widgetNote({ id: 'duration', kind: 'duration', icon: 'time', labelKey: 'widgets.duration', value: 604800000 })).toBe('7 days')
            expect(widgetNote({ id: 'password', kind: 'password', icon: 'lock-on', labelKey: 'widgets.password', value: 'private example' })).toBeUndefined()
        } finally {
            setLocale(oldLocale)
        }
    })
})
