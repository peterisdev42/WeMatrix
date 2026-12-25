import type { PageAdapters } from '@/cdp'
import { t } from '@/i18n'
import { useNavigation } from './navigation'

export function useCdpAdapters(links = true): PageAdapters {
    const navigation = useNavigation()
    const entry = navigation.getEntryState()
    return {
        navigation: {
            navigate: async (target) => {
                await navigation.router.push(target)
            },
            back: (fallback) => navigation.backTo(fallback ?? 'me'),
            canNavigate: (target) => {
                try {
                    return navigation.router.resolve(target).matched.length > 0
                } catch {
                    return false
                }
            },
            href: links ? (target) => navigation.router.resolve(target).href : undefined,
        },
        translate: (key) => t(key),
        browser: {
            canCopy: () => typeof navigator.clipboard?.writeText === 'function',
            copy: (value) => navigator.clipboard.writeText(value),
            open: (url) => {
                window.open(url.href, '_blank', 'noopener,noreferrer')
            },
            canShare: () => typeof navigator.share === 'function',
        },
        scroll: {
            read(id) {
                const offset = entry?.get(id)
                return typeof offset === 'number' ? offset : 0
            },
            write(id, offset) {
                entry?.set(id, offset)
            },
        },
    }
}
