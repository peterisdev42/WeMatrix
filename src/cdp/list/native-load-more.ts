import { computed, watchPostEffect } from 'vue'

export function useNativeLoadMore(root: () => unknown, available: () => boolean, label: () => string) {
    const footer = computed(() => {
        const element = root()
        return element instanceof HTMLElement ? element.querySelector<HTMLElement>('.t-list__loading--wrapper') : null
    })
    watchPostEffect((cleanup) => {
        const element = footer.value
        if (!element || !available()) return
        function key(event: KeyboardEvent) {
            if (event.target !== element || !['Enter', ' '].includes(event.key)) return
            event.preventDefault()
            if (!event.repeat) element?.click()
        }
        element.tabIndex = 0
        element.setAttribute('role', 'button')
        element.setAttribute('aria-label', label())
        element.addEventListener('keydown', key)
        cleanup(() => {
            element.removeAttribute('tabindex')
            element.removeAttribute('role')
            element.removeAttribute('aria-label')
            element.removeEventListener('keydown', key)
        })
    })
    return footer
}
