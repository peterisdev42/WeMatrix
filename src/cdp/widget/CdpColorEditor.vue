<template>
    <CdpSegmentedBar class="cdp-color-modes" :model-value="mode" :label="t('cdp.colorMode')" :options="modes" @mousedown.prevent @update:model-value="switchMode" />
    <div class="cdp-color-editor">
        <ColorPicker v-if="mode === 'palette'" type="multiple" :value="color.rgba" :format="enableAlpha ? 'RGBA' : 'RGB'" :enable-alpha="enableAlpha" :swatch-colors="swatches" :inert="disabled" @change="pick" />
        <CdpGroup v-else>
            <CdpCell v-for="part in visibleParts" :key="part" class="cdp-cell--field" :title="part">
                <template #note>
                    <Input v-field-name="{ label: part, error: errors.has(part) ? hint(part) : undefined, errorId: errorId + part }" :name="part" :value="parts[part]" :disabled="disabled" :inputmode="part === 'HEX' ? 'text' : part === 'A' ? 'decimal' : 'numeric'" :class="{ 'cdp-color-part--invalid': errors.has(part) }" :status="errors.has(part) ? 'error' : 'default'" :tips="errors.has(part) ? () => h('span', { role: 'alert', id: errorId + part }, hint(part)) : undefined" borderless align="right" @change="edit(part, String($event))" @blur="validation.blur" />
                </template>
            </CdpCell>
            <CdpCell :title="t('cdp.colorPreview')">
                <template #note><span class="cdp-color-preview"><span :style="{ backgroundColor: color.rgba }" /></span><span>{{ color.hex8 }}</span></template>
            </CdpCell>
        </CdpGroup>
    </div>
</template>

<script setup lang="ts">
import { computed, h, ref, shallowRef, useId } from 'vue'
import { ColorPicker, Input } from 'tdesign-mobile-vue'
import { Color } from 'tdesign-mobile-vue/es/_common/js/color-picker/color.mjs'
import { useRuntime } from '../runtime/context'
import CdpGroup from '../list/CdpGroup.vue'
import CdpSegmentedBar from '../components/CdpSegmentedBar.vue'
import { vFieldName } from '../components/field-accessibility'
import { useFieldValidation } from '../components/field-validation'
import CdpCell from './CdpCell.vue'

type Part = 'R' | 'G' | 'B' | 'A' | 'HEX'
const props = defineProps<{ value: unknown; enableAlpha?: boolean; format?: keyof ReturnType<Color['getFormatsColorMap']>; swatches?: string[]; disabled?: boolean }>()
const emit = defineEmits<{ change: [string] }>()
const t = useRuntime().adapters.value.translate
const color = shallowRef(new Color(typeof props.value === 'string' && Color.isValid(props.value) ? props.value : '#0052d9'))
if (!props.enableAlpha) color.value.alpha = 1
const mode = ref<string | number>('palette')
const modes = computed(() => [
    { value: 'palette', label: t('cdp.colorPalette'), disabled: props.disabled || (mode.value !== 'palette' && invalid.value.size > 0) },
    { value: 'rgba', label: props.enableAlpha ? 'RGBA' : 'RGB', disabled: props.disabled || (mode.value !== 'rgba' && invalid.value.size > 0) },
    { value: 'hex', label: 'HEX', disabled: props.disabled || (mode.value !== 'hex' && invalid.value.size > 0) },
])
const channels = computed<Part[]>(() => props.enableAlpha ? ['R', 'G', 'B', 'A'] : ['R', 'G', 'B'])
const visibleParts = computed<Part[]>(() => mode.value === 'hex' ? ['HEX'] : channels.value)
function readParts(source: Color): Record<Part, string> {
    const { r, g, b, a } = source.getRgba()
    return { R: String(r), G: String(g), B: String(b), A: String(a), HEX: props.enableAlpha && a < 1 ? source.hex8 : source.hex }
}
const parts = ref(readParts(color.value))
const errorId = useId()
const errors = shallowRef(new Set<Part>())
const invalid = computed(() => {
    if (mode.value === 'palette') return new Set<Part>()
    return new Set(visibleParts.value.filter((part) => {
        const input = parts.value[part].trim()
        if (part === 'HEX') return !(props.enableAlpha ? /^#?(?:[\da-f]{6}|[\da-f]{8})$/i : /^#?[\da-f]{6}$/i).test(input)
        if (part === 'A') return !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(input) || Number(input) > 1
        return !/^\d+$/.test(input) || Number(input) > 255
    }))
})
const validation = useFieldValidation(() => invalid.value, (value) => { errors.value = value }, () => invalid.value)
function hint(part: Part) {
    return part === 'HEX' ? t(props.enableAlpha ? 'cdp.colorHexAlpha' : 'cdp.colorHex') : part === 'A' ? '0–1' : '0–255'
}
function setColor(next: Color) {
    if (!props.enableAlpha) next.alpha = 1
    color.value = next
    emit('change', next.getFormatsColorMap()[props.format ?? (props.enableAlpha ? 'RGBA' : 'RGB')])
}
function pick(value: string) {
    if (!props.disabled) setColor(new Color(value))
}
function edit(part: Part, value: string) {
    parts.value[part] = value
    validation.change()
    if (invalid.value.size) return
    const { R, G, B, A, HEX } = parts.value
    setColor(new Color(mode.value === 'hex' ? '#' + HEX.trim().replace(/^#/, '') : `rgba(${Number(R)}, ${Number(G)}, ${Number(B)}, ${props.enableAlpha ? Number(A) : 1})`))
}
function switchMode(next: string | number) {
    if (props.disabled || next === mode.value) return
    if (invalid.value.size) {
        void validation.flush()
        return
    }
    validation.reset()
    errors.value = new Set()
    parts.value = readParts(color.value)
    mode.value = next
}
function valid() {
    void validation.flush()
    return !invalid.value.size
}
defineExpose({ valid })
</script>

<style scoped>
.cdp-color-modes {
    flex: none;
    margin-block: 0 var(--td-spacer, 8px);
}
.cdp-color-editor {
    min-height: 0;
    overflow-y: auto;
}
.cdp-color-editor :deep(.t-input) {
    min-width: 0;
    --td-input-horizontal-padding: 0px;
    --td-input-vertical-padding: 0px;
}
.cdp-color-editor :deep(.cdp-color-part--invalid .t-input__tips) {
    color: var(--td-input-error-tips-color, var(--td-error-color));
}
.cdp-color-preview {
    display: block;
    width: var(--td-comp-size-xs, 24px);
    height: var(--td-comp-size-xs, 24px);
    border-radius: var(--td-radius-small, 4px);
    margin-inline-end: var(--td-spacer, 8px);
    overflow: hidden;
    border: 1px solid var(--td-component-stroke);
    background: repeating-conic-gradient(var(--td-bg-color-page) 0 25%, var(--td-component-stroke) 0 50%) 0 / 8px 8px;
}
.cdp-color-preview > span {
    display: block;
    width: 100%;
    height: 100%;
}
</style>
