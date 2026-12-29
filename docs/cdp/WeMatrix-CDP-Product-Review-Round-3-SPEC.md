# WeMatrix CDP 第三轮产品评审整改 SPEC

- 日期：2026-12-28
- 目标仓库：peterisdev42/WeMatrix，main
- 已审查基线：`2725d035d8eae33604072dc3821fe2b397ba1f45`。执行前获取最新 main，记录实际 HEAD、差异及工作树，不回退后续合理改动。
- TDesign Mobile Vue：项目锁定的 1.17.2；本轮不升级依赖。
- 唯一评审入口：设置 → 调试 → 控件展示（`/setting/debug/widgets`）。
- 性质：第三轮实施及验收契约，不是完成报告。目标是修复公共布局和组合规则、整理演示入口，不是再做一套 CDP，也不是开始生产业务迁移。
- 范围：用户先前 Navbar 对齐及 Reset 动画反馈（R3-00A/B），接下来的 13 条有效反馈（R3-01～13，末尾空白第 14 条不作需求），以及上一轮独立核查的三项补充（R3-A/B/C）。原始图共 16 张，索引见附录 A。

## 0. 执行原则及决策优先级

1. 开始前读仓库根及 src/cdp 下 AGENTS.md、CDP Design System、Component Specifications、Reference Playground Integration、前两轮 Product Review SPEC 与报告，尤其 `docs/cdp/product-review-round-2.md`。本 SPEC 对**明确变化**优先，其他历史规则保持。发现旧规范冲突需同步修订，不得在 AGENTS 和正式规范留下互相矛盾的条款。
2. CDP 是配置驱动的可预测 UI/交互系统。优先改 shared renderer / schema / composable / layout，而非在 Playground 某个路径和固定 fixture 上拼 CSS、修图。样本必须调用与真实业务相同的渲染与状态实现。组件命名以当前源码为准；不创建重复实现来逃避维护既有路径。
3. 所有普通业务 Cell、SwipeCell 内 Cell、FormItem 行、选择列表均为原生 Card CellGroup 语义；不通过单独矩形模拟。控件在 Cell 内按适宜布局组织。例外明确为：Navbar、页面顶部 Search/Segmented 工具区、Popup 自身 header/footer、原生面板内部、独立 List 加载/空状态，以及**新的 ColorPicker Sheet 内部模式 Segmented**。例外不能成为去掉 Card 的理由。
4. TDesign props/API 优先，能用原生属性不用 slot；组件没有对应能力时才扩展，记录理由及最小适配范围。检查实际锁定版本的原生 Demo DOM、计算样式、交互，不直接改 node_modules，不引入另一套 UI。
5. **技术实现不得依赖截图尺寸、样本文案、固定路由 ID、截图模式或测试环境特例。** UI 风格由语义及原生 token 驱动，不以强制所有控件使用同一视觉尺寸为由破坏原生控件特性。
6. 本轮保留 Widget/Field 能力及已有有效用例；去重是 Playground 信息架构调整，不是删除业务 API、状态或回归测试。兼容旧直接地址时用 replace/路由规范化指向唯一 canonical 演示，不另保留第二份渲染树。
7. 不变约定：整行交互；禁用、只读、无可选项时移除误导性箭头/图标；所有业务数据录入保持 change + 300ms 防抖、错误持续至验证通过、提交 flush；只在真正提交区域 Loading；网络/普通错误 Toast，需用户处理业务错误 Dialog；TextArea 永远由 Sheet 编辑，白色连续编辑表面及限字计数；Card 分隔线及行间距遵循原生结构。
8. 上轮已证明或报告的行为不代表本轮天然通过；新增测试必须证明实测，不能只做静态源码断言。用户下一步仍会人工产品评审，不冻结基准、不新建独立 reference 入口、不进行 MCR 或其它生产页面的批量迁移、不发布。

## 1. 依据及源码核查线索

执行者先以最新 HEAD 验证这些线索，而不是将推测当成已经证明的根因。

| 领域 | 优先检查（路径以当前项目为准） |
|---|---|
| Navbar | CdpNavbarView、CdpNavbarAction、Sheet header、实际 TDesign Button/Navbar DOM、Workflow Navbar 变体 |
| 栈 / Reset | src/router/index.ts、App.vue、WorkflowPageTransition、PlaygroundPage 的 reset handler 与页面 key、query adapter |
| Error / Password / Form | CdpFieldInput、CdpTextDialog、CdpTextareaForm、CdpForm、CdpFormField、CdpWidgetRenderer、field-validation、form feedback、service/adapter |
| Cell / SwipeCell | CdpCell、CdpWidgetRow、CdpGroup、FormField、原生 workflow Cell/CellGroup、头像/隐私/状态分支 |
| List / Search / Segmented | CdpList、CdpSegmentedBar、List block、member-list、remote empty/loading adapter、SelectionSample 等 |
| Color / Selection | CdpSelector、choices/config/registry、独立单/多选 renderer、TreeSelect |
| Upload | 文件选择/上传/头像 renderer、media adapter、Upload Sheet、配置/值类型、旧 W33–W36 |
| Playground | control-showcases、widget-fixtures、workflow-catalog、FormField 样例、目录、路由别名、i18n |

已核实的官方参考（按 tag 1.17.2；项目内实际锁定包再核对一次）：

- [Navbar props](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/navbar/props.ts)、[Button props](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/button/props.ts)：Navbar left/right TNode，Button 支持 icon、shape、variant、theme、disabled、loading。优先渲染两侧同类 Button，而非自定义 SVG 点击容器。
- [Input 实现](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/input/input.tsx)：type=password 自带 BrowseIcon/BrowseOffIcon 及点击切换；原生眼睛的键盘与权限语义仍须验证，当前 CDP 有相应适配。不得为了“原生”而造成可访问性回退。
- [Cell 实现](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/cell/cell.tsx)：title/description 为左标题区、note 为摘要区、arrow/rightIcon 为右区，align 作用于右区。优先原生组合，检查实际 line box，而非仅设 align=top/middle。
- [List props](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/list/props.ts)、[List 实现](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/list/list.tsx)：asyncLoading 原生字符串状态为 loading、load-more；支持自定义 TNode。没有专门 error 外观；自定义 retry 必须有实际事件，不能假定原生 wrapper 对 error 会触发 load-more。
- [ColorPicker props](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/color-picker/props.ts)、[ColorPicker 实现](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/color-picker/color-picker.tsx)：type=multiple 是完整调色板，format 支持 RGB/RGBA/HEX/HEX8 等；面板内部的格式与分量展示是 div，不是可编辑 Input；无需将其改成私有 input hack。用 CDP 新的模式切换组合。
- [Upload](https://github.com/Tencent/tdesign-mobile-vue/tree/1.17.2/src/upload)、[Search](https://github.com/Tencent/tdesign-mobile-vue/tree/1.17.2/src/search)、[Popup](https://github.com/Tencent/tdesign-mobile-vue/tree/1.17.2/src/popup)、[Form](https://github.com/Tencent/tdesign-mobile-vue/tree/1.17.2/src/form)：复核官方 demos、props 和原生样式后选择能力；不要编造不存在的拖拽/展开/错误 props。

## 2. R3-00A Navbar 右侧 Icon Button 垂直对齐

截图 N 中 Reset icon 明显低于左侧返回 icon。修复必须覆盖共享 Navbar，而非仅 Textarea 的 demo。

- Navbar 主行按统一高度，左和右 icon Button 使用同一 size/shape/variant/theme=default、padding 和 align-items；左右 glyph 同等视觉尺寸且点击目标一致。原生 Button icon API 优先，检查 icon 有没有被当作文字 inline baseline、slot 额外 wrapper 或受不同 line-height 影响。
- Navbar 左/右 icon 中心与主行中心对齐；左右保持原生水平内边距，不能为了视觉对齐使用 margin-top、translateY、绝对 top 数字、单独微调某个 SVG。文字型确认/保存保持既有语义色和原生按钮外观，正常 icon 同返回 icon 颜色；disabled 状态原生浅灰，loading 使用整个 Button 的 loading 属性、保持占位位置不抖动。
- Navbar 标题真正居中，不随右边按钮宽度变动挪位置。窄屏、长标题不遮住按钮。
- 复用到普通页面、Hero/详情、独立选择页、Form、Textarea Sheet、具 Navbar 交互的半/全屏 Sheet；原生 Popup 内专用 header 不强改成普通 Navbar，但应遵循自己的原生布局。
- 测量 320/390/430px，在正常 font-size、暗色和大字体下，比较左右按钮外盒中心、图标可见中心与主行中心（同尺寸/同类型 icon 的目标差≤1 CSS px，可记录正常渲染舍入）；视觉检查不同图标光学重心。按钮 focus、press、disabled、Loading，键盘及触控无重复执行。

## 3. R3-00B Reset 不发生页面过渡

Reset 不是 Back，也不是重新进入页面。用户在 Textarea 点恢复箭头观察到类似返回动画，真实根因需在运行中记录（router navigation event、transition name、history entry id、组件 key / mount）。

| 行为 | history | 页面过渡 |
| --- | --- | --- |
| 真实独立页面 push | 加一条 | forward |
| 返回真实前页 pop | 减一条 | back |
| 浏览器 Forward 到历史下一页 | 实际 forward | forward |
| replace（含兼容地址、同一页面 URL 状态替换） | 不增加 | 无 slide、无伪 back、无 fade |
| Reset / Refresh / 当前页筛选 / 分段 / 输入 / 当前页 Save | 保持当前条目 | 无页面级过渡 |
| Save 且产品语义返回上页 | 真 pop | back |
| 同页打开/关闭 Dialog/Sheet/Picker | 遵循既定弹层历史 | 仅原生 Overlay/Popup 动画，无全页过渡 |

具体：
- 可直接重置当前样本的值/草稿/局部错误/模拟请求状态及相关 validator generation，而不走路由；保留页面实例、history id 和父导航关系。必要的地址规范化才 replace，不能生成虚假 pop 或错误根据 route key/direction 分类。
- 重置取消在途定时器、作废迟到响应；不能在后台重复提交、无意关闭/重开弹层。样本 reset 为显式恢复 fixture，非生产页面任意销毁用户稿；已有未保存离开策略保持。
- 重置后回到默认值，正确恢复可操作状态；用户后续点击真正返回仍回到目录一次，不跳错页面；滚动尽量保留（若已有产品明示 reset scroll 行为，记录，不引入栈变化）。
- 必须实测 reset（连续两次、等待态/错误修复后、已编辑值、长列表滚动）、replace、push/back/browser Forward、deep link 无父 fallback、独立选择、Form、路由弹层；对比实际动画帧、transform/opacity、transition 事件、history entries、mount/unmount 与业务请求。不能仅断言 class name 或 duration=0，不能关闭整个项目导航动画掩盖 bug。

## 4. R3-01 写入/提交错误反馈

图 1 的“示例写入失败”处于全高 Textarea 最底部，太难发现。这不是字段格式不合法的错误。明确错误分类，复用统一分类/反馈入口；不能让各 renderer 自己猜。

| 错误 | 展示 | 行为 |
| --- | --- | --- |
| 字段 required/格式/范围/关联校验失败 | 原生 FormItem/Input/Textarea 相关错误区，一处 | 持续 change+debounce，直到最新值合法；非法提交零请求 |
| 明确绑定某字段的服务端拒绝（如名称占用） | 对应字段原生错误；必要情况下根据业务提供详情 | 不将本地输入当作服务端已通过；允许修正重试 |
| 网络错误、普通可重试写入、提交失败（图 1） | TDesign Toast，简短可理解；无需占用 editor 底部 | 保留草稿/编辑层、恢复相应确认 Button；背景 Cell 无重复 Loading |
| 业务错误需用户阅读详细原因并处理 | 原生 Dialog | 不丢失当前稿，关闭后可恢复；避免重复弹层/同一错误 Toast+Dialog |
| List 初次/分页加载失败 | 对应局部持久重试状态，见 R3-04 | 已加载列表保留，不把加载错误塞进输入 |

- 普通写入失败不再伪装成红色 field error，也不因用户下一次输入清除所有真实 field validation。Toast 采用原生轻量样式及默认合理持续时长，确保 popup/overlay 层级可见，不控制焦点或遮挡确认；同一次请求失败只报告一次。
- Navbar/Sheet/Dialog/直接操作/Upload/ColorPicker/独立选择的 write adapter 归一化 failure 类型，明确回调或错误对象的职责；严禁为了演示硬编码某个错误文本或把默认 Error 全部归类为字段错误。
- 提交中防重、取消逻辑维持已有约定；失败回到可重试，输入与选择草稿保持，成功更新摘要/关闭或返回一次；测试失败→Toast 可视→点击重试→成功，检查请求次数、Toast 次数、按钮 Loading/disabled 与草稿。字段校验、服务端字段错误、详细业务错误分别触发，不相互替代。实测图 1 长 Textarea 及短 Input、Form Sheet、独立页，并检查 overlay 之上的 Toast。

## 5. R3-02 Password 原生右侧眼睛及命中区域

图 2、14 的眼睛过小。先用固定版本官方 Input password 示例建立尺寸/间距/交互对照，测量原生与现有 CdpFieldInput 正常输入、密码、Dialog 无标签、Form Inline 变体的 computed font-size、SVG、wrapper 和 clickable rect。

- 优先原生 type=password 的 toggle、icon、默认 input size 与右侧布局。若原生无法满足键盘焦点、aria、显式禁止 reveal 或等待态隐藏等既定契约，保留一份 CdpFieldInput 统一适配（同原生 TDesign Browse/BrowseOff + Button），并在报告说明原因与对比。不能重复渲染原生眼睛+自定义眼睛，不能每个页面自己画。
- eye 视觉尺寸遵循官方同规格 Input 原生图标尺寸，清除导致过小的 CSS 继承/强制字号；点击范围通过原生 Button 或可访问操作包装达到移动端舒适范围。建议最小 hit target 44×44 CSS px（本轮实施验收目标，不能以放大 glyph 或挤压输入的方式达成；窄行在实际可用区拓宽、记录测量）。眼睛与文本/placeholder/clear 互不覆盖，Dialog 和 Inline 不侵占有效输入区。
- 默认 masked；toggle 不清空/提交/触发校验 change、不移动不必要焦点、不改变光标、不丢自动填充及 composition。aria-label、aria-pressed、Tab/Space/Enter 与真实点击都要正常。显式 allowReveal=false、权限撤销或禁用时不露明文/图标；重开默认隐藏；Cell 摘要依既有安全约定不泄漏。
- 检查 username/text/password 的同级字号、placeholder 权重；禁止为一张图修改全局 Input icon font-size。验收两种容器（Dialog、Form Inline）× hidden/shown/error/disabled/readonly/retry/long，包含点击可用区域边缘、键盘、输入保持；仅合成假密码入截图/日志。

## 6. R3-03 Header 工具区 Search + Segmented

图 3/5 的 Search 是灰底列表内独立白框，顺序也不符合用户希望。将**全宽 Navbar/Search 白底**作为共享 header/toolbar 组合，不是业务 Card。

固定从上到下：
1. Navbar 白色（主题对应的容器表面）。
2. Search 可选：外层背景与 Navbar 连续、全页面宽度，无灰色断层、无多余圆角外壳/Cell；输入实际搜索区保留 TDesign 原生默认背景、图标、Placeholder、clear、字体、padding 与形态。不要强制 input 区为白色。
3. 页面顶部 Segmented 可选：在 Search 下方，独立不嵌套 Cell，宽度与 Card 内容轨道一致，左右与各 Card 的外缘对齐。顶部只有 Segmented 时直接接 Navbar。
4. 列表内容：页面主题背景 → 分组标题、Card Cell、正确局部状态。

- Search+Navbar 共享 full bleed 外层，Search 内部是否有 horizontal padding 依原生 Search/项目正常页面 gutter；不通过额外 wrapper 的白边假装整宽。不得重复搜索框或在灰底挖一个白色矩形。Navbar 与 Search 的背景连续但无需去掉原生合法分隔线；Sticky 行为延续项目 Header 语义。
- 统一于成员列表、独立单/多选页、共有 List 配置页；Search 配置带 placeholder/clear/search change、事件及远程搜索逻辑，Segmented 切换视图不改 SPA 栈，搜索/分段使用原有 debounce/cancellation；若远程 query 缓存按分段隔离，禁止在切换时串入旧请求。
- 验收 Navbar only、Navbar+Search、Navbar+Segmented、两者同有，含窄屏/英文/暗色/清空/加载、无结果、切换分段、独立选择保留已选。测量外层 full width、背景颜色、Card 外缘对齐、Search 原生 input 背景与官方对照；截图包含顶部至首个 Cell Group，而非裁掉错误接缝。

## 7. R3-04 List 首次/分页失败样式

原生 List 无专用 error 字符串状态（第 1 节）。使用原生 List 的 loading / load-more 与一个统一 CDP list status renderer，必要的自定义内容用 asyncLoading 或该分组 footer 承载，而不是散布裸文本。

| scope/status | UI 契约 |
| --- | --- |
| 首次请求 loading | 原生 Skeleton，区域尺寸与正常列表相关；不空白闪烁 |
| 首次失败且没有数据 | 对应该 List 范围的 Empty/错误说明 + 原生重试 Button |
| 已有数据 / 下一页 loading | 保留 Card 项，在本 List footer 原生 Loading |
| 已有数据 / 下一页失败 | 保留全部项、位置及已加载页码，在本 List footer 轻量「加载失败，点击重试」：使用原生小型低强调 Button/重试控件（建议 variant=text、可识别操作色及必要的原生图标；不得是无 affordance 的普通黑色文本）；居中，合理上下留白，与下一组标题隔开 |
| exhausted / 已完成 | 不再发请求；仅有必要时用轻量结束提示 |
| 空数据 / 分组为空 | 执行 R3-05；不是失败 |
| 筛选无结果 | 局部无结果语义；不是网络错误 |

- 小型 footer 不是业务 Cell，不能放到下一组顶部或悬在两个组之间无归属。图 4 中加载更多失败属于前一个 List，其状态和重试请求必须在前一组有归属。
- 重试使用 data adapter 和原 cursor/query/group key；失败前的记录不清空、不重复、不重置滚动。按钮 Loading 或原生 Loading 替换该区域，连点防重；请求失败保留重试入口，成功 append 一次，正确进入 exhausted。其它组的 state 不受影响。
- 错误显示需持久到对应请求更新，不能只靠 Toast 一闪而过；必要即时 Toast 与持久区域的职责不重复，不产生一条请求多 Toast。
- 实测故障注入：首载→失败→重试；已加载 1/2 页→分页失败→点击→正常 append 或再次失败、快速重复点击；两个 remote block 一个失败另一个成功；切换筛选/分段时 stale 结果丢弃；确认真实请求条数、cursor、已有内容保留、footer 所属组、tap target、可点击视觉。

## 8. R3-05 分组 Empty 语义及标题

图 5 同时有 Mina/Noa/Omar 又在下方出现大号「暂无成员」图标，是组范围内容被当成全页 Empty。上轮独立核查发现 member-list/多个 remote block 可能复用通用 remoteEmptyMessage；先复现并定位具体组数据、标题和 renderer。

- 全页/全 List 无数据才允许完整大号 Empty。判断必须基于其所有**可见、有意义、已完成**数据分组，而非任一分组为空；处于 loading/error 的其它组不能伪装 empty。
- 两种合法空分组策略，配置可表达、各样本明确选用：① 可选空组整个隐藏，标题/body/footer 一并隐藏；② 产品必须保留分组，保留 Cell Group Title，并使用归属于该组的紧凑文本/小型状态，不出现无标题全页图标；文案指明对象（例如「暂无访客成员」），不泛化成「暂无成员」。
- 只要设备成员组有数据，访客组 Empty 不应让整个页面表达「暂无成员」。若两组都空且页面的确仅是这些组，展示一个全页空状态，而非多个重复大图。
- 组标题由 group descriptor 决定，不能因为 rows.length=0 自动消掉标题却渲染该组空状态；相邻 loading/error/no-more 也需归属对应分组。可选隐藏组恢复数据后标题和 Card 恢复。
- 禁止根据 “访客成员” 或具体 fixture ID 特判。配置/API、文档及共享 ListGroup renderer 表达 emptyScope、emptyMessage、空组显示策略等语义（名称可依现有架构），并迁移现有演示。
- 验收两组均有数据、A 有/B 空、A 空/B 有、两组为空、A loading/B 有、A failed/B 有、group hidden 后恢复、搜索无结果与分段切换。每个场景看标题+数据+状态范围，不仅断言存在 Empty。

## 9. R3-06 ColorPicker：图形 / RGBA / HEX

本轮新增允许在颜色 Sheet 内使用 Segmented 做编辑模式切换，这是对“Segmented 平时只作为页面顶部切换栏”的**明确有限例外**。不增加业务行内 Segmented 类型，不给它再套白 Card。

- 使用一个共享颜色编辑器、一个 Popup/Sheet、一个颜色草稿、一个确认/取消区域。顶部 Segmented 三项「图形选择」「RGBA」「HEX」，按同一内容 gutter 展开，不再另开三层 Dialog 或二级页。
- 图形选择复用 TDesign ColorPicker 的完整调色板（type=multiple），保留色相、alpha（配置允许时）与原生色板；原生格式分量是显示用 div，不伪装可编辑。RGBA 模式使用原生 Card Cell/Input 对 R/G/B/A 分量进行编辑，HEX 模式使用同一原生输入基础、显示色值/预览。RGB 分量整数 0..255；Alpha 表示范围建议 0..1（若现有配置采用百分比 UI，清晰标明 0..100% 并进行无歧义转换）；HEX 无 alpha 为 6 位，有 alpha 支持 6/8 位且明确 8 位 alpha 语义，接受大小写和可选 # 并统一规范化。默认规则以既有 API 与 config 的 format/enableAlpha 为准，不默默改变业务持久值类型。
- 颜色内部采用一个可转换的规范表示（可使用原生库的转换，不自造多份独立 truth）。切换模式只改变当前视图，合法值实时互通；预览与各视图中的数值一致。无效/中间编辑文本保留，显示原生字段校验，不将非法字符串写入规范色值，不悄悄用旧值提交；若用户切换视图，需要保留非法草稿及其反馈或者明确阻止/提示，不能静默丢失。恢复合法后同步其他视图。
- 支持配置 enableAlpha=false 时隐藏/禁用 A、保持实际 alpha=1 且不生成意外透明度；enableAlpha=true 时 R/G/B 与 alpha 一致传递。规范进出转换支持已有 color format，避免取整累计漂移：切换模式本身不重算持久值。取消零写入、确认一次写入、失败留在当前模式/草稿，Toast/必要业务 Dialog，重新提交可恢复。
- 必须保留有限固定颜色选项使用 Radio（每项前 swatch 色块）而不是 ColorPicker 的历史规则；独立色值 Input 仍为通用文本编辑能力，勿重复新增三种业务演示。无选项禁用仅适用于离散选择；空 swatch 列表不代表连续调色板不能使用。
- 验收图形→RGBA→HEX→图形、RGBA 输入边界 0/255、Alpha 0/1、HEX #0052d9 / 8 位透明、非法值/防抖、配置不允许透明、切换无请求/无额外 history、预览同步、取消、失败重试、disabled 无入口、暗色/320，底部原生 Button 与其它选择 Sheet 一致。

## 10. R3-07 单/多文件与图片上传统一规则

图 7/8/9：弹层标题紧贴 Card，Upload 加号区域与 Card 留白异常，底部两个小按钮挤在右侧且间距不一致；同时单图/头像无必要打开上传面板。原 W33–36 控件类型和已有业务接口可保留兼容，但交互按**选择数量**统一。

| mode | 入口及草稿 | 提交语义 |
| --- | --- | --- |
| 单文件（max=1） | 整行点击→系统 file input，直接选一个，不弹 Upload Sheet | 普通 Widget 在选到有效文件后按既有 choose/auto action 语义处理；Form 仅改草稿，随 Form 确认提交 |
| 单图片（max=1） | 同上，accept=image/* 或配置具体类型 | 同上 |
| 头像 | 单图片模式，摘要显示 Avatar（左/右由既有配置） | 不单独维护 uploader 或专属 Sheet；成功后更新头像，失败保留旧头像 |
| 多文件（max>1） | 入口 Cell→共享 Upload Sheet，原生 TDesign Upload，展示有效队列 | 确认后写入，Form 内确认只更新父草稿 |
| 多图片（max>1） | 同一 uploader，启用原生图片缩略图、预览及删除 | 同上 |

- 用户未要求改变现有服务端 API：对原单个 file-upload/avatar-upload 的旧 confirm 提交点，直接选择有效数据后调用原业务写入契约一次，Form 保持外层提交；旧单文件的 File[0..1] / File|null 等由兼容 adapter 转换，不能直接改业务 schema。若已有明确需用户确认的严重后果（覆盖敏感业务等），保留产品必要确认但不是为上传器制造第二个多选 Sheet。不得在选择无效或系统取消时写入。明确区分本地 file-picker（只选择、绝不传输）与实际上传业务，不暗自将 file-picker 变成网络上传。
- 使用同一 shared file input/adapter，整行触发系统选择器一次，必须在用户手势中调用；不重复弹出，不把原生 input 当可见伪 Cell。合理 reset input 以允许再次选同一文件；验证真实文件类型/大小、数量、权限、空值，取消和无效选项保留原值；无权限禁用且不显示误导 icon。选择中、上传时按单控件/提交区 Loading 规范处理。
- 多选 Sheet：共享标题、内容区、Card Group、底部 Button 布局。原生 Upload 保持默认 add icon、tile 尺寸及网格间隔；若 Card 内需要自适应宽度，用原生允许的方式，不额外增加一层巨大的内框。标题/content/footer 安全区及间距与选择 Sheet 一致。两个底部 base Button 同规格、等可用宽度（一左一次要、一右主操作）及统一 gutter，不能右下角缩成两个小按钮；使用与当前选择器共用的 footer，不靠固定宽度。
- 多选期间替换、追加、移除、超限/类型/大小错误、预览、预览返回只关预览；队列/已选文件保留，取消不写入、确认一次写入。Upload 内部 autoUpload 若与业务手动确认冲突则关闭；不得确认前发真实上传。确认失败保留当前队列，反馈遵循 R3-01；object URLs 在移除、重置和卸载时清理，不能泄露文件内容。
- 演示组织：按单文件/单图片/头像的**同一单选择模式**及多文件/多图片的**同一多选择模式**组织，建议一个「文件与图片」入口包含两组确有区别的示例，头像复用不再单独做上传流程；若保留展示入口需要解释其新增覆盖，旧路径 canonical alias。运行时 registry 中必要业务类型仍可存在。
- 验收系统 chooser（浏览器 filechooser 事件；真机系统应用未实测则注明）、选择/取消/再次同文件/无效、单选不出现 Upload Sheet、单图头像成功及失败、Form 内仅稿、multi file/image 追加/删除/预览/超限/Confirm/取消/失败重试、按钮和 Card 几何、真实请求计数。端到端使用虚构文件，禁止在用户真实系统选择器自动读取私有文件。

## 11. R3-08 导航与操作类 Cell 集中展示

图 10 八个目录入口都是左 Label、右语义 icon 的类似结构。合并成一个「导航与操作 Cell」演示页面，保持各命令不同的真实行为，但不要一操作一个相同风格的独立目录项。

| 能力 | enabled 的表示 | 点击行为 |
| --- | --- | --- |
| navigation | 原生 Cell arrow | push 真实目标页 |
| external-link | 原生 rightIcon 外链 | 验证合法 HTTP(S)，打开合法链接一次；无箭头叠加 |
| action | 按具体命令使用语义 icon，若已有无需图标规则则不强制 | 当前页直接执行，无导航 |
| action-menu | 语义 menu icon | ActionSheet（命令即时执行，无选中 check） |
| confirm-action | 合适语义 icon | 确认 Dialog |
| danger-action | 危险语义、适当 icon 与文案 | 确认后执行，禁止单点直接危险写入 |
| download | download icon | 下载示例资源一次 |
| share | share icon | 原生/项目既有安全分享适配；不支持时合理反馈 |

- 每种演示**只展示 Enabled、Disabled 两种主样本**，同一组内对照（16 行或等价清晰组织）。不另增“失败 demo”“确认 demo”入口，利用 enabled 可控假服务触发状态来测试；被合并路径 replace canonical，不因合并删除原有交互验证。
- 原生 Cell arrow 只用于自然导航，rightIcon 用于语义操作，统一标题、间距、大小、居中、Hover/pressed；非必要不使用 slot。右侧图标没有独立第二套点击区，整行操作，禁用移除 arrow/交互 icon 并确保无事件/无请求。禁止所有 action 用 navigation arrow 假装跳转，也不要为实现统一加无意义的装饰图标。
- 兼容现有 action config / permissions / danger guard；同一 shared CdpCell / command renderer，外链/下载/分享的演示使用安全可控 mock 或素材，不产生真实风险动作。
- 验收目录仅一个 canonical 入口，实际逐个执行 8 个 enabled 的行为，再点 8 个 disabled 做零副作用断言、按压视觉/布局、导航动画分辨；取消/确认、网络错误 Toast、外部链接验证、旧 URL 无动画 replace。

## 12. R3-09 统一所有 Cell / SwipeCell 的行对齐

图 11：单行头像 Cell 的 Label、Avatar、Arrow 未同一垂直中心。第二轮的“多行 Arrow 与首行对齐”不应该造成单行全部 align=top。

| 组合 | 对齐 |
| --- | --- |
| 单行 Label / Note / 左右 Avatar / Badge / Icon / Arrow | 各元素垂直中心同一基准，自然行高（Avatar 较高时以实际内容区中心为准） |
| 多行 Label/Description（含长 Hero ID）与 Arrow | Arrow 与首行 Label line box 对齐；右侧摘要首行与 Label 对齐，Arrow 在摘要右侧 |
| 多行且含 Avatar | Avatar 保持对应 Hero 视觉中心；Arrow 仍遵循首行规则 |
| 直接交互控件（Switch、Checkbox、Rate、Stepper） | 控件按自己的语义居中，不一律当 Arrow |
| 全宽二行布局（Slider/Range Slider） | 首行 Label/Note，下一行轨道铺满可用内容区 |

- 根据实际布局语义区分单行/多行：不因配置里存在但为空的 desc、或 Avatar 的尺寸而把单行判作多行；Label 因窄屏真实换行时依然正确。优先原生 align & title/description/note/rightIcon/arrow；必要最小适配并测量，不能用负 margin / fixed top / transform 挪箭头。
- 无论左/右 Avatar，单行都应以实际行中心为准。多行文本能够自然扩展，Note 长值省略，但 Label 和 Note 留原生合理间距，箭头不被截断；Hero 完整 ID 可换行不截断，不要把 desc 强制单行。独立头像/复制/眼睛右侧操作按相应既有规则，禁用图标隐藏。
- 全仓共享 CDP Cell、Card Group、SwipeCell（可滑动的只读行）、FormField、选择列表、导航/业务 Hero、多行说明、Privacy、Badge、Status、复制、checkbox/radio、进度/评分进行审查。必要迁移 raw TDesign Cell 到共同布局契约，不修改全局 `.t-cell` 破坏其他非 CDP 页面。
- 用真实 browser DOM line box / bounding rect 验证单行中心、首行中心（同一基准允许约 1–2 CSS px 取整/图标光学差，需视觉复核）、Arrow 紧跟 Note、头像左右各例、长英文/中文/320/430/200% 字体，包含 collapsed/expanded/swipe pressed、disabled 与无 Arrow；截图必须可见整行及相邻组。

## 13. R3-10、R3-13 Form 容器与演示重组

多字段表单不要 Dialog（图 12）。旧 FormDialog 不再作为可见多字段 UI。保留简单确认和单字段短文本/密码/数字的既有 Dialog，不能误删。复杂 Form 使用独立页面或半屏 Sheet（可以拖动展开至全屏）。

### 13.1 两个且仅两个 Form 主要演示
- 「表单（独立页面）」：一个 canonical page，展示所有**当前注册且支持作为 FormField 的字段类型**；包括只读、文本、Textarea、密码、数字、Stepper、Switch、Checkbox、Slider/Range、Rate、各类选择、日期、颜色、上传等，实际以 registry 能力为准。按信息/输入/数值/选择/日期/媒体等有意义 Card Group 分组，包含必要 required/desc/placeholder/依赖/禁用等状态；独立页 Navbar 右侧 Save/Confirm 真正可用。不得为填满列表而硬造并非 FormField 的 action/navigation。
- 「表单（半屏 Sheet）」：**共用同一份 field schema/fixture/validator/data adapter**，同样的字段覆盖，字段呈现同一 Card 规则、同样的校验与数据提交；差异只在外层容器和提交导航方式。默认半屏，可拖动至全屏。不可用两份复制的字段组件。
- 图 15 原 “表单字段” 分类下每字段一个独立入口、注册资料、编辑示例、FormDialog 等重复目录收敛到两入口；旧 Form 字段专属路径 replace 至对应 canonical 长表单，可定位对应字段或分组（如已有 anchor 能力），不得伪造新增 route push。独立 Widget 的原生单字段演示与既有复杂状态测试仍保留（不是去掉所有 Widget）。
- 有真实业务意义的工作流照常存在于实际业务；Playground 只保留代表控件/组合能力的演示。表单失败、关联校验、loading、保存/取消、各字段小交互全部可在两个 canonical demo 中复现或用自动测试控制 adapter；不要另造一页面模拟错误。

### 13.2 配置、运行时、迁移
- 共享 Form renderer 与 field runtime 支持 presentation=page / sheet（命名沿用现有 schema），外层 presentation 不决定字段样式和 validation。审计所有 FormDialog 消费路径，兼容配置或别名映射到 Sheet；文档明确废止/替代，不让旧 registry 继续渲染多字段 Dialog。必要改动现有业务 CDP 配置以保持功能可用，不开启广泛业务页面迁移。
- page 的 Navbar 采用原生 Button loading，成功保存是否返回由既有导航语义决定。Sheet 按既有顶部 Cancel/Confirm（与 Textarea header 同类）规范；不要给同一 Sheet 同时添加底部第二个确认区。选择/上传等独立原生 panel 底部按既定 base Button 规则。
- 外层表单复制初始值为草稿；子编辑器（Textarea、ColorPicker、Choice、Upload）只更新父草稿，外层确认/保存才一次提交。子层取消回到打开前的字段草稿，外层取消或返回遵循原脏稿策略。保留已有防重复写入、validation 及服务端错误恢复。
- 若已有避免 Sheet 套 Sheet 的规则，采用**单一可交互 topmost overlay / 共用编辑栈**：子编辑器使用合适原生 panel，父 Sheet 暂不可交互且保留实例/草稿/尺寸/滚动，关闭子层恢复父 Sheet；避免双遮罩、双页面动画、嵌套滚动争抢。不因支持全字段而把 Textarea 改成行内。

### 13.3 半屏 → 全屏交互（共享扩展 Sheet）
- 优先复用 CdpSheet/TDesign Popup 及现有 drag handle/viewport 适配；官方是否提供所需拖拽事件先核实，不编造 props。若无原生展开能力，只对共用 Sheet 容器做必要的 snap/gesture 扩展（非重写 Popup/overlay）。
- 初始半屏建议约可用 viewport 高度 50%，满屏为可用区域高度（考虑 safe area/动态 viewport/应用既有 sheet style，而不是固定 px）；拖动顶部横条/handle 向上展开，向下可回到半屏，不将普通内容滚动误判为拖动。在边界和短屏舒适使用，需要时允许表单内容滚动从一开始访问确认按钮。全屏要保留顶部操作区及安全区；手柄可通过键盘或等效可访问操作切换，不能只能从触摸操作。
- 变更 snap 状态**不是**路由 push/pop/replace，不重挂载父 Form，不丢草稿、校验错误、焦点和已选项，不触发保存；展开/收起仅 Sheet 自身动画，支持 prefers-reduced-motion。取消、Backdrop/系统 Back 沿用现有退出/脏稿规则；下拖回半屏不能误关闭/丢数据，若支持下拖关闭必须遵守退出规则。
- Sheet 内容独立滚动，手柄拖、内容滚动、长表单、软键盘、日期/颜色/上传子层与安全区互不争用；提交按钮始终可达。键盘出现不强制恢复草稿或丢失已输入内容。
- 验收真实浏览器 390px 进入半屏→编辑字段/产生错→handle drag 到全屏→关闭子选择再返回→拖回半屏→保存或取消；记录 Sheet 高度/viewport/滚动位置、表单实例 id 与草稿、输入及错误、导航 entries 和 request count。触摸与 pointer/keyboard 至少模拟验证；未能运行的真机手势/键盘/Safari 必须明确列出。

## 14. R3-11、R3-12 页面/表单间距与 Label-Desc

图 13 Navbar 下首个 Card 紧贴顶部，图 14 最末项 Label 与 Desc 的间距看起来异常。R3-12 是疑问，不直接断言原生样式有 bug。

- 统一 Page content inset、首个 Card 与 Navbar / Header 工具区间隔、CellGroup 之间间距、标题到 Card、Card 内 divider 与左右 padding、末项到安全区。优先沿用 CDP 页面和已认可 TDesign Card 组合 token；在同一类布局中必须一致；不针对某页用 margin-top N 打补丁。无 description/title 时不得留下空白 wrapper。顶部描述原有只读描述 Card 规则保留。
- Form 页和 Sheet 的同类字段使用完全相同 Cell/FormItem wrapper、Label/Note/Desc 原生 props、字号、line-height、required mark、左右对齐与内容间距；仅外层容器 inset/scroll 语义可不同。Label 下的 desc 使用原生 Cell description 或已确认 Form 原生语义，区分 helper 与真正错误；如果描述被错误放进额外行、slot、重复 padding 或 margin，移除。
- 对图 14「人数上限—0 表示不限制」复刻相同原生 TDesign Card Cell + FormItem + desc，在锁定依赖下比较 computed styles、Label/Desc line box、空格/字体/line-height、wrapper padding/margin 与实际可见像素。若与原生正常默认完全一致，报告证据并保留；若差异来自 CDP 则修公共层。不得以一句“默认”免查，也不要为此全局重设 desc font-size。
- 确保 Inline 输入使用可用剩余宽度，与 Label 间距合理、placeholder 原生、无额外边框、textarea 原有 Sheet 规则；Form 行原生分界与 Card 分组一致。
- 验收相同 schema 的独立页与半/全屏 Sheet、普通 readonly、带/不带 desc、首个 Card、多个 group、顶部描述、Search Header 后首个 Card、长文案英文及大字体。报告至少相邻组件 bounding box、spacing token 对照与原生实测，不以固定图像裁剪/缩放藏问题。

## 15. 独立审查补充：R3-A/B/C

### R3-A TreeSelect 左栏文本布局（已观察的截图问题）
上一轮英文 390px “Operations” 在狭窄左栏被硬拆成 Operatio / ns。Cascader 与 TreeSelect 等高已实现，不能为解决宽度重新恢复超高或固定失控高度。
- 先检查 TDesign TreeSelect 原生列宽、wrap/overflow 策略及 CDP 覆盖。以配置/原生 token 或最小范围布局修正合理分配左/右栏，避免正常长度英文逐字符断词。超长词允许合乎语义的省略/自然换行与可获得完整值（a11y name/必要提示），不能让另一栏因挤占无法操作。中文、长英文、层级、选中/禁用同样测。
- 320/390/430px 两栏点击、长列表滚动、等高 populated Cascader/TreeSelect，header/footer 可达；正常英文不硬拆；无有效选项禁用无 Arrow、零开层。

### R3-B 独立选择页配置驱动（架构缺口；不是否定已有功能）
前一轮共用 Playground 内 SelectionSample（实际文件以当前 HEAD 为准），但样例硬编码数据/逻辑不等于业务可消费的 renderer。
- 若尚未有通用 selection page contract：抽到 CDP 正式共享目录，支持 schema/config 驱动单选/多选、初值、option key/label/desc/avatar、disabled、搜索、数据源/分页（沿用已有 data adapter）、Navbar 确认、草稿、Loading/error/空状态。不绑定成员领域和特定 “通知对象” 业务词。允许现有 façade/config adapter，不为本轮构造多余第二套 schema。
- canonical 单选页和多选页复用该 renderer 以及 Card CellGroup、RadioCell/CheckboxCell 与 R3-03 Search Header、R3-04/05 状态；跨搜索/分页/分段保持选择，找不到历史值不静默选首项；无有效项 disabled，确认将值一次交给调用方，Form 内只是草稿。
- 真实 push/Back、确认成功 pop、失败留在页内恢复 Button（Toast 或业务 Dialog），取消无写入；避免把本页面级选择和直接生效 ActionSheet 混淆。
- 使用两组不同结构/领域的 synthetic 配置（例如设备与文件标签，不必再加目录）证明纯配置复用，业务代码不用手写另一套选择页；新增 code-level 和 e2e 测试。暂不批量迁移房间/空间业务。

### R3-C Form 关联字段持续校验（源码风险，必须先证伪/证实）
上轮 CdpForm 的 edited/相关字段调度可能仅重校验用户实际编辑的字段；若未触碰的依赖字段因提交出现错误，编辑另一个字段可能不重新验证依赖；也可能现有实现已经覆盖，不能无依据扩大改动。
- 设计一个两字段依赖 validator：确认字段与密码匹配、或 min/max；提交使未编辑依赖字段报错，修改被依赖值后关系合法应在防抖/flush 通过后清除该依赖字段错误。再改至不匹配应按已报错/已提交状态重新出现；无关字段错误不能清；未交互且未提交的初始字段不主动骚扰。
- 支持按配置声明依赖或现有统一 form validator 处理，不把“confirmPassword”写死；共享调度 latest generation、composition、async 竞态/取消、blur 和 submit flush 保持。既有 edited 语义不应阻止已经展示错误的相关字段重新校验。
- 若基线测试已通过，记录代码+运行证据，保留 regression 不做多余重写；否则最小公共修复并回归所有 change/错误连续性。

## 16. 必跑验收矩阵（每项必须可追溯至共享实现与浏览器行为）

| ID | 通过证据（最小） |
| --- | --- |
| R3-00A | 左右 Navbar icon button 实际 bbox/颜色/命中范围；普通/Sheet/选择页，enabled/disabled/loading，长标题 |
| R3-00B | reset 恢复数据且零页面动画/零导航历史新增；replace 无动画；push/back/fwd 实际动画与栈，旧 alias/深链 |
| R3-01 | Textarea 写失败轻量 Toast 可见，草稿/重试；字段错误仍原生；详细业务 Dialog；请求/Loading/Toast 次数 |
| R3-02 | 原生 Input password 参照，Dialog/Inline eye 尺寸与 hit rect，toggle/键盘/权限/错误持久/重开 |
| R3-03 | 四种 Navbar/Search/Segmented header 组合，外层 full bleed、内层原生背景、顺序正确、Card 轨道及切换不加栈 |
| R3-04 | 首载和分页故障/重试、scope、原有记录/滚动/cursor/重复请求、footer UI |
| R3-05 | 两个组全部/部分为空、加载/失败交叉，标题与局部 empty state、全页 Empty 唯一 |
| R3-06 | 三模式同步、RGB/Alpha/HEX 格式与非法输入、切换不提交、取消、失败、禁用及透明度配置 |
| R3-07 | 单选系统 chooser 无 Sheet；Avatar 与单图复用；多选原生 Upload Sheet/Button 间距；文件状态、请求与确认边界 |
| R3-08 | 一个 canonical 目录、8 能力 × enable/disable，真实不同交互、取消/失败、旧地址、无重复图标 |
| R3-09 | 单行左右头像居中、多行首行 Arrow、Note/Desc/长文、SwipeCell 及原生控件跨组合几何 |
| R3-10 | 所有多字段 CDP Form 不再使用 Dialog；半/全屏 Sheet 真实拖拽、可访问切换、实例/稿/错误/滚动保留 |
| R3-11 | Page/Card 顶部与组间距统一，实际 bbox/token 对照 |
| R3-12 | 原生与 CDP Label/Desc 量化比较；仅有差异时公共修复，完整截图 |
| R3-13 | Form 仅两 canonical demos，同 schema 全部支持 field type；page/Navbar 提交、Sheet 提交、子字段草稿/取消、旧 alias |
| R3-A | TreeSelect 英文正常换行/列宽，双栏可操作与等高，窄屏 |
| R3-B | 两个不同 schema 复用 production/shared selection renderer，真实导航与提交状态 |
| R3-C | 未编辑依赖字段已有错误，另字段 change 后持续校验正确；异步/无关错误不退化 |

必须按“基线复现 → 根因/当前证明 → 公共修复 → 实际操作 → 几何/事件 → 原图对比 → 结论”完成每项。只检查 DOM 有组件、测试目录可遍历、截图保存成功、TypeScript 编译成功均不能视为视觉或交互通过。未复现项明确标注，不捏造结果。

## 17. 实施流程、旧规则回归及测试要求

### 17.1 短阶段执行，不在用户等待期间无限扩张
A. 读规范/当前 HEAD、运行基线、打开 16 张原图；生成问题清单、路径和根因。对 R3-12/B/C 标明已证实或待证实。\
B. 公共基础：Navbar、栈、Error、Input、Cell/Group、Header、List 状态。先修共享，再跑专项。\
C. 交互组合：Color、Upload、Form presentation/drag、通用选择页。\
D. 目录收敛：导航与操作、Form、上传，compat aliases 和生成文档、覆盖台账。\
E. 自我视觉审查与真实浏览器交互回归；发现本轮同类问题主动修复，不止修 16 张定位图；非本轮范围新设计选择列到报告，不擅自大改。最后停在产品评审。

### 17.2 前两轮不可回退清单
- 顶部描述用独立只读 Card Cell；Hero Avatar/昵称/完整 ID；隐私居中和零 Badge 不显示；状态字体/Label 后状态；无额外焦点 Border、键盘 focus 可辨识但不出现不合规 Cell 蓝框。
- 所有 Card/SwipeCell，包括 List、Form、独立选择页；不允许裸业务行或伪白块。Checkbox/Radio hit 全行、无额外白背景、一个事件；空/禁用/只读无误导操作图标。
- Dialog 默认字号、单字段无重复 Label、无意外 Border、原生错误区；Sheet 白色编辑面、真 Textarea 全高有自然 padding、限字计数右下、安全区不遮挡，摘要 Cell 不行内编辑；背景 Cell 不重复 Loading。
- Label 与输入间距、右侧内容省略、长短/空值/Placeholder、Slider 轨道占满、Range 值正确；Rate 整/半分统一 gap/星数和真实 hit；所有 data input change+300ms/latest、blur/submit flush、错误不提前消失；成功/取消/失败/重试/异步竞态。
- ActionSheet 即时生效无选中 check；Radio/Checkbox Sheet 原生 base Button、确认才提交；Picker（多选项）/层级 Cascader/TreeSelect 高度一致；所有 selector 无有效项禁用；Calendar 能跨月/跨年与日期区间；颜色固定有限选项 Radio、原生完整调色板。
- 页面顶部分段只做页面工具区（加本轮 Color Sheet 唯一批准扩展）；独立单/多选 Navbar 确认；Search 白色 header；真实 Push/Pop 动画、Replace/Reset 无；导航栈不被 overlay 或业务动作污染。
- 上轮目录去重（音量、通知、提醒偏好、通知对象等）、历史 canonical alias、当前唯一入口保持；清理重复目录不等于删控件 capability or fixture。
- 运行并保留前两轮测试中有价值的业务契约（可随 UI 新结构迁移，不得删除有价值断言来使测试通过）。若旧测试依赖已废止 UI，解释新的等价语义及覆盖迁移，不能固定坏现状。

### 17.3 图像/实际事件审查
- 主要在 390×844 浅色正常字体实测，每组关键变化还需 320、430、暗色、英文长文本、200% 字体/动态 viewport 等相关边界。真实 browser 操作；截图不拼接/裁切隐藏问题，不把候选图当 golden。更多代表性状态可用真实短录屏/帧与 measurements。
- 每个 R3 ID 至少一组直接对照，原图与修复图、相关官方原生基准（有用时）并列。重点状态分别记录：default、empty、disabled、pressed、editing、invalid、loading、error、retry、success、取消/Back；不是每个元素机械笛卡尔积，但每个有意义的组合与关键异常需实测。
- Navbar/Cell/Input/List/Sheet 的位置、颜色、字号和 gap 比较以自然布局及 locked 原生实现为参照；保存 viewport、locale、theme、字号、token/computed style、bounding rect、DOM 结构和实际 hit test。不要用仅 CSS class 检测原生行为，不以 screenshot pixel hash 代替产品审查。
- 使用浏览器真实点击、键盘、拖动、滚动、filechooser/mock files、请求记录和 history event。浏览器模拟触摸/IME 明示模拟，真机键盘、系统返回手势、Safari、真实 File Picker、读屏和触摸未实测如实标为待真机，不得宣称已验证。
- 执行者在测试通过后进行一轮独立于测试断言的**关注全部受影响的视觉组合**的实际审查：查看原图与修后图，主动关注重复/误导文案、信息层级、全宽/对齐、裸白块、行内边框、图标命中、超长文字、相邻分组状态、空值和失效。发现本轮公共层可纠正问题继续修，再拍证据；不要为追求“全绿”压低问题等级。此步骤不是永久视觉审查制度的最终冻结。

### 17.4 命令与报告
- 以仓库 package.json/现有 CI 命令为准。至少执行已有 `npm run cdp:test`、`npm run cdp:e2e`、`npm run cdp:check`、`npm run cdp:docs`、`npm run cdp:docs:check`、`npm run test:unit -- --run`、`npm run build`、`git diff --check`，以及真实路由过渡测试；新增 round-3 browser/unit tests（放入相应既有测试目录）。
- 如命令不存在或发布 gate/环境导致无法运行，报告原命令、真实错误和替代验证范围，不自动绕过发布审批/签署、连网访问真实服务、更换依赖或伪造 PASS。无真实构建不可标记对应通过。所有 fixture、mock、test helpers 不进入生产业务路径。
- 在 `docs/cdp/WeMatrix-CDP-Product-Review-Round-3-SPEC.md` 留本契约；更新 src/cdp/AGENTS.md、正式设计/组件/API/生成文档（清除冲突，如 FormDialog、单上传、Segmented 例外、错误分类/Toolbar 等）；不要无理由重写历史报告。
- 在 `docs/cdp/product-review-round-3.md` 逐项报告 R3-00A/B、01–13、A/B/C，含 Severity/状态、基线证据、公共改动文件、canonical URL、实际操作、截图/测量/请求、测试与剩余风险。附演示目录旧→新 alias + 覆盖归属台账、Card/Sheet/Header 组合矩阵、error/state、FormField registry→两 Demo 覆盖表、选择页配置复用及真机待测。证据目录建议 `docs/cdp/product-review-round-3-evidence/`（遵循现有 repo 证据策略）。
- 交付时提供唯一 Playground 入口（实际本地端口以当前启动为准）、报告、所有关键证据和测试输出。不得用总测试数量替代逐项证据；不要在背景样式中偷偷降低失败标准。
- 只有所有本轮可实测项满足或明确报告未通过/阻塞，且旧规则无已知回退时，才宣布“第三轮整改候选已交付，等待用户产品评审”。若存在明确失败应先修到可用或如实停在阻塞。不要自动冻结基准、不要声称所有 CDP 视觉完美、不要进入配置迁移新阶段或发布。用户还可能继续补充第 14 条及后续反馈，不提前发明。

## 附录 A. 原始截图索引（ZIP / user-feedback/）

截图是用户质疑当前实现的证据，不是待复刻的目标图。原始 WEBP 保留未经编辑；Reset 动画需实际操作复现。

| 位置 | 文件 | 关联 |
| --- | --- | --- |
| N（上一条 Navbar） | image(20261228-082430).webp | R3-00A/B，右 icon 低，Reset 动画需复现 |
| 图 1 | image(20261228-082550).webp | R3-01，Textarea 保存错误沉底 |
| 图 2 | image(20261228-082724).webp | R3-02，Dialog 眼睛过小 |
| 图 3 | image(20261228-082834).webp | R3-03，Search 背景及顺序 |
| 图 4 | image(20261228-082947).webp | R3-04，分页失败裸文字 |
| 图 5 | image(20261228-083023).webp | R3-03/05，分组空状态失去归属 |
| 图 6 | image(20261228-083213).webp | R3-06，调色板缺少真正编辑模式 |
| 图 7 | image(20261228-083326).webp | R3-07，文件上传 Sheet |
| 图 8 | image(20261228-083334).webp | R3-07，图片上传 Sheet |
| 图 9 | image(20261228-083350).webp | R3-07，头像单图上传 Sheet 不必要 |
| 图 10 | image(20261228-083628).webp | R3-08，导航与操作目录重复 |
| 图 11 | image(20261228-083844).webp | R3-09，左右头像单行对齐 |
| 图 12 | image(20261228-083940).webp | R3-10，多字段 FormDialog |
| 图 13 | image(20261228-084024).webp | R3-11，独立 Form 首 Card 间距 |
| 图 14 | image(20261228-084113).webp | R3-02/12，密码 icon、Label/Desc 间距待核实 |
| 图 15 | image(20261228-084158).webp | R3-13，Form 字段目录拆散重复 |

## 附录 B. 本轮明确新增的决策与待核实项

- 用户明确的设计变化：Reset/Replace 无动画；Search 位于 Navbar 下一体白底且在 Segmented 上；Color Sheet 三模式；单文件/头像直接系统选择、多选原生 Upload；导航操作集成一个页面，每种 enabled/disabled；单多行 Arrow 规则；Form 不用多字段 Dialog，独立页+可扩展 Sheet 两 Demo。
- 为具体可实施而补充的默认细节：List 首载/分页 retry 区分及低强调 Button、局部空分组两策略、44px 眼睛命中目标、内部颜色格式/alpha 规范化、半屏约 50% 与无栈 snap、Sheet 底部选择/上传 footer 与表单顶部操作区职责、保留旧 schema/URL。若现有原生/产品约定存在更明确兼容细节，以不破坏用户意图为前提，报告调整理由；不得自行引入视觉不同的第三套方案。
- R3-12（desc 是否原生）、R3-C（关联校验缺陷）、Reset 动画触发根因都需要先复现；R3-B 先查通用实现是否已存在。不要以未确认推测当技术事实。
