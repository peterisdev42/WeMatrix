<template>
    <PageShell>
        <template #header>
            <AppHeader :title="$t(member ? 'mcrIa.memberDetail' : creating ? 'mcrIa.invite' : 'mcrIa.members')" back @back="emit('back')">
                <template v-if="!props.member && mayRead && sheetItems.length" #action>
                    <t-button variant="text" shape="square" :aria-label="$t('mcrIa.more')" :disabled="pending" @click="openSheet">
                        <template #icon><AppIcon name="ellipsis" size="24px" /></template>
                    </t-button>
                </template>
            </AppHeader>
        </template>
        <div class="member-feedback">
            <InlineFeedback v-if="!confirmation && !inviteOpen" :message="error" />
            <InlineFeedback :message="success" theme="info" />
        </div>
        <InlineFeedback v-if="!mayRead || (props.member && !member)" :message="$t(matrix.mcr ? 'mcrIa.missing' : 'mcrIa.loading')" />
        <template v-else-if="member">
            <MemberDetailsPage v-if="!creating" :member="member" :self="member.id === actor" :actions="memberMenu(fields, member)" :pending="pending" @select="begin($event, [member.id], false)" />
            <div v-else class="member-controls">
                <MemberIdentity :member="member" />
                <p>{{ $t('mcrIa.pendingInvite') }}</p>
            </div>
        </template>
        <template v-else>
            <div class="member-controls" :data-mcr-surface="surfaceId(target)" data-mcr-page="members">
                <input v-model="search" class="member-search" type="search" :aria-label="$t('mcrIa.search')" :placeholder="$t('mcrIa.search')" />
                <SegmentedControl v-if="!creating" :label="$t('mcrIa.status')" :value="filter" :options="filters" @change="changeFilter" />
                <InlineFeedback v-if="!membershipKnown" :message="$t('mcrUi.unknown')" />
                <InlineFeedback v-else-if="!creating && membershipUnknown" :message="$t('mcrIa.unknownMembership')" />
                <div v-if="mode" class="member-selection">
                    <p role="status">{{ $t('mcrIa.selected', { count: selected.length, hidden: hiddenCount }) }}</p>
                    <t-button size="small" variant="text" :disabled="pending || !currentCandidates.length" @click="changeSelection(currentCandidates, !currentCandidates.every((id) => selected.includes(id)))">{{ $t(currentCandidates.length && currentCandidates.every((id) => selected.includes(id)) ? 'mcrIa.clearVisible' : 'mcrIa.selectAll') }}</t-button>
                    <t-button size="small" variant="text" :disabled="pending" @click="cancelSelection">{{ $t('common.cancel') }}</t-button>
                    <t-button size="small" :disabled="pending || !selected.length" @click="finishSelection">{{ $t('mcrIa.next') }}</t-button>
                </div>
                <div v-if="creating && direct" data-capability="room.directMarker">
                    <CellWidget :widget="projectWidget(direct, presentation)" @update:value="updateDirect" />
                </div>
                <div v-for="field in deferred" :key="field.capabilityId" :data-capability="field.capabilityId">
                    <CellWidget :widget="projectWidget(field, presentation)" />
                </div>
            </div>
            <VirtualList v-if="membershipKnown" :rows="filtered" :label="$t('mcrIa.members')" :estimate="68" restore-key="member-list" @scroll="openRow = undefined">
                <template #default="{ row }">
                    <div class="member-row" :data-member-id="row.id" :data-membership="row.membership">
                        <t-checkbox v-if="mode" role="checkbox" :tabindex="pending || !canSelect(row) ? -1 : 0" :aria-label="row.displayName ? row.displayName + ' · ' + row.id : row.id" :aria-checked="selected.includes(row.id)" :aria-disabled="pending || !canSelect(row)" :checked="selected.includes(row.id)" :disabled="pending || !canSelect(row)" :aria-description="canSelect(row) ? undefined : $t('mcrIa.ineligible')" @keydown.space.prevent="!pending && canSelect(row) && changeSelection([row.id], !selected.includes(row.id))" @change="!pending && canSelect(row) && changeSelection([row.id], $event === true)">
                            <MemberIdentity :member="row" :self="row.id === actor" />
                        </t-checkbox>
                        <SwipeRow v-else :open="openRow === row.id" :actions="creating ? (invite?.editable ? [{ id: 'remove', label: $t('mcrIa.remove'), danger: true }] : []) : memberMenu(fields, row)" @open="setSwipe(row.id, $event)" @action="rowAction(row, $event)">
                            <button type="button" class="member-link" :disabled="pending" @click="navMember(row.id)"><MemberIdentity :member="row" :self="row.id === actor" /></button>
                        </SwipeRow>
                    </div>
                </template>
            </VirtualList>
        </template>
        <t-action-sheet v-model:visible="sheet" :items="sheetOptions" :cancel-text="$t('common.cancel')" @selected="sheetSelect" @close="!inviteOpen && !mode && restoreFocus()" />
        <SettingsDialog :visible="inviteOpen" :title="$t('mcrIa.invite')" :confirm-label="$t('mcrUi.save')" :pending="pending" @confirm="submitInvite" @cancel="cancelInvite">
            <SettingsTextEditor v-model="inviteInput" :label="$t('mcrUi.member')" name="membership.invite" :disabled="pending" @submit="submitInvite" />
            <InlineFeedback :message="error" />
        </SettingsDialog>
        <SettingsDialog :visible="Boolean(confirmation)" :title="$t('mcrUi.confirmTitle')" :pending="pending" :confirm-label="$t('common.confirm')" @confirm="submitModeration" @cancel="cancelConfirmation">
            <template v-if="confirmation">
                <p>{{ actionLabel(confirmation.action, confirmation.ids.length === 1 ? rows.find((row) => row.id === confirmation?.ids[0])?.membership : undefined) }} · {{ confirmation.ids.length }}</p>
                <p>{{ room?.values['room.name'] }} · {{ confirmation.roomId }}</p>
                <ul class="member-confirm-targets">
                    <li v-for="id in confirmation.ids" :key="id">
                        <span>{{ rows.find((row) => row.id === id)?.displayName || id }}</span
                        ><span v-if="rows.find((row) => row.id === id)?.displayName"> · {{ id }}</span
                        ><t-button v-if="confirmation.batch" :disabled="pending" size="small" variant="text" :aria-label="$t('mcrIa.remove') + ' ' + id" @click="removeConfirmedTarget(id)">{{ $t('mcrIa.remove') }}</t-button>
                    </li>
                </ul>
                <p>{{ $t('mcrIa.consequence') }}</p>
                <SettingsTextEditor v-model="reason" :label="$t('mcrUi.reason')" name="reason" :maxlength="512" :disabled="pending" />
                <InlineFeedback :message="error" />
            </template>
        </SettingsDialog>
    </PageShell>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onMounted, onScopeDispose, shallowRef, watch } from 'vue'
import { useNavigation } from '@/router/navigation'
import { locale, t } from '@/i18n'
import { userId } from '@/mcr'
import { adaptSurface, type McrLocale } from '@/mcr-ui/adapter'
import { projectIa } from '@/mcr-ui/ia/config'
import { surfaceLocation } from '@/mcr-ui/ia/navigation'
import { contextFor, memberBatchLimit, moderationCapabilities, productionRegistry, surfaceId, type CapabilityValues, type McrIntent, type McrMember, type McrMemberBatchIntent, type McrTarget, type ModerationCapability } from '@/mcr-ui/model'
import { mcrRegistryKey } from '@/mcr-ui/vue'
import { useMatrixStore } from '@/stores/matrix'
import AppHeader from '@/components/AppHeader.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageShell from '@/components/PageShell.vue'
import InlineFeedback from '@/components/InlineFeedback.vue'
import SettingsDialog from '@/components/SettingsDialog.vue'
import SettingsTextEditor from '@/components/SettingsTextEditor.vue'
import VirtualList from '@/components/VirtualList.vue'
import CellWidget from '@/widgets/CellWidget.vue'
import SegmentedControl from '@/widgets/SegmentedControl.vue'
import SwipeRow from '@/widgets/SwipeRow.vue'
import { projectWidget } from '@/mcr-ui/widget-adapter'
import MemberIdentity from './MemberIdentity.vue'
import MemberDetailsPage from './MemberDetailsPage.vue'
import { actionLabel, eligible, memberFilters, memberMenu, sortMembers, type MemberFilter } from './member-view'

const props = defineProps<{ target: McrTarget; member?: string; draft?: CapabilityValues }>()
const emit = defineEmits<{ back: []; pending: [value: boolean]; draft: [values: CapabilityValues] }>()
const matrix = useMatrixStore()
const navigation = useNavigation()
const entry = navigation.getEntryState()
const listState = entry?.get('mcr-member-view') as { filter: MemberFilter; search: string; opener?: string } | undefined
const registry = inject(mcrRegistryKey, productionRegistry)
const creating = computed(() => props.target.roomId === undefined)
const room = computed(() => (props.target.roomId && Object.hasOwn(matrix.mcr?.rooms ?? {}, props.target.roomId) ? matrix.mcr?.rooms[props.target.roomId] : undefined))
const context = computed(() => {
    const base = contextFor(matrix.mcr, props.target)
    const version = props.draft?.['room.version']
    return base && typeof version === 'string' ? { ...base, roomVersion: version } : base
})
const projection = computed(() => adaptSurface(registry, surfaceId(props.target), context.value, props.draft ?? room.value?.values ?? {}, locale.value as McrLocale))
const fields = computed(
    () =>
        projectIa(surfaceId(props.target), projection.value ?? [])
            .pages.find((page) => page.id === 'members')
            ?.sections.flatMap((group) => group.items) ?? [],
)
const mayRead = computed(() => (creating.value ? Boolean(props.draft && fields.value.length) : room.value?.membership === 'join' && fields.value.some((field) => field.capabilityId === 'membership.list')))
const actor = computed(() => matrix.mcr?.actor)
const draftIds = computed(() => {
    const value = props.draft?.['membership.invite']
    return Array.isArray(value) ? value.filter(userId) : []
})
const rows = computed(() => (creating.value ? draftIds.value.map((id): McrMember => ({ id, actions: { 'membership.kick': { status: 'no' }, 'membership.ban': { status: 'no' }, 'membership.unban': { status: 'no' } } })) : sortMembers(room.value?.memberDetails ?? [], locale.value)))
const member = computed(() => (userId(props.member) ? rows.value.find(({ id }) => id === props.member) : undefined))
const membershipUnknown = computed(() => rows.value.some(({ membership }) => !memberFilters.some((item) => item === membership) && membership !== 'leave'))
const filter = shallowRef<MemberFilter>(listState?.filter ?? 'join')
const search = shallowRef(listState?.search ?? '')
let memberOpener: string | undefined = listState?.opener
onMounted(() => {
    const id = listState?.opener
    if (!props.member && id) {
        requestAnimationFrame(() => {
            document.querySelector<HTMLElement>(`[data-member-id="${CSS.escape(id)}"]:not([inert] *) .member-link`)?.focus()
        })
    }
})
const openRow = shallowRef<string>()
const filters = computed(() => memberFilters.map((value) => ({ value, label: t(`mcrIa.state.${value}`) })))
const filtered = computed(() => {
    const query = search.value.trim().toLocaleLowerCase(locale.value)
    return rows.value.filter((row) => (creating.value || row.membership === filter.value) && (!query || [row.displayName, row.id].some((name) => name?.toLocaleLowerCase(locale.value).includes(query))))
})
const membershipKnown = computed(() => creating.value || room.value?.memberDetails !== undefined)
const invite = computed(() => fields.value.find((field) => field.capabilityId === 'membership.invite'))
const direct = computed(() => fields.value.find((field) => field.capabilityId === 'room.directMarker'))
const deferred = computed(() => fields.value.filter((field) => field.capabilityId === 'membership.inviteThirdParty'))
const presentation = computed(() => ({ creating: creating.value, kind: props.target.kind, translate: t }))
const pending = shallowRef(false)
const error = shallowRef('')
const success = shallowRef('')
let request: AbortController | undefined
let focusReturn: HTMLElement | undefined

type Selection = ModerationCapability | 'remove'
const mode = shallowRef<Selection>()
const selected = shallowRef<readonly string[]>([])
const hiddenCount = computed(() => selected.value.filter((id) => !filtered.value.some((row) => row.id === id)).length)
const canSelect = (row: McrMember, action = mode.value) => (action === 'remove' ? creating.value : Boolean(action && eligible(fields.value, row, action)))
const currentCandidates = computed(() => filtered.value.filter((row) => canSelect(row)).map((row) => row.id))
const sheet = shallowRef(false)
const inviteOpen = shallowRef(false)
const inviteInput = shallowRef('')
const reason = shallowRef('')
type Confirmation = { action: ModerationCapability; ids: readonly string[]; batch: boolean; stamp: Pick<McrIntent, 'generation' | 'revision'>; roomId: string }
const confirmation = shallowRef<Confirmation>()
const sheetItems = computed(() => {
    const items: { id: Selection | 'invite'; label: string }[] = []
    if (invite.value?.editable) items.push({ id: 'invite', label: t(creating.value ? 'mcrIa.addDraft' : 'mcrIa.invite') })
    if (creating.value && rows.value.length && invite.value?.editable) items.push({ id: 'remove', label: t('mcrIa.removeDraft') })
    if (!creating.value && matrix.mcrMemberBatchSupported) {
        for (const action of moderationCapabilities) {
            if (rows.value.some((row) => memberFilters.some((state) => state === row.membership) && canSelect(row, action))) {
                items.push({ id: action, label: t(`mcrIa.batch${action === 'membership.kick' ? 'Kick' : action === 'membership.ban' ? 'Ban' : 'Unban'}`) })
            }
        }
    }
    return items
})
const sheetOptions = computed(() => sheetItems.value.map((item) => ({ label: item.label, color: item.id === 'membership.kick' || item.id === 'membership.ban' ? 'var(--td-error-color)' : undefined })))

watch([search, filter, mode, () => matrix.mcr?.revision], () => {
    openRow.value = undefined
})
watch([rows, fields], () => {
    if (!mode.value || pending.value) return
    const legal = selected.value.filter((id) => rows.value.some((row) => row.id === id && canSelect(row)))
    if (legal.length !== selected.value.length) {
        selected.value = legal
        error.value = t('mcrIa.eligibilityChanged')
    }
})
watch(
    () => matrix.mcr?.generation,
    () => request?.abort(),
)
onScopeDispose(() => {
    request?.abort()
    if (!props.member) entry?.set('mcr-member-view', { filter: filter.value, search: search.value, opener: memberOpener })
})

function changeFilter(value: string) {
    const next = memberFilters.find((item) => item === value)
    if (next) filter.value = next
}
function openSheet() {
    if (pending.value) return
    rememberFocus()
    openRow.value = undefined
    sheet.value = true
}
function rememberFocus() {
    focusReturn = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
}
function restoreFocus() {
    const opener = focusReturn
    focusReturn = undefined
    void nextTick(() => opener?.focus())
}
function sheetSelect(_item: unknown, index: number) {
    const action = sheetItems.value[index]?.id
    sheet.value = false
    if (!action || pending.value) return
    error.value = ''
    success.value = ''
    if (action === 'invite') {
        inviteInput.value = ''
        inviteOpen.value = true
    } else {
        mode.value = action
        selected.value = []
    }
}
function changeSelection(ids: readonly string[], checked: boolean) {
    const next = checked ? [...new Set([...selected.value, ...ids])] : selected.value.filter((id) => !ids.includes(id))
    if (next.length > memberBatchLimit) {
        error.value = t('mcrIa.limit', { count: memberBatchLimit })
        return
    }
    selected.value = next
}
function cancelSelection() {
    mode.value = undefined
    selected.value = []
    error.value = ''
    restoreFocus()
}
function updateDraftIds(ids: readonly string[]) {
    if (!props.draft || !invite.value?.editable) return
    const updated = { ...props.draft }
    if (ids.length) updated['membership.invite'] = [...ids]
    else delete updated['membership.invite']
    emit('draft', updated)
}
function finishSelection() {
    if (pending.value || !mode.value || !selected.value.length) return
    if (mode.value === 'remove') {
        updateDraftIds(draftIds.value.filter((id) => !selected.value.includes(id)))
        cancelSelection()
    } else begin(mode.value, selected.value, true)
}
function navMember(id: string) {
    if (pending.value || mode.value) return
    openRow.value = undefined
    memberOpener = id
    void navigation.router.push(surfaceLocation(props.target, 'members', id))
}
function setSwipe(id: string, opened: boolean) {
    if (opened) openRow.value = id
    else if (openRow.value === id) openRow.value = undefined
}
function rowAction(row: McrMember, id: string) {
    if (pending.value || mode.value) return
    if (id === 'remove' && creating.value) updateDraftIds(draftIds.value.filter((item) => item !== row.id))
    const action = moderationCapabilities.find((candidate) => candidate === id)
    if (action) begin(action, [row.id], false)
}
function begin(action: ModerationCapability, ids: readonly string[], batch: boolean) {
    const state = matrix.mcr
    const roomId = props.target.roomId
    if (!state || !roomId || pending.value || confirmation.value || !ids.length || !ids.every((id) => rows.value.some((row) => row.id === id && canSelect(row, action)))) return
    rememberFocus()
    success.value = ''
    reason.value = ''
    error.value = ''
    confirmation.value = { action, ids: [...ids], batch, stamp: { generation: state.generation, revision: state.revision }, roomId }
}
function removeConfirmedTarget(id: string) {
    const item = confirmation.value
    if (!item?.batch || pending.value) return
    const ids = item.ids.filter((target) => target !== id)
    changeSelection([id], false)
    confirmation.value = ids.length ? { ...item, ids } : undefined
}
function cancelConfirmation() {
    if (pending.value) return
    confirmation.value = undefined
    error.value = ''
    restoreFocus()
}
function cancelInvite() {
    if (pending.value) return
    inviteOpen.value = false
    error.value = ''
    restoreFocus()
}
function updateDirect(value: unknown) {
    if (props.draft && typeof value === 'boolean' && direct.value?.editable) emit('draft', { ...props.draft, 'room.directMarker': value })
}

async function submitInvite() {
    if (pending.value || !invite.value?.editable) return
    const targets = [...new Set(inviteInput.value.split(/[\s,]+/).filter(Boolean))]
    const state = matrix.mcr
    if (!state || !targets.length || targets.length > memberBatchLimit || targets.some((id) => !userId(id) || id === actor.value || (!creating.value && Object.hasOwn(room.value?.members ?? {}, id) && !['leave', 'knock'].includes(room.value?.members[id] ?? '')))) {
        error.value = t('mcrIa.invalidInvite')
        return
    }
    if (creating.value) {
        const combined = [...new Set([...draftIds.value, ...targets])]
        if (combined.length > memberBatchLimit) {
            error.value = t('mcrIa.limit', { count: memberBatchLimit })
            return
        }
        updateDraftIds(combined)
        cancelInvite()
        return
    }
    const intent: McrIntent = { target: props.target, generation: state.generation, revision: state.revision, values: { 'membership.invite': targets } }
    await runWrite(targets.length, (signal) => matrix.commitMcr(intent, undefined, signal))
    if (success.value) cancelInvite()
}

type WriteResult = { ok: true } | { ok: false; error: string }
async function runWrite(count: number, write: (signal: AbortSignal) => Promise<WriteResult>) {
    if (pending.value) return
    error.value = ''
    success.value = ''
    const controller = new AbortController()
    request = controller
    pending.value = true
    emit('pending', true)
    try {
        const result = await write(controller.signal)
        if (controller.signal.aborted) return
        if (result.ok) success.value = t('mcrIa.result', { count })
        else error.value = t(result.error === 'MCR_STALE' ? 'mcrUi.stale' : 'mcrIa.failed')
    } finally {
        if (request === controller) {
            request = undefined
            pending.value = false
            emit('pending', false)
        }
    }
}

async function submitModeration() {
    const item = confirmation.value
    if (!item || pending.value) return
    const { action, ids, batch, roomId, stamp } = item
    const target = { roomId, kind: props.target.kind }
    const note = reason.value.trim()
    const targets = ids.map((userId) => ({ userId, ...(note ? { reason: note } : {}) }))
    const single: McrIntent = { ...stamp, target, values: { [action]: targets[0]! } }
    const multi: McrMemberBatchIntent = { ...stamp, target, capabilityId: action, targets }
    await runWrite(ids.length, async (signal) => {
        const approval = batch ? await matrix.confirmMcrMemberBatch(multi) : await matrix.confirmMcr(single)
        if (!approval.ok) return approval
        if (signal.aborted) {
            matrix.cancelMcr(approval.value)
            return { ok: false, error: 'MCR_STALE' }
        }
        return batch ? matrix.commitMcrMemberBatch(multi, approval.value, signal) : matrix.commitMcr(single, approval.value, signal)
    })
    if (success.value) {
        confirmation.value = undefined
        cancelSelection()
    }
}
</script>

<style scoped>
.member-controls,
.member-feedback,
.member-row {
    width: min(100%, 640px);
    margin-inline: auto;
}
.member-controls {
    box-sizing: border-box;
    display: grid;
    gap: 8px;
    padding: 8px 12px;
}
.member-search {
    min-width: 0;
    width: 100%;
    font: inherit;
    padding: 8px 12px;
    border: 1px solid var(--td-component-stroke);
    border-radius: 8px;
    background: var(--td-bg-color-container);
    color: inherit;
}
.member-link {
    width: 100%;
    padding: 10px 16px;
    background: var(--td-bg-color-container);
    border: 0;
    border-bottom: 1px solid var(--td-component-stroke);
    color: inherit;
    font: inherit;
    cursor: pointer;
}
.member-selection {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}
.member-selection p {
    flex: 1 0 100%;
}
.member-confirm-targets {
    max-height: 140px;
    overflow: auto;
    overflow-wrap: anywhere;
}
</style>
