# Persistent Notice Engine 重构验收报告

当前应用服务入口是 `createMockMatrixService`。本轮完成派生引擎、演示迁移和可用 UI 路径的接入。真实 Matrix 账号接入、缺失的核心安全操作和运行时验收仍受阻，P0 整体未通过完整验收。

## 变更与版本

- `src/matrix/notices/data.ts` 定义事实状态并映射 SDK 身份标志。`resolve.ts` 生成候选和合并成员。`select.ts` 排序、去重并执行展示抑制。
- `src/stores/notices.ts` 将事实快照接入 Tab 和 Room selector，管理刷新时钟和关闭记录。`src/composables/use-notice-actions.ts` 解析可用路由与操作。`src/components/PersistentNoticeBar.vue` 沿用原 TDesign DOM、布局和样式，更新主题、文案、显隐、Arrow、operation、关闭和操作的无障碍禁用状态。
- 安装的 Matrix SDK 为 **45.2.0**，TDesign Mobile Vue 为 **1.17.2**。核对的 SDK 接口包括 `getUserVerificationStatus`、`getDeviceVerificationStatus`、`isCrossSigningReady`、`getSecretStorageStatus`、`getKeyBackupInfo`、`getActiveSessionBackupVersion`、`isKeyBackupTrusted` 和 `Room.maySendMessage`。SDK 的 `getKeyBackupInfo` 会折叠部分读取失败，所以确认无备份需要单独的协议证据。真实客户端事件接入待生产服务提供 `MatrixClient` 生命周期。 [SDK 45.2.0](https://github.com/matrix-org/matrix-js-sdk/tree/v45.2.0) · [Matrix Client-Server API](https://spec.matrix.org/v1.19/client-server-api/)

## 原 42 个场景

PASS 表示该演示覆盖了适用的矩阵交互。FAIL 的条目已覆盖实际 code、级别和文案，但缺少对应的安全操作。浏览器与命令执行情况见后文。

| # | 场景 | 实际 code | 旧 → 新级别 | 实际动作 | 完整验收 |
| ---: | --- | --- | --- | --- | --- |
| 1 | 一级 Tab · 正常（基准状态） | — | — → — | — | PASS |
| 2 | 一级 Tab · SDK 初始化中 | — | — → — | — | PASS |
| 3 | 一级 Tab · 当前设备已验证 | — | — → — | — | PASS |
| 4 | 一级 Tab · 没有设备验证记录 | `DEVICE_VERIFICATION_UNKNOWN` | — → warning | — | FAIL · 无设备管理入口 |
| 5 | 一级 Tab · 备份查询失败 | `BACKUP_QUERY_FAILED` | — → warning | O 重试演示查询 | PASS |
| 6 | 一级 Tab · 服务器公告已取消置顶 | — | — → — | — | PASS |
| 7 | 一级 Tab · 服务器公告已撤回 | — | — → — | — | PASS |
| 8 | 一级 Tab · 服务器公告已置顶 | `SERVER_ANNOUNCEMENT` | info → info | O 查看公告 | PASS |
| 9 | 一级 Tab · 当前设备未验证 | `DEVICE_UNVERIFIED` | warning → warning | — | FAIL · 无设备验证流程 |
| 10 | 一级 Tab · 交叉签名未就绪 | `CROSS_SIGNING_NOT_READY` | warning → warning | — | FAIL · 无交叉签名设置 |
| 11 | 一级 Tab · 秘密存储未配置 | `SECRET_STORAGE_MISSING` | warning → warning | — | FAIL · 无加密恢复设置 |
| 12 | 一级 Tab · 秘密存储不完整 | `SECRET_STORAGE_INCOMPLETE` | warning → warning | — | FAIL · 无加密恢复设置 |
| 13 | 一级 Tab · 服务器确认无备份 | `BACKUP_MISSING` | warning → warning | — | FAIL · 无密钥备份设置 |
| 14 | 一级 Tab · 密钥备份未启用 | `BACKUP_DISABLED` | warning → warning | — | FAIL · 无密钥备份设置 |
| 15 | 一级 Tab · 备份签名不可信 | `BACKUP_UNTRUSTED` | warning → warning | — | FAIL · 无密钥备份详情 |
| 16 | 一级 Tab · 无匹配的备份解密密钥 | `BACKUP_KEY_MISSING` | warning → warning | — | FAIL · 无密钥恢复流程 |
| 17 | 一级 Tab · 此前验证的账号身份失效 | `OWN_IDENTITY_VERIFICATION_LOST` | error → error | — | FAIL · 无账号安全入口 |
| 18 | 一级 Tab · 服务器使用限制 | `SERVER_USAGE_LIMIT` | error → error | A 公告详情 | PASS |
| 19 | 一级 Tab · 多个安全问题与服务器限制 | `SERVER_USAGE_LIMIT` | error → error | A 公告详情 | PASS |
| 20 | 私聊 · 正常（基准状态） | — | — → — | — | PASS |
| 21 | 私聊 · 对方身份未知 | `DM_IDENTITY_UNKNOWN` | — → warning | A 房间状态 | PASS |
| 22 | 私聊 · 对方身份已验证 | — | — → — | — | PASS |
| 23 | 私聊 · 对方身份从未验证 | `DM_IDENTITY_UNVERIFIED` | info → warning | — | FAIL · 无对方身份验证流程 |
| 24 | 私聊 · 已忽略对方 | `DM_PEER_IGNORED` | info → info | O 取消忽略 | PASS |
| 25 | 私聊 · 对方尚未接受邀请 | `DM_PEER_INVITED` | info → info | — | PASS |
| 26 | 私聊 · 对方已离开 | `DM_PEER_LEFT` | info → warning | A 房间状态 | PASS |
| 27 | 私聊 · 对方身份变更 | `ROOM_IDENTITY_CHANGED` | warning → warning | A 房间状态 | FAIL · 详情可识别成员，缺重新验证流程 |
| 28 | 私聊 · 未加密 | `ROOM_UNENCRYPTED_PRIVATE` | warning → warning | A 房间状态 | PASS |
| 29 | 私聊 · 对方此前已验证身份失效 | `ROOM_IDENTITY_VERIFICATION_LOST` | error → error | A 房间状态 | FAIL · 详情可识别成员，缺重新验证流程 |
| 30 | 私聊 · 不支持的加密算法 | `ROOM_ENCRYPTION_UNSUPPORTED` | error → error | A 房间状态 | PASS |
| 31 | 群组 · 正常（基准状态） | — | — → — | — | PASS |
| 32 | 群组 · 未加密的公开群组 | `ROOM_UNENCRYPTED_PUBLIC` | — → info | O 查看房间状态 | PASS |
| 33 | 群组 · 房间已升级 | `ROOM_UPGRADED` | info → info | A 替代房间 | PASS |
| 34 | 群组 · 房间只读 | `ROOM_READ_ONLY` | info → info | A 房间状态 | PASS |
| 35 | 群组 · 当前用户主动离开 | `ROOM_LEFT` | info → info | — | PASS |
| 36 | 群组 · 当前用户受邀 | `ROOM_INVITED` | info → info | O 接受演示邀请 | PASS |
| 37 | 群组 · 当前用户申请加入 | `ROOM_KNOCK_PENDING` | info → info | — | PASS |
| 38 | 群组 · 未加密 | `ROOM_UNENCRYPTED_PRIVATE` | warning → warning | A 房间状态 | PASS |
| 39 | 群组 · 当前用户被移出 | `ROOM_KICKED` | warning → warning | A 房间状态 | PASS |
| 40 | 群组 · 当前用户被封禁 | `ROOM_BANNED` | warning → warning | A 房间状态 | PASS |
| 41 | 群组 · 不支持的加密算法 | `ROOM_ENCRYPTION_UNSUPPORTED` | error → error | A 房间状态 | PASS |
| 42 | 群组 · 多位成员失去验证 | `ROOM_IDENTITY_VERIFICATION_LOST` | error → error | A 房间状态 | FAIL · 详情可识别成员，缺重新验证流程 |

单场景计数为无提示 8、Info 9、Warning 18、Error 7。按 SPEC 第 3 节逐行计数，账号 #19 采用明确服务阻断。

## 能力清单

状态 `implemented` 表示当前代码具备该能力，证据栏注明演示或规则覆盖范围。`blocked` 表示缺生产信号或现有处理流程。`deferred` 表示留待 P2。

| 阶段 | 能力 | 状态 | 事实来源、证据或缺口 |
| --- | --- | --- | --- |
| P0 | 共享规则、排序、去重和关闭 | implemented | 登录实例快照、固定优先级、事件 ID 与加入规则版本。T01、T16–T17、T30 |
| P0 | SERVER_USAGE_LIMIT 分级 | implemented | 置顶公告提供容量信号。另有与公告关联的明确账号服务阻断事实才升 Error。两种事实在演示和 T20–T21 验证，真实服务阻断采集受阻 |
| P0 | ROOM_IDENTITY_CHANGED 群组聚合 | implemented | 当前已加入加密成员和 SDK 身份标志语义。场景 43、T08、T11–T12 |
| P0 | ROOM_IDENTITY_VERIFICATION_LOST 单成员及聚合 | implemented | 当前及历史验证标志。场景 44、T07、T11–T12，身份重新验证入口受阻 |
| P0 | ROOM_NOT_JOINED 中性状态 | implemented | 最新 membership 及明确的之前状态，证据不足时保留中性提示。场景 45、T27 |
| P0 | 真实 SDK 事实、重新查询及异步结果隔离 | blocked | 当前服务没有 MatrixClient、Sync 或 Crypto 实例。真实适配器需监听生命周期，按账号、房间及查询版本丢弃旧结果，并在收到实际错误时保留快照 |
| P0 | 设备、账号及成员验证，交叉签名、秘密存储、备份设置与恢复入口 | blocked | 当前设置只有账号资料、通用设置与演示流程。需接入能够定位并处理具体问题的安全设置与验证流程 |
| P1 | CLIENT_OFFLINE | blocked | 浏览器能提供网络状况。当前应用操作在本地演示完成，缺实际同步或房间受影响的上下文 |
| P1 | SERVER_CONNECTION_FAILED | blocked | 无 MatrixClient 连接生命周期、服务错误和重试入口 |
| P1 | SYNC_FAILED | blocked | 无 Sync 失败信号或重连流程 |
| P1 | SESSION_INVALID | blocked | 当前登录为本地演示，无服务器鉴权或刷新失败信号 |
| P1 | ACCOUNT_DEACTIVATED | blocked | 无服务器明确停用响应 |
| P1 | CRYPTO_INIT_FAILED | blocked | 未运行加密模块，缺真实初始化结果 |
| P1 | SERVER_MAINTENANCE | blocked | 可展示普通维护公告，缺明确影响当前账号的维护中断证据 |
| P1 | BACKUP_UPLOAD_FAILED | blocked | 缺 SDK 备份上传状态及有待上传密钥的证据 |
| P1 | CRYPTO_STORAGE_UNAVAILABLE | blocked | 无 SDK 加密存储读写，缺实际失败证据 |
| P1 | STORAGE_QUOTA_LOW | blocked | 缺配额失败或多次可靠观测及已有存储管理入口 |
| P1 | STORAGE_EVICTION_RISK | blocked | 缺实际本地加密数据、恢复不足与浏览器持久化状态的组合事实 |
| P1 | ROOM_CRYPTO_UNAVAILABLE | blocked | 缺持续的房间级 Crypto 故障信号 |
| P1 | ROOM_DEVICE_VERIFICATION_REQUIRED | blocked | 缺设备验证阻止获取当前房间密钥的已证实因果关系 |
| P1 | ROOM_MESSAGE_RECOVERY_BLOCKED | blocked | 缺受影响消息集合和房间级根因。保留原有消息级反馈 |
| P1 | ROOM_STATE_LOAD_FAILED | blocked | 缺已授权范围内的真实房间状态加载及重试信号 |
| P1 | ROOM_VERSION_UNSUPPORTED | blocked | 缺实际房间版本兼容性判断或协议失败响应 |
| P1 | ROOM_SEND_PERMISSION_REVOKED | blocked | 已支持当前权限判断。缺真实事件历史以区分初始只读与权限被撤销 |
| P1 | ROOM_INVITE_REVOKED | implemented | 已确认 invite → leave、发起人不是当前用户。场景 48，暂无线上事件采集 |
| P1 | ROOM_KNOCK_REJECTED | implemented | 已确认 knock → leave、发起人不是当前用户。场景 49，暂无线上事件采集 |
| P1 | ROOM_SERVICE_BLOCKED | blocked | 规则与 T18–T24 合成快照已覆盖明确关联的受影响房间。缺生产级房间影响事实 |
| P2 | CLIENT_UPDATE_REQUIRED | deferred | 当前没有可信的强制版本策略 |

## T01–T40

| ID | 结果 | 证据或原因 |
| --- | --- | --- |
| T01 | FAIL | 42 个 fixture 的实际表现逐项测试。上表标出的核心安全入口缺失 |
| T02 | PASS | 初始化快照切换到健康状态，宽限期内无 Warning 或 Success |
| T03 | PASS | 假时钟区分无设备记录与明确未验证 |
| T04 | PASS | 一次失败、持续失败、无备份确认和恢复均有快照测试 |
| T05 | PASS | 失败后保留上次确认的不可信备份风险 |
| T06 | PASS | 私聊 loading、unknown、unverified、verified 序列 |
| T07 | PASS | 锁定版 SDK 状态的历史验证优先于待批准，演示立即显示失效 |
| T08 | PASS | 无已验证历史且待批准，显示身份变更 |
| T09 | PASS | 清除待批准标志、仍未验证时归入 unverified |
| T10 | PASS | 300 名普通未验证成员未生成群组级 Warning |
| T11 | PASS | 2 名失效及 3 名变更分别聚合，重复对象去重 |
| T12 | PASS | 恢复 2 名成员后显示下一条变更 Warning |
| T13 | FAIL | 现有快照覆盖当前成员过滤和跨房间选择。没有真实房间请求或迟到响应可验收 |
| T14 | PASS | 私聊、公开群组、非公开群组及 Space 分流 |
| T15 | PASS | 加密状态加载、明确未加密和算法不支持分别覆盖 |
| T16 | PASS | 重新创建 store 读取同一持久化关闭记录，确认状态变化会解除关闭 |
| T17 | PASS | 公告关闭跨 Tab，替换、取消置顶与撤回均有覆盖 |
| T18 | PASS | 同源未启用被抑制，明确互相独立时可同时保留 |
| T19 | PASS | 秘密存储缺失与已确认无备份同时为独立候选 |
| T20 | PASS | 容量警告低于账号身份失效 |
| T21 | PASS | 确认阻断服务优先，其解除后保留账号身份失效 |
| T22 | PASS | Tab 公告与 Room 成员 Error 分别出现 |
| T23 | PASS | 账号恢复设置风险只在 Tab 出现 |
| T24 | PASS | 账号身份失效传播到相关加密房间 |
| T25 | PASS | 迁移优先于旧房只读和普通身份风险。导航只接受已在加入列表内的替代房间 |
| T26 | PASS | 已知封禁或被移出触发成员提示，未加入时抑制普通身份判断 |
| T27 | PASS | 不明 leave、自行离开与被移出各用不同 code |
| T28 | PASS | 当前权限的只读 Info 已测试。P1 权限撤销检测未接入 |
| T29 | PASS | 私聊对方受邀或离开时保留对应成员状态，本人发送权限不变 |
| T30 | PASS | 反转候选顺序与重复发布不改变排序和 ID |
| T31 | FAIL | 详情跳转、关闭、演示重试、接受邀请和取消忽略已有覆盖。账号、设备和成员的验证动作缺失 |
| T32 | FAIL | 退出重登隔离旧 notice 和关闭状态已测。没有实际 SDK 请求，因此不同设备和客户端的迟到回包未验收 |
| T33 | PASS | 单条消息操作错误留在局部反馈 |
| T34 | NOT_APPLICABLE | P1 离线信号与实际服务影响未接入 |
| T35 | NOT_APPLICABLE | P1 真实 Sync 状态和重试未接入 |
| T36 | NOT_APPLICABLE | P1 缺房间级恢复障碍证据 |
| T37 | NOT_APPLICABLE | P1 缺恢复不足与本地加密数据风险的组合证据 |
| T38 | PASS | 解决高优先级问题后自动显示下一个候选，单页面一条 |
| T39 | FAIL | 已覆盖失败栅栏、stale 风险与恢复。真实 SDK 的回包乱序未验收 |
| T40 | PASS | Chromium 和 WebKit 覆盖全部 42 个原场景的可见性、TDesign 主题、主文案、操作和关闭状态，并通过布局、键盘和作用域回归 |

## 执行记录

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `npm run type-check` | 0 | Vue 与 TypeScript 检查通过 |
| `npm run test:unit -- --run` | 0 | 2 个文件，80 个测试通过 |
| `npm run build` | 0 | 类型检查、Vite 生产构建和 PWA 生成通过。Vite 报现有主 bundle 大于 500 kB |
| `npm run lint` | 1 | Oxlint 和 ESLint 通过。全局 Prettier 检查报告工作区已有的 `auto-imports.d.ts` 格式问题 |
| `CI=1 npm run test:e2e -- --project=chromium --workers=4 --retries=0 --reporter=line` | 1 | 沙箱拒绝预览服务监听 localhost。获准启动后，初版测试导入缺 JSON import attribute，现已修复 |
| `PLAYWRIGHT_BROWSERS_PATH=/tmp/wematrix-playwright CI=1 npm run test:e2e -- --workers=6 --retries=0 --reporter=line` | 1 | 初次全项目回归 147 通过、92 失败、1 跳过。80 个 Firefox 用例均未能启动浏览器。Chromium 和 WebKit 各 6 个断言需更新以匹配 operation DOM 和新的房间作用域，已修正 |
| `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/wematrix-playwright TMPDIR=/private/tmp CI=1 npm run test:e2e -- --project=firefox --grep 'notice fixture 1 account normal' --retries=0 --reporter=line` | 1 | 两种路径下 Firefox 仍在启动时报 `Could not find profile folder`，未进入页面断言 |
| `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/wematrix-playwright CI=1 npm run test:e2e -- --project=chromium --project=webkit --fully-parallel --workers=6 --retries=0 --reporter=line` | 0 | 159 通过，1 跳过。跳过项为仅在 Chromium 配有虚拟摄像头和麦克风的媒体用例。42 个原场景在两种浏览器均通过现有能力对应的断言 |

仓库没有独立 integration 脚本。Vitest 中使用现有服务、Pinia 与规范化快照进行集成检查。真实 SDK 集成和种子服务器验收需真实客户端接入后执行。

## 与 SPEC 的差异及后续验收项

- 设备管理与验证、交叉签名、账号安全、恢复设置和备份详情缺有效目标。私聊验证失效和群成员告警可定位受影响人员，仍缺重新验证流程。补接真实流程后需重新验收相关场景和 T31。
- 公开群组 Info 沿用现有「查看」文字操作与关闭组合。演示离开场景为邀请制，只有 provider 确认当前可以尝试加入才提供重新加入操作。无法打开的替代房间隐藏导航。
- Mock 重试重新选择健康备份快照，Mock 接受邀请重新投影成员状态。两条流程均没有真实 Matrix 写入。
- 公告未加载的置顶事件、真实 SDK 生命周期事件、查询代次隔离和终止错误诊断需在生产适配器实现。P1 缺口需要表中列出的实际证据和处理流程。
