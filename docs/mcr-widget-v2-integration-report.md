# WeMatrix MCR × Cell Widget V2 联合验收报告

**最终状态 `MCR_WIDGET_V2_INTEGRATION_PASS`**

规格为 `WM-MCR-WIDGET-V2-01`。验收在 macOS 本机使用演示账户和会话内 Mock。发布和真实 Matrix、E2EE、二进制上传及五类延期能力沿用各自的独立范围。

## 验收快照

- 分支 `feat/mcr-ui-integration`。起点 `169fd4a491f8deeaca448bd1f0a876768e69ea1e`，参照 main `788414e584abfef322880cb7a99a5288dd0bf46f`。fetch 后 main 专属 0 个提交，feature 专属 3 个提交。无需合并。
- 最终验收从 2026-12-09 08:58:56 CST 运行至 2026-12-09 09:12:32 CST。
- 实现及实跑提交 `ba229470c7395cd0c40c3c401e8b500970970b2e`。此报告单独提交。验收输入 SHA-256 为 `0d73b30ea73444861f7c5239567a62bd9ebb44de88fc816f1fa97c6a293ff3bb`，结束时为 `0d73b30ea73444861f7c5239567a62bd9ebb44de88fc816f1fa97c6a293ff3bb`。
- macOS 27.0 (26A428) · arm64 · Node v26.14.0 · npm 11.21.3 · Asia/Shanghai。锁文件 SHA-256 为 `881bcb81c5b2c3a847c6b01df991fe5237541466f0f6c1e6a5a43e8eebdaf0b9`。
- 锁定浏览器实启版本 chromium 159.0.8154.6、firefox 159.0、webkit 27.2。端口为 52284、52274、52294、4194。
- Bootstrap 使用 `npm ci`。验收使用离线 npm、Node TCP/UDP guard、独立浏览器 profile 及真实 loopback Vite 服务。MCR 浏览器套件拦截外部 HTTP(S) / WebSocket 并限制 Service Worker，PWA smoke 在生产预览执行。

## 基线实跑

| 原命令 | 首次退出 | 本机复验退出 | 记录 |
| --- | ---: | ---: | --- |
| `npm ci` | 0 | — | `0.log` |
| `npm run mcr:check` | 0 | — | `1.log` |
| `npm run mcr:accept` | 0 | — | `2.log` |
| `npm run mcr:accept` | 0 | — | `3.log` |
| `npm run mcr-ui:audit` | 0 | — | `4.log` |
| `npm run mcr-ui:test` | 0 | — | `5.log` |
| `npm run mcr-ui:e2e` | 1 | 0 | `6.log`、`6-local.log` |
| `npm run mcr-ui:accept` | 2 | 2 | `7.log`、`7-local.log` |
| `npm run widgets:accept` | 1 | 1 | `8.log`、`8-local.log` |

原始日志与基线子报告索引见 [基线证据](../artifacts/mcr-widget/baseline-169fd4a/environment.json)。首次浏览器检查受沙箱 loopback 限制。解除限制后，基线 MCR UI 的 38 项专项浏览器测试通过，聚合入口仍因旧浏览器安装清单漏报已可启动的 Firefox 和 WebKit 返回 BLOCKED。Widget 基线聚合的生产预览误执行了依赖开发专用注入的 MCR 用例，12 个用例失败。恢复资料中的采集脚本一度以 `.cjs` 保存在证据目录，触发全仓 ESLint。改用文本附件保存后供校验。

原始视觉文件缺失。使用 Git 里的原设计提交 `f1a2055cbbf33d3fb76d1937f94d564c04f8b68d`、同一锁文件和保存的原采集脚本，实跑五组 Chromium 截图和几何，锁定 87 个采集文件。保留本次采集的原图，沿用比较公式和 2 CSS px 阈值。本次重新采集的结果及哈希见 [原版对照来源](../artifacts/mcr-widget/baseline-169fd4a/original-baseline.json)。

## 生产实现

- `src/mcr-ui/widget-adapter.ts` 消费 `adaptSurface` 的 Registry 字段，投影稳定 ID、选项、约束和可用性。四条路由保留 SettingsPage 入口。Controller 层负责创建草稿、详情编辑会话、业务确认、取消和导航。
- `src/widgets/CellWidget.vue` / `CellWidgetEditor.vue` 共享设置原语。Gallery 注入独立演示选项、树和动作标签。MCR 组合字段全部使用 CellWidget 子字段。结构化域值由 `widget-codecs.ts` 处理，服务按现有权限、目标、generation、revision 和确认契约复验。
- 受限加入规则的 allow 草稿在切换期间保留，保存非受限规则时省略。数值安全整数规则支持零和负数，空值省略。普通 Settings 继续使用现有 Setting 配置。
- 旧 MCR UI 门禁使用实际启动确认浏览器版本。Fixture 专用 MCR 套件与生产预览回归分别安排到对应 Playwright 配置。原测试 ID、核心变异矩阵、覆盖阈值、Gallery 对照和 PWA 入口都保留。

## 33 个能力与 132 个位置

独立 oracle 审计为 132/132，保留 32 个 minimum IDs。浏览器台账包含 144 行，按浏览器和 operation ID 唯一。独立 oracle 登记 72 个可执行操作位置和 13 个延期位置。下表使用 RC/RD/SC/SD 表示四个 Surface。

| Capability | RC/RD/SC/SD | 实测操作位置 | 延期位置 |
| --- | --- | --- | --- |
| `room.name` | V / V / V / V | RC, RD, SC, SD | — |
| `room.topic` | V / V / V / V | RC, RD, SC, SD | — |
| `room.avatar` | V / V / V / V | RC, RD, SC, SD | — |
| `room.avatar.upload` | D / D / D / D | — | RC, RD, SC, SD |
| `room.alias` | A / V / A / V | RC, RD, SC, SD | — |
| `room.directory.visibility` | V / V / V / V | RC, RD, SC, SD | — |
| `room.joinRules` | V / V / V / V | RC, RD, SC, SD | — |
| `room.historyVisibility` | A / A / H / H | RC, RD | — |
| `room.guestAccess` | A / A / A / A | RC, RD, SC, SD | — |
| `room.encryption` | V / V / H / H | RC, RD | — |
| `room.version` | A / R / A / R | RC, SC | — |
| `room.federation` | A / R / A / R | RC, SC | — |
| `room.preset` | A / H / A / H | RC, SC | — |
| `room.directMarker` | V / H / H / H | RC | — |
| `room.directMapping` | H / V / H / H | RD | — |
| `room.type` | H / R / H / R | — | — |
| `permission.powerLevels` | A / V / A / V | RC, RD, SC, SD | — |
| `membership.invite` | V / V / V / V | RC, RD, SC, SD | — |
| `membership.inviteThirdParty` | D / D / D / D | — | RC, RD, SC, SD |
| `membership.list` | H / R / H / R | — | — |
| `membership.kick` | H / V / H / V | RD, SD | — |
| `membership.ban` | H / V / H / V | RD, SD | — |
| `membership.unban` | H / V / H / V | RD, SD | — |
| `moderation.serverAcl` | A / A / A / A | RC, RD, SC, SD | — |
| `room.retention` | D / D / H / H | — | RC, RD |
| `room.pinnedEvents` | H / E / H / H | — | RD |
| `space.parent` | V / V / V / V | RC, RD, SC, SD | — |
| `space.childRoom` | H / H / V / V | SC, SD | — |
| `space.childSpace` | H / H / V / V | SC, SD | — |
| `notification.roomPreferences` | H / V / H / V | RD, SD | — |
| `room.upgrade` | H / V / H / V | RD, SD | — |
| `membership.leave` | H / V / H / V | RD, SD | — |
| `room.report` | H / D / H / D | — | RD, SD |

位置符号为 H 隐藏、V 可见、A 高级、R 只读、D 延期、E 高级延期。

## 联合门禁与原入口

| Gate | 状态 | 核查内容 |
| --- | --- | --- |
| J01 | PASS | macOS、锁文件、Git 快照、浏览器版本和端口 |
| J02 | PASS | 两次独立核心验收，各 14 个门禁和 20 个原变异 |
| J03 | PASS | Widget 原聚合、配置单测和 Gallery 回归 |
| J04 | PASS | 独立矩阵、实际 DOM、生产投影和逐操作浏览器证据 |
| J05 | PASS | MCR UI 原 10 个门禁、真实 Mock wire 和订阅读回 |
| J06 | PASS | 构建、类型、格式、lint、许可、旧回归、模块图、PWA 与网络检查 |
| J07 | PASS | 变异、副本恢复、原始报告反证与输入哈希 |

| 实际命令 | Exit | 原状态或结果 |
| --- | ---: | --- |
| `npm run mcr:check` | 0 | 生成及基线检查 |
| `npm run mcr:accept` 第一次 | 0 | PASS |
| `npm run mcr:accept` 第二次 | 0 | PASS |
| `npm run mcr-ui:audit` | 0 | 独立 oracle |
| `npm run mcr-ui:test` | 0 | 原阈值和所需测试 ID |
| `npm run mcr-ui:e2e` | 0 | Chromium / WebKit |
| `npm run mcr-ui:accept </dev/null` | 0 | UI_INTEGRATION_PASS |
| `npm run widgets:accept </dev/null` | 0 | CELL_WIDGET_V2_TECHNICAL_PASS |
| `npm run mcr-widget:accept </dev/null` | 0 | MCR_WIDGET_V2_INTEGRATION_PASS |

## 原始证据

- [联合结果与命令索引](../artifacts/mcr-widget/2026-12-09T00:58:56.074Z-tqjVRf/result.json) · [联合 SHA-256 清单](../artifacts/mcr-widget/2026-12-09T00:58:56.074Z-tqjVRf/sha256.json) · [验收 Git diff](../artifacts/mcr-widget/2026-12-09T00:58:56.074Z-tqjVRf/git-diff.patch)。
- [132 处独立位置与 32 个 ID](../artifacts/mcr-widget/2026-12-09T00:58:56.074Z-tqjVRf/independent-oracle.json)。
- [逐 operation 浏览器台账](../artifacts/mcr-widget/2026-12-09T00:58:56.074Z-tqjVRf/browser-wire-ledger.json)，包含 Surface、控件交互、原始意图值、wire 字段、观测值、预期值与订阅数据。
- [子报告、日志、覆盖、Mock wire 与 Gallery 截图 SHA-256 清单](../artifacts/mcr-widget/2026-12-09T00:58:56.074Z-tqjVRf/child-sha256.json)。
- [四页 Chromium 与 WebKit 截图清单](../artifacts/mcr-widget/2026-12-09T00:58:56.074Z-tqjVRf/visual/sha256.json)。Gallery 响应式、双语与主题截图位于原 Widget 子报告同级的 `visual/`。
- [core-1 原报告与相邻日志](../artifacts/mcr/2026-12-09T00-59-00.179Z-sEy4Fq/acceptance.json)，状态 `PASS`。
- [core-2 原报告与相邻日志](../artifacts/mcr/2026-12-09T00-59-46.304Z-9emnPe/acceptance.json)，状态 `PASS`。
- [mcr-ui 原报告与相邻日志](../artifacts/mcr-ui/2026-12-09T01:00:32.758Z-WrYQdV/acceptance.json)，状态 `UI_INTEGRATION_PASS`。
- [widgets 原报告与相邻日志](../artifacts/widget-system-v2/2026-12-09T01-08-30.218Z/result.json)，状态 `CELL_WIDGET_V2_TECHNICAL_PASS`。
- [专项浏览器 JSON 与原始附件](../artifacts/mcr-ui/2026-12-09T01:00:32.758Z-WrYQdV/browser.json) · [原操作台账](../artifacts/mcr-ui/2026-12-09T01:00:32.758Z-WrYQdV/operation-evidence.json) · [Coverage](../artifacts/mcr-ui/2026-12-09T01:00:32.758Z-WrYQdV/consumer-coverage.json) · [生产模块图](../artifacts/mcr-ui/2026-12-09T01:00:32.758Z-WrYQdV/module-graph.json) · [PWA smoke](../artifacts/mcr-ui/2026-12-09T01:00:32.758Z-WrYQdV/pwa.json)。
- [隔离变异记录](../artifacts/mcr-widget/2026-12-09T00:58:56.074Z-tqjVRf/negative-mutations.json) 与同级各场景原始日志。
- MCR 专项浏览器报告记录 196 通过、0 跳过、0 失败。
- 旧应用回归浏览器报告记录 259 通过、2 跳过、0 失败。
- PWA 浏览器报告记录 1 通过、0 跳过、0 失败。
- Gallery 与完整旧回归记录 343 通过、2 跳过、0 失败。

## 失败、阻塞与边界

- 本次联合门禁未报告失败或阻塞。
- 中间实现提交的浏览器回归有 194 项通过和 2 项失败，失败均为 MU-03 在弹层进入视口前尝试强制点击。修正等待条件并保留真实点击和禁用断言。中间联合运行在保留测试结果后停止。 [首次专项浏览器记录](../artifacts/mcr-ui/2026-12-08T09:06:34.488Z-SNgejs/browser.json)
- 后续候选提交的所有原门禁和浏览器测试通过，联合 J05 仍因父子脚本的 Git SHA 换行差异失败。已用该提交的 Git 内容复算两个原始哈希，确认输入文件一致。共享指纹实现后，从新提交完整重跑。 [上次联合结果](../artifacts/mcr-widget/2026-12-08T09:13:00.948Z-IzNAxK/result.json)
- 旧回归的非 Chromium 假摄像头/麦克风例外沿用原测试条件。网络证据仅覆盖脚本守卫和浏览器测试路由的观测范围。
- Mock 支持的实际协议字段各有往返证据。真实 Homeserver、E2EE、部署发布与产品审查属于后续独立工作。
- 实现与报告保存在本地功能分支。未 push，未合并 main。
