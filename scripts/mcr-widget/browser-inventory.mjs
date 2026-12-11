import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
try {
    console.log(JSON.stringify({ chromium: { version: browser.version(), executable: chromium.executablePath() } }))
} finally {
    await browser.close()
}
