<script lang="ts">
const savedExamples = {
    single: ['alice'],
    multiple: ['alice'],
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'
import { CellGroup, Empty, List } from 'tdesign-mobile-vue'
import { CdpNavbarView, CdpSearch, CdpCell, optionEnabled } from '@/cdp'
import { record } from './adapter'
import { useWorkflowBack } from './navigation'
import { people, t } from './text'

const route = useRoute()
const mode = route.query.scenario === 'multiple-selection' ? 'multiple' : 'single'
const multiple = mode === 'multiple'
const shortTitle = computed(() => multiple ? t('独立多选页面', 'Standalone multi-select') : t('独立单选页面', 'Standalone single-select'))
const searchConfig = { label: () => t('搜索成员', 'Find people') }
const options = computed(() => people())
const query = ref('')
const saved = savedExamples[mode]
const picked = ref([...saved])
const list = useTemplateRef<InstanceType<typeof List>>('list')
const back = useWorkflowBack()

const visibleOptions = computed(() => {
    const filter = query.value.trim().toLocaleLowerCase()
    return options.value.filter((option) => (option.label + ' ' + option.description).toLocaleLowerCase().includes(filter))
})
const available = computed(() => options.value.some(optionEnabled))
const visibleEnabled = computed(() => visibleOptions.value.filter(optionEnabled))
const tabStop = computed(() => visibleEnabled.value.find(({ id }) => picked.value.includes(id)) ?? visibleEnabled.value[0])
const confirmed = ref(false)

function choose(id: string) {
    if (confirmed.value || !options.value.some((option) => option.id === id && optionEnabled(option))) return
    if (!multiple && picked.value[0] === id) return
    picked.value = multiple
        ? picked.value.includes(id) ? picked.value.filter((value) => value !== id) : [...picked.value, id]
        : [id]
    record('selection.change', [...picked.value])
}

function radioKey(event: KeyboardEvent, id: string) {
    if (multiple || !['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
    const options = visibleEnabled.value
    const index = options.findIndex((option) => option.id === id)
    if (index < 0) return
    event.preventDefault()
    const step = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1
    const target = event.key === 'Home' ? options[0] : event.key === 'End' ? options.at(-1) : options[(index + step + options.length) % options.length]
    if (!target) return
    choose(target.id)
    const root = list.value?.$el as HTMLElement | undefined
    root?.querySelector<HTMLElement>('[data-choice="' + target.id + '"]')?.focus()
}
function confirm() {
    if (confirmed.value || !available.value || (!multiple && !picked.value.length)) return
    confirmed.value = true
    if (picked.value.length !== saved.length || picked.value.some((id) => !saved.includes(id))) {
        savedExamples[mode] = [...picked.value]
        record('selection.confirm', multiple ? [...picked.value] : picked.value[0])
    }
    back()
}
</script>

<template>
    <main class="reference-page">
        <CdpNavbarView :title="shortTitle" :short-title="multiple ? t('多选', 'Multi') : t('单选', 'Single')" :action="t('确认', 'Confirm')" :disabled="confirmed || !available || (!multiple && !picked.length)" :back="back" @action="confirm" />
        <div class="selection-search">
            <CdpSearch v-model="query" :config="searchConfig" />
        </div>
        <List ref="list" class="reference-list">
            <CellGroup v-if="visibleOptions.length" theme="card">
                <div :role="multiple ? 'group' : 'radiogroup'" :aria-label="shortTitle">
                    <CdpCell v-for="option in visibleOptions" :key="option.id" :title="option.label" :description="option.disabled ? t('访客不可选', 'Guests cannot be selected') : option.description" :checked="picked.includes(option.id)" :radio="!multiple" :interactive="!option.disabled" :disabled="option.disabled || confirmed" :tabindex="option.disabled || confirmed ? undefined : multiple || option === tabStop ? 0 : -1" :data-choice="option.id" @activate="choose(option.id)" @keydown.capture="radioKey($event, option.id)" />
                </div>
            </CellGroup>
            <Empty v-else :description="available ? t('没有匹配的成员', 'No matching members') : t('暂无可选项', 'No options available')" />
        </List>
    </main>
</template>

<style scoped>
.selection-search {
    margin: var(--td-spacer-2, 16px);
    margin-block-end: 0;
}
</style>
