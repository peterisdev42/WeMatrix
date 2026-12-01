<template>
    <component :is="icons[name]" :size="size" aria-hidden="true" />
</template>

<script setup lang="ts">
import { icons, type IconName } from '@/icons'

defineProps<{ name: IconName; size?: string }>()
</script>
