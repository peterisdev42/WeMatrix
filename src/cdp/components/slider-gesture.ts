import type { SliderValue } from 'tdesign-mobile-vue'

export interface SliderGesture {
    x: number
    y: number
    initial: SliderValue
    nativeThumb: number
    endpoint?: number
    direction?: 'x' | 'y'
}

export function trackSliderGesture(gesture: SliderGesture, event: TouchEvent) {
    const touch = event.changedTouches[0]
    if (!touch) return
    const x = Math.abs(touch.clientX - gesture.x)
    const y = Math.abs(touch.clientY - gesture.y)
    if (!gesture.direction && Math.max(x, y) >= 5) {
        gesture.direction = x >= y ? 'x' : 'y'
        if (gesture.direction === 'x') {
            const initial = gesture.initial
            gesture.endpoint = Array.isArray(initial) && initial[0] === initial[1] ? Number(touch.clientX > gesture.x) : gesture.nativeThumb
        }
    }
    if (gesture.direction !== 'x') event.stopPropagation()
}

export function sliderGestureValue(gesture: SliderGesture, value: SliderValue, preview: SliderValue): SliderValue {
    if (gesture.direction !== 'x') return preview
    if (gesture.endpoint === undefined || !Array.isArray(value) || !Array.isArray(gesture.initial) || !Array.isArray(preview)) return value
    // TDesign sorts its emitted pair when the native thumb crosses the fixed one.
    const untouched = preview[1 - gesture.nativeThumb]
    const moved = value[0] === untouched ? value[1]! : value[0]!
    const [lower, upper] = gesture.initial as [number, number]
    return gesture.endpoint === 0 ? [Math.min(moved, upper), upper] : [lower, Math.max(lower, moved)]
}
