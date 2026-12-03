<template>
    <div class="mcr-editor">
        <t-radio-group v-if="field.shape === 'join-rule'" :aria-label="label" :options="ruleOptions" :model-value="selection" @change="select" />
        <label v-if="field.shape === 'join-rule' && (record.value === 'restricted' || record.value === 'knock_restricted')">
            <span>{{ $t('mcrUi.allowRooms') }}</span>
            <t-input :model-value="listInput('allow', record.allow)" @update:model-value="updateList('allow', $event)" />
        </label>
        <template v-else-if="field.shape === 'relation'">
            <label>
                <span>{{ $t('mcrUi.targetRoom') }}</span>
                <t-input :model-value="text(record.roomId)" @update:model-value="patch('roomId', String($event).trim())" />
            </label>
            <label>
                <span>{{ $t('mcrUi.via') }}</span>
                <t-input :model-value="listInput('via', record.via)" @update:model-value="updateList('via', $event)" />
            </label>
            <div v-if="field.capabilityId === 'space.parent'" class="mcr-switch">
                <span>{{ $t('mcrUi.canonical') }}</span>
                <t-switch role="switch" :aria-label="$t('mcrUi.canonical')" :aria-checked="Boolean(record.canonical)" :value="Boolean(record.canonical)" @change="patch('canonical', Boolean($event))" />
            </div>
            <template v-else>
                <label>
                    <span>{{ $t('mcrUi.order') }}</span>
                    <t-input :model-value="text(record.order)" :maxlength="50" @update:model-value="patch('order', String($event))" />
                </label>
                <div class="mcr-switch">
                    <span>{{ $t('mcrUi.suggested') }}</span>
                    <t-switch role="switch" :aria-label="$t('mcrUi.suggested')" :aria-checked="Boolean(record.suggested)" :value="Boolean(record.suggested)" @change="patch('suggested', Boolean($event))" />
                </div>
            </template>
        </template>
        <template v-else-if="field.shape === 'power-levels'">
            <label v-for="key in powerFields" :key="key">
                <span>{{ key }}</span>
                <t-input :model-value="text(record[key])" type="number" inputmode="numeric" @update:model-value="setPower(key, String($event))" />
            </label>
        </template>
        <template v-else-if="field.shape === 'server-acl'">
            <label>
                <span>{{ $t('mcrUi.allow') }}</span>
                <t-input :model-value="listInput('allow', record.allow)" @update:model-value="updateList('allow', $event)" />
            </label>
            <label>
                <span>{{ $t('mcrUi.deny') }}</span>
                <t-input :model-value="listInput('deny', record.deny)" @update:model-value="updateList('deny', $event)" />
            </label>
            <div class="mcr-switch">
                <span>{{ $t('mcrUi.allowIpLiterals') }}</span>
                <t-switch role="switch" :aria-label="$t('mcrUi.allowIpLiterals')" :aria-checked="Boolean(record.allowIpLiterals)" :value="Boolean(record.allowIpLiterals)" @change="patch('allowIpLiterals', Boolean($event))" />
            </div>
        </template>
        <template v-else-if="field.capabilityId === 'room.directMapping'">
            <t-radio-group :aria-label="$t('mcrUi.peer')" :options="peers" :model-value="text(record.peer)" @change="selectPeer(String($event))" />
            <t-switch role="switch" :aria-label="label" :aria-checked="Boolean(record.enabled)" :value="Boolean(record.enabled)" :disabled="!record.peer" @change="patch('enabled', Boolean($event))" />
        </template>
        <template v-else-if="field.shape === 'member'">
            <label>
                <span>{{ $t('mcrUi.member') }}</span>
                <t-input :model-value="text(record.userId)" @update:model-value="patch('userId', String($event).trim())" />
            </label>
            <label>
                <span>{{ $t('mcrUi.reason') }}</span>
                <t-input :model-value="text(record.reason)" @update:model-value="patch('reason', String($event))" />
            </label>
        </template>
        <SettingsTextEditor v-else-if="!field.options.length && field.shape !== 'unit' && field.shape !== 'join-rule'" :label="label" :name="name" :input-type="field.descriptor.widgetKind === 'textarea' ? 'textarea' : undefined" :placeholder="placeholder" :maxlength="maxlength" :model-value="textInput" @update:model-value="updateText" @submit="emit('submit')" />
    </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { powerFields, type Json } from '@/mcr'
import type { McrField } from '@/mcr-ui/adapter'
import SettingsTextEditor from '@/components/SettingsTextEditor.vue'
import { t } from '@/i18n'

const props = defineProps<{ field: McrField; label: string; name?: string; placeholder?: string; maxlength?: number; peers?: readonly string[] }>()
const model = defineModel<Json>()
const emit = defineEmits<{ submit: [] }>()
const listDraft = shallowRef<Record<string, string>>({})
const record = computed(() => (model.value && typeof model.value === 'object' && !Array.isArray(model.value) ? (model.value as Readonly<Record<string, Json>>) : {}))
const text = (value?: Json) => (typeof value === 'string' || typeof value === 'number' ? String(value) : '')
const split = (value: string | number) =>
    String(value)
        .split(/[\s,]+/)
        .filter(Boolean)
function listText(value?: Json) {
    return Array.isArray(value) ? value.join(', ') : ''
}
const textInput = computed(() => (props.field.shape === 'mxid-list' ? listInput('members', model.value) : text(model.value)))
function listInput(key: string, value?: Json) {
    return listDraft.value[key] ?? listText(value)
}
function updateList(key: string, value: string | number) {
    listDraft.value = { ...listDraft.value, [key]: String(value) }
    patch(key, split(value))
}
function updateText(value: string | number) {
    if (props.field.shape === 'mxid-list') {
        listDraft.value = { ...listDraft.value, members: String(value) }
        model.value = split(value)
    } else model.value = String(value)
}
const ruleOptions = computed(() =>
    props.field.options.map((option) => ({
        ...option,
        label: option.confirm ? `${option.label} (${t('mcrUi.requiresConfirmation')})` : option.label,
    })),
)
const selection = computed(() => {
    const value = record.value.value
    return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : undefined
})

function select(value: string | number | boolean) {
    const option = props.field.options.find((item) => item.value === value)
    if (option && !option.disabled) model.value = { value: option.value }
}

function patch(key: string, value: Json) {
    const initial: Record<string, Json> = props.field.shape === 'server-acl' ? { allow: [], deny: [], allowIpLiterals: false } : {}
    model.value = { ...initial, ...record.value, [key]: value }
}

function setPower(key: string, value: string) {
    const next = { ...record.value }
    if (!value.trim()) delete next[key]
    else next[key] = Number.isSafeInteger(Number(value)) ? Number(value) : value
    model.value = next
}

function selectPeer(peer: string) {
    model.value = { peer, enabled: Array.isArray(props.field.value) && props.field.value.includes(peer) }
}
</script>

<style scoped>
.mcr-editor,
.mcr-editor label {
    text-align: start;
    display: grid;
    gap: 8px;
    min-width: 0;
}
.mcr-editor label,
.mcr-switch {
    font-size: 14px;
}
.mcr-switch {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
}
</style>
