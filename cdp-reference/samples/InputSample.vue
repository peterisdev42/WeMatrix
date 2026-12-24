<script setup lang="ts">
import { reactive, useTemplateRef } from 'vue'
import type { FormInstanceFunctions } from 'tdesign-mobile-vue'
import ReferenceNav from '../ReferenceNav.vue'
import TextField from '../TextField.vue'
import { limitError, nicknameError, useFieldError } from '../fields'
import { labels, sampleTitles, t } from '../text'

const draft = reactive({ nickname: '', password: '', limit: '0' })
const form = useTemplateRef<FormInstanceFunctions>('form')
const nickname = useFieldError(form, 'nickname', () => nicknameError(draft.nickname))
const limit = useFieldError(form, 'limit', () => limitError(draft.limit))
</script>

<template>
    <main class="reference-page">
        <ReferenceNav :title="sampleTitles[2]!" :short-title="t('注册资料', 'Sign-up')" />
        <t-list class="reference-list">
            <t-form ref="form" :data="draft" :label-width="0" show-error-message>
                <t-cell-group theme="card">
                    <TextField v-model="draft.nickname" name="nickname" :label="labels.nickname" :compact-label="t('昵称', 'Name')" :placeholder="labels.nicknamePlaceholder" :error="nickname.error.value" required @change="nickname.change" @blur="nickname.blur" />
                    <TextField v-model="draft.password" name="password" :label="t('密码', 'Password')" :placeholder="t('请输入密码', 'Enter password')" kind="password" />
                    <TextField v-model="draft.limit" name="limit" :label="labels.limit" :compact-label="t('人数上限', 'Limit')" :placeholder="t('请输入人数上限', 'Enter member limit')" :description="t('0 表示不限制。', '0 = no limit')" :error="limit.error.value" kind="number" required last @change="limit.change" @blur="limit.blur" />
                </t-cell-group>
            </t-form>
        </t-list>
    </main>
</template>
