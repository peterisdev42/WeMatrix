import { defineAsyncComponent, type Component } from 'vue'
import type { LocationQuery, LocationQueryRaw } from 'vue-router'

interface Workflow {
    title: string
    group: string
    view: Component
    children?: Readonly<Record<string, readonly string[]>>
}

// Each workflow has one address. Individual Widget and FormField examples
// remain derived from their production catalogs.
export const workflows = {
    'account-details': { title: 'Account details', group: 'information', view: defineAsyncComponent(() => import('./workflows/CellSample.vue')) },
    'edit-nickname': { title: 'Edit nickname', group: 'text-editors', view: defineAsyncComponent(() => import('./workflows/DialogSample.vue')), children: { layer: ['personal', 'room'] } },
    'registration-details': { title: 'Registration details', group: 'text-editors', view: defineAsyncComponent(() => import('./workflows/InputSample.vue')) },
    'volume-preset': { title: 'Volume and alerts', group: 'direct-controls', view: defineAsyncComponent(() => import('./workflows/SliderSample.vue')), children: { edit: ['preset'] } },
    'create-room': { title: 'Create room', group: 'forms', view: defineAsyncComponent(() => import('./workflows/FormSample.vue')), children: { layer: ['interval', 'business'], room: ['created'] } },
    'edit-description': { title: 'Edit room description', group: 'text-editors', view: defineAsyncComponent(() => import('./workflows/TextareaSample.vue')), children: { layer: ['standalone', 'draft'] } },
    'notification-settings': { title: 'Notification settings', group: 'direct-controls', view: defineAsyncComponent(() => import('./workflows/SwitchSample.vue')) },
    'alert-preferences': { title: 'Alert preferences', group: 'selectors', view: defineAsyncComponent(() => import('./workflows/PickerSample.vue')), children: { layer: ['level', 'interval'] } },
    'choose-recipients': { title: 'Notification recipients', group: 'selectors', view: defineAsyncComponent(() => import('./workflows/CheckboxSample.vue')), children: { choose: ['single', 'multi'], edit: ['devices'] } },
    'manage-members': { title: 'Manage members', group: 'swipe', view: defineAsyncComponent(() => import('./workflows/SwipeSample.vue')), children: { member: ['alice', 'li'], layer: ['actions', 'remove'] } },
} satisfies Record<string, Workflow>

export function findWorkflow(id: string): Workflow | undefined {
    return Object.hasOwn(workflows, id) ? workflows[id as keyof typeof workflows] : undefined
}

export function workflowChildQuery(workflow: Workflow, query: LocationQuery): LocationQueryRaw {
    return Object.fromEntries(Object.entries(workflow.children ?? {}).flatMap(([key, values]) => {
        const value = query[key]
        return typeof value === 'string' && values.includes(value) ? [[key, value]] : []
    }))
}
