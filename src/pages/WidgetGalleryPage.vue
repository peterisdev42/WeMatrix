<template>
    <PageShell>
        <template #header><AppHeader :title="$t('widgets.gallery')" back @back="back" /></template>
        <div class="widget-gallery" data-widget-gallery>
            <SettingsGroup v-for="group in galleryGroups" :key="group.category" :title="$t('widgets.categories.' + group.category)" :data-widget-category="group.category">
                <WidgetExample v-for="example in group.rows" :key="example.id" :example="example" :page-request="pageRequest" @navigate="navigation.router.push({ name: 'setting', params: { category: 'about' } })" />
            </SettingsGroup>
        </div>
    </PageShell>
</template>

<script setup lang="ts">
import { computed, provide } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import PageShell from '@/components/PageShell.vue'
import SettingsGroup from '@/components/SettingsGroup.vue'
import { useNavigation } from '@/router/navigation'
import { widgetAdapters } from '@/widgets'
import { galleryGroups } from '@/widgets/gallery/fixtures'
import WidgetExample from '@/widgets/gallery/WidgetExample.vue'

const route = useRoute()
const navigation = useNavigation()
const pageRequest = computed(() => (typeof route.query.editor === 'string' ? route.query.editor : undefined))
provide(widgetAdapters, {
    openPage: ({ requestId }) => {
        void navigation.router.push({ path: route.path, query: { editor: requestId } })
    },
    closePage: (id) => {
        if (pageRequest.value === id) navigation.router.back()
    },
    async upload(file, { signal, progress }) {
        await file.arrayBuffer()
        signal.throwIfAborted()
        progress(100)
        return 'local-preview'
    },
})
function back() {
    navigation.backTo({ name: 'setting', params: { category: 'debug' } })
}
</script>

<style scoped>
.widget-gallery {
    overflow: auto;
    padding-top: 18px;
}
</style>
