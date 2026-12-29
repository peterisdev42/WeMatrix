# CDP 第三轮产品评审

评审从设置 → 调试 → 控件展示进入。运行地址为 [本地控件展示](http://127.0.0.1:5190/setting/debug/widgets)。

起始工作树干净，本地 HEAD 为 `2725d035d8eae33604072dc3821fe2b397ba1f45`。GitHub 对比确认该提交与远端 `main` 相同。附件中的两份 SPEC 内容一致。隔离基线在 Chromium 中通过 176 项历史用例。已逐张审阅 [16 张未编辑原图](product-review-round-3-evidence/original/)，使用锁定的 TDesign Mobile Vue 1.17.2。附件 ZIP 的原图用作问题对照。原生对照由仓库依赖实际渲染。全高 Form Sheet 在原生 Popup 上扩展手柄和高度，色板通过原生 ColorPicker 与其转换实现共用颜色值。[第三轮 SPEC](WeMatrix-CDP-Product-Review-Round-3-SPEC.md) · [Popup 1.17.2](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/popup/props.ts) · [ColorPicker 1.17.2](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/color-picker/props.ts)

## 逐项审查

表中路径为控件展示入口的 query。浏览器步骤见[本轮专项](../../e2e/cdp-reference/cdp-product-review-round-3.spec.ts)。证据含未裁切视口截图、几何、历史条目及合成请求数据。下表标注各项影响及已验证的操作。

| 项目 | 影响 | 基线与共享改动 | 直达和实测 |
| --- | --- | --- | --- |
| R3-00A · 布局 | 布局与可读性 | 图 N 的 Reset 较低。实测原生左 Arrow 24px、中心 Y=24，右 SVG 20px、中心 Y=30。两端现在复用 CdpNavbarAction，进同一格布局。余量按较宽侧按钮计算，居中标题保留可用宽度。 [原图 1](product-review-round-3-evidence/original/image%2820261228-082430%29.webp) | `?section=control&control=textarea`。测量左右按钮、SVG、主行和颜色。 [320](product-review-round-3-evidence/navbar-320/measurements.json) · [390](product-review-round-3-evidence/navbar-390/measurements.json) · [430](product-review-round-3-evidence/navbar-430/measurements.json) |
| R3-00B · 导航 | 交互与数据 | 基线 Reset 的路由条目未变，实测零页面转场事件，原 CDP 页面节点断开连接。移除 Reset 的重挂载 key，通过现有绑定重建设定并取消旧夹具生命周期。 [原图 1](product-review-round-3-evidence/original/image%2820261228-082430%29.webp) | 同上。保存编辑值后连续点击和键盘 Reset，实际恢复默认值，历史、根节点不变，深链 Back 回目录。原应用 push/pop 动效另有浏览器测试。 [基线](product-review-round-3-evidence/baseline/measurements.json) · [Push、Back、Forward 与 replace](product-review-round-3-evidence/history/measurements.json) · [修订后截图](product-review-round-3-evidence/navbar-390/textarea-reset.png) |
| R3-01 · 反馈 | 交互与数据 | 图 1 的普通失败落在全高文本框底部。CdpPage 按共享 WriteFailure 契约分派原生 Toast 或 Dialog，Widget 和 Form 保留显式字段错误。 [原图 1](product-review-round-3-evidence/original/image%2820261228-082550%29.webp) | 同上，失败重试组。空文本先显示字段校验且零请求，合法编辑提交一次失败并保留两行草稿，第二次成功。Form 业务 Dialog 单独验证。 [Toast](product-review-round-3-evidence/write-feedback/textarea-write-failure.png) · [请求](product-review-round-3-evidence/write-feedback/measurements.json) · [业务 Dialog](product-review-round-3-evidence/form/form-business-dialog.png) |
| R3-02 · 可访问性 | 交互与数据 | 图 2、14 的眼睛过小。原生 Input 眼睛为 24px，原生切换没有独立键盘目标。CdpFieldInput 复用 Browse/BrowseOff 与中性 Button，提供 44px 命中区。 [原图 1](product-review-round-3-evidence/original/image%2820261228-082724%29.webp) · [原图 2](product-review-round-3-evidence/original/image%2820261228-084113%29.webp) | `?section=control&control=password` 与独立 Form。实测 Space/Enter、默认遮蔽、值保留、Dialog 和 Inline 眼睛尺寸。 [原生与 CDP 测量](product-review-round-3-evidence/native-comparison/measurements.json) · [Dialog](product-review-round-3-evidence/native-comparison/password-dialog.png) |
| R3-03 · 工具区 | 布局与可读性 | 图 3、5 的 Search 在分段下方。CdpPageHeader 接收 Navbar、Search 和配置驱动的 Segmented，Navbar 与 Search 外表面连续，Search 保留原生输入背景。 [原图 1](product-review-round-3-evidence/original/image%2820261228-082834%29.webp) · [原图 2](product-review-round-3-evidence/original/image%2820261228-083023%29.webp) | `?section=control&control=segmented`。验证顺序、390px 外层宽度、分段和 Card 轨道，以及查询和分段原地切换。 [顶部截图](product-review-round-3-evidence/header-list/search-before-segmented.png) · [测量](product-review-round-3-evidence/header-list/measurements.json) |
| R3-04 · 列表恢复 | 交互与数据 | 图 4 只有无按钮外观的失败文字。共享 List 状态组件区分 Skeleton、Empty、分页 Loading 与低强调重试。分页失败保留现有行。 [原图 1](product-review-round-3-evidence/original/image%2820261228-082947%29.webp) | `?section=list&scenario=pagination-error`。滚动触底后验证失败局部重试与追加，独立选择夹具记录相同游标只重试一次。 [重试](product-review-round-3-evidence/header-list/pagination-error.png) · [远程游标和请求](product-review-round-3-evidence/selection-configurations/measurements.json) |
| R3-05 · 空态 | 布局与可读性 | 图 5 有设备成员，访客空态丢失标题。空组由 `group.empty` 和 `emptyMessage` 配置，CdpList 汇总全页无数据。 [原图 1](product-review-round-3-evidence/original/image%2820261228-083023%29.webp) | `?section=control&control=segmented`。Away 有设备时保留访客标题及小型空态。查询无匹配时只有一个页级 Empty。 [局部空态](product-review-round-3-evidence/header-list/partial-empty.png) · [全页空态](product-review-round-3-evidence/header-list/all-empty.png) · [隐藏组、并行 Loading 与失败](product-review-round-3-evidence/list-group-matrix/measurements.json) |
| R3-06 · 颜色草稿 | 交互与数据 | 图 6 的原生色板分量只能阅读。共享 CdpColorEditor 维护一个颜色值，模式可编辑，非法值保留且暂停切换与提交。 [原图 1](product-review-round-3-evidence/original/image%2820261228-083213%29.webp) | `?section=control&control=color-picker`。实测 255、0、0.5、0 透明度、无井号 HEX、非法 HEX、恢复、跨模式和提交。 [色板](product-review-round-3-evidence/color/palette.png) · [RGBA](product-review-round-3-evidence/color/rgba.png) · [非法 HEX](product-review-round-3-evidence/color/hex-invalid.png) · [取消、失败重试和无透明度](product-review-round-3-evidence/color-retry-matrix/measurements.json) |
| R3-07 · 上传 | 交互与数据 | 图 7–9 单图和头像经多余弹层，Footer 按钮挤向右侧。共用 CdpFileChooser 和多选 Upload Sheet，Upload 保留原生网格，确认区用共享等宽 Button。 [原图 1](product-review-round-3-evidence/original/image%2820261228-083326%29.webp) · [原图 2](product-review-round-3-evidence/original/image%2820261228-083334%29.webp) · [原图 3](product-review-round-3-evidence/original/image%2820261228-083350%29.webp) | `?section=control&control=image-upload`。实测浏览器 filechooser 事件、单文件直达、两个文件暂存、取消零写入与确认后摘要更新。 [多文件](product-review-round-3-evidence/upload/multiple-files.png) · [按钮几何](product-review-round-3-evidence/upload/measurements.json) |
| R3-08 · 目录与命令 | 目录与兼容 | 图 10 为八个相似入口。统一一个「导航与操作 Cell」，每种两行，图标由 CdpWidgetRow 区分命令和导航。 [原图 1](product-review-round-3-evidence/original/image%2820261228-083628%29.webp) | `?section=control&control=navigation`。专项覆盖 8 个禁用无操作、真实 push/back、HTTP(S) mock、直接失败和重试、菜单选择、确认与取消、示例文件 download 事件及分享 mock。 [目录](product-review-round-3-evidence/commands/command-groups.png) · [记录](product-review-round-3-evidence/commands/measurements.json) |
| R3-09 · Cell | 布局与可读性 | 图 11 的单行左、右头像与 Label 和 Arrow 不齐。CdpCell 单行以内容中心为准，多行描述的导航 Arrow 与首行对齐。控件使用各自的原生尺寸。 [原图 1](product-review-round-3-evidence/original/image%2820261228-083844%29.webp) | `?section=control&control=swipe-avatar`。比较两行头像、Label、Arrow 的实际中心。 [截图](product-review-round-3-evidence/cell-tree/avatars.png) · [几何](product-review-round-3-evidence/cell-tree/measurements.json) |
| R3-10 · Form 容器 | 交互与数据 | 图 12 多字段 Dialog。CdpFormSheet 复用 CdpSheet，默认 50% 视口。子编辑器打开时保留父 Form 并挂起其交互。 [原图 1](product-review-round-3-evidence/original/image%2820261228-083940%29.webp) | `?section=control-form&control=form-sheet`。实测鼠标拖拽展开和收起，校验错误、值、Form 节点及历史保持，Textarea 子层取消零提交，业务 Dialog 后重试成功。 [半屏](product-review-round-3-evidence/form/half-sheet.png) · [全屏](product-review-round-3-evidence/form/full-sheet-invalid.png) · [浏览器模拟触摸与键盘](product-review-round-3-evidence/sheet-touch-and-keyboard/measurements.json) · [测量](product-review-round-3-evidence/form/measurements.json) |
| R3-11 · 间距 | 布局与可读性 | 图 13 首 Card 紧贴 Navbar。CdpList 统一内容上下内边距，组间以原生标题和间距 Token 排布，Form Sheet 使用同一顶部内边距。 [原图 1](product-review-round-3-evidence/original/image%2820261228-084024%29.webp) | `?section=control-form&control=form-page`。审查 Navbar→首组、表单下一组和 Search→首组。 [独立表单](product-review-round-3-evidence/native-comparison/password-inline-and-description.png) · [Header 与 Card](product-review-round-3-evidence/header-list/measurements.json) |
| R3-12 · Label/Desc | 布局与可读性 | 图 14 说明间距待证实。复刻 1.17.2 原生 Card Cell + FormItem 比较标题与说明，保留 Cell description 的原生字级及间距。 [原图 1](product-review-round-3-evidence/original/image%2820261228-084113%29.webp) | 同上。原生与 CDP 的说明均为 14px／22px，标题行与说明间距 4px。 [原生](product-review-round-3-evidence/native-comparison/native.png) · [测量](product-review-round-3-evidence/native-comparison/measurements.json) |
| R3-13 · Form 目录 | 目录与兼容 | 图 15 逐字段入口。独立页与半屏 Sheet 服从一份 `fullFormDemo` 生成的类型、分组、初值、规则和提交适配器。 [原图 1](product-review-round-3-evidence/original/image%2820261228-084158%29.webp) | `?section=control-form&control=form-page` 及 `form-sheet`。对 24 个注册类型做覆盖断言，额外一个密码确认字段验证依赖。 [覆盖台账](playground-coverage.md#production-inventory-and-static-examples) · [类型测试](../../src/cdp/__tests__/control-showcases.spec.ts) |
| R3-A · TreeSelect | 布局与可读性 | 第二轮英文图的 Operations 被拆词。按 Sheet 轨道调整左列原生宽度变量，超长侧栏标签省略，保留文本供辅助技术读取。 | `?section=control&control=tree-select`。实测 320px 的 Operations 可见，双列几何留出可操作区域。 [窄屏](product-review-round-3-evidence/cell-tree/tree-320.png) |
| R3-B · 独立选择 | 交互与数据 | 原 SelectionSample 持有业务数据和页面行为。公开 CdpSelectionPage 和 SelectionPageConfig，复用 DataSource、Card、Header 和状态。 | `?section=workflow&scenario=single-selection`／`multiple-selection`。实测搜索保留选择、失败重试、远程数字 ID 数据源的同游标重试和本地文件标签旧值处理。 [远程设备](product-review-round-3-evidence/selection-configurations/remote-devices.png) · [本地文件标签](product-review-round-3-evidence/selection-configurations/local-file-labels.png) · [请求](product-review-round-3-evidence/selection-configurations/measurements.json) |
| R3-C · 持续校验 | 交互与数据 | 基线只给已编辑字段排队，提交产生错误的未触碰依赖字段缺少触发。CdpForm 支持 `dependsOn`，提交过的依赖字段在对应值更新时重新校验。 | 两个 Form 入口。修改密码，未触碰确认字段报错且无提交。修改依赖后防抖清错，Form 实例保留。 [表单专项](../../e2e/cdp-reference/cdp-product-review-round-3.spec.ts) · [配置和异步单测](../../src/cdp/__tests__/round-3-contract.spec.ts) |

## 旧入口与能力归属

| 旧书签范围 | 规范化后的目标 |
| --- | --- |
| navigation、external-link、action、action-menu、confirm-action、danger-action、download、share | `control=navigation`，8 个命令各一组 |
| file-picker、file-upload、image-upload、avatar-upload | `control=image-upload`，按单选和多选分组 |
| FormField 直达、registration-details、create-room、form-page | `section=control-form&control=form-page`。旧行内 segmented 展示书签继续进入顶部 Segmented，兼容字段在两个 Form 内可用 |
| form-dialog | `section=control-form&control=form-sheet` |
| 之前的音量、提醒、昵称、Textarea、通知对象 | 保留第一、二轮的目标。通知对象的旧表单编辑地址合入独立 Form |
| 旧分组、单字段约束和注册／创建流程 | 共用组件回归 fixture 继续通过测试上下文访问。Playground 目录包含统一 Form 与特色 Hero、SwipeCell、独立单选／多选 |

24 个注册类型由 registry 生成的表格核验。普通页面、成员 Header、独立选择共享 Navbar 和 Search。普通 Widget、SwipeCell 和 FormField 继续使用原生 Card。颜色及上传在各自 Sheet 内使用共同 Footer。多字段 Form 只有顶栏确认，单字段 Dialog 保留现有原生操作区。更多入口、覆盖归属及每组夹具见[生成台账](playground-coverage.md)。

## 视觉复查与真机边界

主视口 390×844，补查 320、430 px 及英文暗色大字体。主动图像复查发现 Form 校验区露出页面底色、Upload 叠加两层内边距、色值输入的原生提示色未随运行时状态变化，以及中文表单存在英文 Label 和 Placeholder。随后调整了 Card 行表面、Upload 内边距、色值错误样式和表单翻译。重点检查了头像的两侧布局、工具区白底连续性、列表局部状态及 Toast 与确认区的相对位置。

Chromium filechooser 使用合成文件。物理触摸、实体系统选择器、系统返回手势、真机软键盘、Safari 和读屏留待人工设备验证。浏览器证据覆盖下表所列组合。各类选择器的全部失败与取消组合、动态权限和超长文本边界仍有未单独截图的状态。

| 组合 | 浏览器证据 |
| --- | --- |
| 中文 390px Header → Card | [成员工具区与局部空态](product-review-round-3-evidence/visual-390-zh-light/member-header-and-group.png) |
| 中文 390px Form Page 与 Sheet | [独立页面](product-review-round-3-evidence/visual-390-zh-light/form-page.png) · [半屏](product-review-round-3-evidence/visual-390-zh-light/form-sheet.png) |
| 英文暗色 320px 及 200% 字号 | [颜色编辑](product-review-round-3-evidence/visual-320-en-dark-200/color-palette.png) · [目录巡查](product-review-round-3-evidence/directory-320-en-dark-200.json) |
| 全部可见入口与 Card 语义 | [390px 中文](product-review-round-3-evidence/directory-390-zh-light.json) · [320px 英文暗色](product-review-round-3-evidence/directory-320-en-dark-200.json) |

## 命令与交付状态

各条命令的原始结果见 [日志](product-review-round-3-evidence/logs/)。

| 命令 | 最终结果 |
| --- | --- |
| `npm run cdp:test` | 466 项通过 |
| `npm run cdp:e2e -- --workers=8 --output=/tmp/wematrix-r3-verified-playwright` | 同一轮 Chromium 193 项通过，含 17 项本轮新增专项。两个目录巡查分别验证 53 个唯一目的地 |
| `npm run cdp:check` | 类型和依赖边界检查通过 |
| `npm run cdp:docs` 与 `npm run cdp:docs:check` | 生成并校验 Widget Catalog 与 Playground 覆盖台账 |
| `npm run test:unit -- --run` | 769 项通过 |
| `npm run build` | 应用类型检查和 Vite 构建通过，保留 Vite 大分块提示 |
| 原应用浏览器转场专项 | 2 项通过，覆盖页面前进、返回、Tab 原地切换及设置 ActionSheet |
| `git diff --check` | 通过 |

历史断言随第三轮结构迁移。退役的注册和创建流程由测试上下文保留原行为，较早的逐字段夹具也保留在回归入口。旧版普通写入失败断言从编辑器底部改为 Toast，同时保留校验、错误归属、防重、草稿、重试和取消请求的断言。最初的隔离基线复现了 Reset 页面重挂载和 Navbar 图标偏移。后续完整运行暴露出搜索 Reset 和暗色输入字色差异，修复后完成同轮回归。

第三轮整改候选停在产品设计评审，等待人工验收。
