import { inject, type InjectionKey } from 'vue'

export const cellGroupTitle: InjectionKey<() => string> = Symbol('CDP Cell Group title')

export function useCellDescription(title: () => string) {
    const groupTitle = inject(cellGroupTitle, () => '')
    const normalize = (text: string) =>
        text
            .trim()
            .toLowerCase()
            .replace(/[\s\p{Dash_Punctuation}]+/gu, ' ')

    return (...parts: string[]) => {
        const seen = new Set([normalize(title()), normalize(groupTitle()), ''])
        return parts
            .filter((part) => {
                const key = normalize(part)
                if (seen.has(key)) return false
                seen.add(key)
                return true
            })
            .join('\n')
    }
}
