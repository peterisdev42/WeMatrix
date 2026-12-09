# WeMatrix MCR UI 集成

## 入口与数据流

| Surface | 应用入口 | 提交或操作 |
| --- | --- | --- |
| `room.create` | 消息页的创建入口与 `/create/room` | 校验草稿，创建并替换到会话路由 |
| `space.create` | 空间页的创建入口与 `/create/space` | 校验草稿和层级关系，创建并打开新空间 |
| `room.detail` | 会话头部、通知或 `/setting/room?id=…` | 编辑、个人偏好及房间操作，经订阅读回 |
| `space.detail` | 空间头部或 `/setting/space?id=…` | 编辑、层级及空间操作，经订阅读回 |

四个入口由 `SettingsPage` 提供页面外壳和返回策略。页面树、摘要及独立成员详情路由见 [MCR 页面和成员管理](mcr-ia-member-management.md)。MCR 生产表单和 Widget Gallery 共用 CellWidget、CellWidgetEditor 和底层设置原语。普通设置保留既有 Setting 配置。创建时逐项编辑草稿并整表提交，详情在选项选择或对话框保存后按项写入。

生产使用一个 `createPilotRegistry()` 实例。组件通过 `getSurface` 和 `resolveSurface` 合并条目和描述符，使用 Registry 展示策略、选项与规则，并与独立产品 IA 求交。隐藏项不挂载，高级项仅在对应二级页挂载。只读值和延期项没有提交入口。普通房间的空类型、未知值和已知布尔值各自显示。

`adaptSurface` 从单一 Registry 得出可见性、选项、权限状态和当前值。`projectWidget` 根据字段及显式产品展示策略生成带稳定 ID 的配置。普通枚举使用 Action Sheet，版本和升级目标使用 Picker。切换语言时重新投影标签和说明，打开的编辑器保留输入。生产页面不依赖 Gallery 选项。

`McrSurface` 按 IA 渲染，`surface-controller.ts` 管理打开时的 generation/revision、编辑、提交及确认。创建草稿跨子页共享。详情文本、数值和组合字段使用显式保存，立即开关限于已有对应行为。组合编辑器将 Join Rule、层级、Power Levels、ACL、私聊、成员及 MXID 列表拆成独立的 CellWidget 子字段。`widget-codecs.ts` 维护结构化 JSON 和原始输入中间态。受限规则切换期间保留输入，保存非受限规则时省略 allow。Power Levels 接收安全整数，空值从提交对象省略，只提交受审字段。提交后显示订阅的实际值。

Pinia 继续用原有 Service factory、订阅及统一的结果包装。现有 Mock 根据事件、目录及账户数据构建可信快照。界面提交只携带目标、值、会话 generation 和 revision。Mock 复验 Registry、值、当前权限与目标后制定写入计划。高风险操作的确认令牌绑定此次值及快照，消费、撤销、会话变化和协议 revision 变化都会令旧令牌失效。异步提交完成前检查路由取消和最新 revision。

## Mock 协议状态

| 操作 | 状态来源 |
| --- | --- |
| 名称、简介、头像、加入规则、历史、访客、加密、权力级别、ACL | 当前房间的 `m.room.*` 单例状态。MXC 仅存已有 URI。加密启用仅写 Megolm 算法标记。数值权限编辑只合并审阅契约中的字段。 |
| 别名、目录公开性 | `m.room.canonical_alias` 按 Mock server name 检查所有权。公开目录为独立的夹具列表。目录变更不改加入规则。 |
| 版本、联邦、房间类型 | `m.room.create`。服务器夹具默认版本 12，创建可以选择明确支持的版本。详情通过房间升级处理版本变化。 |
| 创建预设、直接邀请 | 预设产生默认加入、访客和历史状态，显式设置优先。直接标记在邀请成员事件上。 |
| 邀请、踢出、封禁、解封、退出 | 按目标 MXID 写 `m.room.member` state key。使用 actor 权力阈值、目标成员状态和目标权力。 |
| 私聊列表、静音 | 当前账户的 `m.direct` 和 `m.push_rules`。布尔私聊操作携带指定对端。成员意图可附原因，交由受审成员 ID 契约校验，原因随成员事件写入。 |
| 上级空间、子房间、子空间 | `m.space.parent` 和 `m.space.child`，按相关房间 ID 键控。上级链接需要父空间的子关系写权限，并更新父端导航关系。 |
| 升级 | 给旧房间写 tombstone，创建匹配种类及版本的替代房间并写 predecessor。Mock 迁移基本资料、访客和加入规则、历史、加密及 ACL。替代房间以当前用户为初始成员。旧事件、成员邀请、power levels、别名、目录与层级未做迁移。 |

镜像和列表使用同一会话内的 Fixture。退出或更换账户时重置。五种延期能力覆盖头像二进制上传、第三方邀请、保留策略、MCR 置顶管理和房间举报。原有消息置顶、消息举报和非试点设置仍走原入口。公开房间及用户资料路由保留既有流程。

## 扩展 Widget 配置

- 新增能力时先审核 Registry 的描述符、值契约、操作和 Surface entry。适配器消费该 entry 的位置和选项。适配测试之后，更新独立 oracle 与逐操作场景。
- 同 kind 字段使用各自的 ID。例如 `room.name`、`room.alias` 都可投影为 `text`，各自配置 `name`、长度、placeholder 和当前值。Widget 的 `label` 接收已解析文本，应用内普通消费者可传 `labelKey`。
- 新组合同样投影为 `editor`，通过 `projectChildren` 提供有序配置并在 `editChild` 和 `editorValue` 中完成值往返。子字段 ID 采用 `<capability>/<field>`。例如 `space.parent/roomId` 与 `space.parent/via` 分别收集房间 ID 和服务器列表。
- `commit: 'controlled'` 的 CellWidget 发送带字段 ID 的 `begin`，受控 CellWidgetEditor 发送 `save` 或 `close`。`commit: 'inline'` 的子组件只编辑局部值。`options` 使用原始 string、number、boolean，控件内部用 typed token，提交前匹配当期选项并拒绝禁用值。高风险确认和权限复验由 MCR 与 Service 执行。

## 维护与本机验收

先更新并审阅 Registry 的 Surface 映射及规则。新增值形状或写入契约时，在 UI 适配器、Mock wire 绑定和双语键补齐消费端。在独立 oracle 中逐项更新对应位置，保留历史基线审查，并在逐操作用例验证真实控件到 wire 的往返。新增权限应从服务事实投影，并补编造上下文和陈旧操作的反证。

```sh
npm run mcr-ui:audit
npm run mcr-ui:test
npm run mcr-ui:e2e
npm run mcr-ui:accept </dev/null
npm run widgets:accept </dev/null
npm run mcr-widget:accept </dev/null
```

浏览器版本由锁定的 Playwright 决定。可在独立 bootstrap 执行 `npx playwright install`。使用临时缓存时，安装和复验都设同一个 `PLAYWRIGHT_BROWSERS_PATH`。本机流程使用 `scripts/mcr-ui/ports.json` 中的三个回环端口、自启 headless 浏览器和独立 Vite 进程。Firefox 回归使用独立的临时应用数据目录，避免访问用户安装的 Firefox 配置文件。Chromium、WebKit 跑新套件，旧套件使用现有 Chromium、Firefox、WebKit 配置。新套件拦截非回环 HTTP(S) 和 WebSocket，并阻止 service worker 绕过。旧回归保留 PWA 行为，进程内 Node 网络 guard 限制验收子进程的 TCP/UDP。生产模块图必须排除测试注入入口。浏览器原生进程以及整台机器的网络活动在该脚本的度量范围之外。

每次执行都将 JSON、原始日志、V8 数据、操作台账、变异记录、模块图以及 Git diff 写入 `artifacts/mcr-ui/<runId>/`。报告中 `UI_INTEGRATION_PASS` 对应退出码 0，`FAIL` 对应断言或代码失败，`BLOCKED` 对应环境或证据生成阻塞。成功记录以当次原始日志为准。本地 Mock 是此次验收的执行环境。


联合入口依次执行原核心、MCR UI 和 Gallery 验收，检查浏览器逐操作回读、真实模块图和隔离变异。联合结果、命令退出码、报告索引与哈希保存在 `artifacts/mcr-widget/<runId>/`。独立的 Playwright MCR 配置提供测试专用 Registry 注入与 Mock 观察，常规 Playwright 配置继续覆盖生产预览的普通设置、Gallery 和旧回归。终端需要 macOS loopback 权限。证据目录是本机产物。

WM-MCR-IA-MEMBERS-02 使用 `npm run mcr-ia:accept </dev/null`，总结见 [验收报告](mcr-ia-member-management-report.md)。
