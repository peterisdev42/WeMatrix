<template>
    <PageShell>
        <template #header><AppHeader :title="$t('widgets.title')" back @back="back" /></template>
        <VirtualList :rows="sections" :label="$t('settings.items')" :estimate="150" :initial-offset="returning?.offset ?? 0" :padding-start="18" @scroll="scrollOffset = $event">
            <template #default="{ row }">
                <div v-if="row.id === 'extended'" data-widget-group="extended">
                    <SettingsGroup v-for="(widget, index) in row.items" :key="widget.id" :title="index === 0 ? $t(row.titleKey) : undefined">
                        <CellWidget :widget="widget" @update:value="widget.value = $event" @action="act($event, widget)" />
                    </SettingsGroup>
                </div>
                <SettingsGroup v-else :title="$t(row.titleKey)" :data-widget-group="row.id">
                    <CellWidget v-for="widget in row.items" :key="widget.id" :widget="widget" @update:value="widget.value = $event" @action="act($event, widget)" />
                </SettingsGroup>
            </template>
        </VirtualList>
    </PageShell>
</template>

<script lang="ts">
import type { Router } from 'vue-router'

// The About route unmounts the gallery. Hand its data back only on that round trip.
const aboutReturn = new WeakMap<Router, { sections: ReturnType<typeof createGallery>; offset: number }>()
</script>

<script setup lang="ts">
import { reactive, shallowRef } from 'vue'
import { useNavigation } from '@/router/navigation'
import { showToast } from '@/feedback'
import { t } from '@/i18n'
import AppHeader from '@/components/AppHeader.vue'
import PageShell from '@/components/PageShell.vue'
import SettingsGroup from '@/components/SettingsGroup.vue'
import VirtualList from '@/components/VirtualList.vue'
import CellWidget from '@/widgets/CellWidget.vue'
import { createGallery } from '@/widgets/gallery'
import type { Widget, WidgetAction } from '@/widgets/types'

const navigation = useNavigation()
const { router } = navigation
const returning = aboutReturn.get(router)
aboutReturn.delete(router)
const sections = reactive(returning?.sections ?? createGallery())
const scrollOffset = shallowRef(returning?.offset ?? 0)

function back() {
    navigation.backTo({ name: 'setting', params: { category: 'debug' } })
}

async function openAbout() {
    const failure = await router.push({ name: 'setting', params: { category: 'about' } })
    if (failure) return

    const offset = scrollOffset.value
    const stop = router.afterEach((to, _from, failure) => {
        if (failure) return
        stop()
        if (to.name === 'widget-gallery') aboutReturn.set(router, { sections, offset })
    })
}

async function copy(text: string) {
    try {
        await navigator.clipboard.writeText(text)
        showToast(t('widgets.copied'), 'success')
    } catch {
        showToast(t('widgets.copyFailed'))
    }
}

function download() {
    const url = URL.createObjectURL(new Blob(['WeMatrix demo\n'], { type: 'text/plain' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'wematrix-demo.txt'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

async function share() {
    const text = 'WeMatrix demo'
    if (!navigator.share) {
        await copy(text)
        return
    }
    try {
        await navigator.share({ text })
    } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) showToast(t('widgets.shareFailed'))
    }
}

function act(id: WidgetAction, widget: Widget) {
    switch (id) {
        case 'navigation':
            void openAbout()
            break
        case 'copy-text':
            if (widget.kind === 'copy-text') void copy(widget.value)
            break
        case 'external-link':
            window.open('https://tdesign.tencent.com/mobile-vue/overview', '_blank', 'noopener,noreferrer')
            break
        case 'confirm-action':
            showToast(t('settings.confirmDemoDone'), 'success')
            break
        case 'operation-1':
        case 'operation-2':
            showToast(t('widgets.operationDone', { count: id === 'operation-1' ? 1 : 2 }), 'success')
            break
        case 'download':
            download()
            break
        case 'share':
            void share()
            break
        case 'danger-action':
            showToast(t('widgets.dangerDone'), 'success')
            break
    }
}
</script>
