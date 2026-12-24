<script setup lang="ts">
import { computed, h, ref } from 'vue'
import { Loading, type ActionSheetItem, type ActionSheetTriggerSource } from 'tdesign-mobile-vue'
import { CheckIcon } from 'tdesign-icons-vue-next'
import { CdpNavbarView } from '@/cdp'
import IntervalPicker from './IntervalPicker.vue'
import { activate, useLayer, useWorkflowBack } from './navigation'
import { feedback, fixture, record, useRequest } from './adapter'
import { intervals as createIntervals, labels, levels as createLevels, sampleTitles as createSampleTitles, t } from './text'

const sampleTitles = createSampleTitles()
const levels = createLevels()
const intervals = createIntervals()

const level = ref('all')
const interval = ref('m15')
const options = ref([...intervals])
const levelRequest = useRequest()
const intervalRequest = useRequest()
const { layer, open, close } = useLayer(() => layer.value === 'interval' && intervalRequest.pending.value)
const currentMark = () => h(CheckIcon, { role: 'img', 'aria-label': t('当前选项', 'Current choice') })
const levelItems = computed(() => levels.map((item) => ({ ...item, suffixIcon: item.value === level.value ? currentMark : undefined })))
const levelLoading = () => h(Loading, { size: '24px', 'aria-hidden': 'true' })
fixture<typeof intervals>('interval-options', (next) => (options.value = next))

function focusAction() {
    document.querySelector<HTMLElement>('.t-action-sheet .t-action-sheet__list-item:has([role="img"])')?.focus({ preventScroll: true })
}
function actionClosed(context: ActionSheetTriggerSource | { trigger: string }) {
    // 1.17.2 reports an object and emits close after selected.
    if ((typeof context === 'string' ? context : context.trigger) === 'overlay') close()
}
async function choose(item: (ActionSheetItem & { value?: string }) | string) {
    if (typeof item === 'string' || !item.value || item.disabled || levelRequest.pending.value) return
    const next = item.value
    record('level.selected', next)
    close()
    if (level.value === next) return
    const previous = level.value
    level.value = next
    const result = await levelRequest.send('level', next)
    if (result !== 'ok') {
        level.value = previous
        if (result !== 'aborted') feedback(t('通知级别更新失败，请重试', 'Could not update notification level. Try again.'), 'top')
    }
}
async function confirm(next: string) {
    if (intervalRequest.pending.value) return
    if (interval.value === next) return close()
    const result = await intervalRequest.send('interval', [next])
    if (result === 'ok') {
        interval.value = next
        close()
    } else if (result !== 'aborted') feedback(labels.failure, 'top')
}
const backToDirectory = useWorkflowBack()
</script>

<template>
    <main class="reference-page">
        <CdpNavbarView :back="backToDirectory" :inert="Boolean(layer)" :title="sampleTitles[7]!" :short-title="t('提醒偏好', 'Reminders')" />
        <t-list class="reference-list" :inert="Boolean(layer)">
            <t-cell-group theme="card" class="preference-summary">
                <t-cell class="reference-value" :title="t('通知级别', 'Alert level')" :note="levels.find((item) => item.value === level)?.label" :arrow="!levelRequest.pending.value" :right-icon="levelRequest.pending.value ? levelLoading : undefined" :hover="!levelRequest.pending.value" role="button" tabindex="0" :aria-busy="levelRequest.pending.value" :aria-disabled="levelRequest.pending.value" @keydown="activate" @click="!levelRequest.pending.value && open('level', $event.e.currentTarget)" />
                <t-cell class="reference-value" :title="t('提醒间隔', 'Interval')" :note="options.find((item) => item.value === interval)?.label ?? t('请选择', 'Choose an option')" arrow hover role="button" tabindex="0" @keydown="activate" @click="open('interval', $event.e.currentTarget)" />
            </t-cell-group>
        </t-list>
        <t-action-sheet :visible="layer === 'level'" :items="levelItems" :cancel-text="labels.cancel" class="reference-layer" :popup-props="{ onOpened: focusAction }" @selected="choose" @cancel="close()" @close="actionClosed" />
        <IntervalPicker :visible="layer === 'interval'" :options="options" :initial="interval" :busy="intervalRequest.pending.value" @cancel="close()" @confirm="confirm" />
    </main>
</template>

<style scoped>
.preference-summary :deep(.t-cell__title) {
    flex: 0 1 auto;
    max-width: 57%;
}
.preference-summary :deep(.t-cell__note) {
    flex: 1 1 0;
}
</style>
