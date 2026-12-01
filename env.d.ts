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
