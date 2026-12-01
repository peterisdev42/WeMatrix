<template>
    <t-action-sheet v-if="item.kind === 'choice' && item.presentation === 'sheet'" :visible="visible" :description="item.label" :items="sheetItems" align="left" :cancel-text="$t('common.cancel')" @selected="chooseSheetItem" @update:visible="!$event && emit('close')" />
    <t-calendar v-else-if="item.kind === 'calendar'" :visible="visible" :title="item.label" :value="item.read(matrix)" :min-date="item.minDate" :max-date="item.maxDate" :confirm-btn="$t('common.confirm')" switch-mode="month" @confirm="chooseDate" @update:visible="!$event && emit('close')" />
    <t-popup v-else :visible="visible" placement="bottom" destroy-on-close @update:visible="!$event && emit('close')">
        <div @pointerup="pickWithPointer">
            <t-picker v-if="item.kind === 'choice'" :title="item.label" :columns="[item.options]" :value="[item.read(matrix)]" :cancel-btn="$t('common.cancel')" :confirm-btn="$t('common.confirm')" @confirm="choosePickerItem" @cancel="emit('close')" />
            <t-date-time-picker v-else :title="item.label" :value="item.read(matrix)" :mode="['date', 'minute']" format="YYYY-MM-DD HH:mm" :cancel-btn="$t('common.cancel')" :confirm-btn="$t('common.confirm')" @confirm="chooseDateTime" @cancel="emit('close')" />
        </div>
    </t-popup>
</template>

<script setup lang="ts">
import { computed, h } from 'vue'
import type { CalendarValue } from 'tdesign-mobile-vue/es/calendar/type'
import type { PickerValue } from 'tdesign-mobile-vue/es/picker/type'
import type { DateValue } from 'tdesign-mobile-vue/es/date-time-picker/type'
import { useMatrixStore } from '@/stores/matrix'
import type { SelectionSetting } from '@/settings'
import AppIcon from './AppIcon.vue'

const props = defineProps<{ item: SelectionSetting; visible: boolean }>()
const emit = defineEmits<{ close: []; commit: [result: ReturnType<SelectionSetting['write']>] }>()
const matrix = useMatrixStore()

const sheetItems = computed(() => {
    const item = props.item
    if (item.kind !== 'choice') return []
    const current = item.read(matrix)
    return item.options.map(({ label, value }) => ({ label, suffixIcon: current === value ? () => h(AppIcon, { name: 'check' }) : undefined }))
})

function chooseSheetItem(_selected: unknown, index: number) {
    const item = props.item
    if (item.kind !== 'choice') return
    const option = item.options[index]
    if (option) emit('commit', item.write(matrix, option.value))
}

function choosePickerItem([value]: PickerValue[]) {
    const item = props.item
    if (item.kind !== 'choice') return
    const option = item.options.find((option) => option.value === value)
    if (option) emit('commit', item.write(matrix, option.value))
}

function chooseDate(value: CalendarValue) {
    const item = props.item
    if (item.kind === 'calendar' && !Array.isArray(value)) emit('commit', item.write(matrix, new Date(value)))
}

function chooseDateTime(value: DateValue) {
    const item = props.item
    if (item.kind === 'datetime' && typeof value === 'string') emit('commit', item.write(matrix, value))
}

function pickWithPointer(event: PointerEvent) {
    if (event.pointerType === 'touch' || event.button !== 0 || !(event.target instanceof Element)) return
    const option = event.target.closest('.t-picker-item__item')
    if (!option) return

    // TDesign's wheel handles touch input only. Route desktop clicks through its existing selection logic.
    for (const type of ['touchstart', 'touchend']) {
        const touch = new Event(type, { bubbles: true, cancelable: true })
        Object.defineProperty(touch, 'changedTouches', { value: [{ pageY: event.pageY }] })
        option.dispatchEvent(touch)
    }
}
</script>
