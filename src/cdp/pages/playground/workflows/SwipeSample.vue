<script setup lang="ts">
import { computed, h, nextTick, ref, watch } from 'vue'
import { useNavigation } from '@/router/navigation'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import { Button, SwipeCell, type ActionSheetTriggerSource } from 'tdesign-mobile-vue'
import { EllipsisIcon } from 'tdesign-icons-vue-next'
import { CdpAccessibleDialog } from '@/cdp'
import { CdpNavbarView, CdpCell } from '@/cdp'
import WorkflowPageTransition from './WorkflowPageTransition.vue'
import { activate, useLayer, useWorkflowBack } from './navigation'
import { feedback, fixture, record, useRequest } from './adapter'
import { labels, people as createPeople, sampleTitles as createSampleTitles, t } from './text'

const sampleTitles = createSampleTitles()
const people = createPeople()

const members = ref(people.slice(0, 2))
const permissions = ref<string[]>(members.value.map((member) => member.id))
const opened = ref('')
const subject = ref('')
const subjectName = ref('')
const route = useRoute()
const router = useRouter()
const navigation = useNavigation()
const details = computed(() => members.value.find((member) => member.id === route.query.member))
const { pending, send, abort } = useRequest()
const memberRow = (id: string) => document.querySelector<HTMLElement>('.reference-page:not([inert]) [data-member="' + id + '"]')
const { layer, open, close } = useLayer(
    () => pending.value,
    () => memberRow(subject.value) ?? document.querySelector<HTMLElement>('.reference-nav button'),
)
const removeTitle = computed(() => (subjectName.value ? t('移除「' + subjectName.value + '」', 'Remove ' + subjectName.value) : removeText))
const removeText = t('移除成员', 'Remove member')
const shortRemove = t('移除', 'Remove')
const moreText = t('更多操作', 'More actions')
const actionsTitle = computed(() => (subjectName.value ? t(subjectName.value + '的成员操作', 'Actions for ' + subjectName.value) : moreText))
let dragEnded = -Infinity
let rowOpener = ''
let returnAfterRemoval = false

fixture<string[]>('member-permissions', (next) => {
    permissions.value = next
    if (!next.includes(opened.value)) opened.value = ''
    if (subject.value && !next.includes(subject.value)) {
        abort()
        close(true)
    }
})
watch(() => route.query.member, (next, previous) => {
    if (!next && previous) void nextTick(() => {
        const fallback = document.querySelector<HTMLElement>('.reference-page:not([inert]) .reference-nav button')
        ;(memberRow(rowOpener) ?? fallback)?.focus({ preventScroll: true })
    })
})
watch(layer, (current, previous) => {
    if (current || previous !== 'remove' || !returnAfterRemoval) return
    returnAfterRemoval = false
    const prior = router.options.history.state.back
    const priorRoute = typeof prior === 'string' ? router.resolve(prior) : undefined
    if (priorRoute?.path === route.path && !priorRoute.query.member) router.back()
    else void router.replace({ query: { ...route.query, member: undefined } })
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
    void router.push({ query: { ...route.query, member: id } })
}

function openMemberLayer(id: string, name: 'remove' | 'actions', trigger?: EventTarget | null) {
    if (layer.value || !permissions.value.includes(id) || pending.value) return
    opened.value = ''
    subject.value = id
    subjectName.value = members.value.find((member) => member.id === id)?.label ?? ''
    void open(name, memberRow(id) ?? trigger)
}

function chooseRemove() {
    if (permissions.value.includes(subject.value)) void router.replace({ query: { ...route.query, layer: 'remove' } })
}
function closeActions(context: ActionSheetTriggerSource | { trigger: string }) {
    if ((typeof context === 'string' ? context : context.trigger) === 'overlay') close()
}
function focusActions() {
    document.querySelector<HTMLElement>('.member-actions .t-action-sheet__list-item')?.focus({ preventScroll: true })
}

async function remove() {
    const id = subject.value
    if (!permissions.value.includes(id) || pending.value) return
    const outcome = await send('remove-member', id)
    if (outcome === 'ok' && permissions.value.includes(id)) {
        returnAfterRemoval = details.value?.id === id
        members.value = members.value.filter((member) => member.id !== id)
        close()
    } else if (outcome !== 'aborted') feedback(labels.failure, 'top')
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
    return h(CdpCell, {
        key: member.id,
        title: member.label,
        description: member.description,
        arrow: true,
        interactive: true,
        avatar: { fallback: member.label.slice(0, 1) },
        onPointerdown: () => {
            dragEnded = -Infinity
        },
        'data-member': member.id,
        'aria-label': member.label + ' · ' + member.description,
        onActivate: () => row(member.id),
        onKeydownCapture: (event: KeyboardEvent) => {
            if (event.key.startsWith('Arrow') || event.key === 'Escape') handleKeys(event, member.id)
        },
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
            h('div', { class: 'member-swipe-actions' }, [
                h(Button, {
                    theme: 'danger',
                    class: 'swipe-remove',
                    content: shortRemove,
                    'aria-label': removeText,
                    tabindex: opened.value === member.id ? 0 : -1,
                    'aria-hidden': opened.value !== member.id,
                    onClick: (event: MouseEvent) => openMemberLayer(member.id, 'remove', event.currentTarget),
                }),
                h(Button, {
                    class: 'swipe-more',
                    shape: 'square',
                    icon: () => h(EllipsisIcon),
                    'aria-label': moreText,
                    tabindex: opened.value === member.id ? 0 : -1,
                    'aria-hidden': opened.value !== member.id,
                    onClick: (event: MouseEvent) => openMemberLayer(member.id, 'actions', event.currentTarget),
                }),
            ]),
        content: () => cell(member),
    })
}
const MemberRows = () => members.value.map(swipe)
const backToDirectory = useWorkflowBack()
function back() {
    if (layer.value) close()
    else if (route.query.member) navigation.backToParent({ query: { ...route.query, member: undefined } })
    else backToDirectory()
}
</script>

<template>
    <WorkflowPageTransition>
    <main :key="details?.id ?? 'members'" class="reference-page" @pointerdown.capture="!($event.target as HTMLElement).closest('.t-swipe-cell') && (opened = '')">
        <CdpNavbarView :back="back" :inert="Boolean(layer)" :title="details?.label ?? sampleTitles[9]!" :short-title="details ? undefined : t('成员管理', 'Members')" />
        <t-list class="reference-list" :inert="Boolean(layer)" @scroll="opened = ''">
            <template v-if="details">
                <t-cell-group theme="card">
                    <t-cell :title="t('成员角色', 'Member role')" :note="details.description" />
                </t-cell-group>
                <t-cell-group v-if="permissions.includes(details.id)" theme="card">
                    <t-cell class="remove-cell" :title="removeText" hover role="button" tabindex="0" @click="openMemberLayer(details.id, 'remove', $event.e.currentTarget)" @keydown="activate" />
                </t-cell-group>
            </template>
            <t-cell-group v-else-if="members.length" theme="card" :title="t('房间成员', 'Room members')">
                <MemberRows />
            </t-cell-group>
            <t-empty v-else :description="t('暂无成员', 'No room members')" />
        </t-list>
        <t-action-sheet v-if="layer === 'actions'" visible class="reference-layer member-actions" :description="actionsTitle" :items="[{ label: removeText, color: 'var(--td-error-color)' }]" :cancel-text="labels.cancel" :popup-props="{ onOpened: focusActions }" @selected="chooseRemove" @cancel="close()" @close="closeActions" />
        <CdpAccessibleDialog class="member-confirmation" :visible="layer === 'remove'" :title="removeTitle" :busy="pending" button-layout="vertical" :content="t('该成员将失去访问此房间的权限。', 'This member will lose access to the room.')" :cancel-btn="{ content: labels.cancel, disabled: pending }" :confirm-btn="{ content: shortRemove, theme: 'danger', loading: pending }" @cancel="close()" @confirm="remove" />
    </main>
    </WorkflowPageTransition>
</template>

<style>
.member-swipe-actions {
    height: 100%;
}
.member-swipe-actions .t-button {
    height: 100%;
    border-radius: 0;
}
.swipe-more.t-button {
    display: none;
}
.member-swipe-actions:lang(en) .swipe-remove.t-button {
    display: none;
}
.member-swipe-actions:lang(en) .swipe-more.t-button {
    display: flex;
}
@container (width < 14em) {
    .swipe-remove.t-button {
        display: none;
    }
    .swipe-more.t-button {
        display: flex;
    }
}
.remove-cell .t-cell__title-text {
    color: var(--td-error-color);
}
.member-confirmation .t-dialog__footer--column {
    flex-direction: column;
    gap: var(--td-spacer-1, 12px);
}
.member-confirmation .t-dialog__button--vertical + .t-dialog__button--vertical {
    margin-bottom: 0;
}
</style>
