# TDesign Mobile Vue 1.17.2 核验

## Unified composition audit · TDesign Mobile Vue 1.17.2

The locked package and application tests establish the following API behavior. [TDesign Mobile Vue overview](https://tdesign.tencent.com/mobile-vue/overview)

| API | Locked package evidence and CDP use |
|---|---|
| Cell | `es/cell/cell.mjs` renders description content only for a nonempty result. CDP provides text through the prop and structured controls through the supported description slot. |
| Input | `es/input/type.d.ts` defines `borderless`, `type="number"`, and `inputmode`. `es/input/input.mjs` renders the password icon unconditionally for `type="password"` and handles it through click. CDP uses a native password input and a keyboard-operable button gated by `allowReveal`. |
| Sheet | Popup supports bottom placement and opened/close events. CDP owns resizable height, safe area, Escape, focus containment and restoration. The Form field owns the multiline draft. |
| Search | `es/search/search.mjs` renders an internal search input and a pointer-only clear affordance. CDP attaches an accessible input name and keyboard activation to the native affordance. Remote queries use the existing List AbortSignal, pagination and retry. |
| Slider | `es/slider/type.d.ts` defines `label` and `showExtremeValue`. CDP sets both to false and renders live value text in the Cell note. |
| Radio and Checkbox | `es/radio/type.d.ts` accepts `icon="circle"`; `es/checkbox/type.d.ts` accepts `icon="rectangle"`. CDP uses native components inline. Standalone Widget groups retain confirm/cancel semantics. |
| Badge and Avatar | `es/badge/type.d.ts` exposes `count`, `maxCount`, `showZero`, and dots. `es/avatar/type.d.ts` exposes `badgeProps`. CDP applies these to typed placements. |

Earlier reviews below document historical composition decisions. The unified SPEC governs current behavior.


## 1.0 基线发现

未修订的 1.0 G0 为 `BLOCKED_SPEC_CHANGE_REQUIRED`。基线和安装包均为 `tdesign-mobile-vue@1.17.2`，以 lockfile、安装包的 `es/index.d.ts`、`es/index.mjs`、组件声明和运行时代码为依据。探针使用 Chromium 加载安装包。基线设置探针走正常路由、演示登录和真实 DOM。探针成功表示复现结果与断言一致。

### 需要批准的最小修订

| 条款 | 可复核事实 | 待批准修订 |
|---|---|---|
| §5.1、A14 `readonly-collapse` | `es/collapse/collapse-panel.mjs:120–143` 总是渲染一个 TDesign Cell，把 `header` TNode 放进这个 Cell 的 title。Chromium 探针传入一个 Cell 后测得一个外层 Cell，原生折叠仍由外层 Cell 触发。给 header 使用共用 CdpCell 会固定形成两层 Cell，两套标题容器。 | 允许 CollapsePanel 原生内置 Cell 作为该 kind 唯一标题 Cell，CDP 只提供封闭的标题、说明、图标和值投影，明确给 §4.1 的统一 CdpCell 规则这一特例。 |
| §5.2、§6.1、A13/A15 `time-picker` | `es/date-time-picker/type.d.ts:27–29` 的 `DateTimePickerMode = TimeModeValues \| Array<TimeModeValues>` 不接受 null。严格 tsc 实测 TS2322。运行时 `es/date-time-picker/shared.mjs:12–34` 恰好支持跳过 null，浏览器实测两列并确认 `10:30`。 | 明确允许在 CDP 内对照已验证行为，仅为 `mode` 声明一次接受此精确元组的局部类型修正，或由维护者批准改用包含修正声明的依赖版本。当前仍使用 1.17.2。 |
| §5.5 选择器完整性 | `es/index.mjs:68` 导出独立的 `CheckTag`，`es/tag/type.d.ts` 声明 `checked` 和 `onChange(boolean)`。Chromium 点击实测提交 `true`。它既未列入白名单，也未在 §5.5 排除。 | 在 §5.5 明确排除 CheckTag，保持 51/24 白名单及现有控件组合。 |
| §8.1、A18 语言 | `src/settings.ts:142–152` 明确使用 `presentation: 'sheet'`，`SettingsChoice.vue:2` 的原生 ActionSheet 在选中时写入。Chromium 实测从 `/setting` 打开该 ActionSheet，选择 English 后立即切换并持久化。主题也使用 ActionSheet，与 SPEC 一致。 | 维护者批准语言值改为 Picker 确认后立即切换，或将 §8.1 的语言映射改为 `action-sheet` 以保留选中即写入。 |
| §8.1、§8.2、A18 About 许可 | `LicensingLinks.vue:3–4,24–29` 有许可证文本及免责声明行，`scripts/licensing-vite.mts:24–31` 将预览构建 source 置为 null。Chromium 实测预览说明可见且无链接，其他三项分别提供有效链接。§8.1 仅列许可链接为 `external-link`，§5.3 要求该 kind 有 http/https URL。 | 显式将许可证文本/免责声明和预览版无 URL 的来源说明映射到已有 `readonly`，有 URL 的四项保持 `external-link`。 |
| §5.3、§8.1、A18 Home 账户入口 | `HomePage.vue:12–16` 在账户导航行显示现有昵称、Matrix ID 和 TDesign Avatar。Chromium 实测头像与导航同一行。§8.1 只允许 `navigation`，§5.3 唯一组合仅 Cell arrow + Router adapter。 | 明确批准对 `navigation` 的头像配置扩展，或者明确批准 Home 保留该条既有入口，保持其头像和原路由。 |

### 已记录的适配风险

- SwipeCell 原生 `touchcancel` 与 `touchend` 走同一路径。Chromium 越过阈值后发送取消，原生打开右侧面板，动作调用数为 0。声明仅有 `opened`、`onChange`、`onDragstart`、`onDragend` 等，源码关闭时向 `onChange` 传 `undefined`，声明签名仅 string。没有 `fullSwipe` 配置，源码的拖动结束仅打开/关闭，按钮动作由点击触发。继续实现时需验证利用原生 `opened` 配合标准触摸取消事件严格关闭的可行性。证据为 `es/swipe-cell/type.d.ts:2–16`、`swipe-cell.mjs:151–165,255–333`、`useSwipe.mjs:89–112`。
- Navbar 原生右侧 TNode 里放语义按钮，Enter、Space 各触发一次原生右区 click。原生左区 DOM 为无 tab stop、无 role 的 div，须使用 §2 允许的最小语义增强，验证返回键、焦点及名称。证据为 `es/navbar/type.d.ts:2–17`、`navbar.mjs:49–94`。
- List 的原生 `load-more` 只在 `asyncLoading === 'load-more'` 时发出。自定义错误 TNode 不会触发该事件，重试动作须在规范允许的原生自定义提示中调用同一重试逻辑。探针外层 List 滚动会通知两个内层 List，滚动未触发分页，点击两个内层 footer 计数分别为 1 和 2。证据为 `es/list/type.d.ts`、`list.mjs:60–110`。
- CellGroup 声明有 title、bordered、theme，未声明 description。原生读取内部标题区，可核实内建固定分组文案渲染方式。FormItem 自身没有 disabled/readonly props，Form 有整体属性，逐字段需用已批准控件对应的能力。有箭头的 FormItem 需实测交互、键盘和事件路由。
- 安装包不含源代码 demo。上游 Dialog 示例中默认区放 Input，带描述版本的段落在 Input 前，间距 8/16px、输入顶部和底部 padding 12px、圆角 6px，使用页面背景 token。1.17.2 本地声明支持这些 Dialog/Input API，示例的视觉/DOM 对照留到 A12。 [TDesign Dialog 组件](https://tdesign.tencent.com/mobile-vue/components/dialog) [官方输入示例](https://github.com/Tencent/tdesign-mobile-vue/blob/develop/src/dialog/demos/input.vue)

## 封闭组合的 API 核查范围

文件路径以 `node_modules/tdesign-mobile-vue/es/` 为根，以下目录名指其中的 `type.d.ts` 及对应实现。此表覆盖 SPEC 的 51 个 Widget 和 24 个 FormField 依赖。核对了导出和可用声明。运行时证据列明确标注探针范围，未列为实测的业务交互仍待完整验收。

| SPEC 类别与 kind | 锁定组件与接口 | 运行时证据 |
|---|---|---|
| Layout、Skeleton、初次失败/重试 | `navbar` leftArrow/title/titleMaxLength/right/onLeftClick/onRightClick，`list` asyncLoading/onLoadMore/onScroll，`cell` title/description/note/leftIcon/rightIcon/arrow；CellGroup title/theme/bordered；`skeleton` rowCol、loading、animation；`empty`、`result`、`loading`、`button` | Navbar 右侧键盘、嵌套 List 与两次独立 click 路由实测。六种 Skeleton 和布局匹配未运行。 |
| Widget `readonly`、`readonly-multiline`、`readonly-collapse`、`copy-text`、`secret`、`status`、`tag`、`avatar` | `cell` note/description；`collapse` Collapse/CollapsePanel header、expandIcon、value/onChange；`icon` name；`badge` dot/color；`tag` theme；`avatar` image | Collapse 的双 Cell 冲突已复现。其余组合和业务场景待验。 |
| Widget `text`、`textarea`、`password`、`number` | `dialog` visible/confirmBtn/cancelBtn/closeOnOverlayClick/onConfirm/onCancel；`input` type 支持 number/password、maxlength/value/onChange；`textarea` value/maxlength/onChange | 原生 Dialog 组合的 CDP 确认、取消与错误待验。 |
| Widget `stepper`、`switch`、`checkbox`、`radio-group`、`checkbox-group` | `stepper` value/onChange；`switch` value/onChange；`checkbox` checked/onChange 与 CheckboxGroup value/onChange；`radio` RadioGroup value/onChange；`popup` placement/visible、`button` | 实际 CDP 写入时序待验。 |
| Widget `action-sheet`、`picker`、`cascader`、`tree-select`、`segmented` | `action-sheet` items/visible/onSelected；`picker` columns/value/onConfirm/onCancel；`cascader` value 为末级标量，onChange 同时给出 selectedOptions；`tree-select` 支持 path 值和 level；`segmented` 支持 string/number 选项及 onChange | 旧设置主题/语言 ActionSheet 实测。CDP 选项动态变化、类型适配与取消待验。 |
| Widget `slider`、`range-slider`、`rate`、`color-picker` | `slider` range、onChange、onDragstart、onDragend。点击轨道走 onChange，手势单次写入需分别验证；`rate` value/onChange；`color-picker` 字符串 value/onChange | CDP 触发次数和 Popup 确认待验。 |
| Widget `calendar`、`date-range`、`date-picker`、`time-picker`、`datetime-picker` | `calendar` single/range、Date/number 或数组、onConfirm；`date-time-picker` format/mode/onConfirm/onCancel | DateTimePicker 三种模式实测 3/2/5 列，time-only 类型冲突已复现。Calendar 单选/范围和时区绑定待验。 |
| Widget `duration`、`file-picker`、`file-upload`、`image-upload`、`avatar-upload` | `picker` 多列；浏览器固有 `input[type=file]`；`upload` autoUpload/max/accept/sizeLimit/onChange/onSelectChange/`UploadFile.raw`；`image-viewer` images/visible；`avatar` | `upload/hooks/useUpload.mjs` 明确区分自动上传和等待队列。文件取消、确认、预览和网络请求数待验。 |
| Widget `navigation`、`external-link`、`action`、`action-menu`、`confirm-action`、`danger-action`、`download`、`share` | `cell` arrow/onClick；`icon` name；`action-sheet` onSelected；`dialog` confirmBtn ButtonProps；Router / 浏览器 adapter | 基线 Home 账户、About 许可实测。CDP action、禁止协议及剪贴板外浏览器能力待验。 |
| Widget `swipe-navigation`、`swipe-avatar`、`swipe-status`、`swipe-action`、`swipe-form-page` | `swipe-cell` right TNode/disabled/opened/onChange/onDragstart/onDragend，原生 `button`，Cell 共用 | 原生 touchcancel 和零动作已复现。闭合像素对齐和键盘等价操作未验证。 |
| Widget `form-dialog`、`form-page`、`swipe-form-page` 及独立 form block | `form` data/rules/onSubmit，实例 submit/validate/setValidateMessage/reset；FormItem label/name/help/rules/arrow | Form 实例方法存在，浏览器调用 submit 触发一次，服务错误以原生字段信息显示。完整表单入口、dirty 和异步验证待验。 |
| FormField `text`、`textarea`、`password`、`number`、`stepper`、`switch`、`checkbox`、`radio-group`、`checkbox-group` | FormItem 加相应控件，RadioGroup/CheckboxGroup 使用原生 group | 仅 Form + 原生 Input 的实例探针，逐项待验。 |
| FormField `picker`、`cascader`、`tree-select`、`calendar`、`date-range`、`date-picker`、`time-picker`、`datetime-picker`、`color-picker` | FormItem arrow 加上述已登记原生选择器，Picker 和 DateTimePicker 的底部容器为 `popup` | FormItem 选择器组合及 draft 隔离待验，time-only 同样有类型冲突。 |
| FormField `slider`、`range-slider`、`rate`、`segmented`、`upload`、`readonly` | FormItem 加相应原生控件或纯文本，Upload autoUpload=false | 交互与值往返待验。 |

选择器额外核对了 `DropdownMenu/DropdownItem`、`Tabs/TabPanel`、`SideBar/SideBarItem`、`TabBar/TabBarItem`、`Indexes`、`Search`、`Swiper` 的原生导出，均按 §5.5 排除。`CheckTag` 的排除需显式批准。

## 复现

在仓库根目录执行 `node docs/cdp/evidence/probe-native.mjs` 和 `node docs/cdp/evidence/probe-settings.mjs`。两者使用无头 Chromium 和本机 Vite。严格类型复现执行：

```sh
node_modules/.bin/tsc --ignoreConfig --strict --noEmit --skipLibCheck --module esnext --moduleResolution bundler docs/cdp/evidence/probe-time-mode.ts
```

类型探针预期返回退出码 2 并打印 TS2322。它放在正式类型检查的包含目录之外，未修改包声明或编译器配置。原始日志和回归命令结果见 [验收报告](acceptance-report.md)。

## 1.1 维护者批准与 G0 复验

维护者于 2026-12-11 批准审计中的最小修订。上文保留 1.0 冲突和负向复现。生效规范是 [1.1](CDP-Unification-SPEC.md)。

| 原冲突 | 1.1 决定和核对结果 |
|---|---|
| Collapse 原生标题 | `probe-native.mjs` 同时复现旧组合双 Cell 和批准组合单 Cell，点击后原生折叠状态变为展开。 |
| TimePicker 类型 | 原生时分列和确认结果均复验。`probe-approved-time-mode.ts` 通过严格 TypeScript 检查，补充的元组仅用于 DateTimePicker 内部适配器，不修改库声明。 |
| CheckTag | 实测布尔切换，1.1 现已明确排除。 |
| 语言、许可与账户 | 1.1 明确批准语言 Picker 确认后保存、带 URL 的许可使用 external-link、其余许可文案使用 readonly、Home 账户保留 Avatar。现有路由和 bindings 已记录，迁移及回归在 G4。 |

重跑证据位于 `artifacts/cdp/g0-revalidation/`。MCR 分支和浏览器范围编入 1.1。Chrome 159.0.8154.6 无头启动成功，独立发现通用 115、MCR UI 98、MCR 通用回归 87、IA 8、PWA 1 个用例。其余验收检查继续使用原独立场景与阈值，完整执行在 G5。

## 实现后的核验

- 原生组件声明与实际执行分别由 `cdp:check`、`probe-native.mjs`、`probe-approved-time-mode.ts` 及 CDP 组件、Playground 浏览器用例核验。保持安装包 1.17.2 与 lockfile 不变。
- Dialog 的 `dialog.mjs` 仅接收固定原生标题及按钮配置，默认内容区按已审核示例放 Input 与可选段落。无描述和带描述的参考 DOM 与 CDP 执行结果见浏览器 `matches the native input Dialog example with and without a description`。
- ActionSheet 原生 `ActionSheetItem.suffixIcon` 显示已选择值，业务选择仍只提交标量。Popover 撤销和 Picker 取消保留原 binding。ColorPicker 返回颜色字符串，原生 swatch 实测返回 RGB，编辑器无需重新编码。
- Upload 使用 `autoUpload=false`、`UploadFile.raw`、`onValidate` 与 `sizeLimit`。原生选择和本地预览不会触发上传服务，ImageViewer 关闭及取消会释放不再使用的对象 URL。Avatar 上传拒绝非图片。测试使用本地文件。
- SwipeCell 的触摸取消通过标准 DOM 事件与原生 opened 状态关闭右栏。已关闭的操作使用 inert 隔离，ContextMenu 或 Shift+F10 进入同一 action ID 的菜单。静态与浏览器证据见 [验收报告](acceptance-report.md)。
- 原生 Calendar 和 Cascader 的 title TNode 由内部渲染器创建，用于定位实际弹层和提供键盘、焦点、可访问名称增强。业务仍仅提供文字和闭合的配置。原生 Radio/Checkbox 仍负责实际选择。
- `es/form/type.d.ts:134–138` 声明了自定义 validator 的可选表单上下文，`es/form/form-model.mjs:1108–1110` 实际只传字段值。CDP 在原生规则函数中补入当前草稿及字段名，仍由原生 Form 执行校验和显示错误。组件用例和无头 Chromium 均实测关联字段验证失败、修正及成功提交。
- `es/slider/slider.mjs` 在原生拖动结束和轨道 click 上分别派发事件，鼠标释放可同时产生两者。CDP 仅拦截已处理拖动的后继 click，保留正常轨道点击。Slider 和 RangeSlider 的实测绑定计数在拖动中为 0，释放后为 1。

## 1.2 展示调整复验

- `es/cell/type.d.ts` 声明 CellGroup 的 `theme: 'default' | 'card'` 和字符串 `title`，以及 Cell 的 `image`、`title` 和 `note` 内容接口。Playground 浏览器用例实测设置和 SwipeCell 的原生卡片、原生标题，以及右侧 Avatar 和标题后的 Tag。
- `es/popup/type.d.ts` 声明 `placement: 'bottom'`、`visible`、`onClose` 和打开完成事件。Textarea 使用原生 Popup 与 Textarea，视口内高度由 Sheet 控制。无头 Chromium 实测默认高度、拖至全高及确认保存。
- `es/toast/type.d.ts` 声明 `message`、`theme` 和 `duration`。CDP 通过应用现有 Toast 接口提交简短成功消息。List 错误恢复和成功反馈通过实际 DOM 验证。

## 1.3 列表与 Cell 展示复验

- `es/list/type.d.ts` 的 `onScroll(bottomDistance, scrollTop)` 提供主滚动容器的偏移，`es/list/list.mjs` 的 `onLoadMore` 仅响应原生手动加载控件。CDP 使用前者加上各区块的尾部位置做自动分页，手动示例继续使用后者。
- `es/empty/type.d.ts` 与 `es/empty/empty.mjs` 确认 `icon`、`description` 和 `action` 的原生 Empty 结构。首次、分页和重试失败均使用同一 Empty 结构。成功空态只显示图标和文案。
- `es/cell/type.d.ts` 确认 `align="middle"`、`leftIcon`、`image`、`title` 和 `note`。Cell 的 flex 容器在无说明的右侧头像行对齐标题与头像。两种多标签模式均使用原生 Tag，外层布局负责换行。
- `es/pull-down-refresh/type.d.ts` 提供受控 `value`、`onRefresh` 和高度参数。锁定版在滚动容器顶部处理触摸拖动和回弹。无头 Chromium 实测释放阈值、顶部加载提示和两个独立区块从第一页重新读取。
- `es/navbar/navbar.mjs` 的 `leftArrow` 控制左箭头，禁用后原生仍保留空的左侧容器。Home 的 CDP Navbar 同时省略该容器的返回按钮语义。右侧原生 TNode 按钮以 TDesign Loading 显示待完成状态。
- 初始错误通过 `Empty.description`、`Empty.icon` 和 `Empty.action` 保留原生间距。分页错误通过 List 的 `asyncLoading` TNode 呈现原生文字 Button。

### 控件展示与等待反馈

- `es/loading/icon/gradient.mjs` 的原生环形指示由 SVG `foreignObject` 绘制。应用保留 native Loading 及按钮状态，用 TDesign `LoadingIcon` 图形为默认环形指示提供一致的颜色和动画。Navbar 和 ActionSheet 的内部 TNode 直接使用图标组件。
- 锁定版 Picker 的 `confirmBtn` 接受布尔值或字符串。保存时保留原生确认区和可访问名称，在原位置显示加载图标并屏蔽重复操作。ActionSheet 的 `suffixIcon` 支持 TNode，可以在刚选中的项目上显示加载图标。
- `es/dialog/type.d.ts` 的 `content` 支持 TNode。文本编辑器用该属性传入原生 Input 和说明区。写入失败和校验失败沿用说明区的布局，仅改变提示色。
- `Checkbox.icon="rectangle"`、`Rate.placement=""`、`Textarea.maxlength/indicator`、`ColorPicker.swatchColors` 和 `DateTimePicker.format` 均在 1.17.2 声明和实现中核对。

## 纯时间模式边界复验

Playground 重构基线为 `fb319d1afef199bc4d4c34e49413a7253ef37587`，锁定 TDesign Mobile Vue 1.17.2。Chromium 在同一天设置 09:15 和 11:45 为边界。日期时间模式只生成 9、10、11 三个小时选项。纯时间模式仍生成 0 至 23 的全部小时，初始 08:00 可以实际确认。

安装包 `es/date-time-picker/date-time-picker.mjs` 在纯时间模式跳过 `rationalize` 的上下限比较，并采用完整的小时和分钟范围。`CdpDateTime.ts` 将 `start/end` 传给原生组件。维护者于 2026-12-16 确认专项 §4.3 验收纯时间的自然边界 00:00–23:59，日期和日期时间继续验收配置边界。Widget、FormField、适配器和依赖均保持原契约。
