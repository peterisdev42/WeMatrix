import { watch } from 'vue'
import { createI18n } from 'vue-i18n'
import zhCN from './zh-CN.json'
import enUS from './en-US.json'

export type AppLocale = 'zh-CN' | 'en-US'
export const languageOptions = [
    { value: 'zh-CN', label: '简体中文' },
    { value: 'en-US', label: 'English' },
] as const
const storageKey = 'wematrix.locale'

function isLocale(value: unknown): value is AppLocale {
    return value === 'zh-CN' || value === 'en-US'
}

function readLocale(): AppLocale {
    try {
        const saved = localStorage.getItem(storageKey)
        if (isLocale(saved)) return saved
    } catch {
        // Use the default when storage is unavailable.
    }
    return 'zh-CN'
}

export const i18n = createI18n({
    legacy: false,
    locale: readLocale(),
    fallbackLocale: 'zh-CN',
    messages: { 'zh-CN': zhCN, 'en-US': enUS },
})

export const { locale, t } = i18n.global

export function setLocale(value: string) {
    if (isLocale(value)) locale.value = value
}

watch(
    locale,
    (value) => {
        if (typeof document !== 'undefined') document.documentElement.lang = value
        try {
            localStorage.setItem(storageKey, value)
        } catch {
            // The choice still applies to the current session.
        }
    },
    { immediate: true, flush: 'sync' },
)
