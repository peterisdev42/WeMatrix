import { computed, inject, provide, ref, shallowReactive, shallowRef } from 'vue'
import type { InjectionKey, Ref } from 'vue'
import type { PageAdapters, PageConfig } from '../core/page'
import { showToast } from '@/feedback'
import type { Caption, WriteFailure } from '../core/values'
import { resolveValue } from '../core/values'
import type { FormWriteResult } from './actions'
import type { FormData } from '../form/types'

interface FormHandle {
    submit: () => void
    dirty: () => boolean
    pending: () => boolean
}

const runtimeKey: InjectionKey<ReturnType<typeof provideRuntime>> = Symbol('CDP runtime')

export function provideRuntime(config: Readonly<Ref<PageConfig>>, adapters: Readonly<Ref<PageAdapters>>) {
    const forms = shallowReactive(new Map<string, FormHandle>())
    const formLayers = shallowReactive(new Set<() => void>())
    const writeDialog = shallowRef<string>()
    const runtime = {
        writeDialog,
        reportFailure(failure: WriteFailure | undefined, fieldHandled = false) {
            if (!failure || (failure.kind === 'field' && fieldHandled)) return
            if (failure.kind === 'business') writeDialog.value = failure.error
            else showToast(failure.error, 'error', undefined, 'top')
        },
        formLayers,
        closeFormLayer() {
            const close = [...formLayers].at(-1)
            close?.()
            return Boolean(close)
        },
        config,
        adapters,
        searchQuery: ref(''),
        title(caption: Caption) {
            if (caption.label !== undefined) return resolveValue(caption.label)
            return adapters.value.translate(caption.labelKey)
        },
        copy(text: string) {
            return adapters.value.browser.copy(text)
        },
        actionAvailable(id: string) {
            const action = config.value.actions?.[id]
            return action !== undefined && (action.available === undefined || resolveValue(action.available))
        },
        action(id: string, signal: AbortSignal) {
            const action = config.value.actions?.[id]
            if (!action || !runtime.actionAvailable(id) || signal.aborted || action.kind === 'form') {
                return { ok: false, error: adapters.value.translate('cdp.unavailable') } as const
            }
            return action.execute({ signal })
        },
        form(id: string, draft: Readonly<FormData>, signal: AbortSignal): FormWriteResult | Promise<FormWriteResult> {
            const action = config.value.actions?.[id]
            if (!action || !runtime.actionAvailable(id) || signal.aborted || action.kind !== 'form') {
                return { ok: false, error: adapters.value.translate('cdp.unavailable') } as const
            }
            return action.execute(draft, { signal })
        },
        forms,
        dirty: computed(() => [...forms.values()].some((form) => form.dirty())),
    }
    provide(runtimeKey, runtime)
    return runtime
}

export function useRuntime() {
    const runtime = inject(runtimeKey)
    if (!runtime) throw new Error('CDP elements must be rendered inside CdpPage')
    return runtime
}
