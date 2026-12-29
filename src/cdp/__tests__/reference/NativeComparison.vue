<script setup lang="ts">
import { computed, h, reactive, ref } from 'vue'
import { Avatar, Radio, Toast, type PickerValue, type SliderValue } from 'tdesign-mobile-vue'
import ReferenceNav from '@/cdp/components/CdpNavbarView.vue'
import { initialBio as createInitialBio, intervals as createIntervals, labels, levels as createLevels, matrixId, people as createPeople, sampleTitles as createSampleTitles, t } from '@/cdp/pages/playground/workflows/text'

const sampleTitles = createSampleTitles()
const people = createPeople()
const levels = createLevels()
const intervals = createIntervals()
const initialBio = createInitialBio()
import avatarUrl from '@/cdp/pages/playground/workflows/avatar.svg'
import { record } from '@/cdp/pages/playground/workflows/adapter'

const { sample } = defineProps<{ sample: string }>()
const title = computed(() => sampleTitles[Number(sample.slice(1)) - 1] ?? 'Native Input and Cell')
const visible = ref('')
const data = reactive({ nickname: '', limit: 0, password: '', reminders: true, bio: initialBio })
const nickname = ref(t('小林', 'Lin'))
const range = ref<SliderValue>([10, 90])
const volume = ref<SliderValue>(20)
const multi = ref(['alice'])
const single = ref('alice')
const level = ref('all')
const interval = ref<PickerValue[]>(['m15'])
const avatar = () => h(Avatar, { image: avatarUrl, shape: 'round', size: 'medium', alt: 'A' })
const rules = { nickname: [{ required: true, message: labels.nicknameRequired }] }
const nativeChange = (value: SliderValue) => record('native.slider.change', value)
const action = [{ text: t('移除成员', 'Remove member'), className: 'native-remove', onClick: () => Toast(t('已点击', 'Selected')) }]
</script>

<template>
    <main class="reference-page">
        <ReferenceNav :title="title" />
        <t-list class="reference-list native-comparison">
            <!-- Local reductions of upstream examples. Source paths and adaptations are in the review report. -->
            <template v-if="sample === 'r11'">
                <t-search placeholder="Find people" />
                <t-input name="native-password" type="password" value="demo-password" />
                <t-form :data="data">
                    <t-cell-group theme="card">
                        <t-form-item name="limit" :label-width="0">
                            <t-cell title="Member limit" description="0 means unlimited." note="5" />
                        </t-form-item>
                    </t-cell-group>
                </t-form>
            </template>
            <t-cell-group v-else-if="sample === 'r01'" theme="card">
                <t-cell class="reference-value" :title="t('账户 ID', 'Account ID')" :description="t('用于识别当前账户。', 'Identifies this account.')" note="alice" />
                <t-cell class="reference-value" title="Matrix ID" :note="matrixId" />
                <t-cell :title="t('账户头像', 'Account avatar')" :note="avatar" align="middle" />
            </t-cell-group>
            <template v-else-if="sample === 'r02'">
                <div class="native-padding">
                    <t-button block variant="outline" theme="primary" @click="visible = 'dialog'">{{ sampleTitles[1] }}</t-button>
                </div>
                <t-dialog :visible="visible === 'dialog'" :title="sampleTitles[1]" :cancel-btn="{ content: labels.cancel, variant: 'text' }" :confirm-btn="{ content: labels.confirm, variant: 'text' }" close-on-overlay-click @update:visible="visible = ''">
                    <t-input v-model="nickname" :placeholder="labels.nicknamePlaceholder" />
                </t-dialog>
            </template>
            <template v-else-if="sample === 'r03'">
                <t-input v-model="data.nickname" :label="labels.nickname" :placeholder="labels.nicknamePlaceholder" />
                <t-input v-model="data.password" type="password" :label="t('密码', 'Password')" :placeholder="t('请输入密码', 'Enter password')" />
                <t-input v-model="data.limit" type="number" :label="labels.limit" />
            </template>
            <t-cell-group v-else-if="sample === 'r04'" theme="card">
                <t-cell :title="labels.volume" :note="volume + '%'" :description="labels.volumeHelp" />
                <div class="native-slider">
                    <t-slider v-model="volume" :min="0" :max="100" :step="1" @change="nativeChange" />
                </div>
                <t-cell :title="labels.range" :note="(range as number[]).join('–') + '%'" />
                <div class="native-slider">
                    <t-slider v-model="range" range :min="0" :max="100" :step="1" @change="nativeChange" />
                </div>
            </t-cell-group>
            <t-form v-else-if="sample === 'r05'" :data="data" :rules="rules" label-align="left" :label-width="100" show-error-message scroll-to-first-error="auto" @submit="record('native.form.submit')">
                <t-form-item name="nickname" :label="labels.nickname">
                    <t-input v-model="data.nickname" borderless :placeholder="labels.nicknamePlaceholder" />
                </t-form-item>
                <t-form-item name="limit" :label="labels.limit"><t-input v-model="data.limit" type="number" borderless /></t-form-item>
                <t-form-item name="reminders" :label="labels.reminders"><t-switch v-model="data.reminders" /></t-form-item>
                <div class="native-padding">
                    <t-button theme="primary" block type="submit">{{ labels.create }}</t-button>
                </div>
            </t-form>
            <template v-else-if="sample === 'r06'">
                <div class="native-padding">
                    <t-button block variant="outline" theme="primary" @click="visible = 'bio'">{{ labels.room }}</t-button>
                </div>
                <t-popup :visible="visible === 'bio'" placement="bottom" @close="visible = ''">
                    <t-textarea v-model="data.bio" autosize :label="labels.room" :placeholder="t('请输入简介', 'Enter a description')" />
                </t-popup>
            </template>
            <template v-else-if="sample === 'r07'">
                <t-cell :title="labels.reminders"
                    ><template #rightIcon><t-switch v-model="data.reminders" /></template
                ></t-cell>
                <t-cell :title="labels.preview"
                    ><template #rightIcon><t-switch :default-value="false" /></template
                ></t-cell>
                <t-cell :title="labels.reminders"
                    ><template #rightIcon><t-switch :value="true" loading /></template
                ></t-cell>
                <t-cell :title="labels.preview"
                    ><template #rightIcon><t-switch :value="false" disabled /></template
                ></t-cell>
            </template>
            <template v-else-if="sample === 'r08'">
                <t-cell :title="t('通知级别', 'Notification level')" :note="levels.find((item) => item.value === level)?.label" arrow @click="visible = 'level'" />
                <t-cell :title="t('提醒间隔', 'Reminder interval')" :note="intervals.find((item) => item.value === interval[0])?.label" arrow @click="visible = 'interval'" />
                <t-action-sheet
                    :visible="visible === 'level'"
                    :items="levels"
                    :cancel-text="labels.cancel"
                    @close="visible = ''"
                    @cancel="visible = ''"
                    @selected="
                        (_: unknown, index: number) => {
                            level = levels[index]!.value
                        }
                    "
                />
                <t-popup :visible="visible === 'interval'" placement="bottom" @close="visible = ''">
                    <t-picker v-model="interval" :columns="[intervals]" :title="t('提醒间隔', 'Reminder interval')" :cancel-btn="labels.cancel" :confirm-btn="labels.confirm" @cancel="visible = ''" @confirm="visible = ''" @pick="record('native.interval.pick', $event.map(String))" />
                </t-popup>
            </template>
            <template v-else-if="sample === 'r09'">
                <t-checkbox-group v-model:value="multi" :options="people.map((person) => ({ ...person, value: person.id, content: person.description }))" />
                <t-radio-group v-model="single">
                    <Radio v-for="person in people" :key="person.id" :label="person.label" :value="person.id" :content="person.description" :disabled="person.disabled" />
                </t-radio-group>
            </template>
            <template v-else-if="sample === 'r10'">
                <t-swipe-cell v-for="person in people.slice(0, 2)" :key="person.id" :right="action">
                    <t-cell :title="person.label" :description="person.description" arrow />
                </t-swipe-cell>
            </template>
        </t-list>
    </main>
</template>

<style>
.native-padding {
    padding: var(--td-spacer-2, 16px);
}
.native-slider {
    padding-inline: var(--td-cell-horizontal-padding, 16px);
}
.native-remove {
    display: flex;
    align-items: center;
    padding-inline: var(--td-spacer-2, 16px);
    background: var(--td-error-color);
    color: var(--td-font-white-1);
}
</style>
