<script setup lang="ts">
import { h, ref, useTemplateRef, watch, type Component } from 'vue'
import { Navbar } from 'tdesign-mobile-vue'
import { ChevronLeftIcon } from 'tdesign-icons-vue-next'
import { t } from '@/i18n'
import CdpNavbarAction from './CdpNavbarAction.vue'

const props = defineProps<{ title: string; shortTitle?: string; action?: string; actionIcon?: Component; backLabel?: string; titleMaxLength?: number; busy?: boolean; disabled?: boolean; root?: boolean; back?: () => void }>()
const emit = defineEmits<{ action: [] }>()
const navbar = useTemplateRef('navbar')
const sideWidth = ref<number>()
watch([navbar, () => props.title], () => {
    const root = navbar.value?.$el as HTMLElement | undefined
    const title = root?.querySelector('.t-navbar__center-title')
    title?.setAttribute('role', 'heading')
    title?.setAttribute('aria-level', '1')
    title?.setAttribute('aria-label', props.title)
}, { flush: 'post' })
watch([navbar, () => props.action, () => props.root], (_, __, cleanup) => {
    const root = navbar.value?.$el as HTMLElement | undefined
    const sides = [...(root?.querySelectorAll<HTMLElement>('.t-navbar__left > button, .t-navbar__right > button') ?? [])]
    const resize = () => {
        const outerWidths = sides.map((button) => {
            const style = getComputedStyle(button.parentElement!)
            return Math.ceil(button.getBoundingClientRect().width + parseFloat(style.marginLeft) + parseFloat(style.marginRight))
        })
        sideWidth.value = Math.max(0, ...outerWidths)
    }
    resize()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(resize)
    sides.forEach((element) => observer.observe(element))
    cleanup(() => observer.disconnect())
}, { flush: 'post' })
const left = () => h(CdpNavbarAction, { icon: ChevronLeftIcon, label: props.backLabel ?? t('cdp.back'), onClick: props.back })
const adaptiveTitle = () => h('span', { class: 't-navbar__center-title', role: 'heading', 'aria-level': 1, 'aria-label': props.title }, [h('span', { class: 'reference-nav-full', 'aria-hidden': 'true' }, props.title), h('span', { class: 'reference-nav-short', 'aria-hidden': 'true' }, props.shortTitle)])
const right = () => props.action ? h(CdpNavbarAction, { label: props.action, icon: props.actionIcon, busy: props.busy, disabled: props.disabled, onClick: () => emit('action') }) : null
</script>

<template>
    <Navbar ref="navbar" class="reference-nav" :style="{ '--cdp-navbar-side': sideWidth === undefined ? undefined : sideWidth + 'px' }" :fixed="false" :title-max-length="titleMaxLength" :title="shortTitle && shortTitle !== title ? adaptiveTitle : title" :left="root ? undefined : left" :right="action ? right : undefined" />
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
    align-items: center;
    grid-template-columns: var(--cdp-navbar-side, 64px) minmax(0, 1fr) var(--cdp-navbar-side, 64px);
}
.reference-nav .t-navbar__left,
.reference-nav .t-navbar__right {
    position: static;
    grid-row: 1;
    align-items: center;
    min-width: 0;
}
.reference-nav .t-navbar__left {
    grid-column: 1;
}
.reference-nav .t-navbar__center {
    grid-column: 2;
    grid-row: 1;
    min-width: 0;
}
.reference-nav .t-navbar__right {
    grid-column: 3;
    justify-content: flex-end;
}
.reference-nav .t-navbar__center-title,
.reference-nav .cdp-navbar-action-label {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.reference-nav .t-navbar__right .cdp-navbar-action {
    max-width: 40cqi;
    flex-shrink: 0;
}
.reference-nav .cdp-navbar-action:focus-visible {
    outline: 2px solid var(--td-brand-color);
    outline-offset: -2px;
}
.reference-nav .reference-nav-short {
    display: none;
}
@container (width < 14em) {
    .reference-nav .reference-nav-full {
        display: none;
    }
    .reference-nav .reference-nav-short {
        display: inline;
    }
    .reference-nav .t-navbar__right {
        --td-button-medium-padding-horizontal: var(--td-spacer, 8px);
    }
    .reference-nav .t-navbar__right .cdp-navbar-action {
        max-width: calc(34cqi - var(--td-spacer-1, 12px));
    }
}
</style>
