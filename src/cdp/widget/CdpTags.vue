<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import { Tag } from 'tdesign-mobile-vue'
import { t } from '@/i18n'
import CdpAccessibleDialog from '../components/CdpAccessibleDialog.vue'
import type { TagValue } from './types'

const props = defineProps<{ tags: readonly TagValue[]; label?: string }>()
const host = useTemplateRef('host')
const ruler = useTemplateRef('ruler')
const counter = useTemplateRef<HTMLElement>('counter')
const trigger = useTemplateRef('trigger')
const visibleCount = ref(props.tags.length)
const open = ref(false)
const extra = computed(() => props.tags.length - visibleCount.value)
let observer: ResizeObserver | undefined

function fit() {
    if (!host.value || !ruler.value || !counter.value) return
    const counterNode = counter.value
    const widths = Array.from(ruler.value.children).slice(0, -1).map((node) => node.getBoundingClientRect().width)
    const gap = parseFloat(getComputedStyle(ruler.value).columnGap) || 0
    const available = host.value.clientWidth
    if (!available) return
    const total = widths.reduce((sum, width) => sum + width, 0) + Math.max(0, widths.length - 1) * gap
    if (total <= available) {
        visibleCount.value = widths.length
        return
    }
    let used = 0
    visibleCount.value = 0
    for (const [index, width] of widths.entries()) {
        used += width + gap
        counterNode.textContent = '+' + (widths.length - index - 1)
        if (used + counterNode.getBoundingClientRect().width > available) break
        visibleCount.value++
    }
}
onMounted(() => {
    if (!host.value || !ruler.value || typeof ResizeObserver === 'undefined') return
    observer = new ResizeObserver(fit)
    observer.observe(host.value)
    observer.observe(ruler.value)
    fit()
})
watch(() => props.tags, fit, { flush: 'post' })
onUnmounted(() => observer?.disconnect())
function close() {
    open.value = false
    trigger.value?.focus({ preventScroll: true })
}
</script>

<template>
    <span ref="host" class="cdp-tags">
        <span class="cdp-tags__visible">
            <Tag v-for="(tag, index) in tags.slice(0, visibleCount)" :key="index" :theme="tag.theme" :content="tag.label" />
            <button v-if="extra > 0" ref="trigger" type="button" class="cdp-tags__overflow" :aria-label="t('cdp.moreTags', { count: extra })" @click.stop="open = true">+{{ extra }}</button>
        </span>
        <span ref="ruler" class="cdp-tags__ruler" aria-hidden="true" inert>
            <Tag v-for="(tag, index) in tags" :key="index" :theme="tag.theme" :content="tag.label" />
            <span ref="counter" class="cdp-tags__overflow" />
        </span>
        <CdpAccessibleDialog v-if="open" :visible="open" :title="label || t('cdp.tags')" :content="tags.map(({ label }) => label).join(' · ')" :confirm-btn="t('common.close')" dismiss-on-overlay @confirm="close" @cancel="close" />
    </span>
</template>

<style scoped>
.cdp-tags {
    position: relative;
    display: block;
    flex: 1;
    min-width: 0;
    overflow: hidden;
}
.cdp-tags__visible,
.cdp-tags__ruler {
    display: flex;
    align-items: center;
    gap: var(--td-spacer, 8px);
    white-space: nowrap;
}
.cdp-tags__visible > *,
.cdp-tags__ruler > * {
    flex: none;
}
.cdp-tags__ruler {
    position: absolute;
    inline-size: max-content;
    inset-block-start: 0;
    visibility: hidden;
}
.cdp-tags__overflow {
    display: inline-block;
    border: 0;
    border-radius: var(--td-radius-small, 3px);
    min-block-size: var(--td-line-height-body-large, 24px);
    padding-inline: 4px;
    font: inherit;
    color: var(--td-brand-color);
    background: var(--td-bg-color-secondarycontainer);
}
</style>
