import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const html = `<!doctype html><html lang="en"><title>TDesign 1.17.2 native API probe</title>
<div id="app"></div><script type="module">
import { createApp, h, ref } from 'vue'
import * as td from 'tdesign-mobile-vue'
import 'tdesign-mobile-vue/es/style/index.css'

const events = window.probe = { load: [0, 0], scroll: [0, 0], swipe: [], actions: 0, right: 0, submit: 0 }
const required = ['Navbar', 'List', 'Cell', 'CellGroup', 'Skeleton', 'Empty', 'Loading',
  'Button', 'SwipeCell', 'Collapse', 'CollapsePanel', 'Badge', 'Tag', 'Avatar', 'Dialog',
  'Input', 'Textarea', 'Stepper', 'Switch', 'Checkbox', 'Radio', 'CheckboxGroup', 'RadioGroup',
  'Popup', 'ActionSheet', 'Picker', 'Cascader', 'TreeSelect', 'Segmented', 'Slider', 'Rate',
  'ColorPicker', 'Calendar', 'DateTimePicker', 'Upload', 'ImageViewer', 'Form', 'FormItem',
  'Icon', 'Result', 'Toast', 'Message', 'CheckTag']
events.missing = required.filter((name) => !td[name])
events.exportCount = required.length

createApp({
  setup() {
    const form = ref()
    window.formProbe = {
      methods: () => ['submit', 'validate', 'setValidateMessage', 'reset'].filter((key) => typeof form.value[key] === 'function'),
      submit: () => form.value.submit(),
      serverError: () => form.value.setValidateMessage({ nickname: [{ type: 'error', message: 'Server rejected nickname' }] }),
    }
    const row = (index) => h(td.List, {
      id: 'list-' + index,
      asyncLoading: 'load-more',
      onLoadMore: () => events.load[index]++,
      onScroll: () => events.scroll[index]++,
    }, { default: () => h(td.Cell, { title: 'Remote row ' + index }) })
    const picker = (mode, format, value) => h(td.DateTimePicker, { mode, format, value, onConfirm: (value) => events.date = value })
    return () => h('main', [
      h(td.Navbar, { leftArrow: true, title: 'Native title', right: () => h('button', 'Save'), onRightClick: () => events.right++ }),
      h(td.List, { id: 'outer', style: { maxHeight: '100px', overflowY: 'auto' } }, { default: () => [row(0), row(1)] }),
      h(td.Collapse, null, { default: () => h(td.CollapsePanel, {
        value: 1, header: () => h(td.Cell, { id: 'supplied-header', title: 'Single header requested' }),
      }, { default: () => 'Panel body' }) }),
      h(td.Collapse, { id: 'approved-collapse' }, { default: () => h(td.CollapsePanel, {
        value: 1,
        header: () => h('span', { id: 'approved-header' }, 'Approved single header'),
        headerRightContent: () => h('span', 'Value'),
      }, { default: () => 'Approved panel body' }) }),
      h(td.SwipeCell, {
        id: 'swipe', onChange: (value) => events.swipe.push(value ?? 'closed'),
        right: () => h(td.Button, { style: { width: '80px' }, onClick: () => events.actions++ }, { default: () => 'Delete' }),
      }, { default: () => h(td.Cell, { title: 'Swipe me' }) }),
      h('div', { id: 'date' }, [picker(['date'], 'YYYY-MM-DD', '2026-12-11')]),
      h('div', { id: 'time' }, [picker([null, 'minute'], 'HH:mm', '10:30')]),
      h('div', { id: 'datetime' }, [picker('minute', 'YYYY-MM-DD HH:mm', '2026-12-11 10:30')]),
      h(td.CheckTag, { id: 'check-tag', content: 'Selectable tag', onChange: (checked) => events.checked = checked }),
      h(td.Form, { ref: form, data: { nickname: 'Demo' }, onSubmit: () => events.submit++ }, {
        default: () => h(td.FormItem, { name: 'nickname', label: 'Nickname', rules: [{ required: true }] }, { default: () => h(td.Input, { value: 'Demo' }) }),
      }),
    ])
  },
}).mount('#app')
</script>`

const server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: ['vue', 'tdesign-mobile-vue'] },
    define: { __VUE_OPTIONS_API__: true, __VUE_PROD_DEVTOOLS__: false, __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false },
    server: { host: '127.0.0.1', port: 0, open: false, watch: null },
    plugins: [{
        name: 'native-api-probe',
        configureServer(server) {
            server.middlewares.use(async (req, res, next) => {
                if (req.url !== '/native-probe.html') return next()
                res.setHeader('Content-Type', 'text/html')
                res.end(await server.transformIndexHtml(req.url, html))
            })
        },
    }],
})

try {
    await server.listen()
    const browser = await chromium.launch({ headless: true })
    try {
        const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
        page.on('pageerror', (error) => console.error(error))
        await page.goto(new URL('/native-probe.html', server.resolvedUrls.local[0]).href)
        await page.locator('#datetime .t-picker').waitFor()
        assert.deepEqual(await page.evaluate(() => probe.missing), [])
        console.log('Found all %d audited TDesign exports', await page.evaluate(() => probe.exportCount))

        const save = page.getByRole('button', { name: 'Save' })
        await save.focus()
        await save.press('Enter')
        await save.press('Space')
        assert.equal(await page.evaluate(() => probe.right), 2)
        const backTag = await page.locator('.t-navbar__left').evaluate((el) => [el.tagName, el.tabIndex, el.getAttribute('role')])
        assert.deepEqual(backTag, ['DIV', -1, null])
        console.log('Navbar right TNode activates once per key; native back region is an unfocusable div')

        await page.locator('#outer').evaluate((el) => { el.scrollTop = 1 })
        await page.waitForFunction(() => probe.scroll.every((count) => count > 0))
        assert.deepEqual(await page.evaluate(() => probe.load), [0, 0])
        for (const index of [0, 1, 1]) {
            await page.locator('#list-' + index + ' .t-list__loading--wrapper').click()
        }
        assert.deepEqual(await page.evaluate(() => probe.load), [1, 2])
        console.log('Nested Lists share outer scroll and route load-more clicks independently')

        const supplied = page.locator('#supplied-header')
        assert.equal(await supplied.locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " t-cell ")]').count(), 1)
        await supplied.click()
        assert.equal(await page.locator('.t-collapse-panel__header--expanded').count(), 1)
        console.log('Original composition nests two Cells in the CollapsePanel header')
        const approvedHeader = page.locator('#approved-header')
        assert.equal(await page.locator('#approved-collapse .t-cell').count(), 1)
        await approvedHeader.click()
        assert.equal(await page.locator('#approved-collapse .t-collapse-panel__header--expanded').count(), 1)
        console.log('Approved CollapsePanel header uses one native Cell and toggles expansion')

        await page.locator('#swipe .t-cell').evaluate((target) => {
            for (const [type, x] of [['touchstart', 200], ['touchmove', 45], ['touchcancel', 45]]) {
                const touch = new Touch({ identifier: 1, target, clientX: x, clientY: 50 })
                target.dispatchEvent(new TouchEvent(type, {
                    bubbles: true, cancelable: true, touches: type === 'touchcancel' ? [] : [touch], changedTouches: [touch],
                }))
            }
        })
        assert.deepEqual(await page.evaluate(() => ({ swipe: probe.swipe, actions: probe.actions })), { swipe: ['right'], actions: 0 })
        console.log('SwipeCell native touchcancel after crossing the threshold opens the right panel; executes zero actions')

        for (const [id, count] of [['date', 3], ['time', 2], ['datetime', 5]]) {
            assert.equal(await page.locator('#' + id + ' .t-picker-item__group').count(), count)
        }
        await page.locator('#time .t-picker__confirm').click()
        assert.equal(await page.evaluate(() => probe.date), '10:30')
        console.log('DateTimePicker runtime column counts are 3/2/5 and time-only confirms 10:30')

        await page.locator('#check-tag').click()
        assert.equal(await page.evaluate(() => probe.checked), true)
        console.log('CheckTag is a selectable component and emits a boolean change')

        assert.deepEqual(await page.evaluate(() => formProbe.methods()), ['submit', 'validate', 'setValidateMessage', 'reset'])
        await page.evaluate(() => formProbe.submit())
        await page.waitForFunction(() => probe.submit === 1)
        await page.evaluate(() => formProbe.serverError())
        await page.getByText('Server rejected nickname').waitFor()
        console.log('Form instance submits once and renders native field-level server validation')
    } finally {
        await browser.close()
    }
} finally {
    await server.close()
}
