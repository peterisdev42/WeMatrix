import type {} from '../../src/cdp/pages/playground/workflows/adapter'

import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

type Entry = { event: string; action?: string; value?: unknown; id?: number; focus?: string | null }
type Outcome = 'ok' | 'network' | 'duplicate' | 'business' | 'aborted'
type Driver = {
    log: Entry[]
    finish: (action: string, result: Outcome) => void
    fixtures: EventTarget
}

const workflows = ['account-details', 'edit-nickname', 'registration-details', 'volume-preset', 'create-room', 'edit-description', 'notification-settings', 'alert-preferences', 'choose-recipients', 'manage-members']
const nativeRoutes = new WeakSet<Page>()
export const playground = '/setting/debug/widgets'

const regression = '/__cdp-regression'
const fixtureRoutes = new WeakSet<Page>()
export async function openRegression(page: Page, section = '', scenario?: string, child?: string) {
    if (!fixtureRoutes.has(page)) {
        await page.route('**/__cdp-regression**', async (route) => {
            if (route.request().resourceType() !== 'document') return route.continue()
            await route.fulfill({
                contentType: 'text/html',
                body: '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body><div id="app"></div><script type="module" src="/src/cdp/__tests__/regression/main.ts"></script></body></html>',
            })
        })
        fixtureRoutes.add(page)
    }
    return page.goto(regression + (section ? '?section=' + section : '') + (scenario ? '&scenario=' + scenario : '') + (child ? '&' + child : ''), { waitUntil: 'domcontentloaded' })
}


export async function goto(page: Page, path: string, query = '') {
    const preferences = new URLSearchParams(query)
    const language = preferences.get('lang') === 'en' ? 'en-US' : 'zh-CN'
    await page.emulateMedia({ colorScheme: preferences.get('theme') === 'dark' ? 'dark' : 'light' })
    if (page.url() !== 'about:blank') await page.evaluate((locale) => localStorage.setItem('wematrix.locale', locale), language)
    else await page.addInitScript((locale) => {
        if (!localStorage.getItem('wematrix.locale')) localStorage.setItem('wematrix.locale', locale)
    }, language)
    if (path.startsWith('native/')) {
        if (!nativeRoutes.has(page)) {
            nativeRoutes.add(page)
            await page.route('**/__cdp-native?*', (route) => route.fulfill({
                contentType: 'text/html',
                body: '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body><div id="app"></div><script type="module" src="/src/cdp/__tests__/reference/native-main.ts"></script></body></html>',
            }))
        }
        return page.goto('/__cdp-native?sample=' + path.slice('native/'.length))
    }
    const [sample = '', child] = path.split('?')
    const slug = workflows[Number(sample.slice(1)) - 1]
    const target = slug ? playground + '?section=workflow&scenario=' + slug + (child ? '&' + child : '') : playground
    const oldWorkflow = slug === 'registration-details' || slug === 'create-room'
    const open = () => oldWorkflow ? openRegression(page, 'workflow', slug, child) : page.goto(target)
    let response = await open()
    await page.getByPlaceholder('@demo', { exact: true }).or(page.locator('.cdp-page')).first().waitFor()
    if (new URL(page.url()).pathname === '/login') {
        await page.locator('input').nth(0).fill('https://matrix.example')
        await page.locator('input').nth(1).fill('@demo')
        await page.locator('input[type=password]').fill('sample')
        await page.getByRole('button', { name: /登录|sign in|log in/i }).click()
        await expect(page).toHaveURL(/\/message$/)
        response = await open()
    }
    return response
}
export function showcase(page: Page, control: string, section: 'control' | 'field' = 'control') {
    return section === 'field' ? openRegression(page, 'field', control) : page.goto(playground + '?section=' + section + '&control=' + control)
}

export function events(page: Page) {
    return page.evaluate(() => (window.cdpReferenceDriver as unknown as Driver).log)
}
export async function writes(page: Page, action?: string) {
    return (await events(page)).filter((entry) => entry.event === 'request' && (!action || entry.action === action))
}
export function reply(page: Page, action: string, result: Outcome = 'ok') {
    return page.evaluate(([action, result]) => (window.cdpReferenceDriver as unknown as Driver).finish(action!, result as Outcome), [action, result])
}
export function fixture(page: Page, name: string, value: unknown) {
    return page.evaluate(
        ([name, value]) => {
            ;(window.cdpReferenceDriver as unknown as Driver).fixtures.dispatchEvent(new CustomEvent(String(name), { detail: value }))
        },
        [name, value],
    )
}
export async function setup(page: Page) {
    // Chromium's local-network policy can deny the Vite live-reload socket.
    // Tests exercise a stable document and do not require a live-reload connection.
    await page.routeWebSocket((url) => url.hostname === '127.0.0.1' && url.pathname === '/' && url.searchParams.has('token'), (socket) => socket.send(JSON.stringify({ type: 'connected' })))
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
        if (message.type() === 'error' || message.text().includes('[Vue warn]')) errors.push(message.text())
    })
    await page.addInitScript(() => {
        type Request = { action: string; value: unknown; id: number }
        const log: Entry[] = []
        const pending = new Map<string, (result: Outcome) => void>()
        const focus = () => document.activeElement?.getAttribute('aria-label') || document.activeElement?.getAttribute('name') || document.activeElement?.textContent?.trim().slice(0, 30)
        Object.defineProperty(window, 'cdpReferenceDriver', {
            value: {
                log,
                fixtures: new EventTarget(),
                record(event: string, value: unknown) {
                    log.push({ event, value, focus: focus() })
                },
                finish(action: string, result: Outcome) {
                    const finish = pending.get(action)
                    if (!finish) throw new Error('No pending action: ' + action)
                    finish(result)
                },
                request(request: Request, signal: AbortSignal) {
                    log.push({ event: 'request', ...request, focus: focus() })
                    if (pending.has(request.action)) throw new Error('Duplicate pending action: ' + request.action)
                    return new Promise((resolve) => {
                        const finish = (result: Outcome) => {
                            signal.removeEventListener('abort', abort)
                            pending.delete(request.action)
                            log.push({ event: result, id: request.id, action: request.action, focus: focus() })
                            resolve(result)
                        }
                        const abort = () => finish('aborted')
                        pending.set(request.action, finish)
                        signal.addEventListener('abort', abort, { once: true })
                    })
                },
            },
        })
    })
    return errors
}

export async function geometry(host: Locator, selectors: Record<string, string>) {
    return host.evaluate((element, selectors) => {
        const bounds = (node: Element) => {
            const box = node.getBoundingClientRect()
            const css = getComputedStyle(node)
            return {
                x: box.x,
                right: box.right,
                y: box.y,
                width: box.width,
                height: box.height,
                scrollWidth: node.scrollWidth,
                clientWidth: node.clientWidth,
                leftPadding: Number.parseFloat(css.paddingLeft),
                rightPadding: Number.parseFloat(css.paddingRight),
                font: css.fontSize,
                lineHeight: css.lineHeight,
                color: css.color,
            }
        }
        return Object.fromEntries(
            Object.entries(selectors).flatMap(([key, selector]) => {
                const node = selector === ':self' ? element : element.querySelector(selector)
                return node ? [[key, bounds(node)]] : []
            }),
        )
    }, selectors)
}

export async function evidence(info: TestInfo, sample: string, variant = '390-zh-light') {
    const directory = resolve(process.env.CDP_REFERENCE_EVIDENCE ?? 'artifacts/cdp-reference/evidence', sample, variant)
    await mkdir(directory, { recursive: true })
    return {
        async image(page: Page, name: string) {
            if (['native', 'target', 'target-revoked', 'target-avatar-fallback', 'target-100', 'target-picker', 'target-single', 'touch-targets'].includes(name)) {
                await expect(page.locator('.t-toast:visible')).toHaveCount(0)
            }
            await page.evaluate(async () => {
                await document.fonts.ready
                await new Promise(requestAnimationFrame)
                await new Promise(requestAnimationFrame)
            })
            await page.screenshot({ path: join(directory, name + '.png'), animations: 'disabled' })
        },
        async report(steps: Record<string, unknown>) {
            await writeFile(join(directory, 'measurements.json'), JSON.stringify({ test: info.title, ...steps }, null, 2) + '\n')
        },
    }
}

export async function start(page: Page, sample: string, target: string) {
    const errors = await setup(page)
    const images = await evidence(test.info(), sample.toUpperCase())
    await goto(page, sample)
    await expect(page.getByText(target, { exact: true }).first()).toBeVisible()
    return { errors, images }
}

export async function touch(page: Page, points: { x: number; y: number }[], end: 'touchEnd' | 'touchCancel' = 'touchEnd', between?: () => Promise<void>) {
    const session = await page.context().newCDPSession(page)
    try {
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [points[0]!] })
        for (const point of points.slice(1)) {
            await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] })
        }
        await between?.()
        await session.send('Input.dispatchTouchEvent', { type: end, touchPoints: [] })
    } finally {
        await session.detach()
    }
}

export async function box(locator: Locator) {
    const bounds = await locator.boundingBox()
    expect(bounds).not.toBeNull()
    return bounds!
}

export async function touchScroll(page: Page, x: number, y: number, distance: number) {
    const session = await page.context().newCDPSession(page)
    try {
        await session.send('Input.synthesizeScrollGesture', { x, y, yDistance: -distance, speed: 420, gestureSourceType: 'touch' })
    } finally {
        await session.detach()
    }
}

export function focusAppearance(input: Locator) {
    return input.evaluate((element) => {
        const editor = getComputedStyle(element)
        const wrapper = element.closest('.cdp-keyboard-focus')
        const surface = wrapper && getComputedStyle(wrapper)
        const hasOutline = (style: CSSStyleDeclaration | null) =>
            Boolean(style && style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 1 && style.outlineColor !== 'transparent')
        const hasBorder = (style: CSSStyleDeclaration) => ['Top', 'Right', 'Bottom', 'Left'].some((side) => parseFloat(style.getPropertyValue('border-' + side.toLowerCase() + '-width')) > 0)
        return {
            focused: document.activeElement === element,
            editorFrame: hasOutline(editor) || hasBorder(editor) || editor.boxShadow !== 'none',
            wrapperFocus: hasOutline(surface) || Boolean(surface && surface.boxShadow !== 'none'),
        }
    })
}

export function navbarActionAppearance(button: Locator) {
    return button.evaluate((element) => {
        const rect = (node: Element) => {
            const { x, y, width, height } = node.getBoundingClientRect()
            return { x, y, width, height, centerX: x + width / 2, centerY: y + height / 2 }
        }
        const visible = (node: Element) => node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
        const labels: string[] = []
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (node.textContent?.trim() && node.parentElement && visible(node.parentElement)) labels.push(node.textContent.trim())
        }
        return {
            button: rect(element),
            title: rect(element.closest('.t-navbar')!.querySelector('.t-navbar__center')!),
            labels,
            spinners: [...element.querySelectorAll('.t-loading')].filter(visible).map(rect),
        }
    })
}

export function expectCenteredBusyAction(before: Awaited<ReturnType<typeof navbarActionAppearance>>, pending: Awaited<ReturnType<typeof navbarActionAppearance>>) {
    expect(before.labels.length).toBeGreaterThan(0)
    expect(pending.labels).toEqual([])
    expect(pending.spinners).toHaveLength(1)
    for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(pending.button[key] - before.button[key])).toBeLessThanOrEqual(1)
    expect(Math.abs(pending.title.centerX - before.title.centerX)).toBeLessThanOrEqual(1)
    expect(Math.abs(pending.spinners[0]!.centerX - pending.button.centerX)).toBeLessThanOrEqual(1)
    expect(Math.abs(pending.spinners[0]!.centerY - pending.button.centerY)).toBeLessThanOrEqual(1)
}
