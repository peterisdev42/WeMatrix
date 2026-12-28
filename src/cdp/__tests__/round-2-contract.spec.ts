import { effectScope, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fieldValidationDelay, useFieldValidation, validationMessage } from '../components/field-validation'
import { canSelect, choiceSummary, pickerSummary, treeSummary } from '../widget/choices'
import type { Option, TreeOption } from '../core/values'

const values: Option[] = [
    { id: 'zero', label: 'Zero', value: 0 },
    { id: 'false', label: 'False', value: false },
    { id: 'empty', label: 'Empty option', value: '' },
    { id: 'old', label: 'Retired', value: 'old', disabled: true },
]

describe('Round 2 selector contracts', () => {
    it('keeps falsy and disabled saved options distinct from empty drafts and stale values', () => {
        for (const option of values) {
            expect(choiceSummary(values, option.value, 'Choose again')).toBe(option.label)
        }
        for (const value of [undefined, null, [], '']) {
            expect(choiceSummary(values.slice(0, 2), value, 'Choose again')).toBe('')
        }
        expect(choiceSummary(values, 'missing', 'Choose again')).toBe('Choose again')
        expect(pickerSummary([values, values], [0], 'Choose again')).toBe('Choose again')
        expect(pickerSummary([values], [false], 'Choose again')).toBe('False')
        expect(treeSummary([{ ...values[3]!, children: [values[0]!] }], ['old', 0], 'Choose again')).toBe('Retired / Zero')
    })

    it('rechecks live choices, missing columns, inaccessible branches and Calendar bounds', () => {
        const options = ref<readonly Option[]>([])
        const config = { kind: 'radio-group', name: 'choice', label: 'Choice', options: () => options.value } as const
        expect(canSelect(config)).toBe(false)
        options.value = [values[3]!]
        expect(canSelect(config)).toBe(false)
        options.value = values
        expect(canSelect(config)).toBe(true)
        const picker = { kind: 'picker', name: 'choice', label: 'Choice', columns: [values, []] } as const
        expect(canSelect(picker)).toBe(false)
        expect(canSelect({ ...picker, columns: [[values[3]!], values] })).toBe(false)
        expect(canSelect({ ...picker, columns: [values, values] })).toBe(true)
        const child: TreeOption = { ...values[3]!, children: [values[0]!] }
        const tree = { kind: 'cascader', name: 'tree', label: 'Tree', options: [child] } as const
        expect(canSelect(tree)).toBe(false)
        expect(canSelect({ ...tree, options: [{ ...child, disabled: false, children: [] }] })).toBe(false)
        expect(canSelect({ ...tree, options: [{ ...child, disabled: false }] })).toBe(true)
        expect(canSelect({ kind: 'calendar', name: 'day', label: 'Day', minDate: new Date(2027, 0, 1), maxDate: new Date(2026, 11, 31) })).toBe(false)
        expect(canSelect({ kind: 'color-picker', name: 'color', label: 'Color', swatchColors: [] })).toBe(true)
    })
})

describe('Round 2 field validation schedule', () => {
    afterEach(() => vi.useRealTimers())

    it('keeps feedback through rapid invalid edits and discards out-of-order and canceled results', async () => {
        vi.useFakeTimers()
        const scope = effectScope()
        const done: Array<(error?: string) => void> = []
        const apply = vi.fn()
        const validation = scope.run(() => useFieldValidation(() => new Promise<string | undefined>((resolve) => done.push(resolve)), apply, validationMessage))!
        await validation.blur()
        expect(done).toHaveLength(0)
        validation.change()
        await vi.advanceTimersByTimeAsync(fieldValidationDelay - 1)
        expect(done).toHaveLength(0)
        await vi.advanceTimersByTimeAsync(1)
        done[0]!('Too short')
        await vi.advanceTimersByTimeAsync(0)
        expect(apply).toHaveBeenLastCalledWith('Too short')
        validation.change()
        await vi.advanceTimersByTimeAsync(fieldValidationDelay)
        validation.change()
        const latest = validation.blur()
        expect(apply).toHaveBeenCalledTimes(1)
        done[2]!()
        await latest
        expect(apply).toHaveBeenLastCalledWith(undefined)
        done[1]!('Stale error')
        await vi.advanceTimersByTimeAsync(0)
        expect(apply).toHaveBeenCalledTimes(2)
        const canceled = validation.flush()
        scope.stop()
        done[3]!('Canceled field error')
        await canceled
        expect(apply).toHaveBeenCalledTimes(2)
    })
})
