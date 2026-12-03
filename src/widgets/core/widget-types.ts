import type { WidgetConfig } from './registry'

const toggle: WidgetConfig<'switch'> = { widget: 'switch', id: 'toggle', label: 'Enabled', combo: { layout: 'cell', editor: 'inline' }, props: {}, value: false, intent: 'immediate' }

// @ts-expect-error Switch accepts a boolean value only.
export const invalidSwitch: WidgetConfig = {
    ...toggle,
    value: 'true',
}

export const invalidTuple: WidgetConfig<'slider'> = {
    widget: 'slider',
    id: 'slider',
    label: 'Volume',
    // @ts-expect-error A slider does not fit a narrow inline Cell.
    combo: { layout: 'cell', editor: 'inline' },
    props: {},
    intent: 'on-confirm',
    value: 0,
}

// @ts-expect-error A multi-selection value has to be an array.
export const invalidMode: WidgetConfig<'tag-select'> = {
    widget: 'tag-select',
    id: 'tags',
    label: 'Tags',
    combo: { layout: 'expanded', editor: 'inline' },
    props: { options: [], multiple: true },
    value: 'one',
    intent: 'manual',
}

export const invalidAction: WidgetConfig<'action'> = {
    widget: 'action',
    id: 'action',
    label: 'Action',
    combo: { layout: 'cell', editor: 'none', variant: 'row' },
    props: {},
    intent: 'none',
    value: {
        actionId: 'sample.invalid',
        // @ts-expect-error Configurations cannot contain executable code.
        payload: () => {},
    },
}

export const invalidVariant: WidgetConfig<'date'> = {
    widget: 'date',
    id: 'date',
    label: 'Date',
    props: {},
    intent: 'on-confirm',
    value: '2028-02-29',
    // @ts-expect-error Action-sheet is not a date presentation.
    combo: { layout: 'cell', editor: 'sheet', variant: 'action-sheet' },
}
