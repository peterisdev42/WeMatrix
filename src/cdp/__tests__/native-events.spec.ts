import { expect, it, vi } from 'vitest'
import { enhanceNativeButtons, forwardNativePointer, nativeButtonKey, nativePickerPointer } from '../widget/native-events'

it('only translates eligible mouse and keyboard activations to native picker gestures', () => {
    const panel = document.createElement('div')
    panel.innerHTML = '<div class="t-picker-item__item">Option</div><div class="t-picker-item__item t-picker-item__item--disabled">Unavailable</div><button class="t-picker__confirm">Confirm</button>'
    const option = panel.querySelector('.t-picker-item__item')
    const disabled = panel.querySelector('.t-picker-item__item--disabled')
    const confirm = panel.querySelector('button')
    if (!option || !disabled || !confirm) throw new Error('Missing picker elements')
    const touches = vi.fn<EventListener>()
    const clicks = vi.fn<EventListener>()
    panel.addEventListener('touchend', touches)
    panel.addEventListener('pointerup', nativePickerPointer)
    panel.addEventListener('keydown', nativeButtonKey)
    confirm.addEventListener('click', clicks)
    enhanceNativeButtons(panel)
    expect(option.getAttribute('aria-label')).toBe('Option')
    expect(disabled.getAttribute('tabindex')).toBeNull()
    option.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 1, pointerType: 'mouse' }))
    option.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' }))
    disabled.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse' }))
    disabled.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }))
    expect(touches).not.toHaveBeenCalled()
    option.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse' }))
    option.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: ' ' }))
    expect(touches).toHaveBeenCalledTimes(2)
    expect(touches.mock.lastCall?.[0].target).toBe(option)
    confirm.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Tab' }))
    expect(clicks).not.toHaveBeenCalled()
    confirm.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }))
    expect(clicks).toHaveBeenCalledTimes(1)
})

it('forwards held pointer drag and cancel to the native touch control and ignores unrelated input', () => {
    const panel = document.createElement('div')
    panel.innerHTML = '<div class="thumb"><span></span></div><button>Other</button>'
    const thumb = panel.querySelector('.thumb')
    const handle = thumb?.firstElementChild
    const other = panel.querySelector('button')
    if (!thumb || !handle || !other) throw new Error('Missing drag elements')
    // jsdom omits pointer capture. Supply its captured-ID state at the DOM boundary.
    let captured: number | undefined
    Object.defineProperties(thumb, {
        setPointerCapture: {
            value: (id: number) => {
                captured = id
            },
        },
        hasPointerCapture: { value: (id: number) => captured === id },
    })
    const received: string[] = []
    for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
        panel.addEventListener(type, (event) => received.push(event.type))
    }
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const) {
        panel.addEventListener(type, (event) => forwardNativePointer(event, '.thumb'))
    }
    const pointer = (target: Element, type: string, init: PointerEventInit = {}) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'mouse', pointerId: 3, ...init }))
    pointer(handle, 'pointermove')
    pointer(handle, 'pointerdown', { pointerType: 'touch' })
    pointer(handle, 'pointerdown', { button: 2 })
    pointer(other, 'pointerdown')
    expect(received).toEqual([])
    pointer(handle, 'pointerdown')
    pointer(handle, 'pointermove', { pointerId: 7 })
    pointer(handle, 'pointermove')
    pointer(handle, 'pointercancel')
    captured = undefined
    pointer(handle, 'pointerup')
    pointer(handle, 'pointerdown')
    pointer(handle, 'pointerup')
    expect(received).toEqual(['touchstart', 'touchmove', 'touchcancel', 'touchstart', 'touchend'])
})
