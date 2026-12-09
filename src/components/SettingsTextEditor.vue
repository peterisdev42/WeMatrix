<template>
    <label :aria-label="label">
        <t-textarea v-if="inputType === 'textarea'" v-model="model" :name="name" :placeholder="placeholder" :maxlength="maxlength" :disabled="disabled" bordered :autosize="{ minRows: 2, maxRows: 4 }" />
        <t-input v-else v-model="model" :type="inputType ?? 'text'" :inputmode="inputmode" :name="name" :placeholder="placeholder" :maxlength="maxlength" :disabled="disabled" :aria-invalid="invalid || undefined" @keydown.enter.prevent="emit('submit')" />
    </label>
</template>

<script setup lang="ts">
defineProps<{ label: string; name?: string; inputType?: 'password' | 'textarea'; inputmode?: 'text' | 'url' | 'decimal' | 'numeric'; placeholder?: string; maxlength?: number; disabled?: boolean; invalid?: boolean }>()
const model = defineModel<string>({ required: true })
const emit = defineEmits<{ submit: [] }>()
</script>
