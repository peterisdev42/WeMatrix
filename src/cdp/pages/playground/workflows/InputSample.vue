<script setup lang="ts">
import { useWorkflowBack } from './navigation'
import { reactive, useTemplateRef } from 'vue'
import type { FormInstanceFunctions } from 'tdesign-mobile-vue'
import { CdpNavbarView } from '@/cdp'
import { CdpTextField as TextField } from '@/cdp'
import { limitError, nicknameError, useFieldError } from './fields'
import { record } from './adapter'
import { labels, sampleTitles as createSampleTitles, t } from './text'

const sampleTitles = createSampleTitles()

const draft = reactive({ nickname: '', password: '', limit: '0' })
const form = useTemplateRef<FormInstanceFunctions>('form')
const nickname = useFieldError(form, 'nickname', () => nicknameError(draft.nickname))
const limit = useFieldError(form, 'limit', () => limitError(draft.limit))
const backToDirectory = useWorkflowBack()
</script>

<template>
    <main class="reference-page">
        <CdpNavbarView :back="backToDirectory" :title="sampleTitles[2]!" :short-title="t('注册资料', 'Sign-up')" />
        <t-list class="reference-list">
            <t-form class="cdp-form-surface" ref="form" :data="draft" :label-width="0" show-error-message>
                <t-cell-group theme="card">
                    <TextField v-model="draft.nickname" name="nickname" error-id="nickname-error" :label="labels.nickname" :compact-label="t('昵称', 'Name')" :placeholder="labels.nicknamePlaceholder" :error="nickname.error.value" required @change="record('field.change', 'nickname'); nickname.change()" @blur="record('field.blur', 'nickname'); nickname.blur()" />
                    <TextField v-model="draft.password" name="password" error-id="password-error" :label="t('密码', 'Password')" :placeholder="t('请输入密码', 'Enter password')" kind="password" />
                    <TextField v-model="draft.limit" name="limit" error-id="limit-error" :label="labels.limit" :compact-label="t('人数上限', 'Limit')" :placeholder="t('请输入人数上限', 'Enter member limit')" :description="t('0 表示不限制。', '0 = no limit')" :error="limit.error.value" kind="number" required last @change="record('field.change', 'limit'); limit.change()" @blur="record('field.blur', 'limit'); limit.blur()" />
                </t-cell-group>
            </t-form>
        </t-list>
    </main>
</template>
