<script setup lang="ts">
import { CdpAccessibleDialog } from '@/cdp'
import { t } from './text'

const visible = defineModel<boolean>({ required: true })
const emit = defineEmits<{ discard: [] }>()
</script>

<template>
    <CdpAccessibleDialog :visible="visible" @cancel="visible = false" :title="t('放弃未保存的修改？', 'Discard unsaved changes?')" :cancel-btn="t('继续编辑', 'Keep editing')" :confirm-btn="t('放弃修改', 'Discard changes')" @confirm="emit('discard')" />
</template>
