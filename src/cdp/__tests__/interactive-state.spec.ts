import { canSelect } from '../widget/choices'
import { widgetFixture } from '../pages/playground/widget-fixtures'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { computed, effectScope, ref, shallowRef } from 'vue'
import { expect, it, vi } from 'vitest'
import { assertPageConfig, CdpPage } from '../index'
import type { PageConfig, PageAdapters, FormFieldConfig, WidgetConfig, WriteResult } from '../index'
import { isDateRange, isFiles, isScalar, isSelection, useWidgetModel, type EditorValue } from '../widget/models'
import { playgroundPage } from './regression/fixtures'
import { createStateSession } from '../pages/playground/state-session'
import { familyStateDemos } from './regression/state-controller'
import { demoCatalog } from '../pages/playground/catalog'
import { widgetStates, fieldStates, demoStates, stateDecisions } from '../pages/playground/state-catalog'
import { specFields, specWidgets } from './spec-oracle'
import CdpForm from '../form/CdpForm.vue'
import CdpFormField from '../form/CdpFormField.vue'

const adapters: PageAdapters = {
    translate: (key) => key.replace('cdp.', ''),
    navigation: { navigate() {}, back() {} },
    browser: { async copy() {}, open() {}, canShare: () => true },
}

const page = (widgets: WidgetConfig[], actions?: PageConfig['actions']): PageConfig => ({
    id: 'interactive-state',
    navbar: { title: 'Interactive state' },
    actions,
    blocks: [{ id: 'widgets', kind: 'static', widgets }],
})

const unavailableKinds = (Object.keys(widgetStates) as (keyof typeof widgetStates)[]).filter((kind) => (widgetStates[kind].applicable as readonly string[]).includes('unavailable')).map((kind) => ({ kind }))
it.each(unavailableKinds)('marks $kind unavailable and prevents pointer and keyboard activation on its live demo', async ({ kind }) => {
    const family = demoCatalog.flatMap((category) => [...category.families]).find((entry) => (entry.kinds as readonly string[]).includes(kind))
    if (!family) throw new Error('Missing family for ' + kind)
    const lifetime = new AbortController()
    const session = createStateSession(lifetime.signal, (text) => text)
    session.controlled.value = true
    const config = playgroundPage('family', family.id, () => undefined, ref(0), ref('en'), { read: () => 'light' }, undefined, {
        lifetime: lifetime.signal,
        shareCapability: { read: () => true },
        externalLink: { href: () => 'http://localhost', read: () => '' },
        session,
    })
    const active = vi.fn<() => Promise<void>>(async () => {})
    const probes: PageAdapters = {
        ...adapters,
        navigation: { navigate: active, back() {} },
        browser: { copy: active, open: active, canShare: () => true },
    }
    const controller = config.blocks.flatMap((block) => (block.kind === 'group' ? [...block.widgets] : [])).find(({ id }) => id === 'state-availability-control')
    if (controller?.kind !== 'action-sheet') throw new Error('Missing availability control')
    const wrapper = mount(CdpPage, { attachTo: document.body, props: { config, adapters: probes } })
    try {
        const selected = await controller.binding.write?.('unavailable', lifetime.signal)
        expect(selected).toEqual({ ok: true })
        await flushPromises()
        const cell = wrapper.get('[data-testid="cdp-' + kind + '"] .t-cell')
        expect(cell.attributes('aria-disabled')).toBe('true')
        expect(cell.text()).toMatch(kind === 'action-menu' ? /noOptions/i : /unavailable/i)
        for (const target of [cell, ...cell.findAll('button, input, [tabindex]')]) {
            await target.trigger('click')
            await target.trigger('keydown', { key: 'Enter' })
        }
        expect(active).not.toHaveBeenCalled()
        expect(session.started.value).toBe(0)
        expect(document.body.querySelector('.t-dialog, .t-action-sheet__list, .t-calendar')).toBeNull()
    } finally {
        lifetime.abort()
        wrapper.unmount()
    }
})

it('includes each published kind in the canonical applicability catalog and keeps demo references in their primary family', () => {
    expect(Object.keys(widgetStates).sort()).toEqual(specWidgets.map(({ kind }) => kind).sort())
    expect(Object.keys(fieldStates).sort()).toEqual(specFields.map(({ kind }) => kind).sort())
    for (const category of demoCatalog) {
        for (const family of category.families) {
            for (const examples of Object.values(familyStateDemos(family.id))) {
                for (const kind of examples) expect(family.kinds).toContain(kind)
            }
        }
    }
})

it('shows a native loading indicator for the unresolved operation, suppresses duplicates and clears it after failure', async () => {
    let complete: (value: WriteResult) => void = () => undefined
    const execute = vi.fn<() => Promise<WriteResult>>(
        () =>
            new Promise<WriteResult>((resolve) => {
                complete = resolve
            }),
    )
    const widget = widgetFixture('action', 'pending')
    const wrapper = mount(CdpPage, {
        attachTo: document.body,
        props: {
            config: page([widget], { 'fixture-action': { execute } }),
            adapters,
        },
    })
    try {
        const cell = wrapper.get('.t-cell')
        await cell.trigger('click')
        expect(cell.attributes('aria-busy')).toBe('true')
        expect(cell.get('.t-loading').isVisible()).toBe(true)
        await cell.trigger('click')
        await cell.trigger('keydown', { key: 'Enter' })
        expect(execute).toHaveBeenCalledTimes(1)
        complete({ ok: false, error: 'Mock rejection' })
        await flushPromises()
        expect(cell.attributes('aria-busy')).toBeUndefined()
        expect(cell.find('.t-loading').exists()).toBe(false)
        expect(document.body.textContent).toContain('Mock rejection')
        await cell.trigger('click')
        expect(execute).toHaveBeenCalledTimes(2)
        complete({ ok: true })
        await flushPromises()
        expect(document.body.textContent).toContain('actionDone')
    } finally {
        wrapper.unmount()
        document.body.textContent = ''
    }
})

it('cancels the old writer when a row rebinds under the same ID', async () => {
    let settle: (outcome: WriteResult) => void = () => undefined
    const first = widgetFixture('text', 'persistent-id', {
        write: () =>
            new Promise<WriteResult>((resolve) => {
                settle = resolve
            }),
    })
    const updated = ref('Current value')
    const config = shallowRef<WidgetConfig>(first)
    const scope = effectScope()
    const model = scope.run(() =>
        useWidgetModel(
            computed(() => config.value),
            (key) => key,
        ),
    )
    if (!model) throw new Error('Missing effect scope')
    try {
        const pending = model.commit('Old result')
        expect(model.pending.value).toBe(true)
        config.value = {
            ...first,
            binding: {
                read: () => updated.value,
                write(next: string) {
                    updated.value = next
                    return { ok: true as const }
                },
            },
        }
        expect(model.pending.value).toBe(false)
        await model.commit('New result')
        settle({ ok: true })
        expect(await pending).toBeUndefined()
        expect(model.value.value).toBe('New result')
        expect(first.binding.read()).toBe('Example')
    } finally {
        scope.stop()
    }
})

it('distinguishes disabled, unavailable and read-only values while rejecting all three activation attempts', async () => {
    const rows = [
        { ...widgetFixture('text', 'disabled'), disabled: true, disabledReason: 'Disabled locally' },
        widgetFixture('text', 'readonly', { readonly: true }),
        {
            ...widgetFixture('text', 'unavailable'),
            binding: { read: () => 'Existing value', available: false, write: () => ({ ok: true as const }) },
        },
    ]
    const wrapper = mount(CdpPage, { attachTo: document.body, props: { config: page(rows), adapters } })
    try {
        expect(wrapper.get('[data-testid=disabled] .t-cell').attributes('aria-disabled')).toBe('true')
        expect(wrapper.get('[data-testid=readonly] .t-cell').attributes('aria-disabled')).toBeUndefined()
        expect(wrapper.get('[data-testid=readonly]').text()).toContain('readOnly')
        expect(wrapper.get('[data-testid=unavailable]').text()).toContain('unavailable')
        for (const row of rows) {
            const cell = wrapper.get('[data-testid=' + row.id + '] .t-cell')
            await cell.trigger('click')
            await cell.trigger('keydown', { key: 'Enter' })
            expect(document.body.querySelector('.t-dialog')).toBeNull()
        }
    } finally {
        wrapper.unmount()
        document.body.textContent = ''
    }
})

it('renders an unselected single and range Calendar with an actionable placeholder and no selected value', () => {
    const rows = [
        { ...widgetFixture('calendar', 'blank-calendar'), binding: { read: () => '', write: () => ({ ok: true as const }) } },
        { ...widgetFixture('date-range', 'blank-range'), binding: { read: () => ({ start: '', end: '' }), write: () => ({ ok: true as const }) } },
    ]
    const config = page(rows)
    assertPageConfig(config)
    const wrapper = mount(CdpPage, { props: { config, adapters } })
    try {
        expect(wrapper.findAll('.t-cell')).toHaveLength(2)
        for (const cell of wrapper.findAll('.t-cell')) expect(cell.element.querySelector('.t-cell__note')?.textContent).toBe('choose')
    } finally {
        wrapper.unmount()
    }
})

it.each([
    ['text', 'input'],
    ['password', 'input'],
    ['number', 'input'],
    ['textarea', 'textarea'],
    ['stepper', 'stepper'],
    ['switch', 'switch'],
    ['checkbox', 'checkbox'],
    ['checkbox-group', 'checkbox'],
    ['radio-group', 'radio'],
    ['picker', 'picker'],
    ['duration', 'picker'],
    ['file-picker', 'file-picker'],
    ['file-upload', 'upload'],
    ['image-upload', 'upload'],
    ['avatar-upload', 'upload'],
] as const)('connects the %s primary demo to its actual deferred write and rejection path', async (kind, family) => {
    const lifetime = new AbortController()
    const session = createStateSession(lifetime.signal, (text) => text)
    const config = playgroundPage('family', family, () => undefined, ref(0), ref('en'), { read: () => 'light' }, undefined, {
        lifetime: lifetime.signal,
        shareCapability: { read: () => true },
        externalLink: { href: () => 'http://localhost', read: () => '' },
        session,
    })
    const rows = config.blocks.flatMap((block) => (block.kind === 'group' ? [...block.widgets] : []))
    const controller = rows.find((widget) => widget.id === 'state-controlled-response')
    const row = rows.find((widget) => widget.id === 'cdp-' + kind)
    if (controller?.kind !== 'switch' || !row || !('binding' in row) || !row.binding.write) throw new Error('Missing persistence demo ' + kind)
    const scope = effectScope()
    try {
        await controller.binding.write?.(true, lifetime.signal)
        const model = scope.run(() =>
            useWidgetModel(
                computed(() => row),
                (key) => key,
            ),
        )
        if (!model) throw new Error('Missing widget binding scope')
        const previous = editorValue(model.value.value)
        const pending = model.commit(previous)
        expect(model.pending.value).toBe(true)
        expect(session.started.value).toBe(1)
        expect(await model.commit(previous)).toBeUndefined()
        session.release(false)
        expect(await pending).toMatchObject({ ok: false })
        expect(model.value.value).toEqual(previous)
        const retry = model.commit(previous)
        expect(session.started.value).toBe(2)
        session.release(true)
        expect(await retry).toEqual({ ok: true })
        expect(session.submitted.value).toBe(1)
        const stale = model.commit(previous)
        lifetime.abort()
        expect(await stale).toMatchObject({ ok: false })
        expect(session.pending.value).toBe(0)
        expect(session.submitted.value).toBe(1)
    } finally {
        lifetime.abort()
        scope.stop()
    }
})

function editorValue(input: unknown): EditorValue {
    if (isScalar(input) || isDateRange(input) || isSelection(input) || isFiles(input) || input instanceof File || input === null) return input
    throw new Error('Invalid fixture write value')
}

it.each(
    Object.entries(widgetStates)
        .filter(([, profile]) => (profile.applicable as readonly string[]).includes('disabled'))
        .map(([kind]) => ({ kind })),
)('disables and restores activation on the mounted $kind availability example', async ({ kind }) => {
    const family = demoCatalog.flatMap((category) => [...category.families]).find(({ kinds }) => (kinds as readonly string[]).includes(kind))
    if (!family) throw new Error('Missing family for ' + kind)
    const signal = new AbortController()
    const session = createStateSession(signal.signal, (text) => text)
    const config = playgroundPage('family', family.id, () => undefined, ref(0), ref('en'), { read: () => 'light' }, undefined, {
        lifetime: signal.signal,
        shareCapability: { read: () => true },
        externalLink: { href: () => 'http://localhost', read: () => '' },
        session,
    })
    const mode = config.blocks.flatMap((block) => (block.kind === 'group' ? [...block.widgets] : [])).find(({ id }) => id === 'state-availability-control')
    if (mode?.kind !== 'action-sheet') throw new Error('Missing family availability control')
    const wrapper = mount(CdpPage, { attachTo: document.body, props: { config, adapters } })
    try {
        const findCell = () => wrapper.get(`[data-testid="cdp-${kind}"] ${kind === 'readonly-collapse' ? '.t-collapse-panel__header' : '.t-cell'}`)
        expect(findCell().attributes('aria-disabled')).not.toBe('true')
        const dialogCount = document.body.querySelectorAll('[role=dialog]').length
        session.controlled.value = true
        expect(await mode.binding.write?.('disabled', signal.signal)).toEqual({ ok: true })
        await flushPromises()
        const cell = findCell()
        expect(cell.attributes('aria-disabled')).toBe('true')
        const disabledText = cell.text()
        await cell.trigger('click')
        await cell.trigger('keydown', { key: 'Enter' })
        expect(cell.text()).toBe(disabledText)
        expect(session.started.value).toBe(0)
        expect(wrapper.find('[aria-busy=true]').exists()).toBe(false)
        expect(document.body.querySelectorAll('[role=dialog]')).toHaveLength(dialogCount)
        expect(await mode.binding.write?.('enabled', signal.signal)).toEqual({ ok: true })
        await flushPromises()
        expect(findCell().attributes('aria-disabled')).not.toBe('true')
    } finally {
        signal.abort()
        wrapper.unmount()
    }
})

function verifyReadonlyInput(attribute: string | undefined) {
    expect(attribute).toBeDefined()
}

function verifyNativeLock(item: VueWrapper<{ $props: { field: FormFieldConfig } }>, locked: boolean) {
    const { field } = item.vm.$props
    const { kind } = field
    if (kind === 'readonly') return
    const selectors = {
        text: 'input[name]',
        number: 'input[name]',
        password: 'input[name]',
        switch: '[role=switch]',
        checkbox: '[role=checkbox]',
        slider: '[role=slider]',
        'range-slider': '[role=slider]',
        rate: '.t-rate',
        segmented: '.t-segmented',
        stepper: '.t-stepper input',
        upload: '.t-cell',
    } as const
    const selector = Object.hasOwn(selectors, kind) ? selectors[kind as keyof typeof selectors] : '.t-cell'
    const targets = item.findAll(selector)
    expect(targets.length).toBeGreaterThan(0)
    const isLocked = (target: (typeof targets)[number]) => target.attributes('aria-disabled') === 'true' || target.attributes('tabindex') === '-1' || target.attributes('disabled') !== undefined || target.classes().some((name) => name.endsWith('--disabled')) || target.find('[disabled]').exists()
    expect({ kind, matches: locked || !canSelect(field) ? targets.every(isLocked) : targets.some((target) => !isLocked(target)) }).toEqual({ kind, matches: true })
}

it.each(['fields-input', 'fields-direct', 'fields-selectors', 'fields-file'])('drives actual disabled and readonly props across native FormItems in %s', async (group) => {
    const config = playgroundPage('form', group, () => undefined, ref(0), ref('en'), { read: () => 'light' })
    assertPageConfig(config)
    const modeBlock = config.blocks.find((block) => block.kind === 'group' && block.id === 'field-availability')
    const block = config.blocks.find((block) => block.kind === 'form')
    const mode = modeBlock?.kind === 'group' ? modeBlock.widgets[0] : undefined
    if (mode?.kind !== 'action-sheet' || block?.kind !== 'form') throw new Error('Missing field group control')
    const wrapper = mount(CdpPage, { props: { config, adapters } })
    try {
        const signal = new AbortController().signal
        const native = () => wrapper.findAll('.t-form__item')
        expect(native()).toHaveLength(block.form.fields.length)
        await mode.binding.write?.('disabled', signal)
        await flushPromises()
        for (const field of block.form.fields) {
            expect(typeof field.disabled === 'function' && field.disabled()).toBe(true)
            expect(typeof field.readonly === 'function' && field.readonly()).toBe(false)
        }
        for (const item of wrapper.findAllComponents(CdpFormField)) verifyNativeLock(item, true)
        await mode.binding.write?.('readonly', signal)
        await flushPromises()
        for (const field of block.form.fields) {
            expect(typeof field.disabled === 'function' && field.disabled()).toBe(false)
            expect(typeof field.readonly === 'function' && field.readonly()).toBe(true)
        }
        expect(native().every((item) => item.text().includes('readOnly'))).toBe(true)
        for (const item of wrapper.findAllComponents(CdpFormField)) {
            const { kind } = item.props('field')
            if (kind === 'text' || kind === 'number' || kind === 'password') verifyReadonlyInput(item.get('input').attributes('readonly'))
            else verifyNativeLock(item, true)
        }
    } finally {
        wrapper.unmount()
    }
})

it.each(['fields-input', 'fields-direct', 'fields-selectors', 'fields-file'])('locks each FormItem in %s only while its real submit is unresolved', async (group) => {
    const lifetime = new AbortController()
    const session = createStateSession(lifetime.signal, (text) => text)
    session.controlled.value = true
    const config = playgroundPage('form', group, () => undefined, ref(0), ref('en'), { read: () => 'light' }, undefined, {
        lifetime: lifetime.signal,
        shareCapability: { read: () => true },
        externalLink: { href: () => 'http://localhost', read: () => '' },
        session,
    })
    const wrapper = mount(CdpPage, { attachTo: document.body, props: { config, adapters } })
    try {
        const form = wrapper.getComponent(CdpForm)
        const verifyLock = (locked: boolean) => {
            const items = form.findAllComponents(CdpFormField)
            expect(items).toHaveLength(form.props('config').fields.length)
            expect(Object.fromEntries(items.map((item) => [item.props('field').name, item.props('locked')]))).toEqual(Object.fromEntries(form.props('config').fields.map(({ name }) => [name, locked])))
            for (const item of items) verifyNativeLock(item, locked)
        }
        verifyLock(false)
        expect(form.vm.dirty).toBe(false)
        form.vm.submit()
        await flushPromises()
        expect(session.pending.value).toBe(1)
        expect(form.attributes('aria-busy')).toBe('true')
        verifyLock(true)
        form.vm.submit()
        await flushPromises()
        expect(session.started.value).toBe(1)
        session.release(false)
        await flushPromises()
        expect(document.querySelector('.t-toast [role=alert]')?.textContent).toBe('Mock operation rejected')
        expect(form.vm.dirty).toBe(false)
        verifyLock(false)
        form.vm.submit()
        await flushPromises()
        expect(session.started.value).toBe(2)
        verifyLock(true)
        session.release(true)
        await flushPromises()
        expect(session.submitted.value).toBe(1)
        expect(form.attributes('aria-busy')).toBeUndefined()
        verifyLock(false)
    } finally {
        lifetime.abort()
        wrapper.unmount()
    }
})

it.each([
    ['form-dialog', 'family', 'form-entry'],
    ['form-page', 'form', 'edit'],
    ['swipe-form-page', 'form', 'swipe-edit'],
] as const)('aborts the native %s submit on unmount and refuses late completion', async (kind, section, scenario) => {
    const lifetime = new AbortController()
    const session = createStateSession(lifetime.signal, (text) => text)
    session.controlled.value = true
    const config = playgroundPage(section, scenario, () => undefined, ref(0), ref('en'), { read: () => 'light' }, undefined, {
        lifetime: lifetime.signal,
        shareCapability: { read: () => true },
        externalLink: { href: () => 'http://localhost', read: () => '' },
        session,
    })
    const wrapper = mount(CdpPage, { attachTo: document.body, props: { config, adapters } })
    let mounted = true
    try {
        if (kind === 'form-dialog') await wrapper.get('[data-testid=cdp-form-dialog] .t-cell').trigger('click')
        const form = wrapper.getComponent(CdpForm)
        form.vm.submit()
        await flushPromises()
        expect(session.pending.value).toBe(1)
        wrapper.unmount()
        mounted = false
        expect(lifetime.signal.aborted).toBe(false)
        expect(session.pending.value).toBe(0)
        session.release(true)
        await flushPromises()
        expect(session.submitted.value).toBe(0)
    } finally {
        if (mounted) wrapper.unmount()
        lifetime.abort()
    }
})

it('keeps display content outside editing and async state controls', async () => {
    const config = playgroundPage('family', 'read-only', () => undefined, ref(0), ref('en'), { read: () => 'light' })
    const wrapper = mount(CdpPage, { props: { config, adapters } })
    try {
        const cell = wrapper.get('[data-cdp-widget="cdp-readonly"] .t-cell')
        const before = cell.text()
        expect(cell.attributes('role')).toBeUndefined()
        await cell.trigger('click')
        await cell.trigger('keydown', { key: 'Enter' })
        expect(cell.text()).toBe(before)
        expect(wrapper.find('[data-cdp-block="state-operations"]').exists()).toBe(false)
        expect(wrapper.find('[aria-busy=true], input, textarea').exists()).toBe(false)
    } finally {
        wrapper.unmount()
    }
})

it('updates a local Slider without creating a pending operation', async () => {
    const config = playgroundPage('family', 'slider', () => undefined, ref(0), ref('en'), { read: () => 'light' })
    const wrapper = mount(CdpPage, { props: { config, adapters } })
    try {
        await flushPromises()
        const row = wrapper.get('[data-cdp-widget="cdp-slider"]')
        await row.get('[role=slider]').trigger('keydown', { key: 'End' })
        await flushPromises()
        expect(row.get('.t-cell__note').text()).toBe('100')
        expect(row.get('[role=slider]').attributes('aria-valuenow')).toBe('100')
        expect(wrapper.find('[data-cdp-block="state-operations"], [aria-busy=true], [role=alert]').exists()).toBe(false)
    } finally {
        wrapper.unmount()
    }
})

it('enumerates exact unique decisions for each kind and confines shared contexts to the foundation', () => {
    const scopes = [
        { profiles: widgetStates, kinds: specWidgets },
        { profiles: fieldStates, kinds: specFields },
    ] as const
    for (const [index, { profiles, kinds }] of scopes.entries()) {
        expect(Object.keys(profiles).sort()).toEqual(kinds.map(({ kind }) => kind).sort())
        for (const [kind, profile] of Object.entries(profiles)) {
            const decisions = stateDecisions(profile, kind, index === 0 ? 'widget' : 'field')
            expect(decisions.map(({ state }) => state)).toEqual([...new Set(demoStates)])
            expect(
                decisions
                    .filter(({ applicable }) => applicable)
                    .map(({ state }) => state)
                    .sort(),
            ).toEqual([...profile.applicable].sort())
            expect(decisions.filter((item) => !item.applicable).every(({ reason }) => reason.startsWith(kind) && reason.length > kind.length)).toBe(true)
            expect(decisions.filter(({ applicable, state }) => applicable && ['light', 'dark', 'skeleton'].includes(state))).toEqual([])
        }
    }
    expect(widgetStates.readonly.applicable).not.toContain('pending')
    expect(widgetStates.slider.applicable).not.toContain('error')
    expect(fieldStates.switch.applicable).not.toContain('retry')
})

it.each([
    { kind: 'action', family: 'action', confirmation: false },
    { kind: 'download', family: 'download', confirmation: false },
    { kind: 'share', family: 'share', confirmation: false },
    { kind: 'confirm-action', family: 'confirm-action', confirmation: true },
    { kind: 'danger-action', family: 'confirm-action', confirmation: true },
])('runs the live $kind command through waiting, rejection, retry and abort', async ({ kind, family, confirmation }) => {
    const lifetime = new AbortController()
    const session = createStateSession(lifetime.signal, (text) => text)
    const config = playgroundPage('family', family, () => undefined, ref(0), ref('en'), { read: () => 'light' }, undefined, {
        lifetime: lifetime.signal,
        shareCapability: { read: () => true },
        externalLink: { href: () => 'http://localhost', read: () => '' },
        session,
    })
    const wrapper = mount(CdpPage, { attachTo: document.body, props: { config, adapters } })
    let mounted = true
    const cell = wrapper.get(`[data-testid="cdp-${kind}"] .t-cell`)
    const dialogButton = (label: string) => {
        const button = [...document.body.querySelectorAll<HTMLButtonElement>('.t-dialog button')].find((candidate) => candidate.textContent?.trim() === label)
        if (!button) throw new Error('Missing Dialog button ' + label)
        return button
    }
    const open = () => cell.trigger('click')
    const verifyDialog = (open: boolean) => {
        expect(Boolean(document.body.querySelector('.t-dialog'))).toBe(open)
    }
    const start = async () => {
        if (confirmation) dialogButton('confirm').click()
        else await open()
        await flushPromises()
        expect(cell.attributes('aria-busy')).toBe(confirmation ? undefined : 'true')
        expect(cell.find('.t-loading').exists()).toBe(!confirmation)
        if (confirmation) expect(dialogButton('confirm').querySelector('.t-loading')).not.toBeNull()
    }
    try {
        session.controlled.value = true
        expect(cell.attributes('aria-busy')).toBeUndefined()
        if (confirmation) {
            await open()
            verifyDialog(true)
            dialogButton('cancel').click()
            await flushPromises()
            verifyDialog(false)
            await open()
        }
        expect(session.started.value).toBe(0)
        await start()
        await open()
        if (confirmation) dialogButton('confirm').click()
        expect(session.started.value).toBe(1)
        session.release(false)
        await flushPromises()
        expect(cell.attributes('aria-busy')).toBeUndefined()
        expect(document.body.querySelector('[role=alert]')?.textContent).toContain('Mock operation rejected')
        await start()
        session.release(true)
        await flushPromises()
        expect(session.started.value).toBe(2)
        expect(cell.attributes('aria-busy')).toBeUndefined()
        expect(document.body.querySelector('.t-toast [role=status]')?.textContent).toContain('actionDone')
        if (confirmation) await open()
        await start()
        wrapper.unmount()
        mounted = false
        session.release(true)
        await flushPromises()
        expect(session.submitted.value).toBe(1)
        expect(session.pending.value).toBe(0)
    } finally {
        if (mounted) wrapper.unmount()
        lifetime.abort()
    }
})
