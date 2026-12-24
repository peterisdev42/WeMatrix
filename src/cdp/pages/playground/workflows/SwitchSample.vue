<script setup lang="ts">
import { useWorkflowBack } from './navigation'
import { CdpNavbarView } from '@/cdp'
import SwitchRow from './SwitchRow.vue'
import { labels, sampleTitles as createSampleTitles, t } from './text'

const sampleTitles = createSampleTitles()
const backToDirectory = useWorkflowBack()
</script>

<template>
    <main class="reference-page">
        <CdpNavbarView :back="backToDirectory" :title="sampleTitles[6]!" :short-title="t('通知设置', 'Alerts')" />
        <t-list class="reference-list">
            <t-cell-group theme="card" :title="t('常规', 'General')">
                <SwitchRow :title="labels.reminders" :initial="true" :group="t('常规', 'General')" action="general-alerts" />
                <SwitchRow :title="labels.preview" :initial="false" :group="t('常规', 'General')" action="general-preview" />
            </t-cell-group>
            <t-cell-group theme="card" :title="t('锁屏', 'Lock screen')">
                <SwitchRow :title="labels.preview" :description="t('在锁定的屏幕上显示消息摘要。', 'Show message summaries on the lock screen.')" :initial="false" :group="t('锁屏', 'Lock screen')" action="lock-screen-preview" />
            </t-cell-group>
            <t-cell-group theme="card" :title="t('其他设备', 'Other devices')">
                <SwitchRow :title="labels.reminders" :initial="true" :group="t('其他设备', 'Other devices')" action="device-alerts" state="sync" />
                <SwitchRow :title="labels.preview" :initial="false" :group="t('其他设备', 'Other devices')" action="device-preview" state="sync" />
            </t-cell-group>
            <t-cell-group theme="card" :title="t('系统管理', 'System managed')">
                <SwitchRow :title="labels.reminders" :initial="true" action="system-alerts" state="disabled" />
                <SwitchRow :title="labels.preview" :initial="false" action="system-preview" state="disabled" />
            </t-cell-group>
            <t-cell-group theme="card" :title="t('工作区策略', 'Workspace policy')">
                <SwitchRow :title="labels.reminders" :initial="true" action="policy-alerts" state="readonly" />
                <SwitchRow :title="labels.preview" :initial="false" action="policy-preview" state="readonly" />
            </t-cell-group>
            <t-cell-group theme="card" :title="t('浏览器', 'Browser')">
                <SwitchRow :title="labels.reminders" :initial="false" :group="t('浏览器', 'Browser')" action="browser-alerts" state="retry" />
            </t-cell-group>
        </t-list>
    </main>
</template>
