<template>
    <WidgetPlayground v-if="fixture" :widget="fixture[0]" :initial-combo="fixture[1]" :page-request="pageRequest" @open-page="emit('openPage', $event)" @close-page="emit('closePage', $event)" />
    <WidgetCellGroup v-else-if="demo === 'cells'"><WidgetPlayground widget="display-text" compact /></WidgetCellGroup>
    <Form v-else-if="demo === 'form'" :data="{ text }" @submit="shown = true">
        <FormItem :label="$t('widgets.label')" name="text"><Input :value="text" @change="text = String($event)" /></FormItem>
        <Button type="submit">{{ $t('widgets.submit') }}</Button
        ><output v-if="shown">{{ text }}</output>
    </Form>
    <List v-else-if="demo === 'list'"
        ><p v-for="item in rows.slice(0, 4)" :key="item.id">{{ item.id }}</p></List
    >
    <div v-else-if="demo === 'virtual-list'" class="widget-virtual">
        <VirtualList :rows="rows" :label="$t('widgets.infrastructure.virtual-list')" :estimate="44"
            ><template #default="{ row }"
                ><p>{{ row.id }}</p></template
            ></VirtualList
        >
    </div>
    <Collapse v-else-if="demo === 'collapse'"
        ><CollapsePanel value="a" :header="$t('widgets.preview')">{{ $t('widgets.sample') }}</CollapsePanel></Collapse
    >
    <Divider v-else-if="demo === 'divider'">{{ $t('widgets.sample') }}</Divider>
    <Grid v-else-if="demo === 'grid'" :column="3"><GridItem v-for="item in ['A', 'B', 'C']" :key="item" :text="item" /></Grid>
    <div v-else-if="demo === 'stack'" class="widget-stack"><Button variant="outline">A</Button><Button variant="outline">B</Button></div>
    <Tabs v-else-if="demo === 'tabs'" :value="current" @change="current = String($event)"
        ><TabPanel v-for="item in ['a', 'b']" :key="item" :value="item" :label="item.toUpperCase()">{{ item }}</TabPanel></Tabs
    >
    <SideBar v-else-if="demo === 'sidebar'" :value="current" @change="current = String($event)"><SideBarItem v-for="item in ['a', 'b']" :key="item" :value="item" :label="item.toUpperCase()" /></SideBar>
    <Steps v-else-if="demo === 'steps'" :current="1"><StepItem v-for="item in ['A', 'B', 'C']" :key="item" :title="item" /></Steps>
    <div v-else-if="demo === 'sticky'" class="widget-virtual">
        <Sticky><NoticeBar visible :content="$t('widgets.sample')" /></Sticky>
        <p v-for="row in rows" :key="row.id">{{ row.id }}</p>
    </div>
    <Footer v-else-if="demo === 'footer'" text="WeMatrix" />
    <DropdownMenu v-else-if="demo === 'dropdown'"
        ><DropdownItem
            :value="current"
            :options="[
                { value: 'a', label: 'A' },
                { value: 'b', label: 'B' },
            ]"
            @change="current = String($event)"
    /></DropdownMenu>
    <Popover v-else-if="demo === 'popover' || demo === 'explanation'" :content="$t('widgets.sample')" trigger="click"
        ><Button>{{ $t('widgets.preview') }}</Button></Popover
    >
    <NoticeBar v-else-if="demo === 'notice'" visible :content="$t('widgets.warning')" theme="warning" />
    <Button v-else-if="demo === 'message'" @click="MessagePlugin.info({ content: t('widgets.sample') })">{{ $t('widgets.preview') }}</Button>
    <Button v-else-if="demo === 'toast'" @click="ToastPlugin({ message: t('widgets.sample') })">{{ $t('widgets.preview') }}</Button>
    <Loading v-else-if="demo === 'loading'" :text="$t('widgets.loading')" />
    <Skeleton v-else-if="demo === 'skeleton'" theme="paragraph" />
    <Empty v-else-if="demo === 'empty'" :description="$t('widgets.empty')" />
    <WidgetPlayground v-else-if="demo === 'result' || demo === 'progress'" :widget="demo" compact />
    <template v-else-if="demo === 'overlay'">
        <Button @click="shown = true">{{ $t('widgets.preview') }}</Button>
        <Overlay :visible="shown" @click="shown = false"
            ><Button @click="shown = false">{{ $t('widgets.cancel') }}</Button></Overlay
        >
    </template>

    <p v-else-if="demo === 'inline-feedback'" role="status">{{ $t('widgets.warning') }}</p>
    <p v-else>{{ $t('widgets.sample') }}</p>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Button, Collapse, CollapsePanel, Divider, DropdownItem, DropdownMenu, Empty, Footer, Form, FormItem, Grid, GridItem, Input, List, Loading, MessagePlugin, NoticeBar, Overlay, Popover, SideBar, SideBarItem, Skeleton, StepItem, Steps, Sticky, TabPanel, Tabs, ToastPlugin } from 'tdesign-mobile-vue'
import { useI18n } from 'vue-i18n'
import VirtualList from '@/components/VirtualList.vue'
import { WidgetCellGroup } from '..'
import WidgetPlayground from './WidgetPlayground.vue'
import type { WidgetId } from '../core/registry'
const props = defineProps<{ demo: string; pageRequest?: string }>()
const emit = defineEmits<{ openPage: [id: string]; closePage: [id: string] }>()
const { t } = useI18n()
const shown = shallowRef(false)
const text = shallowRef('')
const current = shallowRef('a')
const rows = Array.from({ length: 80 }, (_, index) => ({ id: String(index + 1) }))
const presentation: Record<string, readonly [WidgetId, number]> = {
    inline: ['switch', 0],
    cell: ['display-text', 0],
    expanded: ['textarea', 0],
    dialog: ['text', 0],
    sheet: ['multi-select', 0],
    'action-sheet': ['single-select', 0],
    wheel: ['single-select', 1],
    page: ['text', 4],
    native: ['file-picker', 0],
    confirmation: ['action', 0],
}
const fixture = computed(() => presentation[props.demo])
</script>

<style scoped>
.widget-virtual {
    height: 180px;
    overflow: auto;
}
.widget-stack {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
}
</style>
