import { t } from '@/i18n'

function sendTouch(target: Element, type: string, point: Pick<PointerEvent, 'pageX' | 'pageY' | 'clientX' | 'clientY'>) {
    const touch = new Event(type, { bubbles: true, cancelable: true })
    const live = type === 'touchend' || type === 'touchcancel' ? [] : [point]
    Object.defineProperties(touch, { changedTouches: { value: [point] }, touches: { value: live }, targetTouches: { value: live } })
    target.dispatchEvent(touch)
}

// The 1.17.2 wheel reads native touch events. Forward a desktop or keyboard
// selection to the existing item without maintaining a second wheel value.
function pickOption(option: Element) {
    const { x, y, width, height } = option.getBoundingClientRect()
    const clientX = x + width / 2
    const clientY = y + height / 2
    const point = { clientX, clientY, pageX: clientX + window.scrollX, pageY: clientY + window.scrollY }
    sendTouch(option, 'touchstart', point)
    sendTouch(option, 'touchend', point)
}

export function pickWithPointer(event: PointerEvent) {
    if (event.pointerType === 'touch' || event.button !== 0 || !(event.target instanceof Element)) return
    const option = event.target.closest('.t-picker-item__item')
    if (option) pickOption(option)
}

export function sliderThumbs(host: HTMLElement | null) {
    return [...(host?.querySelectorAll<HTMLElement>('.t-slider__dot') ?? [])]
}

export function sliderBounds(values: readonly number[], index: number) {
    return [index === 1 ? (values[0] ?? 0) : 0, index === 0 ? (values[1] ?? 100) : 100] as const
}

export function sliderKey(event: KeyboardEvent, current: number, min: number, max: number) {
    switch (event.key) {
        case 'ArrowLeft':
        case 'ArrowDown':
            return Math.max(min, current - 1)
        case 'ArrowRight':
        case 'ArrowUp':
            return Math.min(max, current + 1)
        case 'Home':
            return min
        case 'End':
            return max
    }
}

export function forwardSliderPointer(event: PointerEvent) {
    if (event.pointerType === 'touch' || !(event.target instanceof HTMLElement)) return
    const thumb = event.target.closest<HTMLElement>('.t-slider__dot')
    if (!thumb) return
    if (event.type === 'pointerdown') {
        if (event.button !== 0) return
        thumb.setPointerCapture(event.pointerId)
        thumb.focus()
    } else if (!thumb.hasPointerCapture(event.pointerId)) {
        return
    }
    const type = { pointerdown: 'touchstart', pointermove: 'touchmove', pointerup: 'touchend', pointercancel: 'touchcancel' }[event.type]
    if (type) sendTouch(thumb, type, event)
}

export function nativeButton(element: Element, name?: string, disabled = false) {
    element.setAttribute('role', 'button')
    element.setAttribute('tabindex', disabled ? '-1' : '0')
    element.setAttribute('data-widget-keyboard', '')
    if (name) element.setAttribute('aria-label', name)
    if (disabled) element.setAttribute('aria-disabled', 'true')
    else element.removeAttribute('aria-disabled')
}

export function activateNativeButton(event: KeyboardEvent) {
    const target = event.target
    if (!(target instanceof Element) || !target.hasAttribute('data-widget-keyboard') || target.getAttribute('aria-disabled') === 'true') return
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    event.stopPropagation()
    if (target.matches('.t-picker-item__item')) pickOption(target)
    else {
        target.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        if (target.closest('.t-input__wrap--suffix-icon')) {
            requestAnimationFrame(() => activeNativeEditor()?.querySelector<SVGElement>('.t-input__wrap--suffix-icon svg')?.focus())
        }
    }
}

export function activeNativeEditor() {
    const panels = document.querySelectorAll<HTMLElement>('.t-dialog, .t-calendar, .t-cascader, .t-action-sheet, .t-picker, .widget-popup')
    return [...panels].reverse().find((panel) => panel.getClientRects().length > 0)
}

// Apply keyboard semantics to the existing nodes that 1.17.2 renders as divs,
// and name native fields whose labels fall through to a wrapper.
export function nameEditorControls(panel: HTMLElement, label: string) {
    panel.setAttribute('role', 'dialog')
    panel.setAttribute('aria-modal', 'true')
    panel.setAttribute('aria-label', label)
    panel.tabIndex = -1

    for (const option of panel.querySelectorAll('.t-picker-item__item:not(.t-picker-item__item--disabled), .t-calendar__dates-item:not(.t-calendar__dates-item--disabled), .t-cascader__step, .t-tree-select__item, .t-color-picker__swatches-item')) {
        const swatch = option.querySelector<HTMLElement>('.t-color-picker__swatches-inner')?.style.backgroundColor
        if (option.textContent?.trim() || swatch) nativeButton(option, swatch)
    }
    for (const step of panel.querySelectorAll('.t-calendar-header__action')) {
        const previous = step === step.parentElement?.firstElementChild
        step.querySelectorAll('.t-calendar-header__icon').forEach((icon) => nativeButton(icon, t(previous ? 'widgets.previousMonth' : 'widgets.nextMonth'), icon.classList.contains('t-calendar-header__icon--disabled')))
    }
    panel.querySelectorAll('.t-picker__confirm, .t-picker__cancel').forEach((button) => nativeButton(button))
    panel.querySelectorAll('.t-calendar__close-btn, .t-cascader__close-btn').forEach((button) => nativeButton(button, t('common.cancel')))
    panel.querySelectorAll('.t-upload__item--add').forEach((button) => nativeButton(button, t('widgets.upload')))
    panel.querySelectorAll('.t-upload__delete-btn, .t-upload__list-item-delete').forEach((button) => nativeButton(button, t('widgets.removeFile')))

    const password = panel.querySelector<HTMLInputElement>('input[name="password"]')
    const toggle = panel.querySelector('.t-input__wrap--suffix-icon svg')
    if (password && toggle) nativeButton(toggle, t(password.type === 'password' ? 'widgets.reveal' : 'widgets.hide') + ' ' + label)
    panel.querySelectorAll('.t-radio input').forEach((field) => {
        const name = field.closest('.t-radio')?.querySelector('.t-radio__content')?.textContent?.trim()
        if (name) field.setAttribute('aria-label', name)
    })
    panel.querySelectorAll('.t-checkbox-group .t-checkbox').forEach((box) => {
        const checked = box.classList.contains('t-checkbox--checked')
        nativeButton(box, box.querySelector('.t-checkbox__content')?.textContent?.trim())
        box.setAttribute('role', 'checkbox')
        box.setAttribute('aria-checked', String(checked))
    })
}

export function containEditorTab(event: KeyboardEvent, panel: HTMLElement) {
    if (event.key !== 'Tab') return
    const focusable = [...panel.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled):not([type="file"]), textarea:not(:disabled), [tabindex="0"]')].filter((element) => element.tabIndex >= 0 && element.getClientRects().length && getComputedStyle(element).visibility === 'visible')
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (!first || !last) return
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault()
        last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
    }
}
