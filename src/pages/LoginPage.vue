<template>
    <PageForm v-model="values" :title="$t('login.title')" :form-label="$t('login.form')" :submit-label="$t('login.submit')" :fields="fields" :field-errors="fieldErrors" :error="serviceError" :pending="matrix.pendingActions > 0" @blur="touched[$event] = true" @submit="signIn">
        <template #footer>
            <t-button type="button" variant="text" size="small" :lang="nextLanguage.value" @click="setLocale(nextLanguage.value)">{{ nextLanguage.label }}</t-button>
            <LicensingLinks />
        </template>
    </PageForm>
</template>

<script setup lang="ts">
import LicensingLinks from '@/components/LicensingLinks.vue'
import { languageOptions, locale, setLocale, t } from '@/i18n'
import { computed, reactive, shallowRef } from 'vue'
import PageForm, { type PageFormField } from '@/components/PageForm.vue'
import { validateLogin, type LoginField } from '@/matrix/login'
import { useMatrixStore } from '@/stores/matrix'
import { useNavigation } from '@/router/navigation'

const matrix = useMatrixStore()
const navigation = useNavigation()
const nextLanguage = computed(() => (locale.value === 'zh-CN' ? languageOptions[1] : languageOptions[0]))
const values = shallowRef<Record<LoginField, string>>({ homeserver: '', account: '', password: '' })
const fields = computed<readonly PageFormField<LoginField>[]>(() => [
    { id: 'homeserver', label: 'Homeserver URL', placeholder: 'matrix.example', inputmode: 'url', spellCheck: false },
    { id: 'account', name: 'username', label: t('login.account'), placeholder: '@demo', spellCheck: false },
    { id: 'password', kind: 'password', label: t('login.password'), placeholder: t('login.passwordPlaceholder') },
])
const serviceError = shallowRef('')
const touched = reactive({ homeserver: false, account: false, password: false })
const validation = computed(() => validateLogin(values.value.account, values.value.homeserver, values.value.password))
const fieldErrors = computed(() => {
    const errors: Partial<Record<LoginField, string>> = {}
    for (const { id } of fields.value) {
        if (touched[id]) errors[id] = validation.value.errors?.[id]
    }
    return errors
})

async function signIn() {
    if (matrix.pendingActions) return
    Object.assign(touched, { homeserver: true, account: true, password: true })
    const result = validation.value
    if (!result.session) return
    serviceError.value = ''
    const login = await matrix.signIn({
        baseUrl: result.session.homeserver,
        request: { type: 'm.login.password', identifier: { type: 'm.id.user', user: values.value.account.trim() }, password: values.value.password },
    })
    if (!login.ok) {
        serviceError.value = login.error
        return
    }
    values.value = { ...values.value, password: '' }
    await navigation.replaceRoot('message')
}
</script>
