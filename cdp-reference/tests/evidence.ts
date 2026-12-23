import type {} from '../adapter'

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

export async function goto(page: Page, path: string, query = '') {
    // Direct capture scenarios start in a fresh document. In-sample history is exercised with UI and Back.
    if (page.url() !== 'about:blank') await page.goto('about:blank')
    return page.goto('/cdp-reference/' + query + '#/' + path)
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
