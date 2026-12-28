const pickerOption = '.t-picker-item__item:not(.t-picker-item__item--disabled)'
const nativeButtons = [pickerOption, '.t-picker__confirm', '.t-picker__cancel', '.t-cascader__step', '.t-calendar__dates-item:not(.t-calendar__dates-item--disabled)', '.t-calendar-header__icon:not(.t-calendar-header__icon--disabled)', '.t-tree-select__item:not(.t-tree-select__item--disabled)', '.t-tree-select .t-side-bar-item:not(.t-side-bar-item--disabled)', '.t-color-picker__swatches-item', '.t-upload__item--add', '.t-upload__delete-btn'].join(', ')

const choiceInput = '.t-radio__original'
const groupCheckbox = '.t-checkbox-group .t-checkbox'

export function labelNativeRadios(panel: Element) {
    for (const input of panel.querySelectorAll<HTMLInputElement>(choiceInput)) {
        const caption = input.closest('.t-radio')?.querySelector('.t-radio__title')?.textContent?.trim()
        if (caption) input.setAttribute('aria-label', caption)
    }
}

type Point = Pick<PointerEvent, 'clientX' | 'clientY' | 'pageX' | 'pageY'>

function touch(target: Element, type: string, point: Point) {
    const event = new Event(type, { bubbles: true, cancelable: true })
    const touches = type === 'touchend' || type === 'touchcancel' ? [] : [point]
    Object.defineProperties(event, {
        touches: { value: touches },
        changedTouches: { value: [point] },
        targetTouches: { value: touches },
    })
    target.dispatchEvent(event)
}

function pick(target: Element) {
    const { x, y, width, height } = target.getBoundingClientRect()
    const clientX = x + width / 2
    const clientY = y + height / 2
    const point = { clientX, clientY, pageX: clientX + window.scrollX, pageY: clientY + window.scrollY }
    touch(target, 'touchstart', point)
    touch(target, 'touchend', point)
}

export function nativePickerPointer(event: PointerEvent) {
    if (event.pointerType === 'touch' || event.button !== 0 || !(event.target instanceof Element)) return
    const option = event.target.closest(pickerOption)
    if (option) pick(option)
}

export function enhanceNativeButtons(panel: Element) {
    labelNativeRadios(panel)
    for (const day of panel.querySelectorAll<HTMLElement>('.t-calendar__dates-item')) {
        if (day.classList.contains('t-calendar__dates-item--disabled')) {
            day.tabIndex = -1
            day.setAttribute('aria-disabled', 'true')
            day.removeAttribute('role')
        } else {
            day.removeAttribute('aria-disabled')
        }
    }
    for (const button of panel.querySelectorAll<HTMLElement>('.t-calendar-header__icon')) {
        const disabled = button.classList.contains('t-calendar-header__icon--disabled')
        button.setAttribute('role', 'button')
        button.setAttribute('aria-disabled', String(disabled))
        button.tabIndex = disabled ? -1 : 0
    }
    for (const element of panel.querySelectorAll<HTMLElement>(nativeButtons)) {
        const text = element.textContent?.trim() || element.querySelector<HTMLElement>('.t-color-picker__swatches-inner')?.style.backgroundColor
        if (!text) continue
        element.tabIndex = 0
        element.setAttribute('role', 'button')
        element.setAttribute('aria-label', text)
    }
}

export function nativeButtonKey(event: KeyboardEvent) {
    if (event.defaultPrevented || (event.key !== 'Enter' && event.key !== ' ')) return
    const target = event.target
    if (target instanceof HTMLElement && ((target instanceof HTMLInputElement && target.matches(choiceInput) && !target.disabled) || (target.matches(groupCheckbox) && target.tabIndex === 0))) {
        event.preventDefault()
        target.click()
        return
    }
    if (!(target instanceof HTMLElement) || !target.matches(nativeButtons) || target.tabIndex !== 0) return
    event.preventDefault()
    if (target.matches(pickerOption)) pick(target)
    else target.click()
}

export function wrapOverlayFocus(event: KeyboardEvent, panel: HTMLElement) {
    const controls = [...panel.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [tabindex="0"]')]
    const boundary = event.shiftKey ? controls[0] : controls.at(-1)
    if (document.activeElement !== boundary) return
    event.preventDefault()
    const next = event.shiftKey ? controls.at(-1) : controls[0]
    next?.focus()
}

export function isActionSheetSelection(event: unknown) {
    return event === 'select' || (typeof event === 'object' && event !== null && 'trigger' in event && event.trigger === 'selected')
}

const touchEvent = {
    pointerdown: 'touchstart',
    pointermove: 'touchmove',
    pointerup: 'touchend',
    pointercancel: 'touchcancel',
} as const

export function forwardNativePointer(event: PointerEvent, selector: string) {
    if (event.pointerType === 'touch' || !(event.target instanceof Element)) return
    const target = event.target.closest<HTMLElement>(selector)
    if (!target) return
    if (event.type === 'pointerdown') {
        if (event.button !== 0) return
        target.setPointerCapture(event.pointerId)
    } else if (!target.hasPointerCapture(event.pointerId)) {
        return
    }
    const type = Object.entries(touchEvent).find(([name]) => name === event.type)?.[1]
    if (type) touch(target, type, event)
}
