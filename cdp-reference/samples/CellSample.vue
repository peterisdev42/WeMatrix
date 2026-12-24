<script setup lang="ts">
import { computed, h, ref } from 'vue'
import { Avatar, Loading } from 'tdesign-mobile-vue'
import { CopyIcon } from 'tdesign-icons-vue-next'
import ReferenceNav from '../ReferenceNav.vue'
import { activate } from '../navigation'
import { feedback, fixture, useRequest } from '../adapter'
import { matrixId, sampleTitles, t } from '../text'
import avatarUrl from '../avatar.svg'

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
    try {
        if (result !== 'ok') throw new Error('copy rejected')
        if (!window.cdpReferenceDriver) await navigator.clipboard.writeText(value)
        feedback(t('已复制 Matrix ID', 'Matrix ID copied'))
    } catch {
        feedback(t('无法复制 Matrix ID', 'Could not copy Matrix ID'))
    }
}
</script>

<template>
    <main class="reference-page">
        <ReferenceNav :title="sampleTitles[0]!" />
        <t-list class="reference-list">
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
