<template>
    <span class="member-identity">
        <DemoAvatar :image="member.avatarUrl" :text="name.replace(/^@/, '').slice(0, 1).toUpperCase()" shape="circle" size="36px" />
        <span class="member-identity__text">
            <strong
                >{{ name }}<template v-if="self"> · {{ $t('mcrIa.you') }}</template></strong
            >
            <small v-if="member.displayName && member.displayName !== member.id">{{ member.id }}</small>
        </span>
        <small class="member-identity__authority">{{ authority }}</small>
    </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/i18n'
import type { McrMember } from '@/mcr-ui/model'
import DemoAvatar from '@/components/DemoAvatar.vue'

const props = defineProps<{ member: Pick<McrMember, 'id' | 'displayName' | 'authority' | 'avatarUrl'>; self?: boolean }>()
const name = computed(() => props.member.displayName || props.member.id)
const authority = computed(() => (props.member.authority?.kind === 'creator' ? t('mcrIa.creator') : props.member.authority?.kind === 'power' ? t('mcrIa.power', { value: props.member.authority.value }) : t('mcrUi.unknown')))
</script>

<style scoped>
.member-identity {
    display: flex;
    gap: 10px;
    align-items: center;
    min-width: 0;
    text-align: start;
}
.member-identity__text {
    flex: 1;
    min-width: 0;
}
.member-identity__text > * {
    display: block;
    overflow-wrap: anywhere;
}
.member-identity__authority {
    max-width: 25%;
    overflow-wrap: anywhere;
    text-align: end;
}
small {
    color: var(--td-text-color-secondary);
}
</style>
