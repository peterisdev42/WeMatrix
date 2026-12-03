export function pickWithPointer(event: PointerEvent) {
    if (event.pointerType === 'touch' || event.button !== 0 || !(event.target instanceof Element)) return
    const option = event.target.closest('.t-picker-item__item')
    if (!option) return

    // TDesign's wheel handles touch input only.
    const point = { pageY: event.pageY, clientX: event.clientX, clientY: event.clientY }
    for (const type of ['touchstart', 'touchend']) {
        const touch = new Event(type, { bubbles: true, cancelable: true })
        Object.defineProperties(touch, { touches: { value: type === 'touchstart' ? [point] : [] }, changedTouches: { value: [point] } })
        option.dispatchEvent(touch)
    }
}
