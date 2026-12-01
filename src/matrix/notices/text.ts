import { locale, t } from '@/i18n'
import type { Notice } from './model'

export function noticeText({ message }: Notice) {
    const params = message.params ?? {}
    const count = params.count
    if (typeof count === 'number') {
        return t(message.key, { ...params, count: new Intl.NumberFormat(locale.value).format(count) }, count)
    }
    return t(message.key, params)
}
