# WeMatrix CDP 验收报告

**验收结果 `CDP_ACCEPTANCE_FAIL`**

执行环境为 macOS 27.0 (26A428) arm64、Node v26.15.0、npm 11.21.3、锁定 TDesign Mobile Vue 1.17.2、Playwright 1.65.1。自动化使用无头 Chromium。开发期间按受影响功能执行测试，完整验收保留原 MCR 独立场景、单次执行、变异、业务和像素门禁。

起始基线为 `1dc59b0bd8412f0c2cb9b54fc8205e549bdec2c3`。本报告测得的候选代码为 `250bb0d256eadd07d8cc35292a487eec32f287fd`，同步时的远端 main 为 `31c2aa9b0563d60ad7b464d45d54eb7c684189d4`。命令、输入指纹、日志、浏览器发现和实际执行、各阶段状态见 [report.json](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/report.json)。

## 阶段结果

| 阶段 | 机器结果 |
|---|---|
| G0 | PASS |
| G1 | PASS |
| G2 | PASS |
| G3 | FAIL |
| G4 | PASS |
| G5 | FAIL |

G0 在 SPEC 1.0 时记录了真实 API 和业务契约冲突，维护者已批准并复验 1.1。G1 契约、G2 核心、G3 Playground、G4 设置迁移和 G5 验收分阶段提交。最初的全量候选 `db12fd1` 发现覆盖率、静态检查及浏览器回归失败。候选 `250bb0d` 已达到严格核心覆盖率、通过通用 115 项及独立 MCR UI 98 项。该候选仍暴露 Picker 取消按钮定位器歧义，保留其原始失败日志。

## A01–A24

| 项目 | 状态 | 实际证据 |
|---|---|---|
| A01 | PASS | 严格 TypeScript 和生产构建 |
| A02 | PASS | 依赖和循环检查。对同步后的远端 main 计算差异，MCR 业务源码无改动。 |
| A03 | PASS | 锁定原生导出和行为探针，局部 TimePicker 声明复验，真实控件组合。见 [API 核查](tdesign-api-audit.md)。 |
| A04 | PASS | 独立 oracle 验证 51/51 Widget、组合、提交及未知 kind 拒绝。 |
| A05 | FAIL | 24/24 FormField、原生 FormItem、原生输入和选择器操作。 |
| A06 | PASS | 独立负例拒绝非法组合、注入式配置键、重复 ID、缺 binding 和不合法 action。 |
| A07 | FAIL | 原生 Navbar 返回、文案、按钮、禁用、重复提交保护、可访问名称与安全区。 |
| A08 | FAIL | 原生混合 List，两个独立数据源，load-more 和滚动事件。 |
| A09 | FAIL | 初次和后续错误、重试、空态、结束、刷新、重复请求和游标、取消和乱序响应。 |
| A10 | FAIL | 原生六种 Skeleton、局部占位、静态内容保留、分页保留数据。六种代表布局的真实宽高与分隔线比较。 |
| A11 | FAIL | 五类原生 SwipeCell、键盘等价操作、取消与危险确认。375/390/768px 深浅主题的闭合几何和样式。 |
| A12 | FAIL | 原生输入示例 DOM 与样式对照，确认、取消、失败保留草稿、数字验证和遮蔽密码。 |
| A13 | FAIL | 原生选择器、确认和取消、动态选项、单/多列、时间模式、颜色与滑块一次释放写入。 |
| A14 | FAIL | 只读 Cell、单 Cell Collapse 展开/收起、纯文本和结构化内容、secret 显示和卸载清除。 |
| A15 | FAIL | 全部字段、三类表单入口和表单 block，原生必填和跨字段验证、字段服务错误、dirty 返回、Navbar 提交。 |
| A16 | FAIL | 立即写入、草稿、错误保留、权限撤回和过期请求。核心覆盖率 语句 93.72%、分支 85.04%、函数 95.49%、行 96.84%。 |
| A17 | FAIL | 51/51 Widget 可达，校验全部声明状态的实例、浅深主题、Skeleton 和操作用例。24/24 FormField 可达。 |
| A18 | PASS | 普通设置逐路由逐行、诊断、预览许可、兼容入口和原业务回归。见 [迁移清单](settings-migration-inventory.md)。 |
| A19 | PASS | 单元、独立浏览器及三层原有聚合门禁。各层 JSON 从 CDP 机器报告定位。 |
| A20 | PASS | 应用、登录、聊天、Timeline 和历史回退回归，房间和空间继续 VirtualList。 |
| A21 | FAIL | 真实键盘、触摸、焦点、ARIA、禁用状态和取消关闭。 |
| A22 | FAIL | 375/390/768px 深浅主题截图、长中文英文、边界和单一导航。截图由 Playwright 作为附件保留。 |
| A23 | PASS | SPEC、两级 AGENTS、README、自动生成 Catalog、复核报告和迁移清单。 |
| A24 | PASS | CDP 差异无 CLA、法律文件、锁文件及 MCR 业务改动。合入的 CLA 提交来自远端 main。Legacy Widget V2 用独立回归夹具。 |

## 命令与实跑

| 检查 | 状态 | 退出码 | 命令 | 证据 |
|---|---|---|---|---|
| native-api | PASS | 0 | `node docs/cdp/evidence/probe-native.mjs` | [native-api.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/native-api.log)  |
| tdesign-mode-type | PASS | 0 | `npm exec -- tsc --ignoreConfig --strict --noEmit --skipLibCheck --module esnext --moduleResolution bundler docs/cdp/evidence/probe-approved-time-mode.ts` | [tdesign-mode-type.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/tdesign-mode-type.log)  |
| architecture-contract | PASS | 0 | `npm run cdp:check` | [architecture-contract.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/architecture-contract.log)  |
| catalog | PASS | 0 | `npm run cdp:docs:check` | [catalog.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/catalog.log)  |
| type-check | PASS | 0 | `npm run type-check` | [type-check.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/type-check.log)  |
| build | PASS | 0 | `npm run build` | [build.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/build.log)  |
| cdp-unit | PASS | 0 | `npm run cdp:test` | [cdp-unit.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/cdp-unit.log) 7 passed，179 passed |
| cdp-unit-coverage | PASS | 0 | `npm --coverage.reportsDirectory=〈该次验收目录〉 run cdp:test -- --coverage --coverage.include=src/cdp/**/*.{ts,vue} --coverage.exclude=src/cdp/pages/** --coverage.exclude=src/cdp/__tests__/** --coverage.thresholds.statements=90 --coverage.thresholds.lines=90 --coverage.thresholds.functions=90 --coverage.thresholds.branches=85 --coverage.reporter=text --coverage.reporter=json-summary` | [cdp-unit-coverage.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/cdp-unit-coverage.log) 7 passed，179 passed |
| cdp-playground-e2e-discovery | PASS | 0 | `npm run cdp:e2e -- cdp-playground.spec.ts --list --project=chromium --reporter=json` | [cdp-playground-e2e-discovery.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/cdp-playground-e2e-discovery.log)  |
| cdp-playground-e2e | FAIL | 1 | `npm --output=〈该次验收目录〉 run cdp:e2e -- cdp-playground.spec.ts --project=chromium --retries=0 --workers=4 --reporter=json` | [cdp-playground-e2e.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/cdp-playground-e2e.log) 1 failed，16 passed |
| cdp-settings-e2e-discovery | PASS | 0 | `npm run cdp:e2e -- cdp-settings.spec.ts --list --project=chromium --reporter=json` | [cdp-settings-e2e-discovery.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/cdp-settings-e2e-discovery.log)  |
| cdp-settings-e2e | PASS | 0 | `npm --output=〈该次验收目录〉 run cdp:e2e -- cdp-settings.spec.ts --project=chromium --retries=0 --workers=4 --reporter=json` | [cdp-settings-e2e.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/cdp-settings-e2e.log) 3 passed |
| application-unit | PASS | 0 | `npm run test:unit -- --run` | [application-unit.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/application-unit.log) 18 passed，482 passed |
| application-e2e-discovery | PASS | 0 | `npm run test:e2e -- --list --project=chromium --reporter=json` | [application-e2e-discovery.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/application-e2e-discovery.log)  |
| application-e2e | PASS | 0 | `npm --output=〈该次验收目录〉 run test:e2e -- --project=chromium --retries=0 --workers=4 --reporter=json` | [application-e2e.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/application-e2e.log) 115 passed |
| mcr-unit | PASS | 0 | `npm run mcr:test` | [mcr-unit.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/mcr-unit.log) 5 passed，73 passed |
| mcr-ui-unit | PASS | 0 | `npm run mcr-ui:test` | [mcr-ui-unit.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/mcr-ui-unit.log) 6 passed，154 passed |
| mcr-ui-e2e | PASS | 0 | `npm run mcr-ui:e2e -- --project=chromium` | [mcr-ui-e2e.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/mcr-ui-e2e.log) 98 passed |
| mcr-ia-accept | PASS | 0 | `npm run mcr-ia:accept` | [mcr-ia-accept.log](../../artifacts/cdp/acceptance/2026-12-14T01-20-23.828Z-bwsjvg/mcr-ia-accept.log)  |
| mcr-widget-accept | PASS | — | `npm` | 从聚合 JSON 定位  |
| mcr-ui-accept | PASS | — | `npm` | 从聚合 JSON 定位  |

核心覆盖率为 语句 93.72%、分支 85.04%、函数 95.49%、行 96.84%。要求语句、函数、行分别至少 90%，分支至少 85%。Widget 和 FormField 的完整定稿清单见 [生成 Catalog](widget-catalog.md)。各浏览器 JSON 下的附件包含实际截图，失败场景保留追踪。

## 迁移、遗留代码和工作区

Home 的账户入口、默认及各普通设置分类、公告详情、调试及 Playground 已由 CDP 配置渲染。[迁移清单](settings-migration-inventory.md) 对应各项真实 ID、条件、路径和业务绑定。语言用 Picker 确认写入，主题保持 ActionSheet，账户头像和预览许可说明保留。

移除旧普通设置选择器 `SettingsSelection.vue` 与生产 Gallery `WidgetGalleryPage.vue`。保留 legacy Settings 入口、SettingsRow/Group/Section/Choice/Dialog/TextEditor 和 Widget V2，因为 MCR 与现有详情仍引用。旧 Gallery 视觉回归通过独立 Vite 配置加载基线夹具及真实 Widget V2 组件。MCR 业务、路由与调用保持旧入口，Timeline、房间和空间仍使用 VirtualList。

- cdp-playground-e2e 的已执行用例失败。`Browser case did not pass ["chromium","cdp-playground.spec.ts","uses native single and multicolumn pickers and three time modes"]`。

`git diff --name-only origin/main..HEAD` 给出同步后的变更文件。下列提交按新到旧列出，远端同步合并与 CDP 阶段提交分别保留。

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
