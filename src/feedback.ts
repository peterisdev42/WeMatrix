import { ToastPlugin } from 'tdesign-mobile-vue'
import { h } from 'vue'

export function showToast(text: string, theme: 'success' | 'warning' | 'error' = 'error', duration = 2500) {
    const message = text.trimEnd()
    const content = message.endsWith('...') ? message : message.replace(/[。.]$/, '')
    ToastPlugin({
        theme,
        placement: 'middle',
        duration,
        message: () => h('span', { role: theme === 'error' ? 'alert' : 'status' }, content),
    })
}
