import { createVNode } from 'vue'
import { DateTimePicker } from 'tdesign-mobile-vue'
import type { TdDateTimePickerProps } from 'tdesign-mobile-vue/es/date-time-picker/type'

type VerifiedDateTimePickerProps = Omit<TdDateTimePickerProps, 'mode'> & {
    mode: NonNullable<TdDateTimePickerProps['mode']> | [null, 'minute']
}

const props = { mode: [null, 'minute'], format: 'HH:mm' } satisfies VerifiedDateTimePickerProps
createVNode(DateTimePicker, props)
