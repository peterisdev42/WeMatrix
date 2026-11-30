import { afterEach, beforeEach, vi } from 'vitest'

let consoleCalls = 0

beforeEach(() => {
    consoleCalls = 0
    for (const method of ['log', 'info', 'debug', 'error', 'warn'] as const) {
        vi.spyOn(console, method).mockImplementation(() => {
            consoleCalls++
        })
    }
})

afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    if (consoleCalls !== 0) throw new Error('A Recovery operation wrote to the console')
})
