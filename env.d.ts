/// <reference types="vite/client" />

declare module 'virtual:wematrix-licensing' {
    export const licensing: {
        license: string
        notices: string
        commercial: string
        source: string | null
        commit: string | null
        version: string
    }
}

// The locked TDesign package ships the runtime as .mjs and its declarations without that extension.
declare module 'tdesign-mobile-vue/es/_common/js/color-picker/color.mjs' {
    export { Color } from 'tdesign-mobile-vue/es/_common/js/color-picker/color'
}
