import { locale, t } from './index'
import zhCN from './zh-CN.json'
import type { MatrixEvent } from '@/matrix/events'

const demoKeys = new Map(Object.entries(zhCN.demo).map(([key, text]) => [text, `demo.${key}`]))

/** Apply translations to content that originated in the demo fixtures. */
export function localizeDemoText(text: string): string {
    if (locale.value === 'zh-CN') return text
    const key = demoKeys.get(text)
    if (key) return t(key)

    const group = /^(.*) · (\d+) 组$/.exec(text)
    if (group?.[1]) return t('demo.groupName', { name: localizeDemoText(group[1]), count: Number(group[2]) })

    const welcome = /^欢迎来到(.+)。$/.exec(text)
    if (welcome?.[1]) return t('demo.welcomeRoom', { name: localizeDemoText(welcome[1]) })

    return text
}

export function localizeDemoEvent(event: MatrixEvent): MatrixEvent {
    if (locale.value === 'zh-CN') return event
    if (event.type === 'm.room.message') {
        const replacement = event.content['m.new_content']
        return {
            ...event,
            content: {
                ...event.content,
                body: localizeDemoText(event.content.body),
                ...(replacement ? { 'm.new_content': { ...replacement, body: localizeDemoText(replacement.body) } } : {}),
            },
        }
    }
    if (event.type === 'm.sticker') return { ...event, content: { ...event.content, body: localizeDemoText(event.content.body) } }
    if (event.type === 'org.matrix.msc3381.poll.start' && 'org.matrix.msc3381.poll.start' in event.content) {
        const poll = event.content['org.matrix.msc3381.poll.start']
        const textKey = 'org.matrix.msc1767.text'
        const translate = <T extends object>(value: T): T => {
            if (!(textKey in value) || typeof value[textKey] !== 'string') return value
            return { ...value, [textKey]: localizeDemoText(value[textKey]) }
        }
        return {
            ...event,
            content: {
                ...translate(event.content),
                'org.matrix.msc3381.poll.start': { ...poll, question: translate(poll.question), answers: poll.answers.map(translate) },
            },
        }
    }
    return event
}
