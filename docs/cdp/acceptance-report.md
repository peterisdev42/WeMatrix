# WeMatrix CDP 验收报告

**最终状态 `BLOCKED_SPEC_CHANGE_REQUIRED`**

2026 年 12 月 11 日在 macOS 27.0（26A428，arm64）、Node 26.15.0、npm 11.21.3 执行。锁定依赖为 Vue 3.5.46、Pinia 4.1.0、Vue Router 5.5.1、TypeScript 6.0.3、TDesign Mobile Vue 1.17.2、TDesign Icons 0.4.12、Playwright 1.65.1、Vitest 4.1.12。

基线 `main` 为 `1dc59b0bd8412f0c2cb9b54fc8205e549bdec2c3`，开始时工作区干净。已执行 `git fetch origin main` 和 `git merge --ff-only origin/main`，无需快进。随后以 GitHub 的 `refs/heads/main` 实查确认同一 SHA。

## 阶段门禁

| 阶段 | 状态 | 结果 |
|---|---|---|
| G0 调查与 API 核验 | BLOCKED | 保留基线、路由/设置清单、锁定 API、浏览器复现和最小修订项。原生组合与旧业务呈现存在明确冲突，完整 API 交互证据仍待补齐。 |
| G1 封闭契约 | NOT_RUN | 依赖 G0，Registry、类型、组合 oracle 与校验器未实现。 |
| G2 核心 | NOT_RUN | 依赖 G1。仅有原生组件和旧设置探针。 |
| G3 Playground | NOT_RUN | 依赖 G2。旧 Gallery 继续服务现有路由。 |
| G4 设置迁移 | NOT_RUN | 依赖 G3。旧设置仍同时承载普通设置和 MCR。 |
| G5 验收 | NOT_RUN | 依赖 G0–G4。已先交付原始 SPEC、两级 AGENTS、API 审计、迁移清单和本报告。CDP README 和生成的 Catalog 待真实 API 与 Registry 完成后交付。 |

阻塞条款、源代码位置、实际复现和最小修订见 [TDesign API 审核](tdesign-api-audit.md)。规范逐字复制到 [CDP SPEC](CDP-Unification-SPEC.md)。

## A01–A24

| ID | CDP 状态 | 实际证据 |
|---|---|---|
| A01 | NOT_RUN | 基线 type-check/build 均成功。CDP 构建待验。 |
| A02 | NOT_RUN | 核心尚无实现，依赖图检查待验。 |
| A03 | BLOCKED | 锁定 API 主入口、声明及部分行为已核对。Collapse 层级、time-picker 声明及 CheckTag 分类需批准，其他组合交互证据待补齐。 |
| A04 | NOT_RUN | 51 个要求的 Widget 已在审核表逐项对应。实现和 oracle 为 0。 |
| A05 | BLOCKED | time-picker 类型冲突同样适用于 FormField。24 项要求见审核表，已实现 0。 |
| A06 | NOT_RUN | 非法配置和组合负例待实施。 |
| A07 | NOT_RUN | 原生 Navbar 右侧 TNode 的 Enter/Space 通过探针，返回区、禁用、加载和安全区尚待 CDP 验证。 |
| A08 | NOT_RUN | 原生嵌套 List 滚动和两组 load-more 实测，CDP 内容块和游标未运行。 |
| A09 | NOT_RUN | 网络生命周期组件尚未实现。 |
| A10 | NOT_RUN | 六种 Skeleton/Cell 布局待运行。 |
| A11 | NOT_RUN | 原生取消手势和零动作已测，CDP 取消关闭、键盘和像素一致性待证。 |
| A12 | NOT_RUN | 已核对官方输入示例，CDP Dialog 交互和布局未运行。 |
| A13 | BLOCKED | time-picker 指定值与严格类型不符。三种模式的原生列数及 time-only 原生确认已验证。 |
| A14 | BLOCKED | 原生 CollapsePanel 会在提供的共用 Cell 外再渲染一个 Cell。 |
| A15 | BLOCKED | time-picker FormField 同 A05。Form 实例提交一次、展示服务错误已验证，24 项 CDP 字段组合和表单入口均待验。 |
| A16 | NOT_RUN | 绑定、提交/回滚和离页生命周期待实施。 |
| A17 | NOT_RUN | 新 Playground 0/51 Widget、0/24 FormField、0 个 CDP 状态 fixture。 |
| A18 | BLOCKED | 语言选择器、预览许可文案和 Home 头像入口映射待批准。普通设置、调试、公告迁移为 0。 |
| A19 | BLOCKED | MCR 源码和路由未动，基线测试见下。三项原验收脚本硬编码多浏览器，两项还检查专用分支。 |
| A20 | NOT_RUN | 原有 VirtualList 仍在，基线回归见下。CDP 实施后的回归未运行。 |
| A21 | NOT_RUN | 原生 Navbar 和 Swipe 局部证据已收集，完整可访问性待验证。 |
| A22 | NOT_RUN | 没有新的 CDP 界面可供验收，视觉阈值和截图验收待运行。 |
| A23 | NOT_RUN | 已交付基线证据和两级 Agent 指令，完整文档契约和 docs 检查依赖实现。 |
| A24 | NOT_RUN | G0 变更仅在文档、Agent 指令和证据探针。最终实现的范围门禁待验。 |

## 自动化运行结果

原始日志保存于本地 `artifacts/cdp/g0/`，该路径沿用仓库的忽略规则。按功能分组的命令带有明确项目或用例过滤。后续浏览器运行使用无头 Chromium。未更改仓库既有 Playwright 配置。

| 实际命令／检查 | 退出码或状态 | 结果与日志 |
|---|---|---|
| `npm run type-check` | 0 | 基线类型检查通过，`type-check.log` |
| `npm run build` | 0 | 基线生产构建成功，`build.log` |
| `npm run test:unit -- --run` | 0 | 303 通过，`test-unit.log` |
| `npm run mcr:test` | 0 | 73 通过，`mcr-test.log` |
| `npm run mcr-ui:test` | 0 | 154 通过，`mcr-ui-test.log` |
| `npm run mcr:accept` | 0 | 核心 MCR 验收全部通过，`mcr-accept.log` 和 `mcr-core-acceptance.json` |
| `npm run test:e2e` | 130 | 初次用仓库默认多浏览器配置，Firefox 触发 profile 弹窗。收到浏览器限制后中止，`test-e2e.log` |
| `npm run test:e2e -- --project=chromium --retries=0 --workers=4` | 0 | 115 通过，`test-e2e-chromium.log`。该组在无头偏好提出前启动。 |
| `npm run mcr-ui:e2e -- --project=chromium --retries=0 --workers=4` | 0 | 98 通过，无头 Chromium，`mcr-ui-e2e-chromium.log`、`mcr-ui-e2e-chromium.json` |
| `MCR_UI_BROWSER_MODE=ia npm run mcr-ui:e2e -- --project=chromium --retries=0 --workers=3` | 0 | 8 通过，无头 Chromium，`ia-chromium.log`、`ia-chromium.json` |
| `MCR_UI_BROWSER_MODE=pwa npm run mcr-ui:e2e -- --project=chromium --retries=0 --workers=3` | 0 | 1 通过，无头 Chromium，`pwa-chromium.log`、`pwa-chromium.json` |
| `npm run mcr-ui:accept`、`npm run mcr-widget:accept`、`npm run mcr-ia:accept` | BLOCKED／未启动 | 原脚本不可配置为只启动 Chromium，符合最新指令的分组 E2E 已单独运行，未覆盖原验收脚本。 |
| `node docs/cdp/evidence/probe-native.mjs` | 0 | 43 个 TDesign 导出，原生 DOM、事件和已知冲突实测，`probe-native.log`。第一次的 Picker 列 DOM 定位器写错，退出 1 的日志保留为 `probe-native-initial.log`。修正定位器后仍复现规范冲突。 |
| `node docs/cdp/evidence/probe-settings.mjs` | 0 | 真实应用演示路径验证账户头像导航、语言、主题和许可，`probe-settings.log` |
| `node_modules/.bin/tsc --ignoreConfig --strict --noEmit --skipLibCheck --module esnext --moduleResolution bundler docs/cdp/evidence/probe-time-mode.ts` | 2 | 严格类型检查产生 TS2322，`probe-time-mode.log` |
| `cdp:check`、`cdp:test`、`cdp:e2e`、`cdp:docs:check`、`cdp:accept` | NOT_RUN | 依赖尚未实施的 G1–G5。 |

MCR 三项已发布脚本的浏览器及分支要求来自 `scripts/mcr-ui/accept.mjs:70–85,113–123`、`scripts/mcr-widget/accept.mjs:131–138,169–181`、`scripts/mcr-widget/browser-inventory.mjs:9–11`、`scripts/mcr-ia/accept.mjs:164–172,185–190`。A19 需要维护者决定如何在 `main` 且 Chromium-only 的条件下执行这些固定门禁。

## 覆盖、遗留代码与变更范围

- [API 审核表](tdesign-api-audit.md) 包含 SPEC 中的 51 个 Widget、24 个 FormField 及其依赖接口。现阶段没有新 Registry、FormField、运行状态 fixture、实现覆盖率或 CDP 视觉证据。
- [迁移清单](settings-migration-inventory.md) 保存了基线路由、条件、数据服务、拟用测试 ID 和旧 Settings/Widget V2 的消费者关系。普通设置、子页、调试、公告、旧 Gallery 的产品代码均未迁移或清理。
- MCR 与 CDP 尚无集成，既有 MCR 路由、房间/空间/成员旧组件和 Timeline、房间、空间 VirtualList 保留。lockfile、法律文件、CI 配置未改。
- 变更包括两级 `AGENTS.md`、`docs/cdp/` 下的 SPEC、API 审核、迁移清单、验收报告及三个复现探针。本报告随 G0 证据提交 `docs(cdp): record G0 audit and specification blockers` 交付。该提交的父提交为起始基线。远端保持基线 SHA。

## 分组与无头执行

小改动按功能运行现有 Vitest 文件或命名用例，例如 `npm run test:unit -- --run src/__tests__/App.spec.ts -t notification`。浏览器测试按文件或 `--grep` 过滤。通用套件可用 `CI=1 npm run test:e2e -- --project=chromium --retries=0 e2e/licensing.spec.ts`，该仓库在 CI 模式下使用预览服务器，需已有构建。MCR Playwright 配置本身使用无头浏览器。完成阶段门禁和正式验收时运行该阶段规定的完整套件，已阻塞的原验收脚本保留实际状态。

## SPEC 1.1 复验记录

本节更新上面的 1.0 阶段快照。G0 的规范变更已获批准，原阻塞项按 1.1 处理。远端新提交 `7d9c7e2` 已通过普通合并同步，工作区实现基线为合并提交 `3201e04`，依赖锁定版本未变。G0 复验通过，核心和迁移的正式覆盖仍以 G1–G5 的实跑证据为准。

- 修订后的原生探针复验通过，包含单 Cell Collapse 和三种日期时间模式。局部类型修正的严格 TypeScript 探针通过，未改动安装包声明。
- `npm run type-check` 和改动的验收配置/脚本 ESLint 通过。
- `node --test scripts/mcr-widget/accept.test.mjs` 通过 6 项，`npm run mcr-ui:test -- scripts/mcr-ui/gates.test.mjs --coverage.enabled=false` 通过 4 项，该命令用于开发分组检查。正式覆盖率门禁仍由原 MCR UI 聚合脚本运行。
- 无头 Chromium 分组回归通过 3 项，涵盖媒体设备、编辑器和语言。Chromium 的发现结果为通用 115、MCR UI 98、MCR 通用回归 87、IA 8、PWA 1。实跑日志见 `artifacts/cdp/g0-revalidation/`。
- MCR 聚合执行范围已更新为 main 与无头 Chromium。G5 仍需真正执行三条完整聚合脚本。

## G1 契约门禁

51 个 Widget 和 24 个 FormField 的封闭类型、Registry、默认配置工厂、运行时校验和生成 Catalog 已交付。独立清单核对每个 kind、控件组合、容器、提交方式和 Skeleton，实际构建并校验全部默认配置。非法组合、未知字段、缺少 binding、重复 ID、失效操作引用、非法链接与 Navbar 控件均有负例。G1 通过 40 项 CDP 契约测试、专项类型检查、依赖检查、生成文档比对及改动文件 ESLint。此处仅表示配置契约通过，渲染与交互证据属于 G2–G5。

## G2 核心门禁

已加入 CdpPage、原生 Navbar、混合 List 与远程分页、六种 Skeleton 模板、统一 Cell/SwipeCell、编辑器、运行时操作以及原生 Form/FormItem。独立 Vitest DOM 用例通过 75 项，其中包含 51 个 Widget 同页挂载、24 个真实 FormItem、25 个按组合打开的编辑器以及提交、重试、刷新、离页和乱序用例。严格类型、架构检查和应用构建通过。构建报告保留现有主 chunk 体积提示。实际触摸、键盘、视觉、迁移和浏览器全量验收将在后续门禁继续执行。

## G3 Playground 门禁

`/setting/debug/widgets` 已接入由 CdpPage、Registry 和受控示例服务生成的 Playground。无头 Chromium 覆盖三组目录和全部 51 个默认实例的可达性、24 个真实表单项、文本提交和取消、三种日期时间、独立游标和错误重试、六种 Skeleton、五类 SwipeCell 手势与键盘等价操作、文件草稿及取消返回。375/390/768px 与深浅主题的截图附在浏览器测试产物。

门禁首次全跑 12 项通过，3 项因目录按钮和实例共享测试 ID 出现过渡期歧义。分离目录 ID 后聚焦复验三组均通过。早期 Empty 缺少原生 action 插入点和 SwipeCell 的 ARIA 隐藏问题已修复。初始失败记录、聚焦复验和截图位于 `artifacts/cdp/g3/` 与 `artifacts/cdp/e2e/`。G5 将重新完整运行浏览器套件。

## G4 设置迁移门禁

普通设置、Home 账户入口、公告、调试和现有 Gallery 路由已迁移。账户和语言/主题专项通过，许可、隐私、调试入口及既有滚动回退复验通过。旧设置和生产 Gallery 渲染入口已清理，MCR 仍使用原组件和业务协议。完整映射与旧组件消费者见迁移清单。原 Widget V2 浏览器测试继续用独立测试配置及固定 Gallery 源码运行，CDP 专项测试走实际生产路由。首次失败的链接、分组标题与测试预览路由问题已复核，日志保存在 `artifacts/cdp/g4/`。
