export function activate(event: KeyboardEvent) {
    if (event.target !== event.currentTarget || !['Enter', ' '].includes(event.key)) return
    event.preventDefault()
    if (!event.repeat) (event.currentTarget as HTMLElement).click()
}

export function trapTab(event: KeyboardEvent, surface: Element | null) {
    if (event.key !== 'Tab' || !surface) return
    const targets = Array.from(surface.querySelectorAll<HTMLElement>('button, input, textarea, [tabindex="0"]')).filter((element) => element.getClientRects().length && element.tabIndex >= 0 && !element.matches(':disabled') && !element.closest('[inert]'))
    const first = targets[0]
    const last = targets.at(-1)
    if (!targets.includes(document.activeElement as HTMLElement) || (event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
        event.preventDefault()
        ;(event.shiftKey ? last : first)?.focus()
    }
}
