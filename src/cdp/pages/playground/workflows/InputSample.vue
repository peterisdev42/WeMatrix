<script setup lang="ts">
import { useDraftLeave, useWorkflowBack } from './navigation'
import { reactive, ref, useTemplateRef } from 'vue'
import type { FormInstanceFunctions } from 'tdesign-mobile-vue'
import { CdpAccessibleDialog, CdpNavbarView } from '@/cdp'
import DiscardDialog from './DiscardDialog.vue'
import { CdpTextField as TextField } from '@/cdp'
import { limitError, nicknameError, useFieldError } from './fields'
import { feedback, record, useRequest } from './adapter'
import { labels, sampleTitles as createSampleTitles, t } from './text'

const sampleTitles = createSampleTitles()

const initial = { nickname: '', password: '', limit: '0' }
const draft = reactive({ ...initial })
const { pending, send } = useRequest()
const registered = ref(false)
const rejected = ref(false)
let firstAttempt = true
const { asking, discard } = useDraftLeave(
    () => !registered.value && Object.keys(initial).some((key) => draft[key as keyof typeof initial] !== initial[key as keyof typeof initial]),
    () => pending.value,
)
const nicknameInput = useTemplateRef<InstanceType<typeof TextField>>('nicknameInput')
const passwordInput = useTemplateRef<InstanceType<typeof TextField>>('passwordInput')
const limitInput = useTemplateRef<InstanceType<typeof TextField>>('limitInput')
const form = useTemplateRef<FormInstanceFunctions>('form')
const nickname = useFieldError(form, 'nickname', () => nicknameError(draft.nickname))
const limit = useFieldError(form, 'limit', () => limitError(draft.limit))
const password = useFieldError(form, 'password', () => draft.password ? '' : t('请输入密码', 'Enter password'))
const backToDirectory = useWorkflowBack()

async function submit() {
    if (pending.value || asking.value || rejected.value || registered.value || [nicknameInput, passwordInput, limitInput].some((input) => input.value?.composing())) return
    const fields = [[nickname, nicknameInput], [password, passwordInput], [limit, limitInput]] as const
    const invalid = fields.map(([field, input]) => ({ valid: field.validate(), input })).find((field) => !field.valid)
    if (invalid) {
        invalid.input.value?.focus()
        return
    }
    const nicknameValue = draft.nickname.trim()
    const outcome = nicknameValue === 'reserved' ? 'business' : firstAttempt ? 'network' : 'ok'
    firstAttempt = false
    // The local request and its test driver never receive the password.
    const result = await send('register', { nickname: nicknameValue, limit: Number(draft.limit) }, outcome)
    if (result === 'ok') {
        draft.password = ''
        registered.value = true
    } else if (result === 'duplicate') {
        nickname.set(t('该昵称已被使用，请换一个昵称。', 'This nickname is in use. Choose another.'))
        nicknameInput.value?.focus()
    } else if (result === 'network') feedback()
    else if (result === 'business') rejected.value = true
}
</script>

<template>
    <main class="reference-page">
        <CdpNavbarView :back="backToDirectory" :title="sampleTitles[2]!" :short-title="t('注册资料', 'Sign-up')" :action="registered ? undefined : t('注册', 'Register')" :busy="pending" :inert="asking || rejected" @action="submit" />
        <t-list class="reference-list" :inert="asking || rejected">
            <t-cell-group v-if="registered" theme="card">
                <t-cell :title="t('示例注册成功', 'Sample registration complete')" :description="draft.nickname" />
            </t-cell-group>
            <t-form v-else class="cdp-form-surface" @submit="submit" ref="form" :data="draft" :label-width="0" show-error-message>
                <t-cell-group theme="card">
                    <TextField ref="nicknameInput" v-model="draft.nickname" :readonly="pending" @confirm="submit" name="nickname" error-id="nickname-error" :label="labels.nickname" :compact-label="t('昵称', 'Name')" :placeholder="labels.nicknamePlaceholder" :error="nickname.error.value" required @change="record('field.change', 'nickname'); nickname.change()" @blur="record('field.blur', 'nickname'); nickname.blur()" />
                    <TextField ref="passwordInput" v-model="draft.password" :readonly="pending" @confirm="submit" :error="password.error.value" error-id="password-error" required @change="password.change()" @blur="password.blur()" name="password" :label="t('密码', 'Password')" :placeholder="t('请输入密码', 'Enter password')" kind="password" />
                    <TextField ref="limitInput" v-model="draft.limit" :readonly="pending" @confirm="submit" name="limit" error-id="limit-error" :label="labels.limit" :compact-label="t('人数上限', 'Limit')" :placeholder="t('请输入人数上限', 'Enter member limit')" :description="t('0 表示不限制。', '0 = no limit')" :error="limit.error.value" kind="number" required last @change="record('field.change', 'limit'); limit.change()" @blur="record('field.blur', 'limit'); limit.blur()" />
                </t-cell-group>
            </t-form>
        </t-list>
        <CdpAccessibleDialog :visible="rejected" :title="t('暂时无法注册', 'Registration unavailable')" :content="t('此昵称暂不可用于注册，请更换昵称后重试。', 'Choose a different nickname and try again.')" :confirm-btn="labels.confirm" @cancel="rejected = false" @confirm="rejected = false" />
        <DiscardDialog v-model="asking" @discard="discard" />
    </main>
</template>
