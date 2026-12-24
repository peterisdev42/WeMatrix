<script setup lang="ts">
import { h } from 'vue'
import { Button, Navbar } from 'tdesign-mobile-vue'
import { ChevronLeftIcon } from 'tdesign-icons-vue-next'
import { useRouter } from 'vue-router'
import { labels } from './text'

const props = defineProps<{ title: string; shortTitle?: string; action?: string; busy?: boolean; disabled?: boolean; root?: boolean; back?: () => void }>()
const emit = defineEmits<{ action: [] }>()
const router = useRouter()

function back() {
    if (props.back) props.back()
    else if (router.options.history.state.back) router.back()
    else void router.replace('/')
}

const left = () => h(Button, { variant: 'text', shape: 'square', icon: () => h(ChevronLeftIcon), 'aria-label': labels.back, onClick: back })
const adaptiveTitle = () => h('span', { class: 't-navbar__center-title', role: 'heading', 'aria-level': 1, 'aria-label': props.title }, [h('span', { class: 'reference-nav-full', 'aria-hidden': 'true' }, props.title), h('span', { class: 'reference-nav-short', 'aria-hidden': 'true' }, props.shortTitle)])
const right = () =>
    h(Button, {
        variant: 'text',
        theme: 'primary',
        content: props.action,
        loading: props.busy,
        disabled: props.disabled,
        'aria-busy': props.busy,
        onClick: () => emit('action'),
    })
</script>

<template>
    <Navbar class="reference-nav" :fixed="false" :title="shortTitle && shortTitle !== title ? adaptiveTitle : title" :left="root ? undefined : left" :right="action ? right : undefined" />
</template>
