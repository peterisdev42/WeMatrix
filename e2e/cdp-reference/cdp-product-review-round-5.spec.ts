import { expect, test, type Locator, type Page } from '@playwright/test'
import { box, evidence, goto, playground, reply, setup, writes } from './evidence'

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true })
const target = (section: string, id?: string) => playground + '?section=' + section + (id ? '&' + (section === 'control' ? 'control' : 'scenario') + '=' + id : '')
const active = (page: Page) => page.locator('.cdp-page:visible:not([inert] *)')
const appBack = (page: Page) => active(page).getByRole('button', { name: /^(Back|返回)$/ })
const block = (page: Page, id: string) => active(page).locator('[data-cdp-block="' + id + '"]')

test.beforeEach(async ({ page }) => {
    await setup(page)
    await goto(page, '', '?lang=en')
})

function divider(locator: Locator) {
    return locator.evaluate((node) => {
        const after = getComputedStyle(node, '::after')
        const rect = node.getBoundingClientRect()
        const painted = after.display !== 'none' && after.content !== 'none' && (parseFloat(after.borderBottomWidth) > 0 || (parseFloat(after.height) > 0 && after.backgroundColor !== 'rgba(0, 0, 0, 0)'))
        return { painted, display: after.display, bottomColor: after.borderBottomColor, border: after.borderBottomWidth, background: after.backgroundColor, left: after.left, height: rect.height, top: rect.y, bottom: rect.bottom }
    })
}

for (const [width, language, dark, enlarged] of [[390, 'zh', false, false], [390, 'en', true, false], [320, 'en', true, true], [430, 'zh', false, false]] as const) {
    test(`R5-01/R5-02 shared directory and actual row boundaries at ${width}px ${language} ${dark ? 'dark' : 'light'}`, async ({ page }, info) => {
        const label = `${width}-${language}-${dark ? 'dark' : 'light'}${enlarged ? '-200' : ''}`
        const capture = await evidence(info, 'round-5', 'directory-' + label)
        await page.setViewportSize({ width, height: 844 })
        await page.evaluate(() => sessionStorage.setItem('wematrix.cdp.directory', ''))
        await goto(page, '', `?lang=${language}&theme=${dark ? 'dark' : 'light'}`)
        if (enlarged) await page.evaluate(() => {
            const css = getComputedStyle(document.documentElement)
            for (const token of Array.from(css).filter((name) => /^--td-(font-size|line-height)-/.test(name))) {
                const value = css.getPropertyValue(token).trim()
                if (/^[\d.]+px$/.test(value)) document.documentElement.style.setProperty(token, parseFloat(value) * 2 + 'px')
            }
        })
        const disclosures = active(page).locator('.cdp-list__disclosure')
        await expect(disclosures).toHaveCount(10)
        const closed = []
        for (const category of await disclosures.all()) {
            const header = category.locator('.t-collapse-panel__header').first()
            await expect(header).toHaveAttribute('aria-expanded', 'false')
            const edge = await divider(header)
            expect(edge.painted).toBe(false)
            closed.push(edge)
        }
        await capture.image(page, 'closed-cards')
        const shared = block(page, 'shared')
        const header = shared.locator('.t-collapse-panel__header').first()
        await header.press('Space')
        await expect(header).toHaveAttribute('aria-expanded', 'true')
        const rows = shared.locator('.cdp-widget')
        await expect(rows).toHaveCount(2)
        const entries = await rows.evaluateAll((items) => items.map((item) => item.getAttribute('data-cdp-widget')))
        expect(entries).toEqual(['navbar', 'list'])
        await expect.poll(async () => (await divider(header)).painted).toBe(true)
        const first = await divider(rows.first().locator('.t-cell'))
        const last = await divider(rows.last().locator('.t-cell'))
        const panel = await divider(shared.locator('.t-collapse-panel').first())
        expect(first.painted).toBe(true)
        expect(last.painted).toBe(false)
        expect(panel.painted).toBe(false)
        const langGroup = block(page, 'information').locator('.t-collapse-panel__header').first()
        await langGroup.press('Enter')
        await expect(langGroup).toHaveAttribute('aria-expanded', 'true')
        await expect(header).toHaveAttribute('aria-expanded', 'true')
        await header.scrollIntoViewIfNeeded()
        await capture.image(page, 'shared-open')
        await header.press('Space')
        await expect.poll(async () => (await divider(header)).painted).toBe(false)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
        await capture.report({ closed, entries, open: { first, last, panel }, collapsedAgain: await divider(header) })
    })
}

test('R5-02 a Disclosure keeps the divider between actual siblings and removes the last edge', async ({ page }, info) => {
    const capture = await evidence(info, 'round-5', 'disclosure')
    await page.evaluate(async () => {
        const path = '/src/cdp/__tests__/round-5-review-fixture.ts'
        Reflect.set(window, 'round5', (await import(path)).mountDividerMatrix())
    })
    const row = (id: string) => page.getByTestId(id)
    const middle = row('middle-collapse')
    const midHeader = middle.getByRole('button', { name: /Detail to expand/ })
    const first = await divider(row('start').locator('.t-cell'))
    const closedMiddle = await divider(midHeader)
    const tail = await divider(row('tail').locator('.t-cell'))
    expect([first.painted, closedMiddle.painted, tail.painted]).toEqual([true, true, false])
    await midHeader.press('Enter')
    await expect(middle.getByText('Detail body')).toBeVisible()
    const openMiddle = await divider(middle.locator('.t-collapse-panel'))
    expect(openMiddle.painted).toBe(true)
    expect((await divider(midHeader)).painted).toBe(true)
    await capture.image(page, 'expanded-with-next-row')
    await page.evaluate(() => Reflect.get(window, 'round5').showTail(false))
    await expect(row('tail')).toHaveCount(0)
    expect((await divider(middle.locator('.t-collapse-panel'))).painted).toBe(false)
    await midHeader.press('Space')
    expect((await divider(midHeader)).painted).toBe(false)
    await capture.image(page, 'last-visible-collapse')
    await page.evaluate(() => Reflect.get(window, 'round5').showTail(true))
    await expect(row('tail')).toBeVisible()
    expect((await divider(midHeader)).painted).toBe(true)
    const only = row('standalone').getByRole('button', { name: /Single record/ })
    expect((await divider(only)).painted).toBe(false)
    await only.click()
    expect((await divider(row('standalone').locator('.t-collapse-panel'))).painted).toBe(false)
    await expect(row('disabled').locator('.t-collapse-panel__header')).toHaveAttribute('aria-disabled', 'true')
    await capture.report({ first, closedMiddle, tail, openMiddle, standalone: await divider(only) })

    await page.goto(target('control-form') + '&control=form-page')
    const formItems = active(page).locator('.t-form .t-cell-group--card').nth(1).locator('.t-form__item')
    expect((await divider(formItems.first())).painted).toBe(true)
    expect((await divider(formItems.last())).painted).toBe(false)
})

test('R5-01 and R5-04 former addresses replace into their canonical destination once', async ({ page }, info) => {
    test.setTimeout(60000)
    const capture = await evidence(info, 'round-5', 'routes')
    await page.addInitScript(() => {
        const log: string[] = []
        const replace = history.replaceState.bind(history)
        history.replaceState = (state, title, url) => {
            if (url !== undefined && url !== null && new URL(url, location.href).href !== location.href) log.push(new URL(url, location.href).search)
            replace(state, title, url)
        }
        Reflect.set(window, 'r5Replacements', log)
    })
    const aliases = [
        ['shared', 'operation-feedback', '?section=control&control=navigation'],
        ['runtime', 'error', '?section=control&control=navigation'],
        ['shared', 'editing-binding', '?section=control&control=text'],
        ...['binding', 'commit', 'cancel', 'disabled', 'readonly'].map((id) => ['runtime', id, '?section=control&control=text']),
        ['shared', 'theme-locale', ''], ['runtime', 'locale', ''],
        ['shared', 'accessibility', '?section=control&control=swipe-navigation'],
        ['runtime', 'keyboard', '?section=control&control=swipe-navigation'],
        ['runtime', 'swipe-gesture', '?section=control&control=swipe-navigation'],
        ['shared', 'cell-layout', '?section=control&control=readonly'],
        ['runtime', 'long-text', '?section=control&control=readonly'],
        ['shared', 'skeleton-layout', '?section=list&scenario=remote'],
        ['runtime', 'skeleton-layout', '?section=list&scenario=remote'],
        ['list', 'skeleton', '?section=list&scenario=remote'], ['list', 'loading', '?section=list&scenario=remote'],
        ['shared', '', ''],
        ...['default', 'text-action', 'icon-action', 'disabled', 'pending', 'pending-failure', 'overflow-title', 'invalid'].map((id) => ['navbar', id, '?section=navbar']),
    ]
    const observations = []
    for (const [section, id, canonical] of aliases) {
        await page.goto(target(section!, id))
        await expect.poll(() => new URL(page.url()).search).toBe(canonical)
        const replacements = await page.evaluate(() => Reflect.get(window, 'r5Replacements')) as string[]
        expect(replacements).toEqual([canonical])
        await expect(page.locator('[class*="page-forward-enter-active"], [class*="page-backward-enter-active"]')).toHaveCount(0)
        if (section === 'navbar') {
            const action = active(page).locator('.t-navbar__right button')
            if (id === 'default' || id === 'invalid') await expect(action).toHaveCount(0)
            else await expect(action).toHaveCount(1)
            if (id === 'disabled') await expect(action).toBeDisabled()
            if (id === 'icon-action') await expect(action).toHaveAccessibleName('Example icon action')
            if (id === 'overflow-title') await expect(active(page).getByRole('heading', { level: 1 })).toContainText('Configuration-driven')
        }
        observations.push({ section, id, canonical, replacements })
    }
    await appBack(page).click()
    await expect(page).toHaveURL(new RegExp(playground + '$'))
    await expect(block(page, 'shared').getByTestId('navbar')).toBeVisible()
    await capture.report({ observations })
})

test('R5-04 configures and runs the one live Navbar without changing its navigation entry', async ({ page }, info) => {
    test.setTimeout(60000)
    const capture = await evidence(info, 'round-5', 'navbar')
    const directory = active(page).locator('main')
    await block(page, 'shared').getByRole('button', { name: 'Shared Foundations' }).click()
    const entry = block(page, 'shared').getByTestId('navbar')
    await entry.scrollIntoViewIfNeeded()
    await directory.evaluate((node) => {
        node.addEventListener('click', () => Reflect.set(window, 'r5DirectoryOffset', node.scrollTop), { capture: true, once: true })
    })
    const initialLength = await page.evaluate(() => history.length)
    await entry.getByRole('button').click()
    await expect(page).toHaveURL(target('navbar'))
    const rootOffset = await page.evaluate(() => Reflect.get(window, 'r5DirectoryOffset'))
    await expect(page.locator('[class*="page-forward-leave-active"]')).toHaveCount(0)
    const navbar = active(page).locator('.t-navbar')
    await expect(navbar).toHaveCount(1)
    const right = navbar.locator('.t-navbar__right button')
    const main = active(page).locator('main')
    const navigator = () => page.evaluate(() => ({
        url: location.href, length: history.length, entry: history.state.wematrixEntry, position: history.state.position,
        scroll: document.querySelector('.cdp-page:not([inert] *) main')?.scrollTop,
        page: document.querySelector('.cdp-page:not([inert] *)')?.getAttribute('data-cdp-page'),
    }))
    const current = await navigator()
    expect(current.length).toBe(initialLength + 1)
    const node = await navbar.elementHandle()
    const content = await main.elementHandle()
    const transitions = await page.evaluateHandle(() => {
        const values: string[] = []
        const observer = new MutationObserver((records) => {
            for (const { target } of records) {
                if (target instanceof Element && /page-(forward|back)-(enter|leave)/.test(target.className)) values.push(String(target.className))
            }
        })
        observer.observe(document.querySelector('.app-window')!, { subtree: true, attributes: true, attributeFilter: ['class'] })
        return values
    })
    const observations = []
    const stable = async (step: string) => {
        expect(await navigator(), step).toEqual(current)
        expect(await node?.evaluate((element) => element.isConnected)).toBe(true)
        expect(await content?.evaluate((element) => element.isConnected)).toBe(true)
        await expect(navbar).toHaveCount(1)
        expect(await transitions.jsonValue()).toEqual([])
        observations.push({ step, state: await navigator(), actionCount: (await writes(page, 'navbar.run')).length })
    }
    const selectMode = async (label: string) => {
        await active(page).getByTestId('navbar-mode').getByRole('button').click()
        await page.locator('.t-action-sheet:visible').getByRole('button', { name: label, exact: true }).click()
        await expect(page.locator('.t-action-sheet:visible')).toHaveCount(0)
        await stable(label)
    }
    const complete = async (outcome: 'ok' | 'network') => {
        const count = (await writes(page, 'navbar.run')).length
        await right.click()
        await expect(right).toBeDisabled()
        await expect(right.locator('.t-loading')).toBeVisible()
        await right.dispatchEvent('click')
        expect(await writes(page, 'navbar.run')).toHaveLength(count + 1)
        if (outcome === 'network') await capture.image(page, 'pending')
        await reply(page, 'navbar.run', outcome)
        await expect(page.locator('.t-toast:visible').getByText(outcome === 'ok' ? 'Done' : 'Example action failed', { exact: true })).toBeVisible()
        await expect(right).toBeEnabled()
        await stable(outcome)
    }
    await expect(right).toHaveCount(0)
    await capture.image(page, 'default')
    await selectMode('Text action')
    await expect(right).toHaveAccessibleName('Run')
    await capture.image(page, 'text')
    await complete('ok')
    await selectMode('Icon action')
    await expect(right).toHaveAccessibleName('Example icon action')
    await expect(right).toHaveClass(/t-button--default/)
    await capture.image(page, 'icon')
    await complete('ok')
    await selectMode('Disabled')
    await expect(right).toBeDisabled()
    const beforeDisabled = await writes(page, 'navbar.run')
    await right.dispatchEvent('click')
    await appBack(page).focus()
    await page.keyboard.press('Tab')
    await expect(right).not.toBeFocused()
    await right.dispatchEvent('keydown', { key: 'Enter' })
    expect(await writes(page, 'navbar.run')).toEqual(beforeDisabled)
    await capture.image(page, 'disabled')
    await selectMode('Pending')
    await complete('ok')
    await selectMode('Pending failure')
    await complete('network')
    await capture.image(page, 'failed')
    await complete('ok')

    await right.click()
    await expect(right).toBeDisabled()
    await active(page).getByTestId('navbar-reset').getByRole('button').click()
    await expect(right).toHaveCount(0)
    const records = await page.evaluate(() => window.cdpReferenceDriver!.log)
    expect(records.some((event) => event.event === 'aborted')).toBe(true)
    await stable('reset during pending')
    await capture.image(page, 'reset')

    await selectMode('Overflow title')
    await expect(page.locator('.t-toast:visible')).toHaveCount(0)
    await expect(navbar.getByRole('heading', { name: /Configuration-driven.*长标题示例/ })).toBeVisible()
    const sizing = []
    for (const width of [320, 390, 430]) {
        await page.setViewportSize({ width, height: 844 })
        if (width === 320) {
            await page.emulateMedia({ colorScheme: 'dark' })
            await page.evaluate(() => {
                const html = document.documentElement
                const css = getComputedStyle(html)
                for (const name of Array.from(css).filter((name) => /^--td-(font-size|line-height)-/.test(name))) {
                    const value = css.getPropertyValue(name).trim()
                    if (/^[\d.]+px$/.test(value)) html.style.setProperty(name, parseFloat(value) * 2 + 'px')
                }
            })
        }
        await expect.poll(async () => {
            const title = await box(navbar.getByRole('heading'))
            const action = await box(right)
            return title.x + title.width - action.x
        }).toBeLessThanOrEqual(1)
        const title = await box(navbar.getByRole('heading'))
        const back = await box(appBack(page))
        const action = await box(right)
        expect(title.x).toBeGreaterThanOrEqual(back.x + back.width - 1)
        expect(title.x + title.width).toBeLessThanOrEqual(action.x + 1)
        expect(Math.abs(back.y + back.height / 2 - action.y - action.height / 2)).toBeLessThanOrEqual(1)
        sizing.push({ width, title, back, action })
        await capture.image(page, 'overflow-' + width)
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate(() => {
        const html = document.documentElement
        for (const name of Array.from(html.style).filter((name) => /^--td-(font-size|line-height)-/.test(name))) html.style.removeProperty(name)
    })
    const titleEntry = active(page).getByTestId('navbar-title').getByRole('button')
    await titleEntry.click()
    const editor = page.getByRole('dialog')
    await editor.locator('input').fill('草稿不会写入')
    await editor.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(navbar.getByRole('heading', { name: /Configuration-driven/ })).toBeVisible()
    await titleEntry.click()
    const title = '当前页面的示例导航标题 · One live Navbar'
    await editor.locator('input').fill(title)
    await editor.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(navbar.getByRole('heading', { name: title })).toBeVisible()
    await stable('title edited')

    await right.click()
    await expect(right).toBeDisabled()
    await appBack(page).click()
    await expect(page).toHaveURL(new RegExp(playground + '$'))
    await expect(block(page, 'shared').getByTestId('navbar')).toBeVisible()
    await expect(active(page)).toHaveCount(1)
    const restored = await active(page).locator('main').evaluate((main) => main.scrollTop)
    expect(restored).toBeCloseTo(rootOffset, 0)
    const eventsAfterExit = () => page.evaluate(() => window.cdpReferenceDriver!.log)
    await expect.poll(async () => (await eventsAfterExit()).filter(({ event }) => event === 'aborted').length).toBe(2)
    const events = await eventsAfterExit()
    await block(page, 'shared').getByTestId('navbar').getByRole('button').click()
    await expect(page).toHaveURL(target('navbar'))
    await expect(right).toHaveCount(0)
    await page.goBack()
    await expect(page).toHaveURL(new RegExp(playground + '$'))
    await expect(block(page, 'shared').getByTestId('navbar')).toBeVisible()
    await capture.report({ rootOffset, restored, current, observations, sizing, events, browserBack: page.url() })
})

const readCases = [
    ['readonly', ['readonly']],
    ['readonly-multiline', ['readonly-multiline']],
    ['readonly-collapse', ['readonly-collapse']],
    ['copy-text', ['copy-text']],
    ['secret', ['secret']],
    ['status', ['status']],
    ['tag', ['tag']],
    ['avatar', ['avatar']],
    ['text', ['text']],
    ['textarea', ['textarea']],
    ['password', ['password']],
    ['number', ['number']],
    ['stepper', ['stepper']],
    ['switch', ['switch']],
    ['checkbox', ['checkbox']],
    ['slider', ['slider']],
    ['range-slider', ['range-slider']],
    ['rate', ['rate']],
    ['radio-group', ['radio-group']],
    ['checkbox-group', ['checkbox-group']],
    ['picker', ['picker']],
    ['color-picker', ['color-picker']],
    ['navigation', ['navigation', 'action']],
    ['image-upload', ['image-upload', 'file-upload', 'avatar-upload']],
    ['swipe-navigation', ['swipe-navigation']],
    ['swipe-avatar', ['swipe-avatar']],
    ['swipe-status', ['swipe-status']],
    ['swipe-action', ['swipe-action']],
] as const
const samples = new Set(['readonly', 'avatar', 'slider', 'swipe-navigation', 'readonly-collapse', 'image-upload', 'textarea', 'switch', 'navigation', 'readonly-multiline'])
for (let index = 0; index < readCases.length; index += 7) {
    const group = index / 7 + 1
    test(`R5-03 real Skeleton to loaded row geometry in control group ${group}`, async ({ page }, info) => {
        test.setTimeout(65000)
        const capture = await evidence(info, 'round-5', 'loading-' + group)
        const width = [390, 320, 430, 390][group - 1]!
        await page.setViewportSize({ width, height: 844 })
        if (group === 2) await page.emulateMedia({ colorScheme: 'dark' })
        const measurements = []
        for (const [control, kinds] of readCases.slice(index, index + 7)) {
            await page.goto(target('control', control))
            const navbar = await active(page).locator('.t-navbar').elementHandle()
            const captures = await Promise.all(kinds.map(async (kind) => {
                const area = block(page, 'loading-' + kind)
                const card = area.locator('.t-cell-group--card')
                const skeleton = card.locator('.cdp-skeleton')
                await expect(skeleton).toHaveCount(1)
                await expect(area).toHaveAttribute('aria-busy', 'true')
                await expect(skeleton.locator('button, [tabindex], input')).toHaveCount(0)
                const shell = await card.elementHandle()
                const before = await Promise.all((await skeleton.locator('.t-cell').all()).map(divider))
                expect(before.map(({ painted }) => painted)).toEqual([true, false])
                const track = kind.endsWith('slider') ? await box(skeleton.locator('.cdp-skeleton__track .t-skeleton__row:last-child .t-skeleton--type-rect').first()) : undefined
                return { kind, area, card, skeleton, shell, before, track }
            }))
            if (samples.has(control)) {
                await captures[0]!.card.scrollIntoViewIfNeeded()
                await capture.image(page, control + '-waiting')
            }
            for (const { kind, card, skeleton, shell, before, track } of captures) {
                await expect(skeleton).toHaveCount(0)
                const cells = card.locator('.cdp-widget .t-cell')
                await expect(cells).toHaveCount(2)
                expect(await shell?.evaluate((node) => node.isConnected)).toBe(true)
                const after = await Promise.all((await cells.all()).map(divider))
                expect(after.map(({ painted }) => painted), kind).toEqual([true, false])
                for (const [position, row] of after.entries()) {
                    expect(Math.abs(row.height - before[position]!.height), kind).toBeLessThanOrEqual(2)
                }
                const loadedTrack = track ? await box(cells.first().locator('.t-slider__bar')) : undefined
                if (track && loadedTrack) {
                    expect(loadedTrack.x, kind).toBeCloseTo(track.x, 0)
                    expect(loadedTrack.width, kind).toBeCloseTo(track.width, 0)
                    expect(loadedTrack.height, kind).toBeCloseTo(track.height, 0)
                    const summariesFit = await active(page).locator('.cdp-cell--slider .t-cell__note').evaluateAll((notes) =>
                        notes.every((note) => note.scrollWidth <= note.clientWidth + 1),
                    )
                    expect(summariesFit, kind).toBe(true)
                }
                measurements.push({ control, kind, width, before, after, track, loadedTrack })
            }
            if (samples.has(control)) await capture.image(page, control + '-loaded')
            const url = page.url()
            await active(page).getByTestId('reload-sample-data').getByRole('button').click()
            await expect(captures[0]!.area.locator('.cdp-skeleton')).toHaveCount(1)
            await expect(page).toHaveURL(url)
            expect(await navbar?.evaluate((node) => node.isConnected)).toBe(true)
        }
        await capture.report({ measurements })
    })
}

test('R5-03 mixed List loads one source while its siblings remain usable and failure retries in place', async ({ page }, info) => {
    const capture = await evidence(info, 'round-5', 'mixed-list')
    await page.goto(target('list', 'mixed'))
    const a = block(page, 'Remote A')
    const b = block(page, 'Remote B')
    await expect(b.locator('.cdp-widget').first()).toBeVisible()
    await expect(a.locator('.cdp-skeleton')).toBeVisible()
    await expect(block(page, 'static').getByText('Static row 1', { exact: true })).toBeVisible()
    const card = await a.locator('.t-cell-group--card').elementHandle()
    const navbar = await active(page).locator('.t-navbar').elementHandle()
    await a.locator('.t-cell-group--card .t-cell').first().scrollIntoViewIfNeeded()
    await capture.image(page, 'one-source-waiting')
    await expect(a.locator('.cdp-widget').first()).toBeVisible()
    expect(await card?.evaluate((node) => node.isConnected)).toBe(true)
    expect(await navbar?.evaluate((node) => node.isConnected)).toBe(true)
    await capture.image(page, 'one-source-loaded')
    await page.goto(target('list', 'initial-error'))
    await expect(a.locator('.cdp-skeleton')).toBeVisible()
    await expect(a.getByText('Could not load content')).toBeVisible()
    await a.getByRole('button', { name: 'Try again' }).click()
    await expect(a.locator('.cdp-widget').first()).toBeVisible()
    await expect(a.locator('.cdp-skeleton')).toHaveCount(0)
    await capture.report({ cardReused: true, navbarReused: true, retry: 'initial-error → retry → loaded' })
})

test('R5-02 selection Card keeps its divider only before a visible sibling after filtering', async ({ page }, info) => {
    const capture = await evidence(info, 'round-5', 'selection')
    await page.goto(playground + '?section=workflow&scenario=multiple-selection')
    const list = active(page).locator('.cdp-selection-content')
    const rows = list.getByRole('checkbox')
    await expect.poll(() => rows.count()).toBeGreaterThan(1)
    const measure = async () => Promise.all((await rows.all()).map(divider))
    const multiple = await measure()
    expect(multiple.map(({ painted }) => painted)).toEqual(multiple.map((_, index) => index < multiple.length - 1))
    const search = active(page).getByRole('searchbox', { name: 'Find people' })
    await search.fill('Alice')
    await expect(rows).toHaveCount(1)
    const filtered = await measure()
    expect(filtered[0]?.painted).toBe(false)
    await capture.image(page, 'filtered-last-row')
    await search.clear()
    await expect.poll(() => rows.count()).toBeGreaterThan(1)
    const restored = await measure()
    expect(restored.map(({ painted }) => painted)).toEqual(restored.map((_, index) => index < restored.length - 1))
    await capture.report({ multiple, filtered, restored })
})
