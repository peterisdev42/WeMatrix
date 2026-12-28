<script setup lang="ts">
import { computed, h, reactive, ref, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useNavigation } from '@/router/navigation'
import WorkflowPageTransition from './WorkflowPageTransition.vue'
import { Toast, type FormInstanceFunctions } from 'tdesign-mobile-vue'
import DiscardDialog from './DiscardDialog.vue'
import { CdpAccessibleDialog, CdpSwitchControl } from '@/cdp'
import { CdpNavbarView } from '@/cdp'
import { CdpTextField as TextField } from '@/cdp'
import IntervalPicker from './IntervalPicker.vue'
import { limitError, nicknameError, useFieldError } from './fields'
import { feedback, record, useRequest } from './adapter'
import { activate, useWorkflowBack, useDraftLeave, useLayer } from './navigation'
import { intervals as createIntervals, labels, sampleTitles as createSampleTitles, t } from './text'

const sampleTitles = createSampleTitles()
const intervals = createIntervals()

const initial = { nickname: '', limit: '0', reminders: true, interval: 'm15' }
const draft = reactive({ ...initial })
const form = useTemplateRef<FormInstanceFunctions>('form')
const nicknameInput = useTemplateRef<InstanceType<typeof TextField>>('nicknameInput')
const limitInput = useTemplateRef<InstanceType<typeof TextField>>('limitInput')
const nickname = useFieldError(form, 'nickname', () => nicknameError(draft.nickname))
const limit = useFieldError(form, 'limit', () => limitError(draft.limit))
const { pending, send } = useRequest()
const { layer, open, close } = useLayer(() => pending.value)
const route = useRoute()
const router = useRouter()
const created = ref('')
const resultPage = computed(() => route.query.room === 'created' ? created.value : '')
const navigation = useNavigation()
let networkFailure = true
const { asking, discard } = useDraftLeave(
    () => !created.value && JSON.stringify(initial) !== JSON.stringify(draft),
    () => pending.value,
)

const notifySwitch = () => h(CdpSwitchControl, {
    label: labels.reminders,
    value: draft.reminders,
    disabled: pending.value,
    onChange: (value) => { draft.reminders = value },
})
const backToDirectory = useWorkflowBack()
function back() {
    if (layer.value) return close()
    if (pending.value) return
    if (resultPage.value) navigation.backToParent({ query: { ...route.query, room: undefined } })
    else backToDirectory()
}

function confirmInterval(value: string) {
    draft.interval = value
    close()
}

async function submit() {
    if (pending.value || resultPage.value || layer.value || asking.value || nicknameInput.value?.composing() || limitInput.value?.composing()) return
    const nameValid = nickname.validate()
    const limitValid = limit.validate()
    if (!nameValid || !limitValid) {
        ;(nameValid ? limitInput : nicknameInput).value?.focus()
        return
    }
    const payload = { nickname: draft.nickname.trim(), limit: Number(draft.limit), reminders: draft.reminders, interval: draft.interval }
    const trigger = document.activeElement
    const duplicate = payload.nickname === t('公共讨论室', 'Public room')
    const result = await send('create-room', payload, duplicate ? 'duplicate' : networkFailure ? 'network' : 'ok')
    if (!duplicate) networkFailure = false
    if (result === 'duplicate') {
        nickname.set(t('该昵称已被使用，请换一个昵称。', 'This nickname is in use. Choose another.'))
        nicknameInput.value?.focus()
    } else if (result === 'network') {
        feedback()
    } else if (result === 'business') {
        Toast.clear()
        await open('business', trigger)
        record('business-dialog')
    } else if (result === 'ok') {
        created.value = payload.nickname
        record('create.navigate', payload.nickname)
        await router.push({ path: route.path, query: { ...route.query, room: 'created' } })
    }
}
</script>

<template>
    <WorkflowPageTransition>
    <main :key="resultPage ? 'result' : 'form'" class="reference-page">
        <CdpNavbarView :inert="Boolean(layer) || asking" :title="resultPage || sampleTitles[4]!" :short-title="resultPage ? undefined : t('创建房间', 'Room')" :action="resultPage ? undefined : labels.create" :busy="pending" :back="back" @action="submit" />
        <t-list class="reference-list" :inert="Boolean(layer) || asking">
            <t-cell-group v-if="resultPage" theme="card">
                <t-cell :title="t('房间已创建', 'Room created')" />
            </t-cell-group>
            <t-form class="cdp-form-surface" v-else ref="form" :data="draft" :label-width="0" show-error-message @submit="submit">
                <t-cell-group theme="card" :title="t('基本资料', 'Room details')">
                    <TextField ref="nicknameInput" v-model="draft.nickname" name="nickname" error-id="nickname-error" :label="labels.nickname" :compact-label="t('昵称', 'Name')" :placeholder="labels.nicknamePlaceholder" :error="nickname.error.value" :readonly="pending" required @change="record('field.change', 'nickname'); nickname.change()" @blur="record('field.blur', 'nickname'); nickname.blur()" @confirm="submit" />
                    <TextField ref="limitInput" v-model="draft.limit" name="limit" error-id="limit-error" :label="labels.limit" :compact-label="t('人数上限', 'Limit')" :placeholder="t('请输入人数上限', 'Enter member limit')" kind="number" :error="limit.error.value" :readonly="pending" required last @change="record('field.change', 'limit'); limit.change()" @blur="record('field.blur', 'limit'); limit.blur()" @confirm="submit" />
                </t-cell-group>
                <t-cell-group theme="card" :title="t('提醒', 'Reminders')">
                    <t-form-item name="reminders" class="reference-field" :label-width="0">
                        <t-cell :title="labels.reminders" :right-icon="notifySwitch" align="middle" />
                    </t-form-item>
                    <t-form-item name="interval" class="reference-field" :label-width="0">
                        <t-cell class="reference-value" :title="t('提醒间隔', 'Reminder interval')" :note="intervals.find((option) => option.value === draft.interval)?.label" :arrow="!pending" :hover="!pending" :role="pending ? undefined : 'button'" :tabindex="pending ? undefined : 0" @keydown="!pending && activate($event)" @click="!pending && open('interval', $event.e.currentTarget)" />
                    </t-form-item>
                </t-cell-group>
            </t-form>
        </t-list>
        <IntervalPicker :visible="layer === 'interval'" :options="intervals" :initial="draft.interval" @cancel="close()" @confirm="confirmInterval" />
        <CdpAccessibleDialog :visible="layer === 'business'" @confirm="close()" @cancel="close()" :title="t('暂时无法创建房间', 'Room creation unavailable')" :content="t('当前空间已达到房间数量上限。请联系空间管理员释放名额后再试。', 'This space has reached its room limit. Ask a space admin to free a slot before trying again.')" :confirm-btn="labels.confirm" />
        <DiscardDialog v-model="asking" @discard="discard" />
    </main>
    </WorkflowPageTransition>
</template>
