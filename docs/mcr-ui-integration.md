# WeMatrix MCR UI 集成

## 入口与数据流

| Surface | 应用入口 | 提交或操作 |
| --- | --- | --- |
| `room.create` | 消息页的创建入口与 `/create/room` | 校验草稿，创建并替换到会话路由 |
| `space.create` | 空间页的创建入口与 `/create/space` | 校验草稿和层级关系，创建并打开新空间 |
| `room.detail` | 会话头部、通知或 `/setting/room?id=…` | 编辑、个人偏好及房间操作，经订阅读回 |
| `space.detail` | 空间头部或 `/setting/space?id=…` | 编辑、层级及空间操作，经订阅读回 |

四个路由统一由 `SettingsPage` 渲染。页面配置选择标题、表单提交方式和返回目标。设置页和 MCR 表单共用分组、设置行、选项弹层和输入对话框。创建时逐项编辑草稿并整表提交，详情在选项选择或对话框保存后按项写入。

生产使用一个 `createPilotRegistry()` 实例。组件通过 `getSurface` 和 `resolveSurface` 合并条目和描述符，使用 Registry 组、顺序、展示策略、选项与规则。隐藏项不挂载，高级区展开后挂载。只读值和延期项没有提交入口。普通房间的空类型、未知值和已知布尔值各自显示。

`McrSurface` 读取 Pinia 的只读投影。表单维护结构化草稿，详情编辑保留打开时的 revision。普通枚举使用设置页共用的 TDesign Action Sheet，版本和升级目标使用滚轮 Picker。加入规则与私聊对端在结构化编辑器内使用 Radio，文本使用 Input 或 Textarea，布尔值使用设置行 Switch。切换加入规则时仍保留受限规则所需的允许列表输入。编辑及确认沿用共用的 TDesign Dialog，支持取消及键盘焦点管理。能力和选项标签从 MCR 平面字典直接读取，提示及产品上下文使用应用双语字典。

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

## 维护与本机验收

先更新并审阅 Registry 的 Surface 映射及规则。新增值形状或写入契约时，在 UI 适配器、Mock wire 绑定和双语键补齐消费端。在独立 oracle 中逐项更新对应位置，保留历史基线审查，并在逐操作用例验证真实控件到 wire 的往返。新增权限应从服务事实投影，并补编造上下文和陈旧操作的反证。

```sh
npm run mcr-ui:audit
npm run mcr-ui:test
npm run mcr-ui:e2e
npm run mcr-ui:accept </dev/null
```

浏览器版本由锁定的 Playwright 决定。可在独立 bootstrap 执行 `npx playwright install`。使用临时缓存时，安装和复验都设同一个 `PLAYWRIGHT_BROWSERS_PATH`。本机流程使用 `scripts/mcr-ui/ports.json` 中的三个回环端口、自启 headless 浏览器和独立 Vite 进程。Firefox 回归使用独立的临时应用数据目录，避免访问用户安装的 Firefox 配置文件。Chromium、WebKit 跑新套件，旧套件使用现有 Chromium、Firefox、WebKit 配置。新套件拦截非回环 HTTP(S) 和 WebSocket，并阻止 service worker 绕过。旧回归保留 PWA 行为，进程内 Node 网络 guard 限制验收子进程的 TCP/UDP。生产模块图必须排除测试注入入口。浏览器原生进程以及整台机器的网络活动在该脚本的度量范围之外。

每次执行都将 JSON、原始日志、V8 数据、操作台账、变异记录、模块图以及 Git diff 写入 `artifacts/mcr-ui/<runId>/`。报告中 `UI_INTEGRATION_PASS` 对应退出码 0，`FAIL` 对应断言或代码失败，`BLOCKED` 对应环境或证据生成阻塞。成功记录以当次原始日志为准。真实 Matrix Homeserver、二进制上传、加密实现和远端 CI 不在此功能的执行路径。
