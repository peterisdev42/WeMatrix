import { widgetFixture } from '../pages/playground/widget-fixtures'
import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import * as feedback from '@/feedback'
import { CdpPage } from '../index'
import type { PageAdapters, PageConfig, WriteResult } from '../index'

const cases = [
    ['copy-text', 'copy'],
    ['navigation', 'navigate'],
    ['external-link', 'open'],
    ['action', 'row'],
    ['action-menu', 'sheet'],
    ['confirm-action', 'dialog'],
    ['danger-action', 'dialog'],
    ['download', 'row'],
    ['share', 'row'],
    ['swipe-navigation', 'swipe'],
    ['swipe-avatar', 'swipe'],
    ['swipe-status', 'swipe'],
    ['swipe-action', 'swipe'],
    ['swipe-form-page', 'swipe'],
] as const

it.each(cases)('blocks repeats for %s while pending, then reports failure and recovers', async (kind, mechanism) => {
    let reply: ((ok: boolean) => void) | undefined
    const execute = vi.fn<() => Promise<WriteResult>>(
        () =>
            new Promise<WriteResult>((resolve) => {
                reply = (ok) => resolve(ok ? { ok: true } : { ok: false, error: 'Mock rejection' })
            }),
    )
    async function adapter() {
        const reply = await execute()
        if (!reply.ok) throw new Error(reply.error)
    }
    const adapters: PageAdapters = {
        navigation: { navigate: adapter, back() {} },
        browser: { copy: adapter, open: adapter, canShare: () => true },
        translate: (key) => key.replace('cdp.', ''),
    }
    const config: PageConfig = {
        id: 'action-matrix',
        navbar: { title: 'Matrix probe' },
        blocks: [{ kind: 'group', id: 'actions', title: 'Operation', widgets: [widgetFixture(kind, 'probe')] }],
        actions: {
            'fixture-action': { execute },
            'fixture-submit': { kind: 'form', execute: () => ({ ok: true }) },
        },
    }
    const wrapper = mount(CdpPage, { attachTo: document.body, props: { config, adapters } })
    const toast = vi.spyOn(feedback, 'showToast')
    let mounted = true
    function button(selector: string, label?: string) {
        const match = [...document.body.querySelectorAll<HTMLElement>(selector)].find((candidate) => !label || candidate.textContent?.trim() === label)
        if (!match) throw new Error('Missing native operation ' + selector)
        return match
    }
    const row = wrapper.get('.t-cell')
    const actionButton = () => button(mechanism === 'dialog' ? '.t-dialog button' : mechanism === 'sheet' ? '.t-action-sheet__list-item' : '.cdp-swipe-actions button', mechanism === 'dialog' ? 'confirm' : undefined)
    async function swipe(end: 'touchend' | 'touchcancel') {
        const panel = wrapper.get('.t-swipe-cell__right')
        Object.defineProperty(panel.element, 'clientWidth', { value: 100, configurable: true })
        for (const [type, x] of [
            ['touchstart', 240],
            ['touchmove', 60],
            [end, 60],
        ] as const) {
            const event = new Event(type, { bubbles: true, cancelable: true })
            const touches = { value: [{ clientX: x, clientY: 20 }] }
            Object.defineProperties(event, { touches, changedTouches: touches })
            row.element.dispatchEvent(event)
        }
        await flushPromises()
    }
    async function activate() {
        if (mechanism === 'swipe') await swipe('touchend')
        else await row.trigger('click')
        await flushPromises()
        if (mechanism === 'swipe' || mechanism === 'dialog' || mechanism === 'sheet') actionButton().click()
        await flushPromises()
    }
    try {
        let dangerTheme = false
        const swipeStates: (string | undefined)[] = []
        if (mechanism === 'dialog') {
            await row.trigger('click')
            await flushPromises()
            dangerTheme = actionButton().classList.contains('t-button--danger')
            button('.t-dialog button', 'cancel').click()
            await flushPromises()
        }
        if (mechanism === 'sheet') {
            await row.trigger('click')
            await flushPromises()
            button('.t-action-sheet__cancel').click()
            await flushPromises()
        }
        if (mechanism === 'swipe') {
            const actions = wrapper.get('.cdp-swipe-actions')
            swipeStates.push(actions.attributes('aria-hidden'))
            await swipe('touchcancel')
            swipeStates.push(actions.attributes('aria-hidden'))
            await swipe('touchend')
            swipeStates.push(actions.attributes('aria-hidden'))
            await wrapper.get('[role=group]').trigger('keydown', { key: 'Escape' })
            swipeStates.push(actions.attributes('aria-hidden'))
        }
        expect(dangerTheme).toBe(kind === 'danger-action')
        expect(swipeStates).toEqual(mechanism === 'swipe' ? ['true', 'true', undefined, 'true'] : [])
        expect(execute).not.toHaveBeenCalled()
        await activate()
        expect(execute).toHaveBeenCalledTimes(1)
        if (mechanism === 'dialog' || mechanism === 'sheet') {
            expect(row.attributes('aria-busy')).toBeUndefined()
            expect(row.find('.t-loading').exists()).toBe(false)
            expect(actionButton().querySelector('.t-loading, .cdp-loading-icon')).not.toBeNull()
        } else {
            expect(row.attributes('aria-busy')).toBe('true')
        }
        await row.trigger('click')
        if (mechanism === 'dialog' || mechanism === 'sheet') actionButton().click()
        if (mechanism === 'copy') await row.get('.t-cell__note').trigger('click')
        expect(execute).toHaveBeenCalledTimes(1)
        reply?.(false)
        await flushPromises()
        expect(row.attributes('aria-busy')).toBeUndefined()
        expect(document.body.textContent).toContain(mechanism === 'copy' ? 'copyFailed' : 'Mock rejection')
        if (mechanism === 'dialog' || mechanism === 'sheet') {
            actionButton().click()
            await flushPromises()
        } else await activate()
        expect(execute).toHaveBeenCalledTimes(2)
        reply?.(true)
        await flushPromises()
        expect(row.attributes('aria-busy')).toBeUndefined()
        expect(document.body.textContent?.includes(mechanism === 'copy' ? 'copied' : 'actionDone')).toBe(!['navigate', 'open'].includes(mechanism))
        await activate()
        expect(execute).toHaveBeenCalledTimes(3)
        if (mechanism === 'dialog' || mechanism === 'sheet') {
            expect(row.attributes('aria-busy')).toBeUndefined()
            expect(row.find('.t-loading').exists()).toBe(false)
            expect(actionButton().querySelector('.t-loading, .cdp-loading-icon')).not.toBeNull()
        } else {
            expect(row.attributes('aria-busy')).toBe('true')
        }
        wrapper.unmount()
        mounted = false
        const notifications = toast.mock.calls.length
        reply?.(false)
        await flushPromises()
        expect(toast).toHaveBeenCalledTimes(notifications)
    } finally {
        if (mounted) wrapper.unmount()
        toast.mockRestore()
        document.body.textContent = ''
    }
})
