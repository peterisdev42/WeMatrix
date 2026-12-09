import type { MockMcrOptions } from '../../src/matrix/mock-service'
import type { McrIntent } from '../../src/mcr-ui/model'

let wire: Parameters<NonNullable<MockMcrOptions['observeWire']>>[0] | undefined
let submissions: McrIntent[] = []
let confirmations = 0

export function watchWire(value: NonNullable<typeof wire>) {
    wire = value
}

export function trackIntent({ target, values, revision, generation }: McrIntent) {
    submissions.push(structuredClone({ target, values, revision, generation }))
}
export function trackApproval() {
    confirmations++
}
export function clearIntents() {
    submissions = []
    confirmations = 0
}
export function readWire() {
    return { wire, submissions, confirmations }
}

export function seedMemberCoverage(fixture: NonNullable<typeof wire>) {
    if (window.name !== 'ia-member-coverage') return
    const room = fixture.sync.rooms.join['!weekend:matrix.example']
    const events = room?.state?.events
    const template = events?.find((event) => event.type === 'm.room.member')
    if (!room || !events || !template) throw new Error('Expected the member coverage fixture room')
    const add = (user: string, membership: string, displayname: string) => {
        const state_key = `@${user}:matrix.example`
        events.push({
            ...template,
            event_id: `$coverage-${user}`,
            state_key,
            sender: state_key,
            content: { membership, displayname },
        })
    }
    for (let index = 0; index < 330; index++) add(`coverage-${index}`, 'join', `Member ${index}`)
    add('coverage-request', 'knock', 'Waiting member')
    add('coverage-ban', 'ban', 'Banned member')
    add('coverage-future', 'future', 'Unknown member')
    room.summary['m.joined_member_count'] = events.filter(({ type, content }) => type === 'm.room.member' && content.membership === 'join').length
}
