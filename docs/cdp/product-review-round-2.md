# CDP 第二轮产品评审整改

审查基线为 `main @ 1471be120e628ff09b3073e8164a2fa216c8d009`，实际 HEAD 与附件一致。继续使用锁定的 TDesign Mobile Vue 1.17.2。从设置 → 调试 → 控件展示进入复审。附件内外的 SPEC 内容一致，初始基线套件通过 165 项。逐张查看了附件中 20 张 WEBP。R2-01 和 R2-21 另用 Chromium 操作复现。[本轮 SPEC](WeMatrix-CDP-Product-Review-Round-2-SPEC.md) · [控件展示](http://127.0.0.1:5174/setting/debug/widgets) · [专项浏览器测试](../../e2e/cdp-reference/cdp-product-review-round-2.spec.ts)

## 逐项复审

直达地址均以 `/setting/debug/widgets` 为起点。截图为 390×844 Chromium 原图，几何与事件文件记录对应测量。第一轮与全量门禁结果见文末。

| 项 | 基线现象与共享修改 | 直达、验证及限制 |
| --- | --- | --- |
| 01 | 目录详情和键盘动作页曾用 replace，Navbar 子样本曾用局部状态。Playground 通过应用路由 push，真实历史返回恢复目录滚动和部分控件已提交值。账户、成员和房间结果使用稳定 workflow owner 内的子页转场。 | `?section=control&control=text`。专项测得 300ms、push/Forward 正向及 Back 负向的非零 transform，并核对位置与 entry ID。[栈与帧](product-review-round-2-evidence/navigation/measurements.json) · [连续截图](product-review-round-2-evidence/navigation/frames/measurements.json) · [push 中途](product-review-round-2-evidence/navigation/frames/forward-during.png) · [Back 中途](product-review-round-2-evidence/navigation/frames/back-during.png) · [replace](product-review-round-2-evidence/navigation/frames/replace.png) |
| 02 | 账户 Hero 和普通账户字段、两个同组昵称、独立通知和音量流程存在重复。账户保留三种 Hero 语义，昵称编辑说明独立成组，按下表合并流程。 | `?section=workflow&scenario=account-details`。目录遍历记录 88 个唯一入口，390 中文浅色与 320 英文暗色大字的 Card 检查均无问题。逐一操作每组的完整产品评审仍待确认。[390 目录](product-review-round-2-evidence/directory-390-zh-light.json) · [320 目录](product-review-round-2-evidence/directory-320-en-dark-200.json) |
| 03 | Reset 为蓝色。共享 Navbar 使用 Button 的 icon prop、默认中性色、方形和原生加载。文字提交沿用原生主色。 | `?section=control&control=textarea`。专项比较左右 SVG 计算色。[Navbar](product-review-round-2-evidence/sheet-and-navbar/neutral-navbar.png) |
| 04 | Sheet 灰底，Textarea 和计数贴边。恢复连续主题容器背景和原生 16px 内边距。第一轮遗留内边距在本项合入。 | `?section=control&control=textarea`。390 下真实输入为 358×504 px，两侧 16 px，计数位于编辑区下面。第一轮三种宽度复测沿用真实输入、计数和组合输入断言。[编辑器](product-review-round-2-evidence/sheet-and-navbar/inset-editor.png) · [几何](product-review-round-2-evidence/sheet-and-navbar/measurements.json) |
| 05 | 有两行说明时 Arrow 跟随整行中心。共享 Cell 对真正可导航的 Arrow、Label、Note 使用首行对齐，Avatar 和直接操作控件保留各自的布局。 | `?section=control&control=textarea`。专项比较 Label、Note 与 Arrow 中心，基线图中的失败重试行可复查。[原图](product-review-round-2-evidence/cell/first-line-arrow.png) · [几何](product-review-round-2-evidence/cell/measurements.json) |
| 06 | 校验示例没有眼睛。Widget、Form 和注册资料复用可访问的 CdpFieldInput，默认允许揭示，可明确禁用，重新打开时遮蔽。 | `?section=control&control=password`、`?section=field&control=password`。专项验证原值、状态名称、遮蔽和取消后重开。[虚构密码截图](product-review-round-2-evidence/validation/error-during-reveal.png) |
| 07 | 修改即清错，流程和通用表单的校验时序不同。共享 300ms 防抖和异步代次检查，失焦和提交即时校验，消息由 FormItem 呈现，服务器拒绝可带稿重试。 | `?section=control&control=password`、`?section=workflow&scenario=registration-details`。[计时与乱序单测](../../src/cdp/__tests__/round-2-contract.spec.ts)和专项验证持续错误及修正。实体设备输入法未测。 |
| 08 | 独立 Checkbox indicator 自带行底色。共享 Cell 使用原生纯指示器与单个整行语义目标。 | `?section=control&control=checkbox`。测试按下右侧、Space 反向切换以及无第二个 checkbox 语义。[按压](product-review-round-2-evidence/cell/checkbox-pressed.png) |
| 09 | Segmented 外包白 Card。顶部分段和白色 Search 直接进入工具区。 | `?section=control&control=segmented`。390 下 bar 和 Card 同宽 358 px，方向键切换未改变历史 entry。[工具区](product-review-round-2-evidence/segmented-and-rate/segmented-and-search.png) |
| 10 | 半星间距为 0、星数 4。统一五颗 24px 的星和 8px 间隔，对 1.17.2 半星判定的 gap 偏移做局部适配。 | `?section=control&control=rate`。0/2.5/5 的星数、填充和位置由 Chromium 断言。旧半星点击与模拟触摸用例继续执行。[评分](product-review-round-2-evidence/segmented-and-rate/ratings.png) · [几何](product-review-round-2-evidence/segmented-and-rate/measurements.json) |
| 11 | 音量与提醒页重复 Slider、Range Slider 和 Picker。合并到控件页，并迁入拖动、失败重试和边界用例。 | `?section=control&control=slider`、`?section=control&control=range-slider`。旧 `volume-preset` 通过 replace 进入 Slider。 |
| 12 | 通知设置页重复基本、禁用、权限和失败 Switch 组合。统一到 Switch 的常规、说明、等待、禁用、只读与重试组。 | `?section=control&control=switch`。旧 `notification-settings` 通过 replace 进入 Switch，回归覆盖独立开关、失败回滚与重试。 |
| 13 | Radio/Checkbox 弹层底部原为纯文本按钮。共享确认栏使用原生 base Button 与并排等宽布局。 | `?section=control&control=radio-group`、`?section=control&control=checkbox-group`。原生 base 与无合法值时确认禁用有专项断言。[按钮对照](product-review-round-2-evidence/selectors/color-radio.png) |
| 14 | 空字符串显示未识别值。空值提示请选择，历史失效提示请重新选择，优先识别仍存在的禁用选项及合法的 0、false、空字符串。 | `?section=control&control=radio-group`。未选打开无默认勾选，取消保持空值。[值契约](../../src/cdp/__tests__/round-2-contract.spec.ts) |
| 15 | ActionSheet 用 check 标记已保存的选择。共享 selector 移除标记，同值只关闭，换值即写入。需要可见选中状态与二次确认时使用 RadioGroup。 | `?section=control&control=action-sheet`。专项比较原生面板无 check、选项即时生效，回归覆盖失败再操作。 |
| 16 | 390 下有内容的 Cascader 高 716.3125 px，TreeSelect 高 450 px。使用 TreeSelect 已有尺寸作为共享上限，面板内部滚动。 | `?section=control&control=cascader`、`?section=control&control=tree-select`。修复后有内容的两个面板均为 450 px。[基线](product-review-round-2-evidence/baseline-hierarchy.json) · [整改后](product-review-round-2-evidence/selectors/measurements.json) · [级联](product-review-round-2-evidence/selectors/cascader.png) · [树形](product-review-round-2-evidence/selectors/tree-select.png) |
| 17 | 空树仍可进入 Popup。Widget 和 Form Field 从入口检查共享可用性，移除 Arrow，失去全部选项时关闭已开编辑器。 | `?section=control&control=tree-select`、`?section=field&control=cascader`。专项覆盖动态无选项、全禁用、恢复及显式提交 0。日期种类与事件矩阵见下。[动态可用性](product-review-round-2-evidence/availability/measurements.json) |
| 18 | ColorPicker 仅显示预设。使用原生 multiple 色板，固定色值归 Radio，手动输入归 Text 与 Form Input 的 HEX 校验。 | `?section=control&control=color-picker`、`?section=control&control=radio-group`、`?section=control&control=text`。[完整色板](product-review-round-2-evidence/selectors/free-color-picker.png) · [Radio 色块](product-review-round-2-evidence/selectors/color-radio.png) |
| 19 | 提醒偏好页与独立 Picker、ActionSheet 重复。将确认、暂选、取消和立即提交分别归属对应控件。 | `?section=control&control=picker`，旧 `alert-preferences` 通过 replace 进入 Picker。 |
| 20 | 独立选择页按通知业务命名，Search 背景灰。单选和多选各有直接目录入口，共享原生 Search、Card 列表和 Navbar 确认。 | `?section=workflow&scenario=single-selection`、`?section=workflow&scenario=multiple-selection`。测试过滤、清空、单选方向键、确认写入事件与重新进入后的选中值。[单选](product-review-round-2-evidence/independent-selection/single.png) · [多选](product-review-round-2-evidence/independent-selection/multiple.png) |
| 21 | 原生默认滚动模式和同月范围无法切月。共享 CalendarLimits 默认 month，允许 year-month 和显式 none，默认夹具覆盖 2026 年 11 月至 2027 年 1 月。 | `?section=control&control=calendar`、`?section=control&control=date-range`。操作真实前后月、边界和跨月范围。[前一月](product-review-round-2-evidence/calendar/previous-month.png) · [下一月](product-review-round-2-evidence/calendar/next-month.png) · [跨月](product-review-round-2-evidence/calendar/cross-month-range.png) |

## 目录去重与覆盖归属

目录直接目的地从 90 个调整到 88 个，Navbar 和 List 的子样本另行覆盖。51 个 Widget、23 个可直接浏览的 FormField 和 8 个共享入口保留。8 个独立流程整理为 6 个。生产注册表仍包含 24 个 FormField。逐页目的地、分组、每组夹具 ID 和动作归属以生成台账为准，与目录浏览器记录配套。Widget 即时写入与 FormField 暂存保留独立覆盖。页面顶部 Segmented 保持原入口，现有行内 Widget/FormField 配置继续兼容。源码搜索到的行内使用包含旧 Widget Gallery 数据和回归夹具。[全量分组及样本台账](playground-coverage.md#fixture-inventory) · [目录目的地和组成](playground-coverage.md#production-inventory-and-static-examples)

| 旧目的地或样本 | 新归属与保留依据 | 旧地址 |
| --- | --- | --- |
| 普通账户 ID、Matrix ID、头像与 Hero 同页 | 账户 Hero Cell 保留导航、长 ID 只读和坏图回退。普通读值、复制和头像预览由对应控件页承载。 | `account-details` 与 `layer=profile` 保留 |
| 两个默认昵称 | 默认、带编辑说明、校验及失败重试分组。Form Input 的提交边界独立。 | `edit-nickname` 进入 Text |
| 音量与提醒 | Slider/Range Slider 的拖动、步长、边界与失败重试，确认型选择归 Picker。 | `volume-preset` 含子查询进入 Slider |
| 通知设置 | Switch 对照基本状态、说明与管理权限，保留真实等待和回退。 | `notification-settings` 进入 Switch |
| 提醒偏好 | Picker 验证暂选、取消与确认，ActionSheet 验证立即生效。 | `alert-preferences` 含子查询进入 Picker |
| 通知对象 | 独立 RadioCell 与 CheckboxCell 共享页面组件。内联布尔由 Checkbox，布尔表单由 FormField 承载。 | `choose-recipients` 默认和 `choose=multi` 到多选，`choose=single` 到单选，`edit=devices` 到 Checkbox FormField |
| 三色 ColorPicker | 三个固定色以 Radio 表达选中态。自由色板保留预设显示或隐藏的配置，HEX 输入有独立格式校验。 | ColorPicker 原控件地址保留 |
| 注册资料、创建房间、成员管理 | 多字段提交、业务 Dialog 与权限、成员侧滑和危险确认仍有不同的流程契约。 | 三个 workflow 地址保留 |
| 房间简介编辑 | Textarea Widget 写入与 Form 子 Sheet 只存草稿的两种边界。 | `edit-description` 进入 Textarea |

## 导航与可用性矩阵

| 操作 | 历史和视觉 | 验证范围 |
| --- | --- | --- |
| 设置、调试、目录和真实子页 | push，入场 page-forward，离场 inert。Back 与浏览器 Back 走 page-back。 | 浏览器专项记录位置 3→4→5→6，实测双方向 transform 与 Forward，另有 Navbar/List/成员回归。 |
| 旧书签、直接打开、切换分段、根 tab | canonicalize 使用 replace，分段原地切换。 | 浏览器断言旧音量书签无滑动样式，分段切换 entry 不变，原应用转场回归覆盖 tab。 |
| Dialog、Sheet、ActionSheet 与 workflow 子层 | 只有原生弹层运动。工作流 owner 保留本页状态。 | 第一轮 Sheet 浏览器 Back、表单放弃保护和成员确认回归。系统级返回手势仍需真机。 |
| 已选有效、已选禁用、空值、失效历史值 | 按原始值解析，不自动写入。合法选项允许用户重新选择。 | 值契约单测，空 Radio、历史 Picker、保存值回显浏览器场景。 |
| 平级、缺列、深层树、全不可用命令 | 检查可用选项、完整列或合法分支。关闭空弹层、恢复入口。 | 动态浏览器夹具覆盖 Widget 和 Form 的平级、轮盘、层级和菜单。 |
| 日期范围、Duration、自由调色板与 Search | 日期按配置判定，Duration 两列需可用，空辅助色板仍能自由选色。过滤无结果可清空恢复。 | 配置、日历、色板、无搜索结果用例。边界和各输入组合的全面设备复验待完成。 |

## 窄屏长文本复测

320×568 px、英文暗色和 200% 字号检查了 Cascader、TreeSelect、ColorPicker 与 Calendar 的整块面板。TreeSelect 左右列保持独立，长标签折行，底部确认完整可见。完整色板的色值和预设位于滚动区，确认与取消保持可点击。实际滚动到日历最后一天，确认仍完整可见。430×932 px 的四种面板也通过同一视口断言。[320px 级联](product-review-round-2-evidence/320-en-dark-200/cascader.png) · [320px 树形](product-review-round-2-evidence/320-en-dark-200/tree-select.png) · [320px 色板](product-review-round-2-evidence/320-en-dark-200/color-picker.png) · [320px 日历](product-review-round-2-evidence/320-en-dark-200/calendar.png) · [430px 日历](product-review-round-2-evidence/430-en-light/calendar.png)

## 第一轮回归与交付状态

第一轮专项保留了说明 Card、隐私摘要、状态点、零 Badge、Hero 完整 ID、Dialog 字号与错误位置、取消还焦、Textarea 可编辑区和计数、旧昵称与简介书签、注册防重及表单草稿。第二轮调整的连续白色 Sheet 同时改变了历史 R1 几何检查，保留内容区域、留白和真实可编辑高度断言。[第一轮专项](../../e2e/cdp-reference/cdp-product-review-round-1.spec.ts)

| 门禁 | 运行结果 |
| --- | --- |
| `npm run cdp:e2e -- --workers=6` | 最终同一轮 Chromium 176 项通过，包含 7 项第一轮专项、11 项第二轮专项及两次目录遍历 |
| `npm run cdp:test` | 465 项通过 |
| `npm run cdp:check` | 类型与 CDP 依赖边界检查通过 |
| `npm run cdp:docs`、`npm run cdp:docs:check` | 生成并校验 Widget Catalog 和 Playground 覆盖台账 |
| `npm run test:unit -- --run` | 768 项通过，包含 CDP 单测 |
| `npm run build` | Vite 与应用类型检查通过 |
| 原应用转场回归 | Chromium 的页面前进、返回、Tab instant 与设置 ActionSheet 动画共 2 项通过 |
| `git diff --check` | 通过 |

前期回归显露了旧测试依赖退役入口、原行内分段和旧字号几何的问题，已将相应断言迁到当前控件页。一次并行测试运行出现本机登录表单加载超时，另见 Chromium 的 `ERR_NETWORK_CHANGED` 和 ResizeObserver 通知。后续浏览器门禁使用独立测试端口与证据目录。

已测环境为 Chromium，主视口 390×844，补测 320×568、430×932、英文、暗色与 200% 字号。触摸、粘贴和组合输入证据包含浏览器模拟。实体设备软键盘、系统级返回手势、Safari、物理触摸和读屏尚待实测。色板的自由定位使用锁定版本的原生指针交互，键盘覆盖预设与操作按钮。

交付停在原控件展示入口的集中产品复审。以上截图与测量为复审候选。
