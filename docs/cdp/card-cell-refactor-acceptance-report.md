# CDP Card Cell 重构验收报告

**结论 BLOCKED。** 生产渲染器、设置消费者和 Playground 已提交至本地 main。现有验收脚本仍要求每项适用状态有独立的同次证据。生成清单有 **953 项适用状态、71 项已关联测试、882 项缺证据、5272 项 N/A**。已关联测试的实际执行结果以下方同次报告为准。N/A 不计入通过数。[逐项覆盖清单](playground-coverage.md)

## 基线与范围

| 项目 | 记录 |
| --- | --- |
| 最初工作树 | main 干净，HEAD、origin/main 和远端 refs/heads/main 均为 a8a0abd316a57a992c2eab7828cda2e08b5a7f7e |
| 实现提交 | 85bfb37b6b00dc60455a72689b837fd23391ab07 |
| 视觉修复 | 25d5f1b2a0a2fde8c2ae277ec986f702464c58bf |
| 视觉边界与自动化 | 5f2a16b1ae3ed8f096e6a31ba14de970622bf9b3 |
| Home 生产分组修复 | e6d7ab7d12c9d0dd7c571a160e734b09a512bd2f |
| 验收代码版本 | 36d649bf2d1f3a5f1b89f5279a759f7344d822ac |
| 环境 | macOS arm64，Darwin 27.0.0，Node v26.15.1，Playwright 1.65.1，TDesign Mobile Vue 1.17.2 |
| 上游参考 | develop 的 bac6d8fe1e401434279e20a3b624b702a11042ae。核对了移动目录、CellGroup、Switch、Input、Form 和 Slider 示例。实际组合以锁定包的声明、实现和 DOM 为准。 |
| 基线门禁 | 单测通过。语句覆盖率 89.95%，分支 84.35%，低于原门槛。受限进程启动本地 Vite 时出现 listen EPERM，阻塞了基线原生 API 和浏览器测试。 |

[当前 SPEC](WeMatrix-CDP-TDesign-Mobile-Card-Cell-Refactor-SPEC.md) · [原始基线运行](../../artifacts/cdp/acceptance/2026-12-22T03-39-47.126Z-twA4YY/report.json) · [锁定依赖](../../package-lock.json) · [TDesign 上游快照](https://github.com/Tencent/tdesign-mobile-vue/tree/bac6d8fe1e401434279e20a3b624b702a11042ae) · [官方移动示例](https://tdesign.tencent.com/mobile-vue/mobile.html#/)

| 生产消费者 | 实际入口和责任 |
| --- | --- |
| Home Settings | /me 通过 HomeSettings 消费 CdpPage。账户、普通设置和调试是三个显式无标题 Card。账户行保留原生 Avatar，Home Navbar 关闭返回。 |
| 普通设置 | SettingsRoute 转发到 OrdinarySettingsPage，覆盖 /setting、account、general、notifications、privacy、about、debug、announcement 和未知分类。配置、业务绑定和权限继续由 settings/config.ts 管理。 |
| 房间和空间 | 路由中的房间、空间设置及创建页面使用既有 SettingsPage 和 MCR 集成。公告详情是 CDP 消费者。 |
| Playground | /setting/debug/widgets 及 51 个 Widget 和 24 个 FormField 详情，经同一 CdpPage、CdpList、WidgetRenderer、CdpCell 和实际表单。表单、动作、目标子路由与真实页面使用相同运行机制。 |
| 业务适配器 | router/cdp-navigation.ts 提供导航和返回，设置注入绑定和浏览器能力。CDP 核心依赖检查通过。 |

[路由](../../src/router/index.ts) · [生产配置](../../src/cdp/pages/settings/config.ts) · [Playground 入口](../../src/cdp/pages/playground/PlaygroundPage.vue)

## 代码与契约

- CdpList 按原顺序合并相邻静态块，过滤隐藏行和空组。显式分组、远程块和 Form 保持独立。主 List 的原生 scroll 事件按每块 footer 触发分页，远程块用原生 List 的加载和手动 load-more 接口。
- Widget、FormField 共用 CdpCell 和直接控件。Switch 和独立 Checkbox 在 rightIcon，Slider 和 Segmented 在 description。复制和显隐由独立可访问按钮执行。SwipeCell 使用公共 Cell，滚动收起按实例区分的活动行。
- 独立文本、数字、密码弹窗用 Form、Card、FormItem 和编辑 Cell。FormField 直接复用输入并写本地 draft。Widget 和 FormField 共用底部多行编辑器及其独立 Form。图片区使用独立全屏预览，Escape 先关闭预览并还焦到原缩略图。CollapsePanel 使用原生 header Cell，目录内容与 header 同卡。
- 目录在首页原地展开，类别选择不创建历史条目，返回恢复展开和滚动。移除了 Widgets、Category、Fields 和 Shared 独立目录层。旧多控件页面仍作为回归夹具执行。生产 Widget 和 FormField 的配置联合、值和提交时机沿用原契约。
- 当前规则已同步到 AGENTS、README、旧规范的失效范围、registry、测试契约和生成器。每个生产 kind 的唯一归类、组标题、fixture ID 和断言链接由当前目录和实际展示页生成。

[生成 Widget Catalog](widget-catalog.md) · [组与 fixture 清单](playground-coverage.md#fixture-inventory) · [公共类型入口](../../src/cdp/index.ts)

## 书签迁移

| 旧查询 | 当前目标 |
| --- | --- |
| section=widgets | 根目录 |
| section=category&scenario={分类} | 根目录并展开对应组。input-controls 展开文本编辑组 |
| section=information / input-selection / file-action-form | 根目录并分别展开信息、文本编辑、文件与媒体 |
| section=fields 或旧 form 字段目录 | 根目录并展开表单字段 |
| section=shared | 根目录并展开公共基础 |
| section=widget&scenario={kind} | section=control&control={kind} |
| section=family&scenario={family} | 对应旧 family 的首个现存控件。旧 kind 地址保留直接映射 |
| 旧 runtime 和 form 明细 | 对应公共基础、Widget 详情、FormField 详情或表单目标 |
| 不存在的分类、kind 或详情 | 根目录 |

现行 control、field、control-form、control-actions、control-result 地址保持稳定。List 示例保留历史条目，Navbar 示例原地切换，其他内部导航继续 replace。[兼容映射](../../src/cdp/pages/playground/catalog.ts)

## SPEC 验收矩阵

| 要求 | 实测范围与结论 |
| --- | --- |
| C01 严格类型和配置 | kind、组合和公开配置回归由既有契约测试和 cdp:check 验证。 |
| C02 目录 | 51/24 唯一条目。独立顺序断言从实际首页逐项进入，旧书签与返回检查保留。 |
| C03 原生组合 | 原生挂载测试覆盖全部 Widget，重点槽位覆盖 Switch、Checkbox、Slider、Segmented、复制、显隐和输入。逐个弹层、槽位与按键目标的覆盖还不完整。 |
| C04 Card DOM | 390×844、简体中文对 51/24 详情逐页扫描。代表性展开、滑开、弹层和校验失败另扫整个 document。通过的扫描中裸 Cell 为 0，嵌套 Card 为 0。 |
| C05 事件 | 已测样本中出现的错误槽位和重复派发为 0。未覆盖所有 kind 的每个目标和状态，不能给出全量错误槽位或重复事件零值。 |
| C06 Switch | 六组十行。基础开关名称固定，两个真实未决写入可由重置取消。禁用和只读阻断写入，首次失败恢复并能重试。FormField Switch 的操作归外层 draft。 |
| C07 Form | 已测 draft 隔离、校验失败零写入、服务拒绝保留稿件、提交去重、取消和重置。附录 B 对每个字段的独立 payload 和恢复证明仍有缺口。 |
| C08 生命周期 | 已测 Switch reset 取消、写入卸载、路由变化与过期结果。其余适用 kind 逐项证据见生成清单。 |
| C09 路由与历史 | 已测展开和折叠保持路径、详情深链刷新、旧地址兼容、滚动恢复、List 历史和 Navbar 原地预览。 |
| C10 List | 已测独立双远程块、原生混排和分页、手动加载、空页、失败与重试、重复游标和追加不碎卡。 |
| C11 视觉与访问性 | Chromium 测量 Card 宽度、标题和右区、独立控件名称及焦点。移动真机软键盘和系统返回尚未验证。生产层的系统返回优先关闭顶层弹层尚未统一。 |
| C12 业务回归 | 用应用演示会话测试生产设置、调试入口、账户资料、通知、隐私和本地编辑。应用和 MCR 的既有门禁结果见下表。 |

应用全量回归曾发现 Home 三组被连续静态合并。生产配置已明确三个业务组，沿用原有 Debug 隔离断言。[原回归测试](../../e2e/vue.spec.ts#L792)

## 同次门禁

完整门禁结果为 **CDP_ACCEPTANCE_NOT_RUN**。G0 PASS、G1 PASS、G2 PASS、G3 PASS、G4 PASS、G5 BLOCKED。 [同次 JSON 总报告](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/report.json) · [状态计划](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/state-plan.json)

| 命令或门禁 | 退出码 | 结果 |
| --- | ---: | --- |
| npm run cdp:accept | 1 | CDP_ACCEPTANCE_NOT_RUN |
| npm ci | 0 | 依照仓库锁文件安装 |
| npm run cdp:docs 和 npm run cdp:docs:check | 0 | 已生成并检查目录、契约、fixture 和断言链接 |
| npm run format:check | 0 | 仓库级 Prettier 检查通过 |
| git diff --check 与 CDP 范围 oxlint | 0 | 无空白错误或 lint 报告。lint 以无自动修复模式执行。 |
| environment | — | PASS |
| evidence-tools | 0 | PASS [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/evidence-tools.log) |
| native-api | 0 | PASS [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/native-api.log) |
| tdesign-mode-type | 0 | PASS [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/tdesign-mode-type.log) |
| architecture-contract | 0 | PASS [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/architecture-contract.log) |
| catalog | 0 | PASS [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/catalog.log) |
| type-check | 0 | PASS [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/type-check.log) |
| build | 0 | PASS [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/build.log) |
| cdp-unit | 0 | PASS · 447 通过 / 0 失败 [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/cdp-unit.log) |
| cdp-unit-coverage | 0 | PASS · 447 通过 / 0 失败 [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/cdp-unit-coverage.log) |
| cdp-playground-e2e-discovery（发现 103） | 0 | PASS [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/cdp-playground-e2e-discovery.log) |
| cdp-playground-e2e | 0 | PASS · 103 通过 / 0 失败 / 0 跳过 / 0 重试后通过 [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/cdp-playground-e2e.log) |
| cdp-settings-e2e-discovery（发现 7） | 0 | PASS [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/cdp-settings-e2e-discovery.log) |
| cdp-settings-e2e | 0 | PASS · 7 通过 / 0 失败 / 0 跳过 / 0 重试后通过 [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/cdp-settings-e2e.log) |
| application-unit | 0 | PASS · 750 通过 / 0 失败 [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/application-unit.log) |
| application-e2e-discovery（发现 115） | 0 | PASS [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/application-e2e-discovery.log) |
| application-e2e | 0 | PASS · 115 通过 / 0 失败 / 0 跳过 / 0 重试后通过 [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/application-e2e.log) |
| mcr-unit | 0 | PASS · 73 通过 / 0 失败 [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/mcr-unit.log) |
| mcr-ui-unit | 0 | PASS · 154 通过 / 0 失败 [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/mcr-ui-unit.log) |
| mcr-ui-e2e | 0 | PASS · 98 通过 / 0 失败 / 0 跳过 / 0 重试后通过 [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/mcr-ui-e2e.log) |
| state-assertions | — | BLOCKED |
| mcr-ia-accept | 0 | PASS [日志](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/mcr-ia-accept.log) |
| mcr-widget-accept | — | PASS [子报告](../../artifacts/mcr-widget/2026-12-22T06:19:51.064Z-XKP81L/result.json) |
| mcr-ui-accept | — | PASS [子报告](../../artifacts/mcr-ui/2026-12-22T06:21:41.987Z-VTNYms/acceptance.json) |

本次覆盖率为语句 90.33%，分支 85%，函数 92.44%，行 93.13%。 [覆盖率 JSON](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/coverage/coverage-summary.json)

同次状态汇总共有 882 项未获得认可的通过证据。逐项原因与断言引用来自同次总报告。CDP Playwright 配置使用已隔离的并行用例，保留零重试和原测试集合。

验收前后的代码 SHA 和工作树指纹一致。第三次实现提交增加的并行执行只改变调度，测试覆盖率与功能门禁保持原阈值。

[同次逐 kind 的适用状态结果](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/state-results.md)

## 截图索引

| 实际页面 | Fixture | 环境与实测 | 截图 |
| --- | --- | --- | --- |
| /setting/debug/widgets | information / text-editors | 390×844，英文浅色。原地展开、原生箭头和共用 Card | [directory-expanded](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/directory-expanded.png) |
| /setting/debug/widgets?section=control&control=switch | switch-default / switch-description | 390×844，英文浅色。移动 viewport 下 Switch 位置与说明 | [switch-390x844](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/switch-390x844.png) |
| /setting/debug/widgets?section=control&control=switch | switch 各组 | 390×1162，英文浅色。390px 宽，扩展高度保留六组十行 | [switch-static-groups](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/switch-static-groups.png) |
| /setting/debug/widgets?section=control&control=readonly-collapse | cdp-readonly-collapse | 320×568，英文浅色。原生 header 单颗 Cell，窄屏展开正文 | [320-readonly-collapse](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/320-readonly-collapse.png) |
| /setting/debug/widgets?section=control&control=text | cdp-text-with-editor-description | 320×568，英文浅色。单颗编辑 Cell 有标题、说明和输入 | [320-text-with-editor-description](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/320-text-with-editor-description.png) |
| /setting/debug/widgets?section=field&control=text | field-text-validation | 320×568，英文浅色。原生 FormItem 显示错误 | [320-field-text-validation](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/320-field-text-validation.png) |
| /setting/debug/widgets?section=control&control=textarea | cdp-textarea-limit | 430×932，英文浅色。底部 Sheet 中 Textarea 获焦 | [430-textarea-focus](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/430-textarea-focus.png) |
| /setting/debug/widgets?section=control&control=picker | cdp-picker-multiple | 430×932，英文浅色。多列原生 Picker | [430-picker-multiple](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/430-picker-multiple.png) |
| /setting/debug/widgets?section=control&control=swipe-avatar | cdp-swipe-avatar | 430×932，英文浅色。滑动操作完整入卡并在圆角处裁切 | [430-swipe-avatar-open](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/430-swipe-avatar-open.png) |
| /setting/debug/widgets?section=control&control=avatar | cdp-avatar-icon | 430×932，英文浅色。左图标和右侧 Avatar 各在预期位置 | [430-avatar-icon](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/430-avatar-icon.png) |
| /setting/debug/widgets?section=control&control=range-slider | cdp-range-slider | 430×932，英文浅色。双端轨道和有序实时值 | [430-range-slider](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/430-range-slider.png) |
| /setting/debug/widgets?section=control&control=image-upload | cdp-image-upload + sticker.png | 430×932，英文浅色。本地 mock 图片在上传 Sheet 之上的全屏原生 ImageViewer 中预览 | [430-image-upload-preview](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/430-image-upload-preview.png) |
| /setting/debug/widgets?section=list&scenario=pagination-error | Remote A | 430×932，英文浅色。追加失败时保留首批行和块尾重试 | [430-pagination-error](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/430-pagination-error.png) |
| /setting/privacy | read-receipts / presence | 430×932，英文浅色。生产设置复用原生 Card 和 Switch 尾部槽位 | [430-settings-privacy](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/430-settings-privacy.png) |
| /setting/debug/widgets?section=shared&scenario=cell-layout | layout-long | 430×932，英文深色。深色 Card 和 200% 文本布局无横向滚动 | [430-dark-200-percent-text](../../artifacts/cdp/acceptance/2026-12-22T06-11-08.632Z-mCqi47/card-visual/430-dark-200-percent-text.png) |

桌面 Chromium 模拟移动 viewport。缩放样例以实际计算字号的两倍检查文本，触摸与焦点可以自动化观察，真机键盘遮挡与系统返回保留为未验项。

## 复现

从验收代码版本运行以下命令。macOS 上允许测试进程绑定本地端口。所有状态断言阈值及 MCR 子门禁沿用仓库原设置。

~~~sh
npm ci
npm run cdp:docs
npm run cdp:docs:check
npm run cdp:check
npm run cdp:test
npm run cdp:e2e -- --project=chromium
CDP_ACCEPTANCE_BASE_SHA=a8a0abd316a57a992c2eab7828cda2e08b5a7f7e npm run cdp:accept
npm run type-check
npm run format:check
npm run test:unit -- --run
npm run build
git diff --check
~~~
