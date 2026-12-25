<script setup lang="ts">
import { computed, h, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useNavigation } from '@/router/navigation'
import { Avatar, Loading } from 'tdesign-mobile-vue'
import { CopyIcon } from 'tdesign-icons-vue-next'
import { CdpNavbarView, CdpWorkflowWidget, type WidgetConfig } from '@/cdp'
import { activate, useWorkflowBack } from './navigation'
import { feedback, fixture, useRequest } from './adapter'
import { matrixId, sampleTitles as createSampleTitles, t } from './text'

const sampleTitles = createSampleTitles()
import avatarUrl from './avatar.svg'

const account = ref('alice')
const canCopy = ref(true)
const id = ref(matrixId)
const avatarSource = ref<string | undefined>(avatarUrl)
const online = ref(false)
const { send, pending, abort } = useRequest()
const copyable = computed(() => Boolean(id.value) && canCopy.value)
fixture<string>('account', (value) => (account.value = value))
fixture<string>('matrix-id', (value) => (id.value = value))
fixture<boolean>('copy-permission', (value) => {
    canCopy.value = value
    if (!value) abort()
})
fixture<{ src?: string; online?: boolean }>('avatar', (value) => {
    avatarSource.value = value.src
    online.value = Boolean(value.online)
})
const copyIcon = () => h(CopyIcon, { 'aria-hidden': 'true' })
const copyLoading = () => h(Loading, { size: '24px', 'aria-hidden': true })
const avatar = () =>
    h(
        Avatar,
        {
            image: avatarSource.value,
            size: 'medium',
            shape: 'round',
            alt: '',
            onError: () => {
                avatarSource.value = undefined
            },
            badgeProps: online.value ? { dot: true } : undefined,
        },
        { default: () => 'A' },
    )

const avatarNote = () => h('div', { class: 'avatar-note' }, [online.value ? h('span', t('在线', 'Online')) : null, avatar()])

async function copy() {
    if (!copyable.value || pending.value) return
    const value = id.value
    const result = await send('copy', value, 'ok', 0)
    if (result === 'aborted' || !copyable.value) return
    if (result === 'ok') feedback(t('已复制 Matrix ID', 'Matrix ID copied'))
    else feedback(t('无法复制 Matrix ID', 'Could not copy Matrix ID'))
}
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
    <main class="reference-page">
        <CdpNavbarView :back="back" :title="profile ? t('个人资料', 'Profile') : sampleTitles[0]!" />
        <t-list v-show="profile" class="reference-list">
            <t-cell-group theme="card"><CdpWorkflowWidget :widget="{ ...accountHero, id: 'account-profile', target: undefined }" /></t-cell-group>
        </t-list>
        <t-list v-show="!profile" class="reference-list">
            <t-cell-group v-for="hero in heroes" :key="hero.id" theme="card">
                <CdpWorkflowWidget :widget="hero" />
            </t-cell-group>
            <t-cell-group theme="card">
                <t-cell class="reference-value" :title="t('账户 ID', 'Account ID')" :description="t('用于识别账户。', 'Account identifier')" :note="account || undefined" />
                <t-cell class="reference-value" title="Matrix ID" :note="id || undefined" :right-icon="pending ? copyLoading : copyable ? copyIcon : undefined" :hover="copyable && !pending" :aria-busy="pending" :aria-disabled="copyable && pending" :role="copyable ? 'button' : undefined" :tabindex="copyable ? 0 : undefined" :aria-label="copyable ? t('复制 Matrix ID ', 'Copy Matrix ID ') + id : undefined" @click="copy" @keydown="copyable && activate($event)" />
                <t-cell class="avatar-row" :title="t('账户头像', 'Account avatar')" :note="avatarNote" align="middle" />
            </t-cell-group>
        </t-list>
    </main>
</template>

<style scoped>
.avatar-row {
    align-items: center;
}
.avatar-row :deep(.avatar-note) {
    display: flex;
    gap: var(--td-spacer, 8px);
    align-items: center;
}
.avatar-row :deep(.avatar-note span) {
    color: var(--td-text-color-secondary);
}
</style>
