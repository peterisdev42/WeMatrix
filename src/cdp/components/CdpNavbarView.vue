<script setup lang="ts">
import { h } from 'vue'
import { Button, Navbar } from 'tdesign-mobile-vue'
import { ChevronLeftIcon } from 'tdesign-icons-vue-next'
import { t } from '@/i18n'
import CdpNavbarAction from './CdpNavbarAction.vue'

const props = defineProps<{ title: string; shortTitle?: string; action?: string; busy?: boolean; disabled?: boolean; root?: boolean; back?: () => void }>()
const emit = defineEmits<{ action: [] }>()
const left = () => h(Button, { variant: 'text', shape: 'square', icon: () => h(ChevronLeftIcon), 'aria-label': t('cdp.back'), onClick: props.back })
const adaptiveTitle = () => h('span', { class: 't-navbar__center-title', role: 'heading', 'aria-level': 1, 'aria-label': props.title }, [h('span', { class: 'reference-nav-full', 'aria-hidden': 'true' }, props.title), h('span', { class: 'reference-nav-short', 'aria-hidden': 'true' }, props.shortTitle)])
const right = () => props.action ? h(CdpNavbarAction, { label: props.action, busy: props.busy, disabled: props.disabled, onClick: () => emit('action') }) : null
</script>

<template>
    <Navbar class="reference-nav" :fixed="false" :title="shortTitle && shortTitle !== title ? adaptiveTitle : title" :left="root ? undefined : left" :right="action ? right : undefined" />
</template>

<style>
.reference-nav {
    flex: none;
    container-type: inline-size;
    font-size: var(--td-font-size-body-large, 16px);
}
/* At larger text sizes the native absolute side actions can overlap the title. */
.reference-nav .t-navbar__content {
    display: grid;
    grid-template-columns: minmax(max-content, 1fr) minmax(0, auto) minmax(max-content, 1fr);
}
.reference-nav .t-navbar__left,
.reference-nav .t-navbar__right {
    position: static;
}
.reference-nav .t-navbar__left {
    grid-column: 1;
}
.reference-nav .t-navbar__center {
    grid-column: 2;
}
.reference-nav .t-navbar__right {
    grid-column: 3;
    justify-content: flex-end;
}
.reference-nav .reference-nav-short {
    display: none;
}
@container (width < 14em) {
    .reference-nav .t-navbar__content {
        grid-template-columns: auto minmax(0, 1fr) auto;
    }
    .reference-nav .reference-nav-full {
        display: none;
    }
    .reference-nav .reference-nav-short {
        display: inline;
    }
    .reference-nav .t-navbar__right {
        --td-button-medium-padding-horizontal: var(--td-spacer, 8px);
    }
}
</style>
