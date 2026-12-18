import type { ListBlock, LocalText, PageAction, Scalar, WidgetConfig } from '@/cdp'
import type { StateSession } from './state-session'

type Context = { message: (text: string) => () => string; actions: Record<string, PageAction>; translate: (text: string) => string }
const readonlyRow = (id: string, label: LocalText, read: () => string): WidgetConfig<'readonly'> => ({ id, kind: 'readonly', label, binding: { read } })
const success = { ok: true } as const

export function operationController(context: Context, session: StateSession, { modal, inline } = { modal: false, inline: true }): ListBlock {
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
                    write(value: boolean) {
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
                              write(value: Scalar) {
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
