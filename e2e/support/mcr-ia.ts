import { expect, type Page } from '@playwright/test'
import oracle from '../../scripts/mcr-ia/oracle.json' with { type: 'json' }

const surfaceIds = ['room.create', 'room.detail', 'space.create', 'space.detail']
export const currentPage = (page: Page) => page.locator('main').locator('[data-mcr-page]:visible:not([inert] *)')
export const back = (page: Page) =>
    page
        .getByRole('banner')
        .getByRole('button', { name: /^(返回|Back)$/ })
        .click()

export async function expectSection(page: Page, id: string) {
    await expect(page.locator(`[data-mcr-page="${id}"]:visible:not([inert] *)`)).toBeVisible()
    await expect(currentPage(page)).toHaveCount(1)
    await expect(currentPage(page)).toHaveAttribute('data-mcr-page', id)
}

export async function openSection(page: Page, id: string) {
    const surface = await currentPage(page).getAttribute('data-mcr-surface')
    const section = await currentPage(page).getAttribute('data-mcr-page')
    if (section === id) return
    if (section !== 'root') {
        await back(page)
        await expectSection(page, 'root')
    }
    if (id !== 'root') {
        await page.locator(`[data-mcr-menu="${id}"]:visible`).locator('.t-cell').click()
        await expectSection(page, id)
        await expect(currentPage(page)).toHaveAttribute('data-mcr-surface', surface!)
    }
}

export async function openCapability(page: Page, capability: string) {
    const surface = await currentPage(page).getAttribute('data-mcr-surface')
    const owner = oracle.owners[capability as keyof typeof oracle.owners]?.[surfaceIds.indexOf(surface ?? '')]
    if (!owner) throw new Error(`No canonical owner for ${surface}/${capability}`)
    await openSection(page, owner.split('/')[0]!)
}
