import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'

const firefoxData = await mkdtemp(join(tmpdir(), 'wematrix-browser-inventory-'))
try {
    const versions = {}
    for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
        const env = name === 'firefox' && process.platform === 'darwin' ? { ...process.env, CFFIXED_USER_HOME: firefoxData } : undefined
        const browser = await engine.launch({ headless: true, env })
        try {
            versions[name] = { version: browser.version(), executable: engine.executablePath() }
        } finally {
            await browser.close()
        }
    }
    console.log(JSON.stringify(versions))
} finally {
    // The bundled Firefox may protect subdirectories on current macOS.
    await rm(firefoxData, { recursive: true, force: true }).catch(() => {})
}
