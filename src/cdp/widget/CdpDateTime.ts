import { createVNode, defineComponent } from 'vue'
import type { PropType } from 'vue'
import { DateTimePicker } from 'tdesign-mobile-vue'
import type { TdDateTimePickerProps } from 'tdesign-mobile-vue/es/date-time-picker/type'

type VerifiedProps = Omit<TdDateTimePickerProps, 'mode'> & { mode: NonNullable<TdDateTimePickerProps['mode']> | [null, 'minute'] }

const modes = {
    'date-picker': { mode: ['date'], format: 'YYYY/MM/DD' },
    'time-picker': { mode: [null, 'minute'], format: 'HH:mm' },
    'datetime-picker': { mode: 'minute', format: 'YYYY/MM/DD HH:mm' },
} satisfies Record<string, Pick<VerifiedProps, 'mode' | 'format'>>

export default defineComponent({
    name: 'CdpDateTime',
    props: {
        kind: { type: String as PropType<keyof typeof modes>, required: true },
        value: String,
        start: [String, Number],
        end: [String, Number],
        title: String,
        confirmLabel: { type: String, required: true },
        cancelLabel: { type: String, required: true },
    },
    emits: {
        confirm: (value: string) => typeof value === 'string',
        cancel: () => true,
    },
    setup(props, { emit }) {
        return () => {
            const nativeProps: VerifiedProps = {
                ...modes[props.kind],
                title: props.title,
                value: props.value?.replaceAll('-', '/'),
                start: props.start,
                end: props.end,
                confirmBtn: props.confirmLabel,
                cancelBtn: props.cancelLabel,
                onConfirm(value) {
                    if (typeof value === 'string') emit('confirm', value.replaceAll('/', '-'))
                },
                onCancel() {
                    emit('cancel')
                },
            }
            return createVNode(DateTimePicker, nativeProps)
        }
    },
})
