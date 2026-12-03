import { readFileSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { parse } from '@vue/compiler-sfc'

const read = (file) => readFileSync(file, 'utf8')
const json = (file) => JSON.parse(read(file))
const baseline = json('scripts/widgets/baseline/requirements.json')
const review = json('scripts/widgets/native-mapping.json')
const exceptions = json('scripts/widgets/native-exceptions.json')
const inventory = json('scripts/widgets/baseline/tdesign-reviewed.json')
const installed = json('node_modules/tdesign-mobile-vue/package.json').version
const out = process.env.WIDGET_EVIDENCE_DIR
const errors = []

function template(file) {
    return parse(read(file), { filename: file }).descriptor.template?.content ?? ''
}

function compliantComponent(name, body) {
    const tag = 't-' + name.replace(/[A-Z]/g, (match, index) => (index ? '-' : '') + match.toLowerCase())
    return new RegExp('<(?:' + name + '|' + tag + ')(?:\\b|>)').test(body)
}
function verifyWidget(id, mapping) {
    if (!Object.hasOwn(baseline.widgets, id) || !['native', 'composition', 'browser'].includes(mapping.mode)) return false
    if (mapping.mode !== 'native' && !mapping.reason) return false
    const components = Object.entries(mapping.components)
    return components.length > 0 && components.every(([name, file]) => Object.hasOwn(inventory.exports, name) && compliantComponent(name, template(file)))
}

for (const id of Object.keys(baseline.widgets)) {
    if (!review.widgets[id] || !verifyWidget(id, review.widgets[id])) errors.push('Unverified Widget mapping: ' + id)
}
if (Object.keys(review.widgets).length !== Object.keys(baseline.widgets).length || review.version !== installed || review.version !== inventory.version) errors.push('Review inventory differs from installed package or the baseline.')
if (!compliantComponent('Dialog', template('src/widgets/components/EditorHost.vue'))) errors.push('Dialog must use TDesign Dialog.')
const gallery = template('src/pages/WidgetGalleryPage.vue')
const galleryRoutes = read('src/router/index.ts')
if ((galleryRoutes.match(/path: '\/setting\/debug\/widgets[^']*'/g) ?? []).length !== 1 || /WidgetPlayground|SchemaInspector|data-widget-events|data-widget-inspector|<Search/.test(gallery)) errors.push('Gallery must use one single-level route without Playground surfaces.')
if (!/SettingsGroup/.test(gallery) || !/AppCell/.test(template('src/widgets/components/WidgetCell.vue')) || !/AppIcon/.test(template('src/widgets/components/WidgetCell.vue'))) errors.push('Gallery or Renderer no longer uses the shared Cell foundation.')
if (/type="range"/.test(template('src/widgets/implementations/InputWidget.vue')) || /<Input[\s>]/.test(template('src/widgets/implementations/TemporalWidget.vue')) || /<NativeFiles[\s>]/.test(template('src/widgets/implementations/MediaWidget.vue'))) errors.push('A duplicate replacement input has returned.')

const replacementsRejected = !compliantComponent('Slider', '<input type="range">') && !compliantComponent('Dialog', '<Popup />')
if (!replacementsRejected) errors.push('Native replacement mutation was not rejected.')
if (out) {
    writeFileSync(resolve(out, 'native-mapping.json'), JSON.stringify(review, null, 4) + '\n')
    writeFileSync(resolve(out, 'native-exceptions.json'), JSON.stringify(exceptions, null, 4) + '\n')
    writeFileSync(resolve(out, 'native-compliance.json'), JSON.stringify({ installed, assessed: Object.keys(review.widgets).length, errors, replacementsRejected }, null, 4) + '\n')
    const revision = baseline.gallery.refactorBase
    const changes = spawnSync('git', ['diff', revision, '--', '.', ':(exclude)docs/widget-system/acceptance.md', ':(exclude)*.png'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
    if (changes.status !== 0) errors.push(changes.stderr || 'Unable to export the source patch.')
    else writeFileSync(resolve(out, 'widget-system-refactor.patch'), changes.stdout)
}
console.log(JSON.stringify({ installed, assessed: Object.keys(review.widgets).length, errors }, null, 4))
process.exitCode = errors.length ? 1 : 0
