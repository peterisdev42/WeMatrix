# 普通设置迁移清单

基线为 `main` 的 `1dc59b0bd8412f0c2cb9b54fc8205e549bdec2c3`。下表保留 G0 发现的旧业务语义，并列出 SPEC 1.1 迁移后的真实定位。G4 已完成代码迁移，验收状态见 [验收报告](acceptance-report.md)。

## 导航和路由分支

| 路径和旧入口 | 现有行为、条件和依赖 | SPEC 映射 | 迁移后定位 |
|---|---|---|---|
| `/me` → `/setting/account` | 昵称、Matrix ID、52px TDesign Avatar，点击进入账户 | `navigation`，Home 账户保留原生 Avatar | `data-testid="account"` |
| `/me` → `/setting/general` | 常驻，`setting` 图标 | `navigation` | `data-testid="general"` |
| `/me` → `/setting/notifications` | 常驻，`notification` 图标 | `navigation` | `data-testid="notifications"` |
| `/me` → `/setting/privacy` | 常驻，`lock-on` 图标 | `navigation` | `data-testid="privacy"` |
| `/me` → `/setting/about` | 常驻，`info-circle` 图标 | `navigation` | `data-testid="about"` |
| `/me` → `/setting/debug` | 独立无标题组，`bug` 图标 | `navigation` | `data-testid="debug"` |
| `/setting` | 等同通用设置，路由名 `setting` | 复用通用页面配置 | `data-cdp-page="settings-general"` |
| `/setting/:category` 未知类别 | 设置标题和空态 | CDP List 空态 | `data-cdp-page="settings-<category>"`、原生 Empty |
| `/setting/announcement?id=…&event=…` | 由置顶公告的操作打开。缺少任一参数、公告不存在或失效时显示空态 | CDP List／公告项 | `data-cdp-page="settings-announcement"` |
| `/setting/debug/widgets` | 路由名 `widget-gallery`，调试入口常驻，旧 Gallery 含返回、演示操作和 About 往返 | 兼容入口 → Playground | `data-testid="widget-gallery"` |
| 未登录访问任一设置 URL | 全局守卫重定向至 `login`，已登录访问 `login` 返回 `message` | 保留 router 守卫 | `/login` 重定向 |

普通类别共用 `/setting/:category?`，未发现为 profile、appearance、diagnostics、visibility、application 或 notice-scenarios 创建独立路由。这些是内容分组。只有 room/space 拥有旧 MCR 子路由。根设置返回由应用导航适配处理，Home “我的”及调试 Gallery 的返回和浏览器历史行为已有回归用例。

## 设置项和业务绑定

| 类别／现有分组 | 旧 ID 或有稳定来源的行 | 旧控件、绑定和条件 | SPEC 映射 | 迁移后定位 |
|---|---|---|---|---|
| account / profile | `nickname` | 对话框，`profileName` → trim → `setDisplayName`，长度上限 32，沿用服务错误 | `text` | `data-testid="nickname"` |
| account / profile | `matrix-id` | 只读 `session.user_id` | `readonly` | `data-testid="matrix-id"` |
| account / profile | `homeserver` | 只读 `session.baseUrl` | `readonly` | `data-testid="homeserver"` |
| account / session | `logout` | 现有退出确认、`matrix.logout()`、应用导航重置至登录 | `confirm-action` | `data-testid="logout"` |
| general / appearance | `language` | ActionSheet 选中即 `setLocale`，支持 zh-CN/en-US，持久化 `wematrix.locale` | `picker` 单列、按批准契约确认提交 | `data-testid="language"` |
| general / appearance | `theme` | ActionSheet，`theme` / `setTheme`，system/light/dark 即时应用 | `action-sheet` | `data-testid="theme"` |
| notifications / notifications | `message-notifications` | Switch，`notifications` / `setNotifications`，保留现有 service 权限及错误反馈 | `switch` | `data-testid="message-notifications"` |
| notifications / notifications | `notification-sound` | Switch，`notificationSound` / `setNotificationSound`。本基线路径未给行传业务 disabled 条件 | `switch` | `data-testid="notification-sound"` |
| notifications / notifications | `notification-content` | ActionSheet，`notificationContent` / `setNotificationContent`，details/room/hidden，按账户持久化 | `action-sheet` | `data-testid="notification-content"` |
| notifications / notification-diagnostics | `notification-permission` | `useNotificationDiagnostics` 读取真实 Notification 权限，含 checking/insecure/unsupported | `readonly` | `data-testid="notification-permission"` |
| notifications / notification-diagnostics | `web-push-subscription` | 读取当前 service worker 和真实 Push subscription，含 workerNotReady/unsubscribed/subscribed/checkFailed 等。聚焦、可见性、controller 和权限变化时刷新 | `readonly` | `data-testid="web-push-subscription"` |
| privacy / visibility | `read-receipts` | Switch，`readReceipts` / `setReadReceipts`，有描述 | `switch` | `data-testid="read-receipts"` |
| privacy / visibility | `presence` | Switch，`showPresence` / `setPresence` 映射 online/offline，有描述 | `switch` | `data-testid="presence"` |
| about / application | `app-name` | 只读 WeMatrix | `readonly` | `data-testid="app-name"` |
| about / application | `version` | `licensing.version`、Mock 标记、可选 12 位 commit | `readonly` | `data-testid="version"` |
| about / application | `protocol` | 只读 Matrix v1.19 | `readonly` | `data-testid="protocol"` |
| about / application | `licensing.license`（许可证及免责声明行） | AGPL-3.0-only 文本，`licensing.warranty` 描述，无链接 | `readonly`，保留许可证和免责声明 | `data-testid="licensing-summary"` |
| about / application | `licensing.source` | 发布构建有来源链接，预览构建的 `licensing.source` 为 null，显示说明且没有链接 | 有链接时 `external-link`，预览无链接时 `readonly` | `data-testid="licensing-source"` |
| about / application | `licensing.openSourceLicenses` | `licensing.license` 指向构建下的 LICENSE，新窗口 | `external-link`，保留按部署 base 解析的同源目标 | `data-testid="licensing-open-source"` |
| about / application | `licensing.notices` | `licensing.notices` 指向 THIRD-PARTY-NOTICES.txt，新窗口 | `external-link`，保留按部署 base 解析的同源目标 | `data-testid="licensing-notices"` |
| about / application | `licensing.commercial` | `licensing.commercial` 指向 LICENSE-COMMERCIAL.md，新窗口 | `external-link`，保留按部署 base 解析的同源目标 | `data-testid="licensing-commercial"` |
| debug / notice-scenarios | `notice-account` | 有 `noticeScenarios` 时显示，`accountScenarios` → `setNoticeScenario('account', value)` | `action-sheet` | `data-testid="notice-account"` |
| debug / notice-scenarios | `notice-direct` | 同一可见条件，`directScenarios` → `setNoticeScenario('direct', value)` | `action-sheet` | `data-testid="notice-direct"` |
| debug / notice-scenarios | `notice-open-direct` | 同一可见条件，`roomLocation(directDemoRoom)` | `navigation` | `data-testid="notice-open-direct"` |
| debug / notice-scenarios | `notice-group` | 同一可见条件，`groupScenarios` → `setNoticeScenario('group', value)` | `action-sheet` | `data-testid="notice-group"` |
| debug / notice-scenarios | `notice-open-group` | 同一可见条件，`roomLocation(groupDemoRoom)` | `navigation` | `data-testid="notice-open-group"` |
| debug / widget-gallery | `widget-gallery` | 常驻，`view-module` 图标，导航至既有路由名 | `navigation` | `data-testid="widget-gallery"` |
| announcement / event ID | `announcement-body` | `snapshot.noticeData.account.serverRooms` 和 `activeServerNotices` 匹配后显示原 body | `readonly-multiline` | `data-testid="announcement-body"` |
| announcement / event ID | `announcement-limit` | `event.limited` 时显示，区分 monthly_active_user 与通用限制 | `readonly-multiline` | `data-testid="announcement-limit"` |
| announcement / event ID | `announcement-contact` | 仅 `event.limited && event.adminContact` 时显示纯文本 | `readonly-multiline` | `data-testid="announcement-contact"` |

核对入口与绑定的源文件为 [路由](../../src/router/index.ts)、[HomePage](../../src/pages/HomePage.vue)、[SettingsPage](../../src/pages/SettingsPage.vue)、[设置源配置](../../src/settings.ts)、[诊断](../../src/composables/use-notification-diagnostics.ts)、[公告入口](../../src/composables/use-notice-actions.ts)、[设置 store](../../src/stores/matrix.ts)、[语言](../../src/i18n/index.ts)、[许可显示](../../src/components/LicensingLinks.vue) 和 [许可构建](../../scripts/licensing-vite.mts)。既有回归覆盖见 [通用 E2E](../../e2e/vue.spec.ts)、[许可 E2E](../../e2e/licensing.spec.ts)、[Gallery E2E](../../e2e/widget-gallery.spec.ts) 和 [应用单元测试](../../src/__tests__/App.spec.ts)。G0 另外实测了头像入口、语言/主题和预览版许可行，见 [浏览器探针](evidence/probe-settings.mjs)。

## G0 的 Legacy 依赖与范围

- `/setting/room`、`/setting/space`、`/create/room`、`/create/space`、`/setting/:kind/:section`、`/create/:kind/:section` 及两类 `members/:member` 共享旧 `SettingsPage.vue` 的 MCR 分支。房间通知详情仍通过 `noticeRoomDetails` 和 legacy 行渲染。
- `McrSurface` 消费 `SettingsSection`、`SettingsDialog`、`CellWidget`、`CellWidgetEditor`、`VirtualList`。`MemberListPage` 继续使用 `SettingsDialog`、`SettingsTextEditor`、`CellWidget`、`VirtualList`。成员详情继续使用 `SettingsGroup`、`CellWidget`。
- `CellWidget` 依赖 `SettingsRow`，`CellWidgetEditor` 依赖 `SettingsChoice`、`SettingsDialog`、`SettingsTextEditor`。非 CDP 的公开房间/用户详情同样依赖 `SettingsGroup` 和 `SettingsRow`。登录仍使用 `LicensingLinks`。
- `RoomPage` Timeline 与 `HomePage` 房间/空间列表继续使用 `VirtualList`。当前阶段未删除旧 Gallery、任何 Settings 组件或旧 Widget V2 文件，MCR 与设置路由未分派至新入口。



## G4 迁移结果

G4 已将 Home 入口、默认设置、account/general/notifications/privacy/about/debug、公告详情和兼容 Playground 路由接入 CDP。各设置 ID 继续用于配置和 `data-cdp-widget`，Playwright 使用真实角色、原生控件与服务读回。Home 原有持久公告和底部标签在应用布局内保留。

| 业务范围 | 实现与复验 |
|---|---|
| Home、账户与通用 | 确认账户头像和原导航，读真实会话 ID、Homeserver URL。昵称读写原服务，退出仍经原服务和登录根跳转。语言单列 Picker 按确认写入，取消保留 locale。原主题 ActionSheet 与持久化已实测。 |
| 隐私、通知、诊断 | 原 store 的立即写入和权限诊断 getter 保留。隐私回执与在线状态实测，通知诊断、权限和内容级别继续由既有浏览器回归验收。 |
| About 与公告 | 有 URL 的许可保留新窗口链接，预览说明无链接，许可证免责声明仍可读。公告只在原活动事件查询命中时显示，原有用量类型和管理联系人条件继续有效。 |
| 调试 | 现有账号、私聊、群聊场景使用原 Mock 服务和原路由，Gallery 入口转到 CDP，滚动历史恢复实测。 |
| Legacy | `SettingsPage.vue` 只负责 MCR 与 room 通知详情。删除普通 Settings 编辑器入口 `SettingsSelection.vue` 和生产 `WidgetGalleryPage.vue`。继续保留仍被旧 MCR、详情页或现有测试消费的 Widget V2、SettingsRow/Section/Group/Choice/Dialog/TextEditor 与 Gallery 数据。 |

Widget V2 的原浏览器测试和视觉比较通过独立回归 Vite 配置，从已固定的基线提交读取旧 Gallery 模板，搭配当前工作树的 Widget V2 渲染器和真实浏览器操作。生产构建和 CDP E2E 不加载该配置。MCR 路由、调用、权限和成员业务未迁移。

G4 的配置位于 [设置配置](../../src/cdp/pages/settings/config.ts)，普通设置分派由 [SettingsRoute](../../src/pages/SettingsRoute.vue) 和 [OrdinarySettingsPage](../../src/cdp/pages/settings/OrdinarySettingsPage.vue) 完成。原生导航、写入、持久化与取消由 [CDP 设置专项](../../e2e/cdp-settings.spec.ts)、[应用回归](../../e2e/vue.spec.ts) 和 [许可回归](../../e2e/licensing.spec.ts) 共同复验。通知的 permission 与 Web Push 诊断可分别变化，原服务和既有模拟环境保持一致。
