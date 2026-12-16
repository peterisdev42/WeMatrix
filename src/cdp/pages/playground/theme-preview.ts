import type { Router } from 'vue-router'

interface Preview {
    original: string | null
    colorScheme: string
    value: 'light' | 'dark'
}

let preview: Preview | undefined

export function readPreviewTheme() {
    return preview?.value ?? (document.documentElement.getAttribute('theme-mode') === 'dark' ? 'dark' : 'light')
}

export function setPreviewTheme(router: Router, value: 'light' | 'dark') {
    const root = document.documentElement
    if (!preview) {
        preview = { original: root.getAttribute('theme-mode'), colorScheme: root.style.colorScheme, value }
        const stop = router.afterEach((to, from, failure) => {
            if (failure || to.name === 'widget-gallery' || from.name !== 'widget-gallery') return
            if (preview && root.getAttribute('theme-mode') === preview.value) {
                if (preview.original) root.setAttribute('theme-mode', preview.original)
                else root.removeAttribute('theme-mode')
                root.style.colorScheme = preview.colorScheme
            }
            preview = undefined
            stop()
        })
    }
    preview.value = value
    root.setAttribute('theme-mode', value)
    root.style.colorScheme = value
}
