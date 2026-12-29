<template>
    <CdpSheet :title="resolveValue(config.title)" :busy="busy" :initial-height="50" :suspended="suspended || discard || Boolean(runtime.writeDialog.value)" form-sheet @cancel="requestClose" @confirm="form?.submit()">
        <CdpForm ref="form" :config="config" :embedded="!standalone" @saved="finish" />
    </CdpSheet>
    <CdpAccessibleDialog v-if="discard" :visible="true" :title="t('cdp.discardTitle')" :content="t('cdp.discardDescription')" :cancel-btn="t('cdp.keepEditing')" :confirm-btn="{ content: t('cdp.discard'), theme: 'danger' }" dismiss-on-overlay @cancel="discard = false" @confirm="finish" />
</template>

<script setup lang="ts">
import { computed, onScopeDispose, ref, useTemplateRef } from 'vue'
import CdpAccessibleDialog from '../components/CdpAccessibleDialog.vue'
import { resolveValue } from '../core/values'
import { useRuntime } from '../runtime/context'
import CdpSheet from '../widget/CdpSheet.vue'
import CdpForm from './CdpForm.vue'
import type { FormConfig } from './types'

const { standalone = false } = defineProps<{ config: FormConfig; standalone?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const runtime = useRuntime()
const t = runtime.adapters.value.translate
const form = useTemplateRef('form')
const busy = computed(() => form.value?.pending)
const discard = ref(false)
const suspended = computed(() => standalone ? runtime.formLayers.size > 0 : [...runtime.formLayers].at(-1) !== requestClose)
if (!standalone) runtime.formLayers.add(requestClose)
onScopeDispose(() => runtime.formLayers.delete(requestClose))

function requestClose() {
    if (busy.value) return
    if (discard.value) discard.value = false
    else if (form.value?.dirty) discard.value = true
    else finish()
}
function finish() {
    runtime.formLayers.delete(requestClose)
    form.value?.discard()
    emit('close')
}
</script>
