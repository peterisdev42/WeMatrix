# WeMatrix CDP 验收报告

> Historical reference. The [unified CDP UI Composition and Playground Demo SPEC](CDP-UI-Composition-and-Playground-Demo-SPEC.md) governs current composition and Playground acceptance. The original material is retained below.


## SPEC 1.3 控件交互与视觉复验

- CDP 244 项单测通过。按既有核心覆盖率参数运行，语句 91.39%、分支 85.08%、函数 93.61%、行 94.45%，均达到门禁。
- 无头 Chromium 的 CDP 套件首轮通过 46 项。色板用例定位器误用了组件根类名，修正后色板、字数限制、Textarea Sheet 和双语 4 项分组复跑均通过。全套用例覆盖了长标题与返回、加载动画、分页与刷新、Dialog 错误位置、控件布局以及滚动恢复。
- 应用浏览器回归 9 项通过，覆盖 Tab、子页返回、设置前进／后退滚动恢复、原生图标、主题与语言。
- 生产构建、类型与架构、Catalog 一致性、格式与静态检查通过。本轮为专项复验。下文完整门禁对应各自记录的候选提交。

## SPEC 1.3 列表与 Cell 展示专项复验

- `npm run cdp:test` 本轮通过 244 项。按完整验收的核心覆盖率参数执行，语句 92.47%、分支 85.47%、函数 94.70%、行 95.26%。禁用箭头覆盖全部 51 种 Widget，另验证可写控件切换为只读时的箭头。
- `npm run cdp:e2e -- --project=chromium --workers=4 --retries=0` 无头 Chromium 43 项全部通过，其中 Playground 36 项、设置页 7 项。实测 Navbar 原地切换、按钮 Loading 与 Toast、Home Tab 历史、原生 Empty、列表尾部重试、下拉回弹与全列表刷新、文本交互及不同 Cell 骨架屏的槽位和尺寸。
- `npm run test:e2e -- e2e/vue.spec.ts --project=chromium --reporter=line --grep 'replaces tabs|outline|restores the choice through logout'` 实际通过 3 项，覆盖 Home Tab 历史、子页返回、原生图标和外观设置。
- `npm run build`、`npm run cdp:check`、`npm run cdp:docs:check`、Oxlint、CDP 专项 ESLint 及格式检查均通过。构建仍有 chunk 大小提示。下文 G0–G5 结果对应各自记录的版本和候选提交。

## SPEC 1.2 展示与交互复验

**验收结果 `CDP_ACCEPTANCE_PASS`**

2026-12-14 在 `main` 上执行 `npm run cdp:accept`。测试候选为 `d66012b05d80b6ab9067e6c4e08497dcdcc38782`，基于同步后的远端 `4cf3582`。G0–G5 全部通过，执行前后输入指纹一致。各命令、退出码、浏览器发现与执行数量、截图和独立验收证据见 [本轮机器报告](../../artifacts/cdp/acceptance/2026-12-14T07-54-08.899Z-EWZmDX/report.json)。

| 阶段 | 实际结果 |
|---|---|
| G0 原生 API | 锁定版 TDesign 原生探针及严格 TimePicker 类型复验通过 |
| G1 封闭契约 | 51/51 Widget、24/24 FormField、运行时拒绝非法摆位、Catalog 一致性均通过 |
| G2 核心 | 240 项单测通过。语句 92.83%、分支 85.44%、函数 94.96%、行 95.80%。架构检查、严格类型检查及生产构建通过 |
| G3 Playground | 无头 Chromium 30/30 通过，覆盖导航、语言、错误提示对齐、Avatar 和 Tag 摆位、Textarea Sheet 高度及拖动保存 |
| G4 Settings | 无头 Chromium 6/6 通过，覆盖全部普通设置入口及原有账户、外观、语言、通知、许可和调试流程 |
| G5 回归 | 应用单测 543 项、无头 Chromium 115 项通过。MCR 核心单测 73 项、UI 单测 154 项、UI 浏览器 98 项通过。MCR IA、Widget V2、UI 独立验收均通过 |

设置及 Playground 的 Cell 和 SwipeCell 使用原生卡片，组标题通过原生属性传入。浏览器测量覆盖列表错误提示间距、常规行与闭合滑动行对齐，以及 375、390、768 CSS px 宽度的深浅主题。原设置迁移清单仍适用，MCR 和既有详情页面继续使用保留的历史组件。本轮未改动 MCR、依赖锁或 Timeline、房间、空间列表。生产构建仍有 chunk 大小提示，应用浏览器日志有 ResizeObserver 通知，独立 MCR UI 的 ESLint 输出有 91 条既有警告，相关命令退出码均为 0。

实现提交为 `434e036` 和 `d66012b`。验收报告单独提交。

## SPEC 1.1 初次验收记录

**验收结果 `CDP_ACCEPTANCE_PASS`**

执行环境为 macOS 27.0 (26A428) arm64、Node v26.15.0、npm 11.21.3、锁定 TDesign Mobile Vue 1.17.2、Playwright 1.65.1。自动化使用无头 Chromium。开发期间按受影响功能执行测试，完整验收保留原 MCR 独立场景、单次执行、变异、业务和像素门禁。

起始基线为 `1dc59b0bd8412f0c2cb9b54fc8205e549bdec2c3`。本报告测得的候选代码为 `a3cd8978be76ce73b49fc87302d6092692fa30e9`，验收前同步的远端 main 为 `3d3f82d4a872bc4548918095d1804e3fc00970f8`。验收前后的输入指纹一致。命令、输入指纹、日志、浏览器发现和实际执行、各阶段状态见 [report.json](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/report.json)。

## 阶段结果

| 阶段 | 机器结果 |
|---|---|
| G0 | PASS |
| G1 | PASS |
| G2 | PASS |
| G3 | PASS |
| G4 | PASS |
| G5 | PASS |

G0 在 SPEC 1.0 时记录了真实 API 和业务契约冲突，维护者已批准并复验 1.1。G1 契约、G2 核心、G3 Playground、G4 设置迁移和 G5 验收分阶段提交。最初的全量候选 `db12fd1` 发现覆盖率、静态检查及浏览器回归失败。候选 `250bb0d` 达到严格核心覆盖率并通过应用和 MCR 回归，Playground 一项因 Picker 取消按钮定位器歧义失败。候选 `2ea5b37` 修正定位器后通过全量。随后对各 S4 直接控件逐一实测，修复占位与加载完成后的高度和位置差异。当前候选包含这项修复。

## A01–A24

| 项目 | 状态 | 实际证据 |
|---|---|---|
| A01 | PASS | 严格 TypeScript 和生产构建 |
| A02 | PASS | 依赖和循环检查。对同步后的远端 main 计算差异，MCR 业务源码无改动。 |
| A03 | PASS | 锁定原生导出和行为探针，局部 TimePicker 声明复验，真实控件组合。见 [API 核查](tdesign-api-audit.md)。 |
| A04 | PASS | 独立 oracle 验证 51/51 Widget、组合、提交及未知 kind 拒绝。 |
| A05 | PASS | 24/24 FormField、原生 FormItem、原生输入和选择器操作。 |
| A06 | PASS | 独立负例拒绝非法组合、注入式配置键、重复 ID、缺 binding 和不合法 action。 |
| A07 | PASS | 原生 Navbar 返回、文案、按钮、禁用、重复提交保护、可访问名称与安全区。 |
| A08 | PASS | 原生混合 List，两个独立数据源，load-more 和滚动事件。 |
| A09 | PASS | 初次和后续错误、重试、空态、结束、刷新、重复请求和游标、取消和乱序响应。 |
| A10 | PASS | 原生六种 Skeleton、局部占位、静态内容保留、分页保留数据。六种代表布局与 S4 各直接控件及 Collapse 的真实宽高比较，并校验原生分隔线。 |
| A11 | PASS | 五类原生 SwipeCell、键盘等价操作、取消与危险确认。375/390/768px 深浅主题的闭合几何和样式。 |
| A12 | PASS | 原生输入示例 DOM 与样式对照，确认、取消、失败保留草稿、数字验证和遮蔽密码。 |
| A13 | PASS | 原生选择器、确认和取消、动态选项、单/多列、时间模式、颜色与滑块一次释放写入。 |
| A14 | PASS | 只读 Cell、单 Cell Collapse 展开/收起、纯文本和结构化内容、secret 显示和卸载清除。 |
| A15 | PASS | 全部字段、三类表单入口和表单 block，原生必填和跨字段验证、字段服务错误、dirty 返回、Navbar 提交。 |
| A16 | PASS | 立即写入、草稿、错误保留、权限撤回和过期请求。核心覆盖率为语句 93.52%、分支 85.56%、函数 95.26%、行 96.54%。 |
| A17 | PASS | 51/51 Widget 可达，校验全部声明状态的实例、浅深主题、Skeleton 和操作用例。24/24 FormField 可达。 |
| A18 | PASS | 普通设置逐路由逐行、诊断、预览许可、兼容入口和原业务回归。见 [迁移清单](settings-migration-inventory.md)。 |
| A19 | PASS | 单元、独立浏览器及三层原有聚合门禁。各层 JSON 从 CDP 机器报告定位。 |
| A20 | PASS | 应用、登录、聊天、Timeline 和历史回退回归，房间和空间继续 VirtualList。 |
| A21 | PASS | 真实键盘、触摸、焦点、ARIA、禁用状态和取消关闭。 |
| A22 | PASS | 375/390/768px 深浅主题截图、长中文英文、边界和单一导航。截图由 Playwright 作为附件保留。 |
| A23 | PASS | SPEC、两级 AGENTS、README、自动生成 Catalog、复核报告和迁移清单。 |
| A24 | PASS | CDP 差异无 CLA、法律文件、锁文件及 MCR 业务改动。合入的 CLA 提交来自远端 main。Legacy Widget V2 用独立回归夹具。 |

## 命令与实跑

`npm run cdp:accept` 完整执行，退出码为 0。以下记录包括原有 MCR 聚合的实际子命令。

| 检查 | 状态 | 退出码 | 命令 | 证据 |
|---|---|---|---|---|
| native-api | PASS | 0 | `node docs/cdp/evidence/probe-native.mjs` | [native-api.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/native-api.log) |
| tdesign-mode-type | PASS | 0 | `npm exec -- tsc --ignoreConfig --strict --noEmit --skipLibCheck --module esnext --moduleResolution bundler docs/cdp/evidence/probe-approved-time-mode.ts` | [tdesign-mode-type.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/tdesign-mode-type.log) |
| architecture-contract | PASS | 0 | `npm run cdp:check` | [architecture-contract.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/architecture-contract.log) |
| catalog | PASS | 0 | `npm run cdp:docs:check` | [catalog.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/catalog.log) |
| type-check | PASS | 0 | `npm run type-check` | [type-check.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/type-check.log) |
| build | PASS | 0 | `npm run build` | [build.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/build.log) |
| cdp-unit | PASS | 0 | `npm run cdp:test` | [cdp-unit.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/cdp-unit.log) 8 个文件，232 项通过 |
| cdp-unit-coverage | PASS | 0 | `npm run cdp:test -- --coverage --coverage.include='src/cdp/**/*.{ts,vue}' --coverage.exclude='src/cdp/pages/**' --coverage.exclude='src/cdp/__tests__/**' --coverage.thresholds.statements=90 --coverage.thresholds.lines=90 --coverage.thresholds.functions=90 --coverage.thresholds.branches=85 --coverage.reporter=text --coverage.reporter=json-summary --coverage.reportsDirectory=〈该次验收目录〉` | [cdp-unit-coverage.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/cdp-unit-coverage.log) 8 个文件，232 项通过 |
| cdp-playground-e2e-discovery | PASS | 0 | `npm run cdp:e2e -- cdp-playground.spec.ts --list --project=chromium --reporter=json` | [cdp-playground-e2e-discovery.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/cdp-playground-e2e-discovery.log) |
| cdp-playground-e2e | PASS | 0 | `npm run cdp:e2e -- cdp-playground.spec.ts --project=chromium --retries=0 --workers=4 --reporter=json --output=〈该次验收目录〉` | [cdp-playground-e2e.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/cdp-playground-e2e.log) 25 passed |
| cdp-settings-e2e-discovery | PASS | 0 | `npm run cdp:e2e -- cdp-settings.spec.ts --list --project=chromium --reporter=json` | [cdp-settings-e2e-discovery.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/cdp-settings-e2e-discovery.log) |
| cdp-settings-e2e | PASS | 0 | `npm run cdp:e2e -- cdp-settings.spec.ts --project=chromium --retries=0 --workers=4 --reporter=json --output=〈该次验收目录〉` | [cdp-settings-e2e.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/cdp-settings-e2e.log) 6 passed |
| application-unit | PASS | 0 | `npm run test:unit -- --run` | [application-unit.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/application-unit.log) 19 个文件，535 项通过 |
| application-e2e-discovery | PASS | 0 | `npm run test:e2e -- --list --project=chromium --reporter=json` | [application-e2e-discovery.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/application-e2e-discovery.log) |
| application-e2e | PASS | 0 | `npm run test:e2e -- --project=chromium --retries=0 --workers=4 --reporter=json --output=〈该次验收目录〉` | [application-e2e.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/application-e2e.log) 115 passed |
| mcr-unit | PASS | 0 | `npm run mcr:test` | [mcr-unit.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/mcr-unit.log) 5 个文件，73 项通过 |
| mcr-ui-unit | PASS | 0 | `npm run mcr-ui:test` | [mcr-ui-unit.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/mcr-ui-unit.log) 6 个文件，154 项通过 |
| mcr-ui-e2e | PASS | 0 | `npm run mcr-ui:e2e -- --project=chromium` | [mcr-ui-e2e.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/mcr-ui-e2e.log) 98 passed |
| mcr-ia-accept | PASS | 0 | `npm run mcr-ia:accept` | [mcr-ia-accept.log](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/mcr-ia-accept.log) |
| mcr-widget-accept | PASS | 0 | `npm run mcr-widget:accept` | [result.json](../../artifacts/mcr-widget/2026-12-14T06:37:29.940Z-3K3y4c/result.json) |
| mcr-ui-accept | PASS | 0 | `npm run mcr-ui:accept` | [acceptance.json](../../artifacts/mcr-ui/2026-12-14T06:39:20.506Z-SHeKkr/acceptance.json) |

核心覆盖率为语句 93.52%、分支 85.56%、函数 95.26%、行 96.54%。要求语句、函数、行分别至少 90%，分支至少 85%。Widget 和 FormField 的完整定稿清单见 [生成 Catalog](widget-catalog.md)。各浏览器 JSON 下的附件包含实际截图，失败场景保留追踪。Playground 在主题面板和遮罩退出后补录 375×844、390×844、768×844 的深浅主题。补录检查单一 Navbar、标题与右侧值的边界和横向溢出。[375-dark](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/settled-visual/375-dark.png)、[375-light](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/settled-visual/375-light.png)、[390-dark](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/settled-visual/390-dark.png)、[390-light](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/settled-visual/390-light.png)、[768-dark](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/settled-visual/768-dark.png)、[768-light](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/settled-visual/768-light.png)。[settled-visual/measurements.json](../../artifacts/cdp/acceptance/2026-12-14T06-28-26.044Z-3BRJ7Z/settled-visual/measurements.json)

## 迁移、遗留代码和工作区

Home 的账户入口、默认及各普通设置分类、公告详情、调试及 Playground 已由 CDP 配置渲染。[迁移清单](settings-migration-inventory.md) 对应各项真实 ID、条件、路径和业务绑定。语言用 Picker 确认写入，主题保持 ActionSheet，账户头像和预览许可说明保留。

移除旧普通设置选择器 `SettingsSelection.vue` 与生产 Gallery `WidgetGalleryPage.vue`。保留 legacy Settings 入口、SettingsRow/Group/Section/Choice/Dialog/TextEditor 和 Widget V2，因为 MCR 与现有详情仍引用。旧 Gallery 视觉回归通过独立 Vite 配置加载基线夹具及真实 Widget V2 组件。MCR 业务、路由与调用保持旧入口，Timeline、房间和空间仍使用 VirtualList。

本次浏览器验收无失败、重试或跳过。

生产构建仍报告主 chunk 大小提示。应用回归日志含 ResizeObserver 通知，既有 MCR E2E 文件有 91 条 ESLint 警告、0 个错误。构建和回归的退出码均为 0，原始提示留在日志中。

`git diff --name-only 3d3f82d a3cd897` 给出验收候选对同步基线的变更文件。下列提交按新到旧列出。验收报告单独提交，发布的应用与测试文件与验收候选一致。

- a3cd897 fix(cdp): align native control skeletons with loaded cells
- 751ab9d Merge remote-tracking branch 'origin/main'
- 2ea5b37 fix(cdp): complete native interaction and layout acceptance coverage
- 250bb0d Merge remote-tracking branch 'origin/main'
- dbe5dd7 test(cdp): retain each browser group's acceptance artifacts
- a3b7566 fix(cdp): resolve acceptance regressions and verify native interactions
- db12fd1 test(cdp): add strict aggregate acceptance and binding coverage
- 3aa4b00 feat(cdp): migrate ordinary settings and isolate legacy MCR routes
- c276fcf feat(cdp): add the registry-driven playground and browser checks
- cbf4d0e feat(cdp): implement native page, widget and form rendering
- a304eb4 feat(cdp): define the closed configuration contract and catalog
- 5592371 docs(cdp): adopt approved spec and headless acceptance scope
- 3201e04 Merge remote-tracking branch 'origin/main'
- ffc66ff docs(cdp): record G0 audit and specification blockers
