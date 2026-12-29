import type { PageConfig, RemoteBlock, Scalar, WidgetConfig } from '@/cdp'
import { delay } from './fixtures'
import { playgroundLocation } from './catalog'

const names = ['Ari', 'Bo', 'Chao', 'Dara', 'Emi', 'Fran', 'Gao', 'Han', 'Iman', 'Jin', 'Kai', 'Lin']
const awayNames = ['Mina', 'Noa', 'Omar']
const pageSize = 6

export function memberListPage(view: Scalar, translate: (text: string) => string): PageConfig {
    const block = (id: string, group: string, start: number): RemoteBlock<'readonly'> => {
        let failAppend = start === 0 && view === 'available'
        return {
            id,
            kind: 'remote',
            rowKind: 'readonly',
            group: { title: () => translate(group) },
            emptyMessage: () => translate(start ? 'No guest members' : 'No device members'),
            pagination: 'cursor',
            skeleton: { count: 2, layout: { template: 'S1' } },
            source: {
                async load({ cursor, query, signal }) {
                    await delay(view === 'available' ? 550 : 250, signal)
                    if (cursor && !query && failAppend) {
                        failAppend = false
                        throw new Error(translate('Example request failed'))
                    }
                    const candidates = view === 'away' ? (start ? [] : awayNames) : names
                    const queryText = query.trim().toLowerCase()
                    const matches = candidates
                        .map((name, index) => ({ name, index }))
                        .filter(({ name }) => name.toLowerCase().includes(queryText))
                    const offset = cursor ? Number(cursor) : 0
                    const items = matches.slice(offset, offset + pageSize).map(({ name, index }): WidgetConfig<'readonly'> => ({
                        id: id + '-' + index,
                        kind: 'readonly',
                        label: start ? name + ' · ' + translate('Guest') : name,
                        binding: { read: () => translate(view === 'away' ? 'Away' : 'Available') },
                    }))
                    const next = offset + pageSize
                    return { items, nextCursor: next < matches.length ? String(next) : null }
                },
            },
        }
    }
    return {
        id: 'cdp-member-status',
        navbar: { title: () => translate('Member status'), back: { fallback: playgroundLocation() } },
        search: view === 'restricted' ? undefined : { label: () => translate('Search members') },
        blocks: view === 'restricted'
            ? [{ kind: 'static', id: 'member-list-unavailable', widgets: [{ kind: 'readonly', id: 'unavailable-members', label: () => translate('Member list unavailable'), binding: { read: () => '' } }] }]
            : [block('device-members', 'Device members', 0), block('guest-members', 'Guest members', 1)],
    }
}
