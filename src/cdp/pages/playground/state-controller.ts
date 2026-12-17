import { ref } from 'vue'
import type { ListBlock, PageAction, WidgetBinding, WidgetConfig, WidgetKind } from '@/cdp'
import type { FamilyId } from './catalog'
import { familyStateDemos } from './state-catalog'
import { mockAvatar, readonlyRow, success, type DemoContext } from './family-demos'
import type { StateSession } from './state-session'

type Availability = 'enabled' | 'disabled' | 'readonly' | 'unavailable' | 'disabled-fields'
const availabilityChoices = {
    enabled: 'Enabled',
    disabled: 'Disabled',
    readonly: 'Read-only',
    unavailable: 'Unavailable',
    'disabled-fields': 'Disabled fields',
} as const satisfies Record<Availability, string>

function canMakeUnavailable(widget: WidgetConfig) {
    return ('binding' in widget && (Boolean(widget.binding.write) || widget.kind === 'copy-text')) || 'actionId' in widget || 'actions' in widget || 'form' in widget || 'target' in widget || widget.kind === 'external-link'
}

export function familyStateController(id: FamilyId, rows: readonly WidgetConfig[], context: DemoContext, session: StateSession) {
    const entry: { availability?: readonly WidgetKind[]; persistence?: readonly WidgetKind[]; adapter?: readonly WidgetKind[] } = familyStateDemos[id]
    const availability = ref<Availability>('enabled')
    const variantControls: WidgetConfig[] = []
    const variant = ref('')
    const toneChoices = [
        ['neutral', 'Unknown'],
        ['success', 'Available'],
        ['warning', 'Needs review'],
        ['error', 'Unavailable'],
    ] as const
    function previewVariants(label: string, initial: string, options: readonly (readonly [string, string])[]) {
        variant.value = initial
        variantControls.push({
            id: 'state-content-control',
            kind: 'action-sheet',
            label: context.message(label),
            binding: {
                read: () => variant.value,
                write(value) {
                    const option = options.find(([id]) => id === value)
                    if (!option) return { ok: false, error: context.translate('Unavailable') }
                    variant.value = option[0]
                    return success
                },
            },
            options: options.map(([id, name]) => ({ id, label: context.message(name), value: id })),
        })
    }
    if (id === 'status') previewVariants('Preview status tone', 'success', toneChoices)
    if (id === 'avatar')
        previewVariants('Preview avatar source', 'image', [
            ['image', 'Local image'],
            ['missing', 'Missing image'],
            ['broken', 'Broken local avatar image'],
        ])
    if (id === 'tag')
        previewVariants('Preview tag theme', 'primary', [
            ['primary', 'Primary'],
            ['default', 'Default'],
            ['success', 'Available'],
            ['warning', 'Needs review'],
            ['danger', 'Unavailable'],
        ])
    if (id === 'read-only')
        previewVariants('Preview content', 'populated', [
            ['populated', 'Visible value'],
            ['empty', 'Empty content'],
            ['long', 'Long text'],
        ])
    const target = (widget: WidgetConfig) => widget.id === 'cdp-' + widget.kind
    const affected = rows.filter((widget) => target(widget) && entry.availability?.includes(widget.kind))
    const choices: Availability[] = ['enabled', 'disabled']
    if (affected.some((widget) => 'binding' in widget && typeof widget.binding.write === 'function')) choices.push('readonly')
    if (affected.some((widget) => widget.kind === 'form-dialog')) choices.push('readonly', 'disabled-fields')
    if (affected.some(canMakeUnavailable)) choices.push('unavailable')
    const actionIds = new Map<string, boolean>()
    for (const widget of affected) {
        if ('actionId' in widget) actionIds.set(widget.actionId, widget.kind === 'confirm-action' || widget.kind === 'danger-action')
        if ('actions' in widget) for (const action of widget.actions) actionIds.set(action.actionId, Boolean(action.confirmation) || widget.kind === 'action-menu')
        if ('form' in widget) actionIds.set(widget.form.submitActionId, widget.kind === 'form-dialog')
    }

    const needsAsync = Boolean(entry.persistence?.length || entry.adapter?.length)
    for (const [actionId, modal] of actionIds) {
        const base = context.actions[actionId]
        if (!base) continue
        context.actions[actionId] = withActionAvailability(base, modal)
    }

    function withActionAvailability(action: PageAction, modal: boolean): PageAction {
        const available = () => availability.value !== 'unavailable' && valueOf(action.available, true)
        if (action.kind === 'form') return { ...action, available }
        return {
            ...action,
            available,
            async execute(request) {
                if (!needsAsync || !session.controlled.value) return action.execute(request)
                const outcome = await session.wait(request.signal, modal)
                if (!outcome.ok) return outcome
                const result = await action.execute(request)
                if (result.ok && !request.signal.aborted) session.submitted.value++
                return result
            },
        }
    }

    function binding<T>(base: WidgetBinding<T>, mock: boolean, modal: boolean): WidgetBinding<T> {
        const write = base.write
        return {
            ...base,
            readonly: () => availability.value === 'readonly' || valueOf(base.readonly, false),
            available: () => availability.value !== 'unavailable' && valueOf(base.available, true),
            write:
                write &&
                (async (next, signal) => {
                    if (!mock || !session.controlled.value) return write(next, signal)
                    const outcome = await session.wait(signal, modal)
                    if (!outcome.ok || signal.aborted) return outcome
                    const result = await write(next, signal)
                    if (result.ok && !signal.aborted) session.submitted.value++
                    return result
                }),
        }
    }

    function apply(widget: WidgetConfig): WidgetConfig {
        if (id === 'status' && widget.kind === 'status' && target(widget)) {
            return {
                ...widget,
                binding: {
                    read: () => {
                        const [tone, title] = toneChoices.find(([tone]) => tone === variant.value) ?? toneChoices[1]
                        return { tone, label: context.translate(title) }
                    },
                },
            }
        }
        if (id === 'avatar' && widget.kind === 'avatar' && widget.id === 'cdp-avatar-right') {
            return {
                ...widget,
                binding: {
                    read: () => ({
                        src: variant.value === 'image' ? mockAvatar : variant.value === 'broken' ? 'data:image/png;base64,AAAA' : undefined,
                        fallback: 'A',
                    }),
                },
            }
        }
        if (id === 'tag' && widget.kind === 'tag' && target(widget)) {
            return {
                ...widget,
                binding: {
                    read: () => {
                        const theme = (['default', 'primary', 'success', 'warning', 'danger'] as const).find((theme) => theme === variant.value) ?? 'primary'
                        return { theme, label: context.translate('Example') }
                    },
                },
            }
        }
        if (id === 'read-only' && (widget.kind === 'readonly' || widget.kind === 'readonly-multiline')) {
            return { ...widget, binding: { read: () => (variant.value === 'empty' ? '' : variant.value === 'long' ? context.translate('A long Widget title for testing wrapping 适用于测试换行的长中文控件标题') : widget.binding.read()) } }
        }
        if (id === 'read-only' && widget.kind === 'readonly-collapse') {
            return {
                ...widget,
                disabled: () => availability.value === 'disabled' && target(widget),
                binding: {
                    read: () => {
                        if (variant.value === 'empty') return { text: '' }
                        if (variant.value === 'long') return { text: context.translate('A long Widget title for testing wrapping 适用于测试换行的长中文控件标题') }
                        return widget.binding.read()
                    },
                },
            }
        }
        if (!affected.includes(widget)) return widget
        const disabled = () => availability.value === 'disabled' || valueOf(widget.disabled, false)
        const mock = Boolean(entry.persistence?.includes(widget.kind))
        const modal = !['switch', 'stepper', 'checkbox', 'file-picker'].includes(widget.kind)
        const props = { disabled }
        switch (widget.kind) {
            case 'copy-text':
                return { ...widget, ...props, binding: { ...widget.binding, available: () => availability.value !== 'unavailable' && valueOf(widget.binding.available, true) } }
            case 'text':
            case 'textarea':
            case 'password':
            case 'calendar':
            case 'date-picker':
            case 'time-picker':
            case 'datetime-picker':
            case 'color-picker':
                return { ...widget, ...props, binding: binding(widget.binding, mock, modal) }
            case 'number':
            case 'duration':
                return { ...widget, ...props, binding: binding(widget.binding, mock, modal) }
            case 'switch':
            case 'checkbox':
                return { ...widget, ...props, binding: binding(widget.binding, mock, modal) }
            case 'stepper':
            case 'slider':
            case 'rate':
                return { ...widget, ...props, binding: binding(widget.binding, mock, modal) }
            case 'range-slider':
                return { ...widget, ...props, binding: binding(widget.binding, mock, modal) }
            case 'radio-group':
            case 'segmented':
            case 'action-sheet':
                return { ...widget, ...props, binding: binding(widget.binding, mock, modal) }
            case 'checkbox-group':
            case 'picker':
            case 'cascader':
            case 'tree-select':
                return { ...widget, ...props, binding: binding(widget.binding, mock, modal) }
            case 'date-range':
                return { ...widget, ...props, binding: binding(widget.binding, mock, modal) }
            case 'file-picker':
            case 'avatar-upload':
                return { ...widget, ...props, binding: binding(widget.binding, mock, modal) }
            case 'file-upload':
            case 'image-upload':
                return { ...widget, ...props, binding: binding(widget.binding, mock, modal) }
            case 'form-dialog':
                return {
                    ...widget,
                    ...props,
                    disabled: () => disabled() || availability.value === 'unavailable',
                    disabledReason: () => (availability.value === 'unavailable' ? context.translate('Unavailable') : valueOf(widget.disabledReason, '')),
                    form: {
                        ...widget.form,
                        get rules() {
                            return widget.form.rules
                        },
                        fields: widget.form.fields.map((field) => ({
                            ...field,
                            disabled: () => availability.value === 'disabled-fields' || valueOf(field.disabled, false),
                            readonly: () => availability.value === 'readonly' || valueOf(field.readonly, false),
                        })),
                    },
                }
            case 'action-menu':
            case 'navigation':
            case 'external-link':
            case 'swipe-navigation':
            case 'swipe-avatar':
            case 'swipe-status':
            case 'form-page':
            case 'swipe-form-page':
                return {
                    ...widget,
                    disabled: () => disabled() || availability.value === 'unavailable',
                    disabledReason: () => (availability.value === 'unavailable' ? context.translate('Unavailable') : valueOf(widget.disabledReason, '')),
                }
            default:
                return { ...widget, ...props }
        }
    }

    const blocks: ListBlock[] = []
    if (variantControls.length) blocks.push({ id: 'state-content', kind: 'group', title: context.message('Content variants'), widgets: variantControls })
    if (affected.length) {
        blocks.push({
            id: 'state-availability',
            kind: 'group',
            title: context.message('Availability'),
            widgets: [
                {
                    id: 'state-availability-control',
                    kind: 'action-sheet',
                    label: context.message('Preview availability'),
                    options: choices.map((value) => ({ id: value, value, label: context.message(availabilityChoices[value]) })),
                    binding: {
                        read: () => availability.value,
                        write(value) {
                            const selected = choices.find((choice) => choice === value)
                            if (!selected) return { ok: false, error: context.translate('Unavailable') }
                            availability.value = selected
                            return success
                        },
                    },
                },
            ],
        })
    }
    if (needsAsync) {
        const modal = id === 'swipe-cell' || affected.some((widget) => ['text', 'password', 'number', 'textarea', 'checkbox-group', 'radio-group', 'picker', 'duration', 'action-menu', 'file-upload', 'image-upload', 'avatar-upload', 'confirm-action', 'danger-action', 'form-dialog'].includes(widget.kind))
        const inline = !modal || id === 'checkbox' || id === 'swipe-cell'
        blocks.push(operationController(context, session, { modal, inline }))
    }
    return { apply, blocks }
}

function valueOf<T>(value: T | (() => T) | undefined, fallback: T): T {
    return typeof value === 'function' ? (value as () => T)() : (value ?? fallback)
}

export function operationController(context: DemoContext, session: StateSession, { modal, inline } = { modal: false, inline: true }): ListBlock {
    const { message, actions } = context
    actions['state-resolve'] = {
        available: () => session.pending.value > 0,
        execute: () => {
            session.release(true)
            return success
        },
    }
    actions['state-reject'] = {
        available: () => session.pending.value > 0,
        execute: () => {
            session.release(false)
            return success
        },
    }
    return {
        id: 'state-operations',
        kind: 'group',
        title: message('Operation lifecycle'),
        widgets: [
            {
                id: 'state-controlled-response',
                kind: 'switch',
                label: message('Control local mock response'),
                description: message(modal ? (inline ? 'Resolve inline operations here. A modal releases its planned response after two seconds.' : 'A modal releases its planned response after two seconds.') : 'Activate the example, then resolve or reject its pending operation here.'),
                binding: {
                    read: () => session.controlled.value,
                    write(value) {
                        if (session.pending.value) return { ok: false, error: context.translate('Resolve the pending operation first') }
                        session.controlled.value = value
                        return success
                    },
                },
            },
            ...(modal
                ? [
                      {
                          id: 'state-dialog-response',
                          kind: 'action-sheet',
                          label: message('Planned modal response'),
                          options: [
                              { id: 'success', value: 'success', label: message('Resolve operation') },
                              { id: 'failure', value: 'failure', label: message('Reject next modal operation') },
                          ],
                          binding: {
                              read: () => session.dialogResponse.value,
                              write(value) {
                                  if (value !== 'success' && value !== 'failure') return { ok: false, error: context.translate('Unavailable') }
                                  session.dialogResponse.value = value
                                  return success
                              },
                          },
                      } satisfies WidgetConfig<'action-sheet'>,
                  ]
                : []),
            ...(inline
                ? ([
                      { id: 'state-resolve', kind: 'action', actionId: 'state-resolve', label: message('Resolve operation') },
                      { id: 'state-reject', kind: 'action', actionId: 'state-reject', label: message('Reject operation') },
                  ] as const)
                : []),
            readonlyRow('state-started', message('Started operations'), () => String(session.started.value)),
            readonlyRow('state-committed', message('Completed operations'), () => String(session.submitted.value)),
        ],
    }
}
