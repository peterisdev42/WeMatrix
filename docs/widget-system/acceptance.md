# Widget System 简化整改验收报告

`WIDGET_SYSTEM_ACCEPTANCE_PASS`

运行目录 `artifacts/widgets/2026-12-04T00-58-24.166Z-5100`。开始时间 2026-12-04T00:58:24.167Z，结束时间 2026-12-04T01:01:53.853Z。
基线 `f1a2055cbbf33d3fb76d1937f94d564c04f8b68d`，源码提交 `a97331e75d43b45b29746e9fa1152a16c58d35d9`，工作树哈希 `5dbdd367ae6759b5c09a4545071da13a38c21bf1a1353657d9917e5f8d503807`。
环境 darwin arm64 27.0.0，Node v26.14.0，npm 11.21.3，TDesign 1.17.2，Playwright 1.65.1。
浏览器 chromium 159.0.8154.6、webkit 27.2。移动验证使用模拟视口与触摸。

## 整改结果

Gallery 从调试页进入，包含 7 个现有 SettingsGroup 卡片分组、68 个 R1 控件和 105 个固定示例。控件通过同一个 WidgetRenderer 挂载，列表、键值和 JSON 使用全屏编辑。兼容性测试仍逐项验证全部 145 个支持的 Cell 布局及编辑组合。

按实际安装的 TDesign Mobile Vue 1.17.2 审核 68 个控件。ActionSheet、Cascader、TreeSelect、Picker、Slider、Calendar、DateTimePicker、Dialog 和 Upload 走各自的原生组件。原生键盘及焦点补充、值转换和本地文件操作适配见例外清单。

Playwright 默认端口为 5174。本次 5174 由原工作区占用，独立工作树的 Widget 和应用回归分别使用 5185 和 5187。应用回归保留基线已有的 WebKit MatrixRTC 本地设备测试跳过项。

## 门禁结果

| 门禁 | 结果 | 缺失或失败的条件 | 证据                                                                                                                                                                                                                                             |
| ---- | ---- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G01  | PASS | —                | `inventory.json`, `inventory-diff.json`, `inventory-check.log`, `inventory-mutations.log`, `e2e-results.json`                                                                                                                                    |
| G02  | PASS | —                | `unit-results.json`, `typecheck.log`, `registry-mutations.log`                                                                                                                                                                                   |
| G03  | PASS | —                | `e2e-results.json`                                                                                                                                                                                                                               |
| G04  | PASS | —                | `gallery-coverage.json`, `e2e-results.json`, `unit-results.json`                                                                                                                                                                                 |
| G05  | PASS | —                | `e2e-results.json`, `unit-results.json`                                                                                                                                                                                                          |
| G06  | PASS | —                | `e2e-results.json`                                                                                                                                                                                                                               |
| G07  | PASS | —                | `gallery-coverage.json`, `e2e-results.json`                                                                                                                                                                                                      |
| G08  | PASS | —                | `architecture-audit.json`, `e2e-results.json`, `unit-results.json`                                                                                                                                                                               |
| G09  | PASS | —                | `e2e-results.json`, `browser/`                                                                                                                                                                                                                   |
| G10  | PASS | —                | `regression-e2e.json`, `regression-e2e.log`, `preflight-summary.json`, `regression-unit.json`, `licensing.log`, `mcr-check.log`, `mcr-accept.log`, `mcr-regression.json`, `oxlint.log`, `eslint.log`, `format.log`, `typecheck.log`, `build.log` |
| G11  | PASS | —                | `architecture-audit.json`, `coverage/coverage-summary.json`, `inventory-mutations.log`, `registry-mutations.log`, `e2e-results.json`, `run-manifest.json`                                                                                        |
| G12  | PASS | —                | `native-compliance.json`, `native-mapping.json`, `native-exceptions.json`, `widget-system-refactor.patch`, `e2e-results.json`                                                                                                                    |
| G13  | PASS | —                | `native-compliance.json`, `e2e-results.json`, `gallery-coverage.json`                                                                                                                                                                            |
| G14  | PASS | —                | `native-compliance.json`, `e2e-results.json`                                                                                                                                                                                                     |

## 命令结果

| 检查                | 命令                                                                                                                                                                          | 退出码 | 日志                      |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------- |
| inventory-check     | `npm run widgets:check`                                                                                                                                                       | 0      | `inventory-check.log`     |
| audit               | `npm run widgets:audit`                                                                                                                                                       | 0      | `audit.log`               |
| native-audit        | `node scripts/widgets/native-audit.mjs`                                                                                                                                       | 0      | `native-audit.log`        |
| widget-unit         | `npm run widgets:test`                                                                                                                                                        | 0      | `widget-unit.log`         |
| oxlint              | `node_modules/.bin/oxlint .`                                                                                                                                                  | 0      | `oxlint.log`              |
| eslint              | `node_modules/.bin/eslint .`                                                                                                                                                  | 0      | `eslint.log`              |
| format              | `npm run format:check`                                                                                                                                                        | 0      | `format.log`              |
| licensing           | `npm run check:licensing`                                                                                                                                                     | 0      | `licensing.log`           |
| mcr-check           | `npm run mcr:check`                                                                                                                                                           | 0      | `mcr-check.log`           |
| typecheck           | `npm run type-check`                                                                                                                                                          | 0      | `typecheck.log`           |
| build               | `npm run build-only`                                                                                                                                                          | 0      | `build.log`               |
| regression-unit     | `npm run test:unit -- --run --reporter=json --outputFile /private/tmp/wematrix-cell-first-widget-system/artifacts/widgets/2026-12-04T00-58-24.166Z-5100/regression-unit.json` | 0      | `regression-unit.log`     |
| mcr-accept          | `npm run mcr:accept`                                                                                                                                                          | 0      | `mcr-accept.log`          |
| inventory-mutations | `node /private/tmp/wematrix-cell-first-widget-system/scripts/widgets/inventory-mutations.mjs`                                                                                 | 0      | `inventory-mutations.log` |
| registry-mutations  | `node /private/tmp/wematrix-cell-first-widget-system/scripts/widgets/registry-mutations.mjs`                                                                                  | 0      | `registry-mutations.log`  |
| widgets-e2e         | `npm run widgets:e2e`                                                                                                                                                         | 0      | `widgets-e2e.log`         |
| regression-e2e      | `node_modules/.bin/playwright test --project=chromium --project=webkit --workers=4 --reporter=json`                                                                           | 0      | `regression-e2e.log`      |

## 覆盖清单

| 浏览器           | 直接挂载固定示例 | R1 控件 |
| ---------------- | ---------------- | ------- |
| chromium-desktop | 105/105          | 68      |
| chromium-mobile  | 105/105          | 68      |
| webkit-mobile    | 105/105          | 68      |

- Widget 单测通过 110 项。浏览器测试 27 通过，0 失败，0 跳过，0 不稳定。
- 应用回归单测通过 245 项。浏览器测试 167 通过，0 失败，1 跳过，0 不稳定。
- 测试 ID、浏览器、结果及附件见 `e2e-results.json` 和 `unit-results.json`。
- 预检、既有跳过项及验收后回归结果见 `regression-results.json`。

## 延后范围

- `rating`（R2；暂无业务需求）
- `image-cropper`（R2；不假定 Upload 含裁剪 API）
- `camera-capture`（R2；权限/设备兼容另行验收）
- `qr-scanner`（R2；权限/设备兼容另行验收）
- `member-picker`（D；本阶段仅验证通用 entity-picker）
- `room-picker`（D；本阶段仅验证通用 entity-picker）
- `space-picker`（D；本阶段仅验证通用 entity-picker）
- `permission-editor`（D）
- `join-rule-editor`（D）
- `server-acl-editor`（D）
- `alias-editor`（D）
- `relation-editor`（D）

## 证据索引

- [运行清单及 119 项 SHA-256 哈希](../../artifacts/widgets/2026-12-04T00-58-24.166Z-5100/run-manifest.json) · [机器可读的门禁结果](../../artifacts/widgets/2026-12-04T00-58-24.166Z-5100/final-status.json)
- [相对于整改前 7bf9513 的源码补丁](../../artifacts/widgets/2026-12-04T00-58-24.166Z-5100/widget-system-refactor.patch)
- [原生组件映射](../../artifacts/widgets/2026-12-04T00-58-24.166Z-5100/native-mapping.json) · [例外及适配](../../artifacts/widgets/2026-12-04T00-58-24.166Z-5100/native-exceptions.json) · [合规检查结果](../../artifacts/widgets/2026-12-04T00-58-24.166Z-5100/native-compliance.json)
- [Widget 浏览器结果与 42 张视觉附件](../../artifacts/widgets/2026-12-04T00-58-24.166Z-5100/e2e-results.json) · [应用回归与既有跳过项](../../artifacts/widgets/2026-12-04T00-58-24.166Z-5100/regression-results.json)
- Chromium 桌面 [浅色](../../artifacts/widgets/2026-12-04T00-58-24.166Z-5100/browser/widgets-G09-gallery-language-light-and-dark-visuals-chromium-desktop/gallery-light.png) · [深色](../../artifacts/widgets/2026-12-04T00-58-24.166Z-5100/browser/widgets-G09-gallery-language-light-and-dark-visuals-chromium-desktop/gallery-dark.png)
- WebKit 移动 [浅色](../../artifacts/widgets/2026-12-04T00-58-24.166Z-5100/browser/widgets-G09-gallery-language-light-and-dark-visuals-webkit-mobile/gallery-light.png) · [深色](../../artifacts/widgets/2026-12-04T00-58-24.166Z-5100/browser/widgets-G09-gallery-language-light-and-dark-visuals-webkit-mobile/gallery-dark.png)

用 `npm run widgets:accept` 重跑，使用 `npm run widgets:report` 读取同次运行并校验证据哈希。
