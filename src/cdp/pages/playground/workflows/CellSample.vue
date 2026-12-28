<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useNavigation } from '@/router/navigation'
import { CdpNavbarView, CdpWorkflowWidget, type WidgetConfig } from '@/cdp'
import { useWorkflowBack } from './navigation'
import { matrixId, t } from './text'

import avatarUrl from './avatar.svg'
import WorkflowPageTransition from './WorkflowPageTransition.vue'

const backToDirectory = useWorkflowBack()
const route = useRoute()
const navigation = useNavigation()
const profile = computed(() => route.query.layer === 'profile')
const accountHero = { id: 'account-hero', kind: 'navigation', label: 'Alice', description: '@alice:matrix.example.org', accountAvatar: { src: avatarUrl, fallback: 'A' }, target: { name: 'widget-gallery', query: { section: 'workflow', scenario: 'account-details', layer: 'profile' } } } satisfies WidgetConfig<'navigation'>
const heroes: WidgetConfig<'navigation'>[] = [
    accountHero,
    { id: 'account-hero-readonly', kind: 'navigation', label: 'Alex', description: matrixId, accountAvatar: { src: avatarUrl, fallback: 'A' } },
    { id: 'account-hero-fallback', kind: 'navigation', label: 'Morgan', description: '@morgan:matrix.example.org', accountAvatar: { src: 'data:image/png;base64,AAAA', fallback: 'M' } },
]
function back() {
    if (profile.value) navigation.backToParent({ query: { ...route.query, layer: undefined } })
    else backToDirectory()
}
</script>

<template>
    <WorkflowPageTransition>
    <main :key="profile ? 'profile' : 'list'" class="reference-page">
        <CdpNavbarView :back="back" :title="profile ? t('个人资料', 'Profile') : t('账户 Hero Cell', 'Account Hero Cell')" />
        <t-list v-if="profile" class="reference-list">
            <t-cell-group theme="card"><CdpWorkflowWidget :widget="{ ...accountHero, id: 'account-profile', target: undefined }" /></t-cell-group>
        </t-list>
        <t-list v-else class="reference-list">
            <t-cell-group v-for="hero in heroes" :key="hero.id" theme="card">
                <CdpWorkflowWidget :widget="hero" />
            </t-cell-group>
        </t-list>
    </main>
    </WorkflowPageTransition>
</template>
