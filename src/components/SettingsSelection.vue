<template>
    <SettingsChoice v-if="item.kind === 'choice'" :label="item.label" :presentation="item.presentation" :options="item.options" :value="item.read(matrix)" :visible="visible" @select="chooseOption" @close="emit('close')" />
    <t-calendar v-else-if="item.kind === 'calendar'" :visible="visible" :title="item.label" :value="item.read(matrix)" :min-date="item.minDate" :max-date="item.maxDate" :confirm-btn="$t('common.confirm')" switch-mode="month" @confirm="chooseDate" @update:visible="!$event && emit('close')" />
    <t-popup v-else :visible="visible" placement="bottom" destroy-on-close @update:visible="!$event && emit('close')">
        <div @pointerup="pickWithPointer">
            <t-date-time-picker :title="item.label" :value="item.read(matrix)" :mode="['date', 'minute']" format="YYYY-MM-DD HH:mm" :cancel-btn="$t('common.cancel')" :confirm-btn="$t('common.confirm')" @confirm="chooseDateTime" @cancel="emit('close')" />
        </div>
    </t-popup>
</template>

<script setup lang="ts">
import type { CalendarValue } from 'tdesign-mobile-vue/es/calendar/type'
import type { DateValue } from 'tdesign-mobile-vue/es/date-time-picker/type'
import { useMatrixStore } from '@/stores/matrix'
import type { SelectionSetting } from '@/settings'
import SettingsChoice from './SettingsChoice.vue'
import { pickWithPointer } from './settings-picker'

const props = defineProps<{ item: SelectionSetting; visible: boolean }>()
const emit = defineEmits<{ close: []; commit: [result: ReturnType<SelectionSetting['write']>] }>()
const matrix = useMatrixStore()

function chooseOption(value: string | number) {
    const item = props.item
    if (item.kind === 'choice' && typeof value === 'string') emit('commit', item.write(matrix, value))
}

function chooseDate(value: CalendarValue) {
    const item = props.item
    if (item.kind === 'calendar' && !Array.isArray(value)) emit('commit', item.write(matrix, new Date(value)))
}

function chooseDateTime(value: DateValue) {
    const item = props.item
    if (item.kind === 'datetime' && typeof value === 'string') emit('commit', item.write(matrix, value))
}
</script>
