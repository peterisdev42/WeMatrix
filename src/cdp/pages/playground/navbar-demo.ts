import { computed, ref } from 'vue'
import type { PageAction, PageConfig, Scalar, WidgetConfig } from '@/cdp'
import { requestOutcome } from './workflows/adapter'

export const navbarModes = {
    default: 'Default',
    'text-action': 'Text action',
    'icon-action': 'Icon action',
    disabled: 'Disabled',
    pending: 'Pending',
    'pending-failure': 'Pending failure',
    'overflow-title': 'Overflow title',
} as const
type Mode = keyof typeof navbarModes

export function navbarMode(value: unknown): Mode {
    return typeof value === 'string' && Object.hasOwn(navbarModes, value) ? value as Mode : 'default'
}

export function createNavbarDemo(initial: Mode, translate: (text: string) => string) {
    const mode = ref(initial)
    const editedTitle = ref<string>()
    const message = (text: string) => () => translate(text)
    const title = () => editedTitle.value ?? translate(mode.value === 'overflow-title'
        ? 'Configuration-driven pages with a long English title and 中文长标题示例'
        : 'Navbar')
    const right = computed<PageConfig['navbar']['right']>(() => {
        const actionId = 'navbar.' + mode.value
        if (mode.value === 'default') return
        if (mode.value === 'icon-action') return { kind: 'icon', icon: 'edit', ariaLabel: message('Example icon action'), actionId }
        return { kind: 'text', label: message('Run'), disabled: mode.value === 'disabled', actionId }
    })
    function select(next: Mode) {
        mode.value = next
        editedTitle.value = undefined
    }
    const widgets: WidgetConfig[] = [
        {
            id: 'navbar-title', kind: 'text', label: message('Title'),
            editor: { validate: (value) => value.trim() ? undefined : translate('Enter a title') },
            binding: { read: title, write: (value) => { editedTitle.value = value; return { ok: true } } },
        },
        {
            id: 'navbar-mode', kind: 'action-sheet', label: message('Example mode'),
            options: Object.entries(navbarModes).map(([value, label]) => ({ id: value, value, label: message(label) })),
            binding: {
                read: (): Scalar => mode.value,
                write: (value) => { select(navbarMode(value)); return { ok: true } },
            },
        },
        { id: 'navbar-reset', kind: 'action', label: message('Restore defaults'), actionId: 'navbar.reset' },
    ]
    const actions: Record<string, PageAction> = {
        'navbar.disabled': { available: false, execute: () => ({ ok: false, error: translate('Example action failed') }) },
        'navbar.reset': { execute: () => { select('default'); return { ok: true } } },
    }
    for (const key of Object.keys(navbarModes)) {
        if (key === 'default' || key === 'disabled') continue
        const asyncMode = key === 'pending' || key === 'pending-failure'
        actions['navbar.' + key] = {
            async execute({ signal }) {
                const outcome = await requestOutcome('navbar.run', key, signal, key === 'pending-failure' ? 'network' : 'ok', asyncMode ? 900 : 0)
                return outcome === 'ok' ? { ok: true } : { ok: false, error: translate('Example action failed') }
            },
        }
    }
    const config: PageConfig = {
        id: 'cdp-playground-navbar',
        navbar: {
            title,
            get titleMaxLength() { return editedTitle.value === undefined && mode.value === 'overflow-title' ? 24 : undefined },
            get right() { return right.value },
        },
        blocks: [{ kind: 'group', id: 'navbar-configuration', title: message('Configuration'), widgets }],
        actions,
    }
    return { config, select }
}
