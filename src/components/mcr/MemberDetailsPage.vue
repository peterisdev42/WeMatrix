<template>
    <div class="member-details" :data-member-id="member.id">
        <SettingsGroup>
            <div class="identity"><MemberIdentity :member="member" :self="self" /></div>
            <CellWidget :widget="{ id: 'membership', kind: 'readonly', labelKey: 'mcrIa.status', value: memberFilters.some((status) => status === member.membership) || member.membership === 'leave' ? $t('mcrIa.state.' + member.membership) : $t('mcrUi.unknown') }" />
        </SettingsGroup>
        <SettingsGroup v-if="actions.length">
            <div v-for="action in actions" :key="action.id" :data-capability="action.id">
                <CellWidget :widget="{ id: action.id, kind: 'editor', danger: action.danger, commit: 'controlled', label: action.label, value: undefined }" :disabled="pending" @begin="emit('select', action.id)" />
            </div>
        </SettingsGroup>
        <p v-else>{{ $t('mcrIa.noActions') }}</p>
    </div>
</template>

<script setup lang="ts">
import CellWidget from '@/widgets/CellWidget.vue'
import SettingsGroup from '@/components/SettingsGroup.vue'
import type { McrMember, ModerationCapability } from '@/mcr-ui/model'
import MemberIdentity from './MemberIdentity.vue'
import { memberFilters } from './member-view'

defineProps<{ member: McrMember; self: boolean; actions: readonly { id: ModerationCapability; label: string; danger?: boolean }[]; pending: boolean }>()
const emit = defineEmits<{ select: [id: ModerationCapability] }>()
</script>

<style scoped>
.member-details {
    overflow: auto;
    width: min(100%, 640px);
    margin-inline: auto;
    padding-block: 16px;
}
.identity,
p {
    padding: 12px 16px;
}
</style>
