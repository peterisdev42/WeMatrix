# WeMatrix Cell Widget System V2 验收

## 基线和环境

| 项目 | 实际值 |
| --- | --- |
| 设计基线与本地 main | `f1a2055cbbf33d3fb76d1937f94d564c04f8b68d` |
| V2 分支 | `codex/cell-widget-system-v2` |
| 实现提交 | `3a716e4a63325f61d9298bb6f02d7afc09f4f6ca` |
| 旧实验分支 | `codex/cell-first-widget-system` · `37b49d3a3098064edfc685cb151b6c6ddb799932` |
| 实跑验收提交 | `fa3a30458c24ffe81789e217d35e798ad53f5b42` |
| 系统 | 2026-12-04 · macOS 27.0 (26A428) · arm64 · Asia/Shanghai |
| 依赖 | Node 26.14.0 · npm 11.21.3 · Vue 3.5.46 · TDesign Mobile Vue 1.17.2 · Playwright 1.65.1 |
| 浏览器 | Chromium 159.0.8154.6 · Firefox 159.0 · WebKit 27.2 |

原始工作树位于 MCR 功能分支。V2 从指定提交创建，应用默认开发端口为 5174。本机 5174 已由旧实验工作树使用，V2 开发验证用 5194，聚合验收用 4196 的本地生产预览。

原始提交先完成构建、135 项 Vitest、84 项 Chromium 应用回归及 MCR 聚合检查。基础截图、原始调试页、通用设置页和 12 行几何数据均在改动前生成。基线目录附 `sha256.json`，聚合入口校验其内容。

## 门禁

- 技术状态为 `CELL_WIDGET_V2_TECHNICAL_PASS`。
- 产品状态为 `CELL_WIDGET_V2_PRODUCT_PENDING_REVIEW`。

| 门禁 | 结果 | 实测证据 |
| --- | --- | --- |
| V01 范围 | PASS | 「我 → 调试 → 控件展示」入口、独立路由、7 组 40 项固定 ID 和顺序、3 张独立扩展卡片。通过手写清单核对真实 DOM。 |
| V02 原版设计 | PASS | 五组原始 12 行对照全部满足 2 CSS px 门槛。原始调试页、通用设置页、各迁移弹层与操作状态均有证据。 |
| V03 Cell 结构 | PASS | 单行一个原生 Cell，行中无多余输入、标题、箭头或主入口。扩展卡片各包含一个标题 Cell 和一个对应控件。 |
| V04 原生组件 | PASS | 打开 22 个原生编辑器并截图。通过真实 DOM 操作滚轮、日历、级联选择、TreeSelect、颜色选择、Upload、Dialog 和原位控件。 |
| V05 交互 | PASS | 确认、取消、遮罩、Escape、再次打开、密码显示与重置、输入及文件边界、关于页返回恢复和本地动作均有操作证据。 |
| V06 可访问性 | PASS | 三浏览器的鼠标、触摸、键盘、焦点恢复和单次切换通过。附原生 Slider 鼠标拖动、步进器上限、密码和滚轮的键盘操作记录。 |
| V07 视觉证据 | PASS | 320、390、768、1280 CSS px 分别覆盖中英文和浅深主题，累计 16 种组合。普通行高度、横向溢出及长文本编辑实测通过。 |
| V08 隔离 | PASS | 组件采用受控值和局部示例状态。浏览器验证无 Matrix 或上传请求，预览 URL 在退出编辑器时释放，示例分段选择不改变应用主题。 |
| V09 回归 | PASS | TypeScript、Oxlint、ESLint、格式、构建、许可均通过。Vitest 149 项，MCR 73 项，Playwright 三浏览器 325 项通过。沿用 2 项基线跳过，均为非 Chromium 浏览器缺少原测试使用的假摄像头和麦克风。 |

产品状态由本报告单独记录。产品审批仍需维护者查看实际截图和交互。当前无未实现项或未解除的技术阻塞。主分支和旧实验分支保留于上述提交。

## 原始 12 项对照

在同一 Chromium 版本、视口、语言和主题下测量 Cell 相对于自身的边界、文字、图标、箭头及右侧控件。五组对照为 320px 简体浅色、390px 简体浅色、390px 简体深色、768px 英文浅色和 1280px 英文深色。

| 原调试行 | V2 ID | 原版 / V2 高度 |
| --- | --- | --- |
| 只读 | `readonly` | 56 / 56 CSS px |
| 链接 | `navigation` | 56 / 56 CSS px |
| 开关 | `switch` | 60 / 60 CSS px |
| Action Sheet | `action-sheet` | 56 / 56 CSS px |
| Picker | `picker` | 56 / 56 CSS px |
| 日历 | `calendar` | 56 / 56 CSS px |
| 日期和时间 | `datetime` | 56 / 56 CSS px |
| 复选框 | `checkbox` | 56 / 56 CSS px |
| 文本输入 | `text` | 56 / 56 CSS px |
| 多行文本 | `textarea` | 56 / 56 CSS px |
| 选择文件 | `file-picker` | 56 / 56 CSS px |
| 确认操作 | `confirm-action` | 56 / 56 CSS px |

五组对照中最大行高差为 0 CSS px。320px 日期和时间的摘要右缘及原生箭头起点差为 0.5625 CSS px。五组通用设置页 PNG 逐字节一致，关于页补拍 PNG 一致。日期范围、日期时间摘要、文本输入 placeholder 和英文本地化示例文案采用 V2 固定值。

## 本机证据

在 V2 工作树 `/private/tmp/wematrix-cell-widget-system-v2` 下获取 `artifacts/widget-system-v2/`。该目录包含本机生成的证据，Git 远端不提供这些文件。运行 `npm run widgets:accept` 可在该目录生成带时间戳的独立报告，基线可通过 `WIDGET_BASELINE` 指向保留副本。对照证据用于技术核验和维护者审阅。

| 本机路径（相对证据目录） | 内容 |
| --- | --- |
| `baseline/` | 五组原始页面、12 项行截图、计算几何及冻结校验清单 |
| `baseline-editors/390-zh-CN-light/` | 原生弹层动画完成后的补拍 |
| `migration/` 和 `migration-editors/` | 扩展清单实施前的 V2-01 十二项迁移与原生编辑器证据 |
| `baseline-inline/` 和 `candidate-inline/` | 开关、复选框、文件选择完成状态与关于页 |
| `2026-12-04T02-26-23.277Z/visual/chromium/<宽度>-<语言>-<主题>/` | 七组卡片、完整内容分段、原始 12 行候选对照与通用设置页 |
| `2026-12-04T02-26-23.277Z/visual/<浏览器>/editors/` | 22 张原生弹层打开截图 |
| `2026-12-04T02-26-23.277Z/result.json` 与同级 `*.log` | 聚合结论、门禁日志与 Playwright 结果 |
| `supplemental-boundaries.log` | 文件取消、图片 5 MiB / 4 张边界及原生移除、步进器上限、鼠标拖动和无未捕获浏览器错误 |
| `wematrix-v2-baseline-*.log` | 原始提交的构建、单测、MCR 与 Chromium 证据 |

Chromium 主证据包含 16 种组合，112 张分组截图、72 张滚动分段、22 张编辑器截图和 60 张候选对照行截图。每个变体目录提供 `group-information.png`、`group-input.png`、`group-selection.png`、`group-date-time.png`、`group-files.png`、`group-actions.png`、`group-extended.png`。五组原版对照使用相同的 `row-<原 ID>.png` 文件名，并配有 `geometry.json`。截图采集写入独立证据目录。

## TDesign 1.17.2 适配

- Picker 对桌面和键盘选项操作沿用原生滚轮的触摸事件路径。Popup 的 Teleport 内容可能晚一帧挂载，键盘语义在原生节点出现后绑定。Firefox、Chromium 与 WebKit 已运行时间和时长选择回归。
- Slider 补充原生滑块节点的键盘语义及桌面拖动。Stepper、Segmented、Calendar、密码可见开关和弹层直接补足原生节点的可访问名称或键盘激活，长值在原生编辑器中查看。可访问性适配集中于 `native-accessibility.ts`。
- Calendar 的确认流程先发关闭通知，随后发确认值。关闭事件依触发原因区分，范围只有两个端点齐全才提交。Time 使用 1.17.2 运行时支持的空日期模式配合分钟列，并做了局部类型适配。
- Upload 使用公开的 `requestMethod` 和 `response.files`，保留原生 Upload 管理的图片预览 URL。已有文件回到编辑器时生成临时 URL，编辑器关闭后释放。PNG、JPEG 和 WebP 使用 MIME 验证，文件字节与选取结果只在内存中。
- macOS 27 上，Playwright 初次启动 Firefox 159 时在创建 profile 前退出。改用本次验收专属的空应用数据目录，浏览器版本及测试断言保持一致，该目录由 macOS 临时卷管理，现有 Firefox 配置保持原样。[Playwright 上游问题](https://github.com/microsoft/playwright/issues/42768)
- 原生组件 API 以安装包 1.17.2 核验。[TDesign Mobile Vue 官方文档](https://tdesign.tencent.com/mobile-vue/overview) · [1.17.2 安装包](https://app.unpkg.com/tdesign-mobile-vue@1.17.2/files/lib)

## 变更范围

- `src/widgets/` 固定类型、配置及初值、两层组件、值转换、可访问性适配和单测。
- `WidgetGalleryPage.vue`、`SettingsPage.vue`、`settings.ts`、路由与中英文词条交付独立 Gallery 入口和迁移，保留原调试场景。
- `AppCell.vue` 和 `SettingsRow.vue` 提供向后兼容的摘要宽度、箭头和图标颜色覆盖。普通设置仍由原页面和 Setting 配置负责。MCR 四个 Surface 通过通用 CellWidget 和 CellWidgetEditor 消费 Registry。
- Playwright、Vitest、聚合脚本、组件类型声明及本报告记录测试和证据。


## MCR 生产消费者

配置以稳定业务 ID 标识，kind 选择控件。同 kind 可用于同一组内多个字段。生产用例传入显式标签、说明、选项、约束和提交方式。Gallery 局部使用演示数据，MCR 的投影和结构化 codec 由 `src/mcr-ui/` 维护。MCR 本机联验使用 `npm run mcr-widget:accept </dev/null`，同时保留本页的 Gallery 技术验收。详情见 [MCR UI 集成文档](../mcr-ui-integration.md)。
