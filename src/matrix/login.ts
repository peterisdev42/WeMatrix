import { t } from '@/i18n'
export type LoginField = 'homeserver' | 'account' | 'password'
type LoginErrors = Partial<Record<LoginField, string>>

const addressPattern = /^(?:https?:\/\/)?[^/\s\\:@%?#]+(?::\d{1,5})?(?:\/[^\s\\?#]*)?$/iu
const dnsLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i
const topLevelDomain = /^(?:[a-z]+|xn--[a-z0-9-]+)$/i
const matrixId = /^@[^\s:@/]+:[^\s/]+$/
const localAccount = /^@?[^\s:@/]+$/

function parseHomeserver(input: string): URL | string {
    const address = input.trim()
    if (!address) return t('login.serverRequired')
    if (!addressPattern.test(address) || /%(?![a-f\d]{2})/iu.test(address)) return t('login.invalidServer')

    try {
        const url = new URL(/^https?:\/\//i.test(address) ? address : `https://${address}`)
        const hostname = url.hostname.replace(/\.$/, '')
        const labels = hostname.split('.')
        if (hostname.length <= 253 && labels.length >= 2 && labels.every((label) => dnsLabel.test(label)) && topLevelDomain.test(labels[labels.length - 1] ?? '')) return url
    } catch {
        return t('login.invalidServer')
    }
    return t('login.invalidServer')
}

export function validateLogin(username: string, homeserver: string, password: string) {
    const server = parseHomeserver(homeserver)
    const account = username.trim()
    const errors: LoginErrors = {}

    if (typeof server === 'string') errors.homeserver = server
    if (!account) errors.account = t('login.accountRequired')
    else if (!matrixId.test(account) && !localAccount.test(account)) errors.account = t('login.invalidAccount')
    if (!password.trim()) errors.password = t('login.passwordRequired')

    if (typeof server === 'string' || errors.account || errors.password) return { errors }

    const userId = matrixId.test(account) ? account : `@${account.replace(/^@/, '')}:${server.host}`
    return { session: { userId, homeserver: server.href } }
}
