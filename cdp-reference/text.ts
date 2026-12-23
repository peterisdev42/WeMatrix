const preferences = new URLSearchParams(location.search)
export const english = preferences.get('lang') === 'en'
export const t = (zh: string, en: string) => (english ? en : zh)

document.documentElement.lang = t('zh-CN', 'en')
document.documentElement.setAttribute('theme-mode', preferences.get('theme') === 'dark' ? 'dark' : 'light')

export const labels = {
    back: t('返回', 'Back'),
    cancel: t('取消', 'Cancel'),
    confirm: t('确定', 'Confirm'),
    save: t('保存', 'Save'),
    create: t('创建', 'Create'),
    nickname: t('昵称', 'Nickname'),
    nicknamePlaceholder: t('请输入昵称', 'Enter nickname'),
    nicknameRequired: t('昵称不能为空', 'Enter a nickname'),
    nicknameHelp: t('房间成员会看到此昵称。', 'Room members will see this nickname.'),
    nicknameLong: t('昵称不能超过 32 个字符，请缩短后再试。字母、数字和中文均可使用。', 'Use at most 32 characters. Shorten the nickname and try again. Letters, numbers and Chinese characters are allowed.'),
    limit: t('人数上限', 'Member limit'),
    room: t('房间简介', 'Room description'),
    reminders: t('消息提醒', 'Message alerts'),
    preview: t('通知预览', 'Notification previews'),
    volume: t('媒体音量', 'Media volume'),
    volumeHelp: t('调整媒体播放时的音量。', 'Adjust the volume during media playback.'),
    range: t('提醒范围', 'Alert range'),
    failure: t('操作失败，请重试', 'Something went wrong. Try again'),
    selected: t('已开启', 'On'),
    unselected: t('已关闭', 'Off'),
}

export const sampleTitles = [t('账户资料', 'Account details'), t('修改昵称', 'Edit nickname'), t('注册资料', 'Registration details'), t('音量与提醒', 'Volume and alerts'), t('创建房间', 'Create room'), t('房间简介', 'Room description'), t('通知设置', 'Notification settings'), t('提醒偏好', 'Alert preferences'), t('通知对象', 'Notification recipients'), t('成员管理', 'Manage members')]
export const matrixId = '@alice-with-a-long-account-identifier-for-reference-review:matrix.example.org'
export const initialBio = t('这里是产品讨论室。\\n\\n请在发布前阅读置顶公告。', 'This is the product discussion room.\\n\\nRead the pinned announcement before posting.').replaceAll('\\n', '\n')
export const people = [
    { id: 'alice', label: t('张三', 'Alice'), description: t('房间管理员', 'Room admin') },
    { id: 'li', label: t('李四', 'Lee'), description: t('产品团队', 'Product team') },
    { id: 'wang', label: t('王五', 'Wang'), description: t('访客', 'Guest'), disabled: true },
]
export const levels = [
    { label: t('全部消息', 'All messages'), value: 'all' },
    { label: t('仅提及我', 'Mentions only'), value: 'mentions' },
    { label: t('静音', 'Mute'), value: 'mute', disabled: true },
]
export const intervals = [5, 10, 15, 30, 60].map((minutes) => ({
    value: 'm' + minutes,
    label: t(minutes + ' 分钟', minutes + ' min'),
}))
