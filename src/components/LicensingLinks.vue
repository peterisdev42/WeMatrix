<template>
    <template v-if="asRows">
        <SettingsRow :title="$t('licensing.license')" :description="$t('licensing.warranty')" note="AGPL-3.0-only" />
        <SettingsRow v-for="{ label, href } in links" :key="label" :title="$t(label)" :href="href ?? undefined" :description="href ? undefined : $t('licensing.preview')" />
    </template>
    <section v-else class="licensing-links" :aria-label="$t('licensing.openSourceLicenses')">
        <p>{{ $t('licensing.license') }}: AGPL-3.0-only</p>
        <p>{{ $t('licensing.warranty') }}</p>
        <ul>
            <li v-for="{ label, href } in links" :key="label">
                <a v-if="href" :href="href" target="_blank" rel="noopener noreferrer">{{ $t(label) }}</a>
                <template v-else>{{ $t('licensing.preview') }}</template>
            </li>
        </ul>
    </section>
</template>

<script setup lang="ts">
import { licensing } from 'virtual:wematrix-licensing'
import SettingsRow from './SettingsRow.vue'

defineProps<{ asRows?: boolean }>()

const links = [
    { label: 'licensing.source', href: licensing.source },
    { label: 'licensing.openSourceLicenses', href: licensing.license },
    { label: 'licensing.notices', href: licensing.notices },
    { label: 'licensing.commercial', href: licensing.commercial },
] as const
</script>

<style scoped>
.licensing-links {
    display: grid;
    gap: 8px;
    padding: 12px 16px;
    font-size: 14px;
    color: var(--td-text-color-secondary);
}
.licensing-links ul {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    padding: 0;
    list-style: none;
}
.licensing-links p,
.licensing-links ul {
    margin: 0;
}
.licensing-links a {
    color: var(--td-brand-color);
    text-decoration: underline;
}
</style>
