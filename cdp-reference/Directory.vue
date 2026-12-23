<script setup lang="ts">
import { useRouter } from 'vue-router'
import ReferenceNav from './ReferenceNav.vue'
import { activate } from './navigation'
import { sampleTitles, t } from './text'

const router = useRouter()
const path = (index: number) => '/r' + String(index + 1).padStart(2, '0')
</script>

<template>
    <main class="reference-page">
        <ReferenceNav title="WeMatrix CDP" root />
        <t-list class="reference-list">
            <t-cell-group theme="card" :title="t('参考实现', 'Reference implementations')">
                <t-cell v-for="(title, index) in sampleTitles" :key="title" :title="title" arrow hover role="link" tabindex="0" @click="router.push(path(index))" @keydown="activate" />
            </t-cell-group>
            <t-cell-group theme="card" :title="t('TDesign 原生对照', 'Native TDesign comparisons')">
                <t-cell v-for="(title, index) in sampleTitles" :key="title" :title="title" arrow hover role="link" tabindex="0" @click="router.push('/native' + path(index))" @keydown="activate" />
            </t-cell-group>
        </t-list>
    </main>
</template>
