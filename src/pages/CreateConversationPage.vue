<template>
    <PageForm v-model="values" :title="title" :submit-label="title" :fields="fields" :field-errors="fieldErrors" :error="error" :pending="pending" back @back="navigation.backTo(home)" @submit="submit" />
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { t } from '@/i18n'
import PageForm, { type PageFormField } from '@/components/PageForm.vue'
import { roomLocation } from '@/router'
import { useNavigation } from '@/router/navigation'
import { useMatrixStore } from '@/stores/matrix'
import type { CreateConversation } from '@/matrix/service'

type Field = 'name' | 'topic'

const props = defineProps<{ kind: CreateConversation['kind'] }>()
const matrix = useMatrixStore()
const navigation = useNavigation()
const home = computed(() => (props.kind === 'space' ? 'space' : 'message'))
const title = computed(() => t(props.kind === 'space' ? 'create.space' : 'create.room'))
const fields = computed<PageFormField<Field>[]>(() => [
    { id: 'name', label: t(props.kind === 'space' ? 'create.spaceName' : 'create.roomName'), placeholder: t(props.kind === 'space' ? 'create.spacePlaceholder' : 'create.roomPlaceholder'), maxlength: 64 },
    { id: 'topic', kind: 'textarea', label: t('create.optionalDescription'), placeholder: t('create.descriptionPlaceholder'), maxlength: 256 },
])
const values = shallowRef<Record<Field, string>>({ name: '', topic: '' })
const error = shallowRef('')
const pending = shallowRef(false)
const submitted = shallowRef(false)
const fieldErrors = computed(() => ({ name: submitted.value && !values.value.name.trim() ? t(props.kind === 'space' ? 'create.spaceRequired' : 'create.roomRequired') : undefined }))

async function submit() {
    if (pending.value) return
    submitted.value = true
    error.value = ''
    if (fieldErrors.value.name) return

    pending.value = true
    try {
        const result = await matrix.createConversation({ kind: props.kind, ...values.value })
        if (!result.ok) {
            error.value = result.error
            return
        }
        if (props.kind === 'space') {
            matrix.openSpace(result.value)
            navigation.backTo('space')
        } else {
            await navigation.router.replace(roomLocation(result.value))
        }
    } finally {
        pending.value = false
    }
}
</script>
