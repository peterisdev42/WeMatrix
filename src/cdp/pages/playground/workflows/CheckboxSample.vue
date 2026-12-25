<script setup lang="ts">
import { vKeyboardFocus } from '@/cdp'
import { computed, h, nextTick, ref, watch } from 'vue'
import { useNavigation } from '@/router/navigation'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import { Checkbox, Loading, Radio } from 'tdesign-mobile-vue'
import DiscardDialog from './DiscardDialog.vue'
import { CdpNavbarView } from '@/cdp'
import { feedback, record, useRequest } from './adapter'
import { activate, useWorkflowBack, useDraftLeave } from './navigation'
import { labels, people as createPeople, sampleTitles as createSampleTitles, t } from './text'

const sampleTitles = createSampleTitles()
const people = createPeople()

const route = useRoute()
const router = useRouter()
const navigation = useNavigation()
const mode = computed(() => (route.query.choose === 'multi' || route.query.choose === 'single' ? route.query.choose : ''))
const notifications = ref(false)
const editingDevices = computed(() => route.query.edit === 'devices')
const savedDevices = ref(true)
const deviceDraft = ref(savedDevices.value)
const deviceTitle = t('来电通知偏好', 'Call alerts')
const vSearchControls = {
    mounted: nameSearchControls,
    updated: nameSearchControls,
}
function nameSearchControls(root: HTMLElement) {
    const clear = root.querySelector<HTMLElement>('.t-search__clear')
    const input = root.querySelector('input')
    input?.setAttribute('aria-label', t('搜索成员', 'Find people'))
    if (!clear) return
    clear.tabIndex = 0
    clear.setAttribute('role', 'button')
    clear.setAttribute('aria-label', t('清除搜索', 'Clear search'))
    clear.onkeydown = activate
}
function focusSearch() {
    document.querySelector<HTMLElement>('.reference-search input')?.focus({ preventScroll: true })
}
const callsLabel = t('同步来电通知', 'Sync call alerts')
const deviceDirty = () => editingDevices.value && deviceDraft.value !== savedDevices.value
const savedMulti = ref(['alice'])
const savedSingle = ref('alice')
const selected = ref<string[]>([])
const search = ref('')
const request = useRequest()
const inline = useRequest()
const { asking, discard } = useDraftLeave(
    deviceDirty,
    () => editingDevices.value && request.pending.value,
    (to, from) => from.query.edit === 'devices' && to.query.edit !== 'devices',
)
const notifyLabel = t('同步消息通知', 'Sync message alerts')
const multiTitle = t('通知成员', 'Notify members')
const singleTitle = t('默认联系人', 'Default contact')
const visiblePeople = computed(() => people.filter((person) => (person.label + ' ' + person.description).toLowerCase().includes(search.value.trim().toLowerCase())))
const availablePeople = computed(() => visiblePeople.value.filter((person) => !person.disabled))
const tabRadio = computed(() => availablePeople.value.find((person) => selected.value.includes(person.id))?.id ?? availablePeople.value[0]?.id)
const personName = (id: string) => people.find((person) => person.id === id)?.label
const summary = computed(() => savedMulti.value.map(personName).join(t('、', ', ')) || t('请选择', 'Choose contacts'))
let opener: 'multi' | 'single' | undefined
const busyIndicator = () => h(Loading, { size: '24px', 'aria-hidden': true })
const indicator =
    (checked: boolean, disabled = false, radio = false) =>
    () => {
        const props = { checked, disabled, borderless: true, 'aria-hidden': true, class: 'choice-indicator' }
        return radio ? h(Radio, { ...props, icon: 'circle' }) : h(Checkbox, { ...props, icon: 'rectangle' })
    }

watch(
    mode,
    async (value) => {
        search.value = ''
        if (value) selected.value = value === 'multi' ? [...savedMulti.value] : [savedSingle.value]
        else {
            await nextTick()
            if (opener) document.querySelector<HTMLElement>('[data-choice-entry="' + opener + '"]')?.focus({ preventScroll: true })
            opener = undefined
        }
    },
    { immediate: true },
)
onBeforeRouteUpdate((to, from) => {
    if (request.pending.value && to.query.choose !== from.query.choose) return false
})
watch(editingDevices, async (editing, previous) => {
    if (editing) deviceDraft.value = savedDevices.value
    else if (previous) {
        await nextTick()
        document.querySelector<HTMLElement>('[data-device-entry]')?.focus({ preventScroll: true })
    }
})
function openDevices() {
    void router.push({ query: { ...route.query, edit: 'devices' } })
}
function open(kind: 'multi' | 'single') {
    if (mode.value) return
    opener = kind
    void router.push({ query: { ...route.query, choose: kind } })
}
const backToDirectory = useWorkflowBack()
function back() {
    if (request.pending.value) return
    if (editingDevices.value || mode.value) navigation.backToParent({ query: { ...route.query, choose: undefined, edit: undefined } })
    else backToDirectory()
}
async function toggle() {
    if (inline.pending.value) return
    const previous = notifications.value
    notifications.value = !previous
    record('notify-devices.change', notifications.value)
    const outcome = await inline.send('notify-devices', notifications.value)
    if (outcome !== 'ok') {
        notifications.value = previous
        if (outcome !== 'aborted') feedback()
    }
}
function choose(id: string) {
    if (request.pending.value || people.find((person) => person.id === id)?.disabled) return
    if (mode.value === 'single') {
        if (selected.value[0] === id) return
        selected.value = [id]
    } else {
        selected.value = selected.value.includes(id) ? selected.value.filter((value) => value !== id) : [...selected.value, id]
    }
    record('recipients.change', [...selected.value])
}
function choiceKey(event: KeyboardEvent, id: string) {
    if (mode.value !== 'single' || !['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'Home', 'End'].includes(event.key)) return activate(event)
    if (request.pending.value || !availablePeople.value.length) return
    event.preventDefault()
    const options = availablePeople.value
    const index = options.findIndex((option) => option.id === id)
    const step = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1
    const target = event.key === 'Home' ? options[0] : event.key === 'End' ? options.at(-1) : options[(index + step + options.length) % options.length]
    if (!target) return
    choose(target.id)
    document.querySelector<HTMLElement>('[data-choice="' + target.id + '"]')?.focus()
}
async function saveDevices() {
    if (!deviceDirty() || request.pending.value) return
    const next = deviceDraft.value
    const result = await request.send('save-device-preferences', { notifyOtherDevices: next })
    if (result === 'ok') {
        savedDevices.value = next
        back()
    } else if (result !== 'aborted') feedback()
}
async function confirm() {
    if (request.pending.value) return
    if (editingDevices.value) return saveDevices()
    if (!mode.value) return
    const multi = mode.value === 'multi'
    const next = [...selected.value]
    if (!multi && !next[0]) return
    const previous = multi ? savedMulti.value : [savedSingle.value]
    if (next.length === previous.length && next.every((id) => previous.includes(id))) return back()
    const outcome = await request.send(multi ? 'recipients' : 'contact', multi ? next : next[0]!)
    if (outcome === 'ok') {
        if (multi) savedMulti.value = next
        else savedSingle.value = next[0]!
        back()
    } else if (outcome !== 'aborted') feedback()
}
</script>

<template>
    <main class="reference-page">
        <CdpNavbarView :inert="asking" :title="editingDevices ? deviceTitle : mode === 'multi' ? multiTitle : mode === 'single' ? singleTitle : sampleTitles[8]!" :short-title="editingDevices ? t('来电通知偏好', 'Calls') : mode === 'multi' ? t('通知成员', 'People') : mode ? t('默认联系人', 'Person') : t('通知对象', 'Recipients')" :action="editingDevices ? labels.save : mode ? t('确认', 'Confirm') : undefined" :disabled="editingDevices && !deviceDirty()" :busy="request.pending.value" :back="back" @action="confirm" />
        <div v-if="mode" v-keyboard-focus class="reference-search cdp-keyboard-focus">
            <t-search v-model="search" v-search-controls clear-trigger="always" :placeholder="t('搜索成员', 'Find people')" @clear="focusSearch" />
        </div>
        <t-list class="reference-list" :inert="asking">
            <t-form class="cdp-form-surface" v-if="editingDevices" :data="{ notifyOtherDevices: deviceDraft }" :label-width="0" @submit="saveDevices">
                <t-cell-group theme="card">
                    <t-form-item name="notifyOtherDevices" class="reference-field" :label-width="0">
                        <t-cell :title="callsLabel" :right-icon="indicator(deviceDraft, request.pending.value)" align="middle" role="checkbox" :aria-checked="deviceDraft" :aria-disabled="request.pending.value" :hover="!request.pending.value" tabindex="0" @click="!request.pending.value && (deviceDraft = !deviceDraft)" @keydown="activate" />
                    </t-form-item>
                </t-cell-group>
            </t-form>
            <template v-else-if="mode">
                <t-cell-group v-if="visiblePeople.length" theme="card">
                    <div :role="mode === 'single' ? 'radiogroup' : 'group'" :aria-label="mode === 'single' ? singleTitle : multiTitle">
                        <t-cell v-for="person in visiblePeople" :key="person.id" :title="person.label" :description="person.disabled ? t('访客不可选', 'Guests cannot be selected') : person.description" :class="{ 'choice-unavailable': person.disabled }" :data-choice="person.id" :right-icon="indicator(selected.includes(person.id), person.disabled, mode === 'single')" align="middle" :hover="!person.disabled" :role="mode === 'single' ? 'radio' : 'checkbox'" :aria-checked="selected.includes(person.id)" :aria-disabled="person.disabled || request.pending.value" :tabindex="person.disabled ? undefined : mode === 'single' && person.id !== tabRadio ? -1 : 0" @click="choose(person.id)" @keydown="choiceKey($event, person.id)" />
                    </div>
                </t-cell-group>
                <t-empty v-else :description="t('没有匹配的成员', 'No matching members')" />
            </template>
            <template v-else>
                <t-cell-group theme="card">
                    <t-cell :title="notifyLabel" :description="t('将消息通知同步到已登录的设备。', 'Sync message alerts to signed-in devices.')" :right-icon="inline.pending.value ? busyIndicator : indicator(notifications)" align="middle" :hover="!inline.pending.value" role="checkbox" :aria-checked="notifications" :aria-busy="inline.pending.value" :aria-disabled="inline.pending.value" tabindex="0" @click="toggle" @keydown="activate" />
                    <t-cell class="reference-value" :title="multiTitle" :note="summary" arrow hover role="button" tabindex="0" data-choice-entry="multi" @click="open('multi')" @keydown="activate" />
                    <t-cell class="reference-value" :title="singleTitle" :note="personName(savedSingle)" arrow hover role="button" tabindex="0" data-choice-entry="single" @click="open('single')" @keydown="activate" />
                </t-cell-group>
                <t-cell-group theme="card">
                    <t-cell :title="deviceTitle" :note="savedDevices ? labels.selected : labels.unselected" arrow hover role="button" tabindex="0" data-device-entry @click="openDevices" @keydown="activate" />
                </t-cell-group>
            </template>
        </t-list>
        <DiscardDialog v-model="asking" @discard="discard" />
    </main>
</template>

<style>
.choice-indicator {
    pointer-events: none;
    --td-checkbox-vertical-padding: 0;
    --td-checkbox-horizontal-padding: 0;
    --td-radio-vertical-padding: 0;
    --td-radio-horizontal-padding: 0;
}
.choice-unavailable .t-cell__title-text,
.choice-unavailable .t-cell__description {
    color: var(--td-text-color-secondary);
}
</style>
