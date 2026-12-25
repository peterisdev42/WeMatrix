<script setup lang="ts">
import { reactive, useTemplateRef } from 'vue'
import { Toast, type FormInstanceFunctions } from 'tdesign-mobile-vue'
import { useNavigation } from '@/router/navigation'
import { useRoute, useRouter } from 'vue-router'
import DiscardDialog from './DiscardDialog.vue'
import { CdpNavbarView } from '@/cdp'
import SliderRow from './SliderRow.vue'
import { fieldRules, useFieldError } from './fields'
import { feedback, useRequest } from './adapter'
import { activate, useDraftLeave, useWorkflowBack } from './navigation'
import { labels, sampleTitles as createSampleTitles, t } from './text'

const sampleTitles = createSampleTitles()

const route = useRoute()
const router = useRouter()
const navigation = useNavigation()
const preset = reactive({ volume: 20, range: [10, 90] })
const current = reactive({ volume: 20, range: [10, 90] })
const saved = reactive({ volume: 20, range: [10, 90] })
const { pending, send } = useRequest()
const form = useTemplateRef<FormInstanceFunctions>('form')
const rangeHost = useTemplateRef<HTMLElement>('rangeHost')
const rangeError = useFieldError(form, 'range', () => (preset.range[1]! - preset.range[0]! < 10 ? t('提醒范围的上限至少比下限高 10 个百分点。', 'The upper bound must be at least 10 percentage points above the lower bound.') : ''))
const rangeRules = fieldRules(() => rangeError.error.value)
function setRange(value: number | number[]) {
    if (!Array.isArray(value)) return
    preset.range = value
    rangeError.change()
}
const dirty = () => Boolean(route.query.edit) && (preset.volume !== saved.volume || String(preset.range) !== String(saved.range))
const { asking, discard } = useDraftLeave(
    dirty,
    () => pending.value,
    (to, from) => Boolean(from.query.edit) && !to.query.edit,
)
const presetTitle = t('音量预设', 'Volume preset')
function closePreset() {
    navigation.backToParent({ query: { ...route.query, edit: undefined } })
}
function edit() {
    Toast.clear()
    rangeError.reset()
    preset.volume = saved.volume
    preset.range = [...saved.range]
    void router.push({ query: { ...route.query, edit: 'preset' } })
}
async function save() {
    if (pending.value) return
    if (!rangeError.validate()) {
        rangeHost.value?.querySelector<HTMLElement>('[role="slider"]')?.focus()
        return
    }
    if (preset.volume === saved.volume && String(preset.range) === String(saved.range)) {
        closePreset()
        return
    }
    const result = await send('volume-preset', { volume: preset.volume, lower: preset.range[0]!, upper: preset.range[1]! })
    if (result === 'ok') {
        saved.volume = preset.volume
        saved.range = [...preset.range]
        closePreset()
    } else if (result !== 'aborted') feedback()
}
const backToDirectory = useWorkflowBack()
</script>

<template>
    <main class="reference-page">
        <CdpNavbarView :back="() => closePreset()" v-if="route.query.edit" :inert="asking" :title="presetTitle" :action="labels.save" :busy="pending" @action="save" />
        <CdpNavbarView :back="backToDirectory" v-else :inert="asking" :title="sampleTitles[3]!" :short-title="t('音量与提醒', 'Volume')" />
        <t-list class="reference-list" :inert="asking">
            <t-form class="cdp-form-surface" v-if="route.query.edit" ref="form" :data="preset" show-error-message :label-width="0" @submit="save">
                <t-cell-group theme="card">
                    <t-form-item name="volume" class="reference-field" :label-width="0">
                        <SliderRow :title="labels.volume" :initial="preset.volume" action="draft-volume" :locked="pending" draft @commit="preset.volume = Number($event)" />
                    </t-form-item>
                    <div ref="rangeHost" class="reference-field-row">
                        <t-form-item name="range" :rules="rangeRules" class="reference-field" :label-width="0">
                            <SliderRow :title="labels.range" :initial="preset.range" action="draft-range" :locked="pending" draft @commit="setRange" />
                        </t-form-item>
                    </div>
                </t-cell-group>
            </t-form>
            <div v-show="!route.query.edit">
                <t-cell-group theme="card">
                    <SliderRow :title="labels.volume" :initial="current.volume" :description="labels.volumeHelp" action="volume" @commit="current.volume = Number($event)" />
                    <SliderRow :title="labels.range" :initial="current.range" action="range" @commit="current.range = $event as number[]" />
                </t-cell-group>
                <t-cell-group theme="card">
                    <t-cell :title="presetTitle" :note="saved.volume + '%'" arrow hover role="button" tabindex="0" @click="edit" @keydown="activate" />
                </t-cell-group>
            </div>
        </t-list>
        <DiscardDialog v-model="asking" @discard="discard" />
    </main>
</template>
