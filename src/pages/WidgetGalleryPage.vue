<template>
    <PageShell>
        <template #header><AppHeader :title="title" back @back="back" /></template>

        <div class="widget-gallery" data-widget-gallery>
            <WidgetPlayground v-if="widget" :key="widget + ':' + initialCombo" :widget="widget" :initial-combo="initialCombo" :page-request="pageRequest" @open-page="openPage" @close-page="closePage" />
            <InfrastructureDemo v-else-if="infraItem" :demo="infraItem" :page-request="pageRequest" @open-page="openPage" @close-page="closePage" />
            <WidgetCellGroup v-else-if="scenario && param('scenario') === 'mixed'">
                <WidgetPlayground v-for="id in scenario" :key="id" :widget="id" compact bare :page-request="pageRequest" @open-page="openPage" @close-page="closePage" />
            </WidgetCellGroup>
            <template v-else-if="scenario">
                <WidgetPlayground v-for="id in scenario" :key="id" :widget="id" :preset="param('scenario')" :page-request="pageRequest" @open-page="openPage" @close-page="closePage" />
            </template>
            <template v-else>
                <Search v-if="!category" :value="query" :placeholder="$t('widgets.search')" @change="query = $event" />
                <WidgetCellGroup v-if="matches.length">
                    <AppCell v-for="item in matches" :key="item.id" :title="label(item.id)" :description="item.id" arrow action @select="navigation.router.push({ name: 'widget-gallery-playground', params: { widget: item.id } })" />
                </WidgetCellGroup>
                <WidgetCellGroup v-if="infraItems.length">
                    <AppCell v-for="item in infraItems" :key="item" :title="$t('widgets.infrastructure.' + item)" arrow action @select="navigation.router.push({ name: 'widget-gallery-infrastructure', params: { demo: item } })" />
                </WidgetCellGroup>
                <WidgetCellGroup v-if="deferred.length" :title="$t('widgets.deferred')">
                    <AppCell v-for="item in deferred" :key="item.id" :title="item.id" :description="$t('widgets.deferredReason.' + item.reason)">
                        <template #note>{{ item.priority }}</template>
                    </AppCell>
                </WidgetCellGroup>
                <p v-if="query.trim() && !matches.length && !deferred.length">{{ $t('widgets.empty') }}</p>
                <template v-if="!category && !query.trim()">
                    <WidgetCellGroup :title="$t('widgets.categoryList')">
                        <AppCell v-for="item in categories" :key="item" :title="categoryName(item)" arrow action @select="navigation.router.push({ name: 'widget-gallery-category', params: { category: item } })">
                            <template #note>{{ count(item) }}</template>
                        </AppCell>
                    </WidgetCellGroup>
                    <WidgetCellGroup :title="$t('widgets.scenarioList')">
                        <AppCell v-for="(_, item) in scenarios" :key="item" :title="$t('widgets.scenarios.' + item)" arrow action @select="navigation.router.push({ name: 'widget-gallery-scenario', params: { scenario: item } })" />
                    </WidgetCellGroup>
                    <WidgetCellGroup :title="$t('widgets.migrated')">
                        <AppCell v-for="[id, index] in migrated" :key="id + ':' + index" :title="id === 'single-select' ? $t(index === 0 ? 'settings.actionSheet' : 'settings.picker') : label(id)" arrow action @select="navigation.router.push({ name: 'widget-gallery-playground', params: { widget: id }, query: { combo: index } })" />
                    </WidgetCellGroup>
                </template>
            </template>
        </div>
    </PageShell>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import { Search } from 'tdesign-mobile-vue'
import { useI18n } from 'vue-i18n'
import en from '@/i18n/en-US.json'
import zh from '@/i18n/zh-CN.json'
import AppHeader from '@/components/AppHeader.vue'
import AppCell from '@/components/AppCell.vue'
import PageShell from '@/components/PageShell.vue'
import { useNavigation } from '@/router/navigation'
import { catalog, isWidgetId, WidgetCellGroup } from '@/widgets'
import { deferredCatalog, infrastructure, migrated, scenarios } from '@/widgets/gallery/fixtures'
import WidgetPlayground from '@/widgets/gallery/WidgetPlayground.vue'
import InfrastructureDemo from '@/widgets/gallery/InfrastructureDemo.vue'

const { t } = useI18n()
const route = useRoute()
const navigation = useNavigation()
const query = shallowRef('')
const param = (name: string) => (typeof route.params[name] === 'string' ? route.params[name] : '')
const widget = computed(() => {
    const id = param('widget')
    return isWidgetId(id) ? id : undefined
})
const categories = ['information', 'input', 'selection', 'temporal', 'media', 'action', 'composite', 'layout', 'presentation', 'feedback']
const category = computed(() => categories.find((item) => item === param('category')))
const scenario = computed(() => Object.entries(scenarios).find(([key]) => key === param('scenario'))?.[1])
const infraItem = computed(() =>
    Object.values(infrastructure)
        .flat()
        .find((item) => item === param('demo')),
)
const infraItems = computed(() => Object.entries(infrastructure).find(([key]) => key === category.value)?.[1] ?? [])
const pageRequest = computed(() => (typeof route.query.editor === 'string' ? route.query.editor : undefined))
const initialCombo = computed(() => (typeof route.query.combo === 'string' && /^\d+$/.test(route.query.combo) ? Number(route.query.combo) : 0))
const title = computed(() => (widget.value ? t('widgets.names.' + widget.value) : category.value ? t('widgets.categories.' + category.value) : scenario.value ? t('widgets.scenarios.' + param('scenario')) : infraItem.value ? t('widgets.infrastructure.' + infraItem.value) : t('widgets.gallery')))
const categoryName = (value: string) => t('widgets.categories.' + value)
const label = (id: string) => t('widgets.names.' + id)
const matches = computed(() => {
    const term = query.value.trim().toLocaleLowerCase()
    const translated = (id: string, category: string) => [zh.widgets, en.widgets].flatMap((messages) => [Object.entries(messages.names).find(([key]) => key === id)?.[1], Object.entries(messages.categories).find(([key]) => key === category)?.[1]])
    return catalog.filter((item) => (category.value ? item.category === category.value : term && [item.id, item.category, ...item.aliases, ...translated(item.id, item.category)].some((word) => typeof word === 'string' && word.toLocaleLowerCase().includes(term))))
})
const deferred = computed(() => {
    const term = query.value.trim().toLocaleLowerCase()
    return deferredCatalog.filter((item) => (category.value ? item.category === category.value : term && item.id.includes(term)))
})
const count = (id: string) => catalog.filter((item) => item.category === id).length || Object.entries(infrastructure).find(([key]) => key === id)?.[1].length || 0
function openPage(id: string) {
    void navigation.router.push({ path: route.path, query: { ...route.query, editor: id } })
}
function closePage(id: string) {
    if (pageRequest.value === id) navigation.router.back()
}
function back() {
    if (pageRequest.value) {
        navigation.router.back()
        return
    }
    navigation.backTo(route.name === 'widget-gallery' ? { name: 'setting', params: { category: 'debug' } } : { name: 'widget-gallery' })
}
</script>

<style scoped>
.widget-gallery {
    overflow: auto;
    min-width: 0;
    padding: 16px;
    display: grid;
    align-content: start;
    gap: 16px;
}
</style>
