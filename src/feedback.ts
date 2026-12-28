import { ToastPlugin } from 'tdesign-mobile-vue'
import { h } from 'vue'

export function showToast(text: string, theme: 'success' | 'warning' | 'error' = 'error', duration = 2500, placement: 'top' | 'middle' = 'middle') {
    const message = text.trimEnd()
    const content = message.endsWith('...') ? message : message.replace(/[。.]$/, '')
    ToastPlugin({
        theme,
        placement,
        className: placement === 'top' ? 'app-editor-feedback' : undefined,
        duration,
        message: () => h('span', { role: theme === 'error' ? 'alert' : 'status' }, content),
    })
}
