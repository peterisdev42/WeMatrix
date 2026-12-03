# Widget System 验收报告

`WIDGET_SYSTEM_ACCEPTANCE_PASS`

运行目录 `artifacts/widgets/2026-12-03T08-41-29.136Z-82275`。开始时间 2026-12-03T08:41:29.137Z，结束时间 2026-12-03T08:45:36.230Z。
基线 `f1a2055cbbf33d3fb76d1937f94d564c04f8b68d`，源码提交 `96dc52b9bb0239b92aa2d3bdbd34b3145de9b7e6`，工作树哈希 `5dbdd367ae6759b5c09a4545071da13a38c21bf1a1353657d9917e5f8d503807`。
环境 darwin arm64 27.0.0，Node v26.14.0，npm 11.21.3，TDesign 1.17.2，Playwright 1.65.1。
浏览器 chromium 159.0.8154.6、webkit 27.2。移动验证使用模拟视口与触摸。

| 门禁 | 结果 | 缺失或失败的条件 | 证据 |
| --- | --- | --- | --- |
| G01 | PASS | — | `inventory.json`, `inventory-diff.json`, `inventory-check.log`, `inventory-mutations.log`, `e2e-results.json` |
| G02 | PASS | — | `unit-results.json`, `typecheck.log`, `registry-mutations.log` |
| G03 | PASS | — | `e2e-results.json` |
| G04 | PASS | — | `tuple-coverage.json`, `registry-coverage.json`, `e2e-results.json`, `unit-results.json` |
| G05 | PASS | — | `e2e-results.json`, `unit-results.json` |
| G06 | PASS | — | `e2e-results.json` |
| G07 | PASS | — | `e2e-results.json`, `tuple-coverage.json`, `registry-coverage.json`, `scenario-coverage.json`, `state-coverage.json` |
| G08 | PASS | — | `architecture-audit.json`, `e2e-results.json`, `unit-results.json` |
| G09 | PASS | — | `e2e-results.json` |
| G10 | PASS | — | `regression-e2e.json`, `regression-e2e.log`, `preflight-summary.json`, `regression-unit.json`, `licensing.log`, `mcr-check.log`, `mcr-accept.log`, `mcr-regression.json`, `oxlint.log`, `eslint.log`, `format.log`, `typecheck.log`, `build.log` |
| G11 | PASS | — | `architecture-audit.json`, `coverage/coverage-summary.json`, `inventory-mutations.log`, `registry-mutations.log`, `e2e-results.json`, `run-manifest.json` |

## 命令结果

| 检查 | 命令 | 退出码 | 日志 |
| --- | --- | --- | --- |
| inventory-check | `npm run widgets:check` | 0 | `inventory-check.log` |
| audit | `npm run widgets:audit` | 0 | `audit.log` |
| widget-unit | `npm run widgets:test` | 0 | `widget-unit.log` |
| oxlint | `node_modules/.bin/oxlint .` | 0 | `oxlint.log` |
| eslint | `node_modules/.bin/eslint .` | 0 | `eslint.log` |
| format | `npm run format:check` | 0 | `format.log` |
| licensing | `npm run check:licensing` | 0 | `licensing.log` |
| mcr-check | `npm run mcr:check` | 0 | `mcr-check.log` |
| typecheck | `npm run type-check` | 0 | `typecheck.log` |
| build | `npm run build-only` | 0 | `build.log` |
| regression-unit | `npm run test:unit -- --run --reporter=json --outputFile /private/tmp/wematrix-cell-first-widget-system/artifacts/widgets/2026-12-03T08-41-29.136Z-82275/regression-unit.json` | 0 | `regression-unit.log` |
| mcr-accept | `npm run mcr:accept` | 0 | `mcr-accept.log` |
| inventory-mutations | `node /private/tmp/wematrix-cell-first-widget-system/scripts/widgets/inventory-mutations.mjs` | 0 | `inventory-mutations.log` |
| registry-mutations | `node /private/tmp/wematrix-cell-first-widget-system/scripts/widgets/registry-mutations.mjs` | 0 | `registry-mutations.log` |
| widgets-e2e | `npm run widgets:e2e` | 0 | `widgets-e2e.log` |
| regression-e2e | `node_modules/.bin/playwright test --project=chromium --project=webkit --workers=4 --reporter=json` | 0 | `regression-e2e.log` |

## 覆盖清单

| 浏览器 | 实际挂载 tuple | 主交互输出 tuple | 适用控件状态 |
| --- | --- | --- | --- |
| chromium-desktop | 145/145 | 145/145 | 913/913 |
| chromium-mobile | 145/145 | 145/145 | 913/913 |
| webkit-mobile | 145/145 | 145/145 | 913/913 |

- Widget 单测通过 107 项。浏览器测试 141 通过，0 失败，0 跳过，0 不稳定。
- 应用回归单测通过 242 项。浏览器测试 167 通过，0 失败，1 跳过，0 不稳定。
- 测试 ID、浏览器、结果及附件见 `e2e-results.json` 和 `unit-results.json`。
- 预检、既有跳过项及验收后回归结果见 `regression-results.json`。

## 延后范围

| ID | 优先级 | 后续条件 |
| --- | --- | --- |
| `rating` | R2 | 有明确业务流程需要评分输入。 |
| `image-cropper` | R2 | 有业务流程需要上传前裁剪，并单独审核裁剪能力。 |
| `camera-capture`、`qr-scanner` | R2 | 明确设备范围并单独验收浏览器权限及设备兼容性。 |
| `member-picker`、`room-picker`、`space-picker` | D | 有 Matrix 业务适配提供权限、实体查询及协议约束。 |
| `permission-editor`、`join-rule-editor`、`server-acl-editor`、`alias-editor`、`relation-editor` | D | 后续 MCR UI Integration 提供适用的业务约束和操作契约。 |

## 证据索引

- [运行清单及 188 项证据哈希](../../artifacts/widgets/2026-12-03T08-41-29.136Z-82275/run-manifest.json)
- [机器可读的 G01–G11 验收结果](../../artifacts/widgets/2026-12-03T08-41-29.136Z-82275/final-status.json)
- [Widget 浏览器结果与截图附件](../../artifacts/widgets/2026-12-03T08-41-29.136Z-82275/e2e-results.json)
- [应用回归结果及基线已有跳过项](../../artifacts/widgets/2026-12-03T08-41-29.136Z-82275/regression-results.json)
- [独立 MCR 验收原始报告](../../artifacts/mcr/2026-12-03T08-41-40.571Z-a9wPR7/acceptance.md)
- [首轮完整验收记录](../../artifacts/widgets/2026-12-03T08-22-30.964Z-74901/final-status.json)。复验修复了 WebKit 文件重选场景及 ESLint 错误导致的应用和 MCR 门禁失败。

验收时原工作区占用 5174，独立工作树使用 5185 和 5187 分别运行 Widget 与应用回归。默认 Playwright 端口为 5174。

用 `npm run widgets:accept` 重跑，使用 `npm run widgets:report` 读取同次运行并校验证据哈希。
