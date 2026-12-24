import type { Directive } from 'vue'
import './keyboard-focus.css'

// Text inputs match :focus-visible after pointer focus in Chromium. Limit the
// container cue to focus reached through sequential keyboard navigation.
let users = 0
let tabNavigation = false
let keyboardTarget: HTMLElement | undefined

function clearCue() {
    tabNavigation = false
    keyboardTarget?.removeAttribute('data-cdp-keyboard-focus')
    keyboardTarget = undefined
}

function keydown(event: KeyboardEvent) {
    if (event.key === 'Tab' && !event.altKey && !event.ctrlKey && !event.metaKey) tabNavigation = true
}

function focusin(event: FocusEvent) {
    const showCue = tabNavigation
    clearCue()
    if (showCue && event.target instanceof HTMLElement && event.target.matches('input, textarea')) {
        keyboardTarget = event.target.closest<HTMLElement>('.cdp-keyboard-focus') ?? undefined
        keyboardTarget?.setAttribute('data-cdp-keyboard-focus', '')
    }
}

function focusout(event: FocusEvent) {
    if (keyboardTarget?.contains(event.target as Node)) {
        keyboardTarget.removeAttribute('data-cdp-keyboard-focus')
        keyboardTarget = undefined
    }
}

export const vKeyboardFocus: Directive<HTMLElement> = {
    mounted() {
        if (users++ !== 0) return
        document.addEventListener('keydown', keydown, true)
        document.addEventListener('pointerdown', clearCue, true)
        document.addEventListener('focusin', focusin, true)
        document.addEventListener('focusout', focusout, true)
    },
    unmounted() {
        if (--users !== 0) return
        document.removeEventListener('keydown', keydown, true)
        document.removeEventListener('pointerdown', clearCue, true)
        document.removeEventListener('focusin', focusin, true)
        document.removeEventListener('focusout', focusout, true)
        clearCue()
    },
}
