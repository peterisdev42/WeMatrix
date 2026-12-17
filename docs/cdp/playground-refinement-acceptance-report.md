# CDP Playground 重构验收报告

> Historical reference. The [unified CDP UI Composition and Playground Demo SPEC](CDP-UI-Composition-and-Playground-Demo-SPEC.md) governs current composition and Playground acceptance. The original material is retained below.


**执行状态 `BLOCKED_SPEC_CHANGE_REQUIRED`**

本地和 GitHub `main` 的开工基线为 `fb319d1afef199bc4d4c34e49413a7253ef37587`，开工时工作树干净。重构位于本地 `main` 工作树，尚未提交或推送。运行环境为 macOS 27.0 (26A428) arm64、Node 26.15.0、npm 11.21.3、TDesign Mobile Vue 1.17.2、Playwright 1.65.1，浏览器验收使用无头 Chromium。

## 基线和命令

基线完整 `npm run cdp:accept` 退出 0，G0–G5 均通过。其中 CDP 单测 244 项、Playground 41 项、Settings 7 项，应用及 MCR 相关门禁也全部通过。嵌套 `mcr-ia:accept` 的实际结果包含 `mcr-widget:accept` 与 `mcr-ui:accept`。 [基线机器报告](../../artifacts/cdp/acceptance/2026-12-16T02-43-44.067Z-dOiqb1/report.json)

| 命令或核验 | 当前证据 |
|---|---|
| 依赖锁核验 | 已核对 728 个安装项的 package manifest、安装锁记录和仓库锁记录，版本、来源与完整性字段零差异。按专项规范复用依赖。 [结果](../../artifacts/cdp/playground-refinement/baseline/dependency-lock.log) |
| `npm run cdp:check` | 重构开发核验退出 0。 |
| `npm run cdp:test` | 最近一次开发运行 357 项通过。 |
| `npm run cdp:docs:check` | 退出 0。 [日志](../../artifacts/cdp/playground-refinement/development/docs.log) |
| `npm run type-check` | 退出 0。 [日志](../../artifacts/cdp/playground-refinement/development/type.log) |
| `npm run build` | 退出 0。保留原有 bundle 体积提示。 [日志](../../artifacts/cdp/playground-refinement/development/build.log) |
| `npm run format:check` | 退出 0。 [日志](../../artifacts/cdp/playground-refinement/development/format.log) |
| `npm run test:e2e -- --project=chromium` | 应用浏览器回归 115 项通过。 [日志](../../artifacts/cdp/playground-refinement/development/application-e2e.log) |
| `npm run test:unit -- --run` | 应用单测 660 项通过。 [日志](../../artifacts/cdp/playground-refinement/development/application-unit.log) |
| `npm run mcr:test` | MCR 核心 73 项及原覆盖率门禁通过。 [日志](../../artifacts/cdp/playground-refinement/development/mcr-unit.log) |
| `npm run mcr-ui:test` | MCR UI 154 项和原覆盖率门禁通过。 [日志](../../artifacts/cdp/playground-refinement/development/mcr-ui-unit.log) |
| `npm run cdp:e2e` | Chromium 预验收共 61 项，60 项通过，1 项头像居中失败，退出 1。独立复验通过 Tag 换行、两种摆位和原生日期时间边界操作。 [预验收](../../artifacts/cdp/playground-refinement/development/chromium-preflight.log) [Tag](../../artifacts/cdp/playground-refinement/development/chromium-tags-verified.log) [时间边界](../../artifacts/cdp/playground-refinement/development/chromium-picker-boundaries.log) |
| `npm run mcr-ui:e2e -- --project=chromium` | 隔离开发快照 98 项通过，零失败、跳过或 flaky。 [日志](../../artifacts/cdp/playground-refinement/development/mcr-ui-e2e.log) [JSON](../../artifacts/cdp/playground-refinement/development/mcr-ui-browser.json) |
| `npm run cdp:accept` | 干净基线完整通过。当前候选未进入 R5，因为 Avatar 样式涉及生产 Renderer 的修改范围。 |

开发阶段核心覆盖率已实测达到阈值，语句 92.58%、行 95.19%、函数 95.23%、分支 86.69%。覆盖率命令的包含范围、排除范围及阈值沿用现行 `cdp:accept`。 [开发覆盖率日志](../../artifacts/cdp/playground-refinement/development/coverage-latest.log)

## 当前阻塞及规范决定

- §4.3 纯时间模式忽略原生 `start/end`。维护者已批准验收 00:00–23:59 自然边界，日期和日期时间继续验证配置边界。批准项已写入专项规范 v1.0.1，Chromium 验证了真实列范围。 [API 证据](../../artifacts/cdp/playground-refinement/baseline/time-boundaries.log)
- §4.1 Avatar 真图与 P09、原 CDP Cell 视觉回归发生冲突。在 375 CSS px 同帧测得右侧无描述真图头像中心比标题高 3 px。左侧真图也在开发测量中复现，原有 fallback 示例通过。隔离 Chromium 探针发现 TDesign 1.17.2 的 Avatar badge 行盒高 46 px，内部头像为 40 px。临时将 badge 设为块级 flex 后，行盒为 40 px、两者中心差为 0。最小修订提案为批准仅调整生产 CdpCell 内原生 Avatar badge 的展示样式，保留组件、公开类型和像素断言。 [同帧测量](../../artifacts/cdp/playground-refinement/development/avatar-alignment.log) [失败 trace](../../artifacts/cdp/playground-refinement/development/chromium-preflight/cdp-playground-centers-lea-c777d-ple-Tags-in-both-placements-chromium/trace.zip)

## R0–R5

| 门禁 | 结果 | 证据 |
|---|---|---|
| R0 | PASS | 远端基线、干净工作树、完整原验收、原生 API、锁文件与行数快照。 |
| R1 | PASS | 主 SPEC、专项 SPEC、AGENTS、README、显式目录、兼容路由与独立拓扑断言。 |
| R2 | BLOCKED | Slider 参考和其余家族已实现。真实图片头像与既有像素门禁冲突，见上。 |
| R3 | NOT_RUN | 共享页和分组 Form 已实现并做开发测试。R2 阻塞，阶段验收仍待完成。 |
| R4 | NOT_RUN | 已生成矩阵、修改回归、捕获开发证据并运行负例。待完成候选验收。 |
| R5 | NOT_RUN | 候选完整回归和正式证据待完成。 |

## P01–P12

| 门禁 | 当前状态 | 证据 |
|---|---|---|
| P01 | PASS | 7 类、32 家族、51 个唯一主要归属，24 种原生字段可达。目录独立 oracle 验证。 |
| P02 | PASS | 家族顺序、合并关系及历史 Widget 链接 canonical replace 已验证。 |
| P03 | BLOCKED | 关键交互已运行开发测试。头像真图缺陷待维护者决定。 |
| P04 | PASS | 共享页集中；主题跨家族和 Reset 保持，到调试设置后恢复。 |
| P05 | PASS | 分组原生 FormItem，Dialog、Page、Swipe、独立 block、校验和提交流程。 |
| P06 | PASS | 兼容入口，分层返回，Navbar 原地切换和 List 历史。 |
| P07 | PASS | 模拟外链仅同源，Mock 共享与操作、secret 清除、Blob URL 回收及真实取消。 |
| P08 | NOT_RUN | 独立状态清单、代码覆盖率与六项负例已开发验证。最终验收待运行。 |
| P09 | BLOCKED | 双语深浅主题 375/390/768 和 Swipe 闭合测量已执行。Avatar 对齐单项失败。 |
| P10 | PASS | 见下方基线与新版测量。 |
| P11 | NOT_RUN | 文档与生成清单已更新，待处理范围决定。 |
| P12 | NOT_RUN | 原基线完整通过。候选应用与 MCR 单测和浏览器回归已独立通过，完整验收仍待运行。 |

## A01–A24

下表记录重构候选的门禁结论。原基线 A01–A24 的回归机器证据见基线报告。

| 门禁 | 当前状态 | 证据 |
|---|---|---|
| A01 | PASS | 严格类型和构建。 |
| A02 | PASS | CDP 架构依赖检查，MCR 源码未改动。 |
| A03 | NOT_RUN | 基线原生探针及专项复验已运行，待候选最终原生门禁。 |
| A04 | PASS | 51 个 Widget 和独立生产组合 oracle。 |
| A05 | PASS | 24 个原生 FormItem 契约及访问路径。 |
| A06 | PASS | fail-closed 配置断言和故障注入。 |
| A07 | PASS | Navbar 默认返回、原地切换、图标文字动作及 pending 用例。 |
| A08 | PASS | 原生 List、混合区块、自动和手动分页、独立游标。 |
| A09 | PASS | 原有远程竞争和生命周期用例，以及初次错误、分页错误、重试、空态、下拉刷新。 |
| A10 | PASS | S1–S6 和 51 kind 占位矩阵；真实等待、静态内容、已加载行等高和无焦点。 |
| A11 | BLOCKED | Swipe 闭合像素通过。真图 Avatar 与标题的中心差待修订。 |
| A12 | PASS | 原生 Dialog 结构、文本错误和草稿、密码遮罩、Textarea 高度与字符数。 |
| A13 | PASS | 单/多列、时长毫秒、三种时间模式、Calendar、组选择和滑块释放。 |
| A14 | PASS | 只读组合、折叠内容及离开后的 secret 遮罩。 |
| A15 | PASS | 原生 24 字段，Dialog/Page/Swipe/Block，dirty、关联校验和服务错误重试。 |
| A16 | PASS | 真写入、失败回滚、AbortSignal 和防重复提交。 |
| A17R | BLOCKED | P03/P09 的 Avatar 像素项待修订。 |
| A18 | PASS | Settings 专项开发回归，原入口和行为仍可达。 |
| A19 | NOT_RUN | 基线 MCR 完整验收通过。候选 MCR 73 项、MCR UI 154 项单测及 MCR UI 98 项 Chromium 通过，嵌套验收待运行。 |
| A20 | PASS | 候选应用单测 660 项及 Chromium 回归 115 项通过。 |
| A21 | PASS | 原焦点、ARIA、键盘操作和 Swipe 替代操作的开发用例。 |
| A22 | BLOCKED | 375/390/768 深浅色与双语无溢出。头像现有像素项失败。 |
| A23 | PASS | 更新专项和主 SPEC、AGENTS、README、原生核查、覆盖文档与报告。 |
| A24 | PASS | 当前差异限定在 Playground、CDP 测试、i18n、规范和生成文档。 |

## 拓扑和去重

初始行口径为详情首次挂载时的静态及分组 Widget，不含目录行、共享页、远程 Skeleton 和后续数据。基线 51 个详情、506 条自动状态行、569 条初始总行。新版 32 个详情、98 条初始总行。旧详情中每种 kind 重复铺设 icon、description、long text 及 theme，共 204 条公共行，并包含 51 个详情内 Skeleton 区块。新版家族页两项均为 0。对旧状态行提取配置、初始值、写入结果和观测计数，并忽略行名与 ID 后，测得 156 条重签名行。新例采用控件模式、真实值、操作调用和单独写入计数证明语义差异。 [基线详情](../../artifacts/cdp/playground-refinement/baseline/topology.json) [签名快照](../../artifacts/cdp/playground-refinement/baseline/operation-signatures.json) [新版详情](../../artifacts/cdp/playground-refinement/development/topology.json)

| 分类 | 家族 | 主要 Widget | 旧详情初始行 | 新家族初始行 |
|---|---|---|---:|---:|
| information | `read-only` | `readonly`、`readonly-multiline`、`readonly-collapse` | 20 | 4 |
| information | `copy-text` | `copy-text` | 10 | 1 |
| information | `secret` | `secret` | 11 | 2 |
| information | `status` | `status` | 6 | 4 |
| information | `tag` | `tag` | 9 | 2 |
| information | `avatar` | `avatar` | 7 | 2 |
| input-controls | `input` | `text`、`password`、`number` | 40 | 5 |
| input-controls | `textarea` | `textarea` | 14 | 2 |
| input-controls | `stepper` | `stepper` | 10 | 2 |
| input-controls | `switch` | `switch` | 10 | 3 |
| input-controls | `checkbox` | `checkbox`、`checkbox-group` | 22 | 5 |
| input-controls | `radio` | `radio-group` | 11 | 1 |
| input-controls | `segmented` | `segmented` | 10 | 2 |
| input-controls | `slider` | `slider`、`range-slider` | 22 | 8 |
| input-controls | `rate` | `rate` | 10 | 3 |
| selectors | `action-sheet` | `action-sheet`、`action-menu` | 21 | 3 |
| selectors | `picker` | `picker`、`duration` | 25 | 3 |
| selectors | `cascader` | `cascader` | 12 | 2 |
| selectors | `tree-select` | `tree-select` | 12 | 1 |
| selectors | `calendar` | `calendar`、`date-range` | 22 | 2 |
| selectors | `datetime-picker` | `date-picker`、`time-picker`、`datetime-picker` | 33 | 3 |
| selectors | `color-picker` | `color-picker` | 12 | 2 |
| file-media | `file-picker` | `file-picker` | 12 | 1 |
| file-media | `upload` | `file-upload`、`image-upload`、`avatar-upload` | 40 | 4 |
| navigation-actions | `navigation` | `navigation` | 9 | 1 |
| navigation-actions | `external-link` | `external-link` | 9 | 3 |
| navigation-actions | `action` | `action` | 9 | 3 |
| navigation-actions | `confirm-action` | `confirm-action`、`danger-action` | 20 | 3 |
| navigation-actions | `download` | `download` | 9 | 2 |
| navigation-actions | `share` | `share` | 9 | 3 |
| swipe | `swipe-cell` | `swipe-navigation`、`swipe-avatar`、`swipe-status`、`swipe-action`、`swipe-form-page` | 79 | 11 |
| forms | `form-entry` | `form-dialog`、`form-page` | 24 | 5 |

## 变异和视觉证据

隔离快照注入了缺少主要 kind、重复主要归属、非法配置、公共行复现、丢失状态变体及失效交互。六种变异均使独立测试退出 1。变异均已恢复。 [负例结果](../../artifacts/cdp/playground-refinement/mutations/results.json)

[覆盖矩阵](playground-coverage.md)列出主要归属、659 项适用状态和 24 种字段，以及对应验证路径。Chromium 预验收目录记录截图与 trace。正式验收后须记录实际候选指纹、正式证据和提交 SHA。 [预验收证据](../../artifacts/cdp/playground-refinement/development/chromium-preflight)
