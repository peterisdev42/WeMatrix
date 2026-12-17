# CDP UI 组合与 Playground 重构验收

## 基线与实现

在 `main` 直接实施。基线与远端初始 SHA 均为 `acd04f40120cb8a2ac8fd17f227625c5ad07cf7a`。本轮验收运行于 macOS arm64、Node v26.15.0、TDesign Mobile Vue 1.17.2，受测代码为 `3c200f24b6d2a6746dcd7b96dec6cdb10b261418`。

| 验收范围 | 证据 |
|---|---|
| R0 基线审计 | 工作区起初干净。本地 `main`、跟踪分支及 GitHub 远端指向同一 SHA。核对 Registry、Form 类型、渲染器、绑定生命周期、原生组件和实际 npm 入口。 |
| R1 生产清单与组合 | 51 个 Widget、24 个 FormField、32 个 Widget family、4 个 FormField 分组、8 个生产组合模式。生成器逐项核对归属、组合、可见示例及测试引用。 |
| R2 生产页面与控件 | 统一 Cell 和 SwipeCell 的入口语义。Radio 和 Checkbox 在 Cell 内使用原生形状。保留 Widget 选择草稿的确认、取消与绑定写入时机。统一 FormItem 布局、可复用的 Sheet 和页面级 Search。 |
| R3 Playground 清单 | 每个已注册 kind 均有可见示例。清单从实际 Registry、FormField 定义及示例配置生成。 |
| R4 交互与运行时 | Playground 的搜索、选择、编辑和提交经过生产渲染器。搜索示例使用可显式完成或拒绝的本地请求，验证分页、空结果、取消旧请求、重试和重置。 |
| R5 自动化证据 | 每类控件、示例 ID、初始 fixture、重置方式及测试名称见生成报告。互动状态矩阵记录 810 组适用状态的演示及断言引用和 3348 条有理由的 N/A。引用数量与测试运行数量分别计量。 |
| R6 文档与回归 | 采用统一 SPEC，标明旧 SPEC 与验收报告的历史范围。MCR 代码与配置继续使用原有入口。 |

[统一 SPEC](CDP-UI-Composition-and-Playground-Demo-SPEC.md) · [Widget Catalog](widget-catalog.md) · [清单与测试证据](playground-coverage.md) · [原生 API 审计](tdesign-api-audit.md)

## 兼容性与验证范围

- 保留现有 Widget 和 FormField kind、路由和绑定类型。Radio/Checkbox 组改为内联后，选择仍先更新草稿，确认才触发原绑定。Tag 新增显式位置，兼容现有 `tagPosition`。
- 锁定版本的 TDesign 密码模式内置仅处理指针的揭示图标。密码字段使用可键盘操作的原生输入与揭示按钮，且只有 `allowReveal: true` 才呈现按钮。
- Search 以可选页级配置接入。显式配置自己的 query 的 RemoteBlock 继续使用其配置。其他 RemoteBlock 使用页面查询。
- 通用 Badge、单独 Radio、Sheet、上传列表、媒体预览及重试入口按现有组合或页级能力记录。它们没有独立 Widget kind。

## 实际结果

在上述受测提交运行 `WEMATRIX_E2E_PORT=5196 npm run cdp:accept`。G0–G5 全部通过，运行前后工作区指纹一致。

| 命令或探针 | 结果 |
|---|---|
| `node docs/cdp/evidence/probe-native.mjs` | PASS · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/native-api.log) |
| `npm exec -- tsc --ignoreConfig --strict --noEmit --skipLibCheck --module esnext --moduleResolution bundler docs/cdp/evidence/probe-approved-time-mode.ts` | PASS · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/tdesign-mode-type.log) |
| `npm run cdp:check` | PASS · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/architecture-contract.log) |
| `npm run cdp:docs:check -- --require-interactive` | PASS · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/catalog.log) |
| `npm run type-check` | PASS · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/type-check.log) |
| `npm run build` | PASS · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/build.log) |
| `npm run cdp:test` | PASS · 461 项 · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/cdp-unit.log) |
| `npm run cdp:test -- --coverage --coverage.include=src/cdp/**/*.{ts,vue} --coverage.exclude=src/cdp/pages/** --coverage.exclude=src/cdp/__tests__/** --coverage.thresholds.statements=90 --coverage.thresholds.lines=90 --coverage.thresholds.functions=90 --coverage.thresholds.branches=85 --coverage.reporter=text --coverage.reporter=json-summary --coverage.reportsDirectory=$PWD/artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/coverage` | PASS · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/cdp-unit-coverage.log) |
| `npm run cdp:e2e -- cdp-playground.spec.ts --list --project=chromium --reporter=json` | PASS · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/cdp-playground-e2e-discovery.log) |
| `npm run cdp:e2e -- cdp-playground.spec.ts --project=chromium --retries=0 --workers=4 --reporter=json --output=$PWD/artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/cdp-playground-e2e-attachments` | PASS · 85 项 Chromium 用例 · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/cdp-playground-e2e.log) |
| `npm run cdp:e2e -- cdp-settings.spec.ts --list --project=chromium --reporter=json` | PASS · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/cdp-settings-e2e-discovery.log) |
| `npm run cdp:e2e -- cdp-settings.spec.ts --project=chromium --retries=0 --workers=4 --reporter=json --output=$PWD/artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/cdp-settings-e2e-attachments` | PASS · 7 项 Chromium 用例 · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/cdp-settings-e2e.log) |
| `npm run test:unit -- --run` | PASS · 764 项 · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/application-unit.log) |
| `npm run test:e2e -- --list --project=chromium --reporter=json` | PASS · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/application-e2e-discovery.log) |
| `npm run test:e2e -- --project=chromium --retries=0 --workers=4 --reporter=json --output=$PWD/artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/application-e2e-attachments` | PASS · 115 项 Chromium 用例 · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/application-e2e.log) |
| `npm run mcr:test` | PASS · 73 项 · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/mcr-unit.log) |
| `npm run mcr-ui:test` | PASS · 154 项 · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/mcr-ui-unit.log) |
| `npm run mcr-ui:e2e -- --project=chromium` | PASS · 98 项 Chromium 用例 · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/mcr-ui-e2e.log) |
| `npm run mcr-ia:accept` | PASS · [日志](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/mcr-ia-accept.log) |
| `mcr-widget-accept` | PASS · [子报告](../../artifacts/mcr-widget/2026-12-17T09:14:15.083Z-yW2eX0/result.json) |
| `mcr-ui-accept` | PASS · [子报告](../../artifacts/mcr-ui/2026-12-17T09:16:07.152Z-AtF64v/acceptance.json) |

CDP 核心覆盖率为语句 91.03%、分支 85.39%、函数 93.99%、行 93.63%。

320px Chromium 补测使用生产表单和 Sheet。长标签与输入框相距 16px，输入区域宽约 157px，背景透明。模拟软件键盘后，Sheet 在 420px 可见视口内保持 315px 高，底部停在键盘上沿。Escape 取消并恢复入口焦点。

[验收原始报告](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/report.json) · [补充探针](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/viewport-probe.mjs) · [探针结果](../../artifacts/cdp/acceptance/2026-12-17T09-02-32.884Z-YGXun7/viewport-probe.json)

`CDP_UI_COMPOSITION_AND_PLAYGROUND_ACCEPTANCE_PASS`
