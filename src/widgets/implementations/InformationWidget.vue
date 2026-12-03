<template>
    <Text v-if="config.widget === 'display-text'">{{ summary }}</Text>
    <div v-else-if="config.widget === 'copyable-text'" class="widget-information">
        <span>{{ config.value }}</span>
        <Button v-if="enabled && config.value !== undefined" variant="text" @click="emit('copy', config.value)">{{ $t('widgets.copy') }}</Button>
    </div>
    <div v-else-if="config.widget === 'secret-text'" class="widget-information">
        <span>{{ shown && enabled ? config.value : '••••••' }}</span>
        <Button v-if="enabled" variant="text" :aria-pressed="shown" @click="shown = !shown">{{ $t(shown ? 'widgets.hide' : 'widgets.show') }}</Button>
    </div>
    <Tag v-else-if="config.widget === 'status' && config.value" variant="light" :theme="config.value.tone === 'info' ? 'primary' : config.value.tone === 'error' ? 'danger' : config.value.tone">{{ config.value.label }}</Tag>
    <div v-else-if="config.widget === 'tag'" class="widget-information">
        <Tag v-for="(item, index) in tags" :key="index">{{ item }}</Tag>
    </div>
    <template v-else-if="config.widget === 'badge'">
        <Badge v-if="typeof config.value === 'number'" :count="config.value" :show-zero="true" />
        <Tag v-else-if="config.value" variant="light" :theme="config.value.status === 'error' ? 'danger' : config.value.status === 'info' ? 'primary' : config.value.status">{{ config.value.label }}</Tag>
    </template>
    <Avatar v-else-if="config.widget === 'avatar' && config.value" :image="config.value.src" :alt="config.value.label">{{ config.value.label }}</Avatar>
    <AvatarGroup v-else-if="config.widget === 'avatar-group'" :max="3">
        <Avatar v-for="(item, index) in config.value" :key="index" :image="item.src" :alt="item.label">{{ item.label }}</Avatar>
    </AvatarGroup>
    <div v-else-if="config.widget === 'profile' && config.value" class="widget-information">
        <Avatar :image="config.value.avatar.src" :alt="config.value.avatar.label">{{ config.value.avatar.label }}</Avatar>
        <div>
            <strong>{{ config.value.title }}</strong
            ><br />{{ config.value.subtitle }}
        </div>
    </div>
    <Image v-else-if="config.widget === 'image' && config.value" :src="config.value.src" :alt="config.value.label" width="96" height="72">
        <template #error>{{ config.value.label }}</template>
    </Image>
    <div v-else-if="config.widget === 'image-gallery'" class="widget-information">
        <button v-for="(item, index) in gallery" :key="index" type="button" class="widget-image-button" :disabled="!enabled" :aria-label="item.label" @click="viewer = index">
            <Image class="widget-image-thumbnail" :src="item.src" alt="" width="72" height="72" />
        </button>
        <span v-if="!gallery.length">{{ $t('widgets.empty') }}</span>
        <ImageViewer v-if="viewer !== undefined" :visible="true" show-index :images="gallery.flatMap((item) => (item.src ? [item.src] : []))" :index="viewer" @close="viewer = undefined" />
    </div>
    <div v-else-if="config.widget === 'progress' && config.combo.layout === 'expanded'">
        <Progress :percentage="progress.percentage" :status="progress.status" />
        <span v-if="progress.label">{{ progress.label }}</span>
    </div>
    <span v-else-if="config.widget === 'progress'">{{ progress.percentage }}% {{ progress.label }}</span>
    <div v-else-if="config.widget === 'qrcode' && config.value" role="img" :aria-label="config.label"><QRCode :value="config.value" :size="144" /></div>
    <CountDown v-else-if="config.widget === 'countdown' && config.value !== undefined" :time="countdown" />
    <dl v-else-if="config.widget === 'key-value-list'">
        <div v-for="item in config.value" :key="item.id">
            <dt>{{ item.key }}</dt>
            <dd>{{ item.value }}</dd>
        </div>
    </dl>
    <div v-else-if="config.widget === 'table'" class="widget-table" tabindex="0" role="region" :aria-label="config.label">
        <Table :columns="columns" :data="rows" row-key="id" />
    </div>
    <Result v-else-if="config.widget === 'result' && config.value" :title="config.value.label" :theme="config.value.tone === 'info' ? 'default' : config.value.tone" />
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Avatar, AvatarGroup, Badge, Button, CountDown, Image, ImageViewer, Progress, QRCode, Result, Table, Tag, Text } from 'tdesign-mobile-vue'
import { useI18n } from 'vue-i18n'
import type { WidgetConfig } from '../core/registry'
const props = defineProps<{ config: WidgetConfig; enabled: boolean }>()
const emit = defineEmits<{ copy: [value: string] }>()
const { locale } = useI18n()
const shown = shallowRef(false)
const viewer = shallowRef<number>()
const gallery = computed(() => (props.config.widget === 'image-gallery' ? (props.config.value ?? []).filter((item) => item.src) : []))
const tags = computed(() => {
    if (props.config.widget !== 'tag' || props.config.value === undefined) return []
    return Array.isArray(props.config.value) ? props.config.value : [props.config.value]
})
const progress = computed(() => {
    const value = props.config.widget === 'progress' ? props.config.value : undefined
    return typeof value === 'object' ? value : { percentage: typeof value === 'number' ? value : 0, status: undefined, label: undefined }
})
const countdown = computed(() => {
    const value = props.config.widget === 'countdown' ? props.config.value : undefined
    return typeof value === 'object' ? Math.max(0, Date.parse(value.end) - Date.now()) : typeof value === 'number' ? value : 0
})
const summary = computed(() => {
    if (props.config.widget !== 'display-text') return ''
    const {
        value,
        props: { format },
    } = props.config
    if (format === 'number' && typeof value === 'number') return new Intl.NumberFormat(locale.value).format(value)
    if ((format === 'date' || format === 'datetime') && typeof value === 'string' && Number.isFinite(Date.parse(value))) {
        return new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeStyle: format === 'datetime' ? 'short' : undefined, timeZone: 'UTC' }).format(new Date(value))
    }
    return value
})
const columns = computed(() => (props.config.widget === 'table' ? (props.config.value?.columns ?? []).map((title, index) => ({ title, colKey: 'col' + index })) : []))
const rows = computed(() =>
    props.config.widget === 'table'
        ? (props.config.value?.rows ?? []).map((row, index) => ({
              id: index,
              ...Object.fromEntries(row.map((item, column) => ['col' + column, item])),
          }))
        : [],
)
</script>

<style scoped>
.widget-information {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    overflow-wrap: anywhere;
}
.widget-image-button {
    display: inline-grid;
    place-items: center;
    min-width: 72px;
    min-height: 72px;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 8px;
    overflow: hidden;
    background: var(--surface);
}
.widget-image-thumbnail {
    pointer-events: none;
}
.widget-table {
    overflow-x: auto;
}
dl {
    margin: 0;
}
dl > div {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
}
dd {
    margin: 0;
    overflow-wrap: anywhere;
}
</style>
