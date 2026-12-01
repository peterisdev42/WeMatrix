<template>
    <component :is="location ? RouterLink : 'div'" v-if="notice" :to="location" :class="{ 'notice-link': location }" :aria-label="location ? content : undefined">
        <t-notice-bar v-operation-keyboard="busy" :operation="operation" :key="`${notice.id}:${operation ?? ''}`" :data-matrix-notice="notice.type" :visible="true" :theme="notice.theme" :content="content" direction="horizontal" :marquee="notice.theme === 'error' || action?.kind === 'unignore' ? false : { delay: 1000 }" :role="notice.theme === 'error' ? 'alert' : 'status'" @click="click">
            <template v-if="location" #suffix-icon><ChevronRightIcon aria-hidden="true" /></template>
            <template v-else-if="dismissible" #suffix-icon>
                <t-button size="extra-small" shape="square" variant="text" :aria-label="$t('common.close')">
                    <template #icon><CloseIcon /></template>
                </t-button>
            </template>
        </t-notice-bar>
    </component>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ChevronRightIcon, CloseIcon } from 'tdesign-icons-vue-next'
import type { NoticeBarTrigger } from 'tdesign-mobile-vue/es/notice-bar/type'
import { t } from '@/i18n'
import { useMatrixStore } from '@/stores/matrix'
import { noticeText } from '@/matrix/notices/text'
import { noticeActionLocation, useNoticeActions } from '@/composables/use-notice-actions'

const props = defineProps<{ roomId?: string }>()
const matrix = useMatrixStore()
const actions = useNoticeActions()
const notice = computed(() => matrix.noticesFor(props.roomId)[0])
const action = computed(() => actions.availableAction(notice.value))
const dismissible = computed(() => Boolean(notice.value && notice.value.dismissPolicy !== 'never'))
const busy = computed(() => Boolean(notice.value && matrix.pendingNoticeIds.has(notice.value.id)))
const location = computed(() => (dismissible.value ? undefined : noticeActionLocation(action.value)))
const operation = computed(() => (action.value && !location.value ? t(`notices.actions.${action.value.kind}`) : undefined))
const content = computed(() => (notice.value ? noticeText(notice.value) : ''))
// TDesign 1.17.2 renders operation text as a span with native click handling.
const vOperationKeyboard = {
    mounted(root: HTMLElement, { value }: { value: boolean }) {
        const element = root.querySelector<HTMLElement>('.t-notice-bar__operation')
        if (!element) return
        element.setAttribute('role', 'button')
        element.tabIndex = 0
        element.setAttribute('aria-disabled', String(value))
        element.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            if (!event.repeat) element.click()
        })
    },
    updated(root: HTMLElement, { value }: { value: boolean }) {
        root.querySelector('.t-notice-bar__operation')?.setAttribute('aria-disabled', String(value))
    },
}

function click(trigger: NoticeBarTrigger) {
    const current = notice.value
    if (!current) return
    if (trigger === 'operation' && operation.value && !busy.value) void actions.run(current)
    if (trigger === 'suffix-icon' && dismissible.value) matrix.dismiss(current)
}
</script>

<style scoped>
.notice-link {
    display: block;
    cursor: pointer;
    text-decoration: none;
}
</style>
