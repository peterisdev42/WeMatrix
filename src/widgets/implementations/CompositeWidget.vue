<template>
    <Textarea v-if="config.widget === 'json-editor'" :value="source" :aria-label="label" :disabled="disabled" autosize @change="changeJson(String($event))" />
    <AsyncChoices v-else-if="config.widget === 'entity-picker'" :value="value" :label="label" :options="config.props.options" :multiple="config.props.multiple" :disabled="disabled" @change="emit('change', $event)" @search="emit('search', $event)" />
    <div v-else-if="config.widget === 'custom' && config.props.customId === 'sample.counter'">
        <output>{{ value }}</output>
        <Button :disabled="disabled" @click="emit('change', (finite(value) ? value : 0) + 1)">{{ $t('widgets.increment') }}</Button>
    </div>
    <List v-else-if="config.widget === 'sortable-list'">
        <div v-for="(id, index) in ordered" :key="id" class="widget-list-item">
            <span>{{ id }}</span>
            <Button :disabled="disabled || index === 0" :aria-label="$t('widgets.moveUp', { name: id })" @click="move(index, -1)">↑</Button>
            <Button :disabled="disabled || index === ordered.length - 1" :aria-label="$t('widgets.moveDown', { name: id })" @click="move(index, 1)">↓</Button>
        </div>
    </List>
    <List v-else-if="config.widget === 'repeater'">
        <div v-for="item in records" :key="item.id" class="widget-entry">
            <Textarea :label="item.id" :value="recordText[item.id] ?? JSON.stringify(item.fields, null, 2)" :disabled="disabled" autosize @change="editRecord(item.id, String($event))" />
            <Button
                :disabled="disabled"
                :aria-label="$t('widgets.removeNamed', { name: item.id })"
                @click="
                    emit(
                        'change',
                        records.filter((record) => record.id !== item.id),
                    )
                "
                >{{ $t('widgets.remove') }}</Button
            >
        </div>
        <Button :disabled="disabled" @click="add">{{ $t('widgets.add') }}</Button>
    </List>
    <List v-else>
        <div v-for="item in entries" :key="item.id" class="widget-entry">
            <Input v-if="config.widget !== 'editable-list'" :label="$t('widgets.key')" :value="item.key" :disabled="disabled" @change="edit(item.id, 'key', $event)" />
            <Input :label="$t('widgets.value')" :value="item.value" :disabled="disabled" @change="edit(item.id, 'value', $event)" />
            <Button
                :disabled="disabled"
                :aria-label="$t('widgets.removeNamed', { name: item.key || item.id })"
                @click="
                    emit(
                        'change',
                        entries.filter((entry) => entry.id !== item.id),
                    )
                "
                >{{ $t('widgets.remove') }}</Button
            >
        </div>
        <Button :disabled="disabled" @click="add">{{ $t('widgets.add') }}</Button>
    </List>
</template>

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { Button, Input, List, Textarea } from 'tdesign-mobile-vue'
import type { FieldProps } from './field'
import { array, entry, finite, json, object, repeatedRecord, string } from '../core/values'
import AsyncChoices from './AsyncChoices.vue'

const props = defineProps<FieldProps>()
const emit = defineEmits<{ change: [value: unknown]; invalid: []; search: [query: string] }>()
const recordText = shallowRef<Record<string, string>>({})
const records = computed(() => (array(repeatedRecord)(props.value) ? props.value : []))
const entries = computed(() => (array(entry)(props.value) ? props.value : []))
const ordered = computed(() => (array(string)(props.value) ? props.value : []))
const source = shallowRef('')
let next = 0
watch(
    () => props.value,
    (value) => {
        if (props.config.widget !== 'json-editor') return
        // Retain formatting and caret when the host echoes our parsed value.
        if (JSON.stringify(value) !== JSON.stringify(parse(source.value))) source.value = JSON.stringify(value, null, 2) ?? ''
    },
    { immediate: true },
)
function parse(text: string): unknown {
    if (text.length > 20000) return undefined
    try {
        return JSON.parse(text)
    } catch (error) {
        if (error instanceof SyntaxError) return undefined
        throw error
    }
}
function changeJson(value: string) {
    source.value = value
    const result = parse(value)
    if (json(result)) emit('change', result)
    else emit('invalid')
}
function move(index: number, delta: number) {
    const items = ordered.value.slice()
    const target = index + delta
    if (target < 0 || target >= items.length) return
    const [item] = items.splice(index, 1)
    if (item === undefined) return
    items.splice(target, 0, item)
    emit('change', items)
}
function add() {
    let id: string
    do {
        id = 'item-' + ++next
    } while (entries.value.some((entry) => entry.id === id) || records.value.some((item) => item.id === id))
    if (props.config.widget === 'repeater') emit('change', [...records.value, { id, fields: { name: '', enabled: true } }])
    else emit('change', [...entries.value, { id, key: id, value: '' }])
}
function editRecord(id: string, text: string) {
    recordText.value = { ...recordText.value, [id]: text }
    const fields = parse(text)
    if (object(fields) && json(fields))
        emit(
            'change',
            records.value.map((item) => (item.id === id ? { id, fields } : item)),
        )
    else emit('invalid')
}
function edit(id: string, field: 'key' | 'value', value: string | number) {
    emit(
        'change',
        entries.value.map((entry) => (entry.id === id ? { ...entry, [field]: String(value) } : entry)),
    )
}
</script>

<style scoped>
.widget-list-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px;
}
.widget-entry {
    padding-block: 4px;
}
</style>
