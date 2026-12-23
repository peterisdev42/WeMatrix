<script setup lang="ts">
import { computed, h, nextTick, ref, watch } from 'vue'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import { Avatar, Button, Cell, SwipeCell } from 'tdesign-mobile-vue'
import ReferenceDialog from '../ReferenceDialog.vue'
import ReferenceNav from '../ReferenceNav.vue'
import { activate, useLayer } from '../navigation'
import { feedback, fixture, record, useRequest } from '../adapter'
import { labels, people, sampleTitles, t } from '../text'

const members = ref(people.slice(0, 2))
const permissions = ref<string[]>(members.value.map((member) => member.id))
const opened = ref('')
const subject = ref('')
const route = useRoute()
const router = useRouter()
const details = computed(() => members.value.find((member) => member.id === route.query.member))
const { pending, send, abort } = useRequest()
const memberRow = (id: string) => document.querySelector<HTMLElement>('[data-member="' + id + '"]')
const { layer, open, close } = useLayer(
    () => pending.value,
    () => memberRow(subject.value) ?? document.querySelector<HTMLElement>('.reference-nav button'),
)
const target = computed(() => members.value.find((member) => member.id === subject.value))
const removeTitle = computed(() => (target.value ? t('移除「' + target.value.label + '」', 'Remove ' + target.value.label) : removeText))
const removeText = t('移除成员', 'Remove member')
let dragEnded = -Infinity
let rowOpener = ''

fixture<string[]>('member-permissions', (next) => {
    permissions.value = next
    if (!next.includes(opened.value)) opened.value = ''
    if (subject.value && !next.includes(subject.value)) {
        abort()
        close(true)
    }
})
watch(details, (next, previous) => {
    if (!next && previous && rowOpener)
        void nextTick(() => {
            document.querySelector<HTMLElement>('[data-member="' + rowOpener + '"]')?.focus({ preventScroll: true })
        })
})
onBeforeRouteUpdate((to, from) => {
    if (pending.value && to.query.member !== from.query.member) return false
})

function row(id: string) {
    if (layer.value || performance.now() - dragEnded < 250 || details.value) return
    if (opened.value) {
        opened.value = ''
        return
    }
    rowOpener = id
    record('member.navigate', id)
    void router.push({ query: { member: id } })
}

function confirmRemove(id: string, trigger?: EventTarget | null) {
    if (layer.value || !permissions.value.includes(id) || pending.value) return
    opened.value = ''
    subject.value = id
    void open('remove', memberRow(id) ?? trigger)
}

async function remove() {
    const id = subject.value
    if (!permissions.value.includes(id) || pending.value) return
    const outcome = await send('remove-member', id)
    if (outcome === 'ok' && permissions.value.includes(id)) {
        members.value = members.value.filter((member) => member.id !== id)
        close()
    } else if (outcome !== 'aborted') feedback()
}

function handleKeys(event: KeyboardEvent, id: string) {
    if (event.key === 'ArrowLeft' && permissions.value.includes(id)) {
        event.preventDefault()
        opened.value = id
    } else if (event.key === 'Escape' || event.key === 'ArrowRight') {
        opened.value = ''
    } else activate(event)
}
function cell(member: (typeof people)[number]) {
    return h(Cell, {
        key: member.id,
        title: member.label,
        description: member.description,
        arrow: true,
        hover: true,
        align: 'middle',
        role: 'button',
        tabindex: 0,
        image: () => h(Avatar, { size: 'medium', shape: 'round' }, { default: () => member.label.slice(0, 1) }),
        onPointerdown: () => {
            dragEnded = -Infinity
        },
        'data-member': member.id,
        'aria-label': member.label + ' · ' + member.description,
        onClick: () => row(member.id),
        onKeydown: (event: KeyboardEvent) => handleKeys(event, member.id),
    })
}
function swipe(member: (typeof people)[number]) {
    if (!permissions.value.includes(member.id)) return cell(member)
    return h(SwipeCell, {
        key: member.id,
        opened: opened.value === member.id,
        onChange: (side) => {
            record('member.swipe', side || 'closed')
            if (side === 'right') opened.value = member.id
            else if (opened.value === member.id) opened.value = ''
        },
        onDragend: () => {
            dragEnded = performance.now()
        },
        right: () =>
            h(Button, {
                theme: 'danger',
                class: 'swipe-remove',
                content: removeText,
                tabindex: opened.value === member.id ? 0 : -1,
                'aria-hidden': opened.value !== member.id,
                onClick: (event: MouseEvent) => confirmRemove(member.id, event.currentTarget),
            }),
        content: () => cell(member),
    })
}
const MemberRows = () => members.value.map(swipe)
</script>

<template>
    <main class="reference-page" @pointerdown.capture="!($event.target as HTMLElement).closest('.t-swipe-cell') && (opened = '')">
        <ReferenceNav :inert="Boolean(layer)" :title="details?.label ?? sampleTitles[9]!" />
        <t-list class="reference-list" :inert="Boolean(layer)" @scroll="opened = ''">
            <template v-if="details">
                <t-cell-group theme="card">
                    <t-cell :title="t('成员角色', 'Member role')" :note="details.description" />
                </t-cell-group>
                <t-cell-group v-if="permissions.includes(details.id)" theme="card">
                    <t-cell class="remove-cell" :title="removeText" hover role="button" tabindex="0" @click="confirmRemove(details.id, $event.e.currentTarget)" @keydown="activate" />
                </t-cell-group>
            </template>
            <t-cell-group v-else-if="members.length" theme="card" :title="t('房间成员', 'Room members')">
                <MemberRows />
            </t-cell-group>
            <t-empty v-else :description="t('暂无成员', 'No room members')" />
        </t-list>
        <ReferenceDialog :visible="layer === 'remove'" :title="removeTitle" :busy="pending" :content="t('该成员将失去访问此房间的权限。', 'This member will lose access to the room.')" :cancel-btn="{ content: labels.cancel, disabled: pending }" :confirm-btn="{ content: t('移除', 'Remove'), theme: 'danger', loading: pending }" @cancel="close()" @confirm="remove" />
    </main>
</template>

<style>
.swipe-remove.t-button {
    height: 100%;
    border-radius: 0;
}
.remove-cell .t-cell__title-text {
    color: var(--td-error-color);
}
</style>
