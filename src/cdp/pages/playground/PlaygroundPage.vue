<template>
    <CdpPage :key="current.fullPath + ':' + generation" :config="config" :adapters="adapters" />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { CdpPage, type PageAdapters } from '@/cdp'
import { t } from '@/i18n'
import { useNavigation } from '@/router/navigation'
import { playgroundLocation, playgroundPage } from './fixtures'

const current = useRoute()
const navigation = useNavigation()
const generation = ref(0)
const refresh = ref(0)
const language = ref<'en' | 'zh'>('en')
const activity = ref('No action yet')
const section = computed(() => (typeof current.query.section === 'string' ? current.query.section : ''))
const scenario = computed(() => (typeof current.query.scenario === 'string' ? current.query.scenario : ''))
const config = computed(() => playgroundPage(section.value, scenario.value, reset, activity, refresh, language))
function reset() {
    generation.value++
    refresh.value = 0
    activity.value = 'No action yet'
}
const adapters: PageAdapters = {
    navigation: {
        navigate: async (target) => {
            await navigation.router.push(target)
        },
        back: (fallback) => navigation.backTo(fallback ?? playgroundLocation()),
    },
    translate: (key) => t(key),
    browser: {
        copy: async () => {
            activity.value = 'Text copied'
        },
        open: () => {
            activity.value = 'External link selected'
        },
        canShare: () => true,
    },
}
</script>
