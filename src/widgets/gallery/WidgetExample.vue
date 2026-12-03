<template>
    <WidgetRenderer :config="config" :page-request="pageRequest" @intent="receive" />
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { ToastPlugin } from 'tdesign-mobile-vue'
import { WidgetRenderer, type WidgetEvent } from '..'
import { galleryFixture, type GalleryExample } from './fixtures'

const props = defineProps<{ example: GalleryExample; pageRequest?: string }>()
const emit = defineEmits<{ navigate: [] }>()
const { t } = useI18n()
const label = computed(() => {
    const { widget, combo, alternate } = props.example
    const title = t('widgets.names.' + widget)
    if (!alternate) return title
    return title + ' · ' + t('widgets.forms.' + (combo.variant ?? combo.editor))
})
const value = shallowRef(galleryFixture(props.example, label.value).value)
const config = computed(() => ({ ...galleryFixture(props.example, label.value), value: value.value }))

async function receive(event: WidgetEvent) {
    switch (event.type) {
        case 'commit':
            value.value = event.value
            break
        case 'navigate':
            emit('navigate')
            break
        case 'external-link':
            window.open(event.url, '_blank', 'noopener,noreferrer')
            break
        case 'action': {
            const { actionId, payload } = event.action
            try {
                if (actionId === 'sample.copy' && typeof payload === 'string') await navigator.clipboard.writeText(payload)
                if (actionId === 'sample.share' && typeof payload === 'string') {
                    if (navigator.canShare?.({ text: payload })) await navigator.share({ text: payload })
                    else await navigator.clipboard.writeText(payload)
                }
                if (actionId === 'sample.download' && payload === 'sample.txt') {
                    const src = URL.createObjectURL(new Blob(['WeMatrix\n'], { type: 'text/plain' }))
                    const anchor = document.createElement('a')
                    anchor.href = src
                    anchor.download = payload
                    document.body.append(anchor)
                    anchor.click()
                    anchor.remove()
                    setTimeout(() => URL.revokeObjectURL(src), 250)
                }
                ToastPlugin({ message: t('widgets.actionSucceeded'), theme: 'success' })
            } catch (error) {
                if (!(error instanceof DOMException && error.name === 'AbortError')) ToastPlugin({ message: t('widgets.actionFailure'), theme: 'error' })
            }
        }
    }
}
</script>
