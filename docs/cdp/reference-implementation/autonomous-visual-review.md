# WeMatrix CDP AI 自主视觉审查

> 历史阶段存档。文中的独立入口、服务器命令和实现路径对应本报告记录的提交。当前评审入口为 WeMatrix 设置 → 调试 → 控件展示。参阅 [集成审查记录](../reference-playground-integration-review.md)。

在提交 `b2dfd543b9cd1c5f8ee16c67ec9de50ef8d2a48f` 审查 R01–R10。现有 Playwright **25/25**，独立取证仍发现 **3 项 Violation、5 项 Defect、2 项 Concern、2 项 Decision Required**。其中，单次拖动改变双端范围的两个值、失败提示遮住弹层关键内容，以及键盘切换字段时焦点样式消失，均有本轮新录制证据。

## 取材与判定

- 依据项目 CDP 规则及三份正式文档，按 Design System 的 D 编号与控件规格的 W、F、P 编号判定。随后对照原生样式和视觉可辨识性。原始截图、原始测量 JSON、当前样本源码为首轮输入。指定排除的历史报告未读取。
- 查看十组参考与原生的常规中文浅色、320 宽中文浅色、430 宽中文暗色，以及 320 宽英文暗色 200% 字体 token 对照。复看有疑问的原图。按新假设复走 Tab、触摸拖动、筛选、失败请求及控件恢复。证据记录 DOM 目标、实际矩形、Computed CSS、`::placeholder`、文字范围和适配器事件。[常规 R01–R05](extended-review-evidence/normal-1.jpg) · [常规 R06–R10](extended-review-evidence/normal-6.jpg) · [窄屏 R01–R05](extended-review-evidence/narrow-1.jpg) · [窄屏 R06–R10](extended-review-evidence/narrow-6.jpg) · [暗色 R01–R05](extended-review-evidence/wide-1.jpg) · [暗色 R06–R10](extended-review-evidence/wide-6.jpg) · [大字 R01–R05](extended-review-evidence/stress-1.jpg) · [大字 R06–R10](extended-review-evidence/stress-6.jpg)
- 现有测试在 Chromium 移动模拟器运行，结果写入临时目录。新增探查用同一入口、锁定 TDesign 1.17.2 和 Chromium 159.0.8154.6，全部业务结果由本地适配器提供。下文尺寸为 CSS px，高置信表示截图、DOM 或事件至少两类证据支持同一结论。中置信表示现象可复现，影响或期望仍需确认。Passed 只适用于注明的状态。[环境记录](autonomous-review-evidence/environment.json) · [Playwright 配置](../../../cdp-reference/tests/playwright.config.ts)

## 主动探查的新证据

### A01 · Defect · R02/R03/R05 同类单行输入的键盘焦点外观不连续 · 高置信

R03 从返回按钮连按 Tab。昵称输入已为 `:focus-visible`，实际盒 x=178.39、宽 179.61、高 44，Computed CSS 为 `outline-style: none`、`box-shadow: none`、无边框。它在截图上与未聚焦时近似，需找光标才知道焦点所在。下一步密码和人数上限在同样大小的编辑区出现清楚的浏览器蓝色轮廓，Computed outline 为 `1px auto rgb(0,95,204)`。R02 以键盘进入昵称 Dialog 也复现原生 Input 无外轮廓，R05 同用该原生分支，首错焦点图可与数字字段蓝框对照。差异由 TDesign Input 原生样式和 HTML 输入默认焦点共同造成。为连续填写提供一致可辨认的焦点是交互需要，轮廓颜色和实现方式可由设计决定。DOM 定位 `.t-input__control`、`input.reference-input`。[昵称截图](autonomous-review-evidence/fields-tab-1.png) · [密码截图](autonomous-review-evidence/fields-tab-2.png) · [四步焦点与样式](autonomous-review-evidence/keyboard-focus.json) · [Dialog 键盘打开](autonomous-review-evidence/nickname-keyboard-open.png) · [R05 数字首错](autonomous-review-evidence/form-second-error-focus.png) · [字段分支](../../../cdp-reference/TextField.vue#L64)

### A02 · Defect · 失败 Toast 截断重试提示，并盖住部分弹层内容 · 高置信

在 320×568 英文暗色 200% 下分别拒绝 R02 昵称、R06 简介、R08 提醒间隔和 R10 移除。四次 Toast 都显示 `Something went…`。完整字符串在 DOM 中，文字 Range 宽 **437.50**，Toast 外盒宽 **288**，实际截图看不到 `Try again`。R02/R08 的上置 Toast 位于 y=106–178，仍留出用户当前编辑操作。R06/R10 的居中 Toast 位于 y=248–320，R06 这 **72** 高全部落入正文可见矩形 y=239.38–512.01，R10 则覆盖“将失去房间访问权限”的后果说明。R10 按钮 y=378，仍可继续操作。R06 和 R10 复用默认居中位置，内容宽度受 Toast 文字容器限制。D28 要求一次主要反馈，短提示需要让用户知道下一步，同时保留正在复核的内容。DOM 定位 `.t-toast__text`、`textarea`、`.t-dialog__body`。[R06 图](autonomous-review-evidence/textarea-network.png) · [R06 测量](autonomous-review-evidence/textarea-network.json) · [R10 图](autonomous-review-evidence/remove-network.png) · [R10 测量](autonomous-review-evidence/remove-network.json) · [R02 上置](autonomous-review-evidence/toast-r02.png) · [R08 上置](autonomous-review-evidence/toast-r08.png) · [Toast 调用](../../../cdp-reference/adapter.ts#L32)

### A03 · Defect · R04 两个滑块重合后，一根手指可同时改动上下限 · 高置信

在即时范围行用键盘将下限从 10 提到 90，成功保存 `[90,90]`。滑块盒都为 **20×20**，x 分别 **302、303**，中心命中上层滑块。再从重合处向左连续移动三个触摸步，参考样本依次显示 `[83,90] → [77,83] → [70,77]`，松手发送一笔 `[70,77]`。手指只拖动一次，两端都走动。以同版 TDesign Slider 单独挂载同样的初值，重现相同三步，确定是锁定版本在端点重合后的行为。D33/W24 要求双端操作和稳定落值，等值是否可作为业务合法状态需由产品确认。若保留等值，控件需要给用户稳定可预测的端点选择。原生探针的旁边静态原生样本摘要仍显示默认 10–90%，原生对照以探针的滑块和事件为证据。DOM 定位 `[role=slider]`、`.t-slider__dot`。[重合图](autonomous-review-evidence/range-coincident.png) · [重合几何](autonomous-review-evidence/range-coincident.json) · [参考拖动事件](autonomous-review-evidence/range-target-touch-left.json) · [参考结果图](autonomous-review-evidence/range-target-touch-left.png) · [同包原生事件](autonomous-review-evidence/range-native-touch-left.json) · [原生实拍](autonomous-review-evidence/range-native-touch-left.png) · [Slider 收发事件](../../../cdp-reference/SliderRow.vue#L42)

### A04 · Concern · R09 搜索隐藏已选项时缺少整体选择线索 · 中置信

打开多选，搜索“李四”。此时只显示一条 **358×82** 的未选行，初始已选张三在列表外。点李四后画面只有一条勾选行，适配器实际暂存 `['alice','li']`。确认按钮外观在两种状态中相同，当前结果区无总数或跨筛选提示。D23/P05 要求搜索时保留已选，已观察到该行为正确。风险在于用户可能把当前结果当成全部提交对象。是否需要总数、已选预览或提示，应根据业务误选代价决定。DOM 定位 `.reference-search input`、`[data-choice][role=checkbox]`、`.t-navbar__right button`。[筛选前已有选项被隐藏](autonomous-review-evidence/checkbox-selection-hidden-by-filter.png) · [加入李四](autonomous-review-evidence/checkbox-selection-filtered.png) · [几何与草稿记录](autonomous-review-evidence/checkbox-selection-filtered.json) · [选择和筛选状态](../../../cdp-reference/samples/CheckboxSample.vue#L15)

### A05 · Decision Required · R09 两处同文案设置默认呈相反状态 · 高置信

主页面「同时通知其他设备」在 **358×82** 的行内显示未选，说明写着将提醒同步到已登录的设备。与其同屏的「设备通知偏好」摘要显示「已开启」。进入该页，**358×56** 的同文案勾选行显示已选。两页 DOM 分别为 `aria-checked=false`、`true`，源码保存值及写入动作独立。两份正式规格允许即时项与外层草稿项并列展示，未定义这两个同名业务意图之间的关系。需人工明确它们是否代表不同范围。若独立，文案需要提供作用域。若同一设置，两处显示应能解释生效时机及当前值。DOM 定位两个页面的 `[role=checkbox]`。[主页面](autonomous-review-evidence/checkbox-parent-context.png) · [设备偏好](autonomous-review-evidence/checkbox-device-context.png) · [主页面测量](autonomous-review-evidence/checkbox-parent-context.json) · [子页测量](autonomous-review-evidence/checkbox-device-context.json) · [两个状态来源](../../../cdp-reference/samples/CheckboxSample.vue#L15)

## 其他独立核对发现

### A06 · Violation · R03/R05 的同语义字段字体与占位符分裂 · 高置信

390 中文浅色下，昵称 input 和占位符是 Arial **16/24、400**，占位符 `rgb(117,117,117)`。R03 密码与人数上限、R05 人数上限是继承 Cell Note 的 **14/22、400**，字体族为 PingFang SC、Microsoft YaHei、Arial Regular，占位符 `rgba(0,0,0,.4)`。两边正文颜色及字重相同。大字暗色为 **32/48** 对 **28/44**，占位符分别为 rgb(117,117,117) 与 rgba(255,255,255,.35)。同宽同布局意图的原生 Input 对照采用统一样式。HTML 替代保留了密码权限与数值编辑态，样式没有传承 D01/D11 的同语义契约。DOM 定位 `.reference-input input` 与 `input.reference-input` 的 `::placeholder`。[常规图](extended-review-evidence/r03/normal/target.png) · [常规样式](extended-review-evidence/r03/normal/target.json) · [大字样式](extended-review-evidence/r03/stress/target.json) · [原生同文案对照](extended-review-evidence/r03/normal/native-matched.png) · [继承规则](../../../cdp-reference/reference.css#L105)

### A07 · Violation · R03/R05 的错误区域无法完整易读地换行 · 高置信

320 英文 200% 时，固定 Label 列约 **148.47**，输入及其错误被压到 **91.53**。R03 长昵称加清空后，实际输入只宽 **35.53**。R05 输入 `-123.4` 后，只该字段错误的文字盒为 **91.53×560**，从 y=225 开始，画面出现 `unlimite / d`、`member / s.`，视口内只看得到部分修正要求。R05 同屏昵称字段的短错误也出现最后一个字母独占一行。通过检查焦点可知首错定位成功。D12/D14/D43 及任务书回归 B 的完整可读换行仍未满足。DOM 定位 `.reference-input-cell .t-cell__title`、`.t-form__item-extra`、`.reference-clear`。[R05 长错误截图](autonomous-review-evidence/form-second-error-focus.png) · [测量与焦点](autonomous-review-evidence/form-second-error-focus.json) · [R03 有清空时](extended-review-evidence/r03/stress/fields-filled-error.png) · [字段列和错误缩进](../../../cdp-reference/TextField.vue#L98)

### A08 · Defect · 关键布局边界与标题辨识 · 高置信

无标题首卡的 R01/R03/R04/R08/R09 在 y=48 紧贴 Navbar。R10 详情两张卡边界分别为 y=48–104 与 y=104–160，危险操作视觉上与资料连成一组。R04 和 R09 相邻无标题卡有 **16** 间隔。这是同类组合不统一，期待设计给出首尾和组间的具体 token。在独立的 320 英文暗色 200% 检查中，R05 Create room 标题自然宽 **214.75**、实得 **122.42**，R09 选择页 Notify members 自然宽 **273.94**、实得 **102.64**，截图只剩 `Crea…`、`Not…`。同条件 R05 无右按钮的原生对照能保留完整标题。R06 左说明与右简介缩略同时存在时，大字下摘要只得 **43.05**，两行显示同样的 `T…`。D43 允许普通单行缩略，缺陷判断落在不可区分的上下文以及未形成视觉边界的危险组。DOM 定位 `.reference-list .t-cell-group--card`、`.t-navbar__center`、`.reference-value .t-cell__note`。[R10 详情图](extended-review-evidence/r10/operations/target-detail.png) · [详情矩形](extended-review-evidence/r10/operations/target-detail.json) · [R05 大字](extended-review-evidence/r05/stress/target.png) · [R05 测量](extended-review-evidence/r05/stress/target.json) · [R09 选择页测量](extended-review-evidence/r09/stress/multiple.json) · [R06 大字测量](extended-review-evidence/r06/stress/target.json) · [容器样式](../../../cdp-reference/reference.css#L15)

### A09 · Defect · R10 侧滑使操作对象消失，确认按钮文字抵边 · 高置信

320 英文 200% 下，侧滑危险动作宽 **289.03**，Card 宽 **288**，第一条成员行完全移出可见区域。界面呈现一整块 **288×172** 红色动作，触发前无法知道是 Alice。确认标题可正确辨认对象。确认层 Remove 按钮宽 **114**，文本 Range 宽 **122.28**，文字 x=161.86–284.14 超出按钮 x=166–280，渲染中贴边。Cancel 的正文较短仍可辨认。两点都能从截图看出，危险确认机制本身有效。DOM 定位 `.t-swipe-cell__right .swipe-remove`、`[data-member]`、`.t-dialog__button`。[展开图](extended-review-evidence/r10/stress/open.png) · [展开矩形](extended-review-evidence/r10/stress/open.json) · [确认图](extended-review-evidence/r10/stress/confirm.png) · [按钮文字与盒边界](autonomous-review-evidence/remove-network.json) · [侧滑组合](../../../cdp-reference/samples/SwipeSample.vue#L105)

### A10 · Violation · 已锁定的写入状态缺少可识别的视觉反馈 · 高置信

R04 键盘把音量改到 21%，请求保持未决，20px 滑块变成锁定皮肤，未出现 Loading。R09 即时复选呈通常的蓝勾，重复触摸无新增请求，等待时也无 Loading。R05 有可见的 Navbar Loading，但同时锁定的间隔入口仍保留箭头与 tabIndex=0，点不开，也未标明 disabled。R07 的原生 Switch Loading 与 R08 的就地 Loading 提供了能辨认的对照。D24/D29 已要求最小区域的等待表达和真实操作暗示。DOM 定位 `.reference-track [role=slider]`、`[role=checkbox][aria-busy]`、`.reference-value[role=button]`。[Slider 待决图](extended-review-evidence/r04/operations/target-pending.png) · [事件与控制](extended-review-evidence/r04/operations/target-pending.json) · [Checkbox 待决图](autonomous-review-evidence/checkbox-focused-pending.png) · [事件与 aria](autonomous-review-evidence/checkbox-focused-pending.json) · [Form 操作](extended-review-evidence/form-pending-interval.json) · [Switch 参照](extended-review-evidence/r07/operations/target-bottom.png)

### A11 · Concern · R09 大字 Search 输入几何超出容器 · 高置信现象，中置信触达影响

320 英文暗色 200% 下外壳 **288×40**，内部输入 **238×50**，上下各超出 **5**。占位符在参考原图只显示到 `Search member` 附近。独立原生 Search 壳同为 40、输入也是 50，但全宽容器能呈现完整文案。键入、清空及筛选均能工作，未在设备上证明外扩区域的手指命中问题。DOM 定位 `.t-search`、`.t-input__keyword`。[参考图](extended-review-evidence/r09/stress/multiple.png) · [参考几何](extended-review-evidence/r09/stress/multiple.json) · [原生图](extended-review-evidence/r09/stress/native-matched.png) · [原生几何](extended-review-evidence/r09/stress/native-matched.json) · [独立搜索位置](../../../cdp-reference/samples/CheckboxSample.vue#L148)

### A12 · Decision Required · R07 原生 Switch 外沿可操作区是否扩展 · 高置信几何

R07 的参考和原生 Switch 都是 **45×28**。围绕中心测 `elementFromPoint`，纵向 ±13 命中开关，±18 命中 Cell。R03 的清空目标则为 **44×44**，R09 选择以整行承载。D32 明确 Switch 只能操作自身。设计需定下是否保留原生命中区，或扩大只作用于开关的透明触达区域。浏览器触摸命中修正和真机物理触达需另测。DOM 定位 `.t-switch` 和容纳它的 `.t-cell`。[参考状态图](extended-review-evidence/r07/operations/target-bottom.png) · [原生图](extended-review-evidence/r07/normal/native.png) · [实际命中测量](extended-review-evidence/switch-hit.json) · [Switch 实现](../../../cdp-reference/SwitchRow.vue#L40)

## 十个样本的审查结果

每行的 **Passed** 仅覆盖写明的状态。置信度采用本报告前述口径。

| 样本 | 已检查的 Passed 项与可复查证据 | 仍有发现 |
| --- | --- | --- |
| R01 Cell | **高**。长 Matrix ID 在约 215 宽的 `.t-cell__note` 内省略，原文滚动宽 531，复制动作与一枚右侧图标同处一行。暗色大字下，在线文字和头像同时可辨，头像保留 48×48。已有实际复制事件记录。 [常规图](extended-review-evidence/r01/normal/target.png) · [原始矩形](extended-review-evidence/r01/normal/target.json) · [本轮在线图](autonomous-review-evidence/online-avatar.png) · [在线 DOM](autonomous-review-evidence/online-avatar.json) | A08 |
| R02 Dialog | **高**。正常态 `[role=dialog]` 有一个「修改昵称」标题，输入 `aria-label=昵称`。必填错误与输入同从 x=63.5 起。在大字上置 Toast 下，输入仍位于 y=284–332，Toast 底 y=178。 [唯一标题与字段错误](extended-review-evidence/r02/operations/target-error.png) · [字段矩形](extended-review-evidence/r02/operations/target-error.json) · [大字失败](autonomous-review-evidence/toast-r02.png) · [大字测量](autonomous-review-evidence/toast-r02.json) | A01、A02 |
| R03 Input | **高**。必填星号与标签同侧，密码值在实际截图中保持遮罩，未见可点眼睛。人数输入初值显示 0，常规时三个真实编辑区高 44。 [有值图](extended-review-evidence/r03/operations/target-filled-empty-number.png) · [常规测量](extended-review-evidence/r03/normal/target.json) | A01、A06、A07、A08 |
| R04 Slider | **高**。单端/双端轨道在 320 大字下均从 x=32 起，容器宽 256。原生对照及现有运行中的非重合端点用例覆盖了正常触摸端点与垂直滚动取消的分开处理。认定仅限普通轨道几何和已执行的非重合路径。 [窄屏图](extended-review-evidence/r04/stress/target.png) · [窄屏 DOM](extended-review-evidence/r04/stress/target.json) · [触摸用例](../../../cdp-reference/tests/samples.spec.ts#L696) | A03、A08、A10 |
| R05 Form | **高**。可见右上创建及其加载指示，普通中文状态创建按钮高 40。大字校验已把焦点定位在实际错误的 44 高数字输入。业务处理时可见单层 Dialog。 [等待图](extended-review-evidence/r05/operations/target-pending.png) · [等待几何](extended-review-evidence/r05/operations/target-pending.json) · [首错焦点](autonomous-review-evidence/form-second-error-focus.json) · [业务 Dialog](extended-review-evidence/r05/operations/target-business.png) | A01、A06、A07、A08、A10 |
| R06 Textarea | **高**。大字长正文的 `textarea` 可见约 273 高、内容滚动高度 816，顶部的取消和保存仍独立可见，页内草稿与独立保存区有不同文案。认定限所测的 Sheet 布局和输入滚动。 [长文图](extended-review-evidence/r06/operations/target-long.png) · [大字 Sheet](extended-review-evidence/r06/stress/editor.png) · [本轮长文尺寸](autonomous-review-evidence/textarea-network.json) | A02、A08 |
| R07 Switch | **高**。同屏两颗同步中开关显示各自指示，末组失败复走时提示能指向浏览器分组。用 `.t-switch` 测得本体 45×28，与原生相同。只读组为值文本。 [状态图](extended-review-evidence/r07/operations/target-bottom.png) · [开关矩形](extended-review-evidence/r07/operations/target-bottom.json) · [失败图](extended-review-evidence/r07/operations/target-failure.png) | A12。分组文字在大字下的省略已观察，尚未逐组验证可区分度 |
| R08 Picker | **高**。参考工具栏标题在 320 大字条件下占满 320，取消与确认完整可见。实际键盘更改提醒间隔后，网络失败时原选预览 30 分钟保留，工具栏仍可用。 [大字图](extended-review-evidence/r08/stress/picker.png) · [标题 DOM](extended-review-evidence/r08/stress/picker.json) · [本轮失败预览](autonomous-review-evidence/toast-r08.png) · [选择和拒绝事件](autonomous-review-evidence/toast-r08.json) | A02、A08 |
| R09 Checkbox | **高**。多选可从整行操作，李四行实测 358×82，筛选前的选项在加入李四后仍保留。另复看圆形单选与带理由的禁用文字。 [本轮多选截图](autonomous-review-evidence/checkbox-selection-filtered.png) · [行几何及草稿](autonomous-review-evidence/checkbox-selection-filtered.json) · [单选图](extended-review-evidence/r09/operations/target-single.png) | A04、A05、A08、A10、A11 |
| R10 SwipeCell | **高**。正常成员侧滑操作宽 96、高 82，确认弹层标题按实际对象显示。失败后仍在 Alice 的命令上下文且可以继续操作，未观察到乐观移除。 [普通侧滑截图](extended-review-evidence/r10/operations/target-open.png) · [侧滑边界](extended-review-evidence/r10/operations/target-open.json) · [本轮失败与目标](autonomous-review-evidence/remove-network.json) | A02、A08、A09 |

## 需要人工确认的设计取舍

- A03 的即时范围是否接受相等端点。允许相等时，需要为重合后的可预测调节确立规则。
- A04 是否需要在搜索结果之外表达整体已选状态。建议依据一次误选的业务影响决定。
- A05 两处设备通知设置的作用域。它决定要调整文案还是同步业务状态。
- A08 页面首尾和组间间距、关键导航标题在大字模式下保留的最小可读语义。
- A12 Switch 的可触达范围是否应超出原生绘制边界，按真机触达决定。

## 未验证与记录边界

- 真机软键盘、系统级字体缩放、iOS/Android 返回手势、物理安全区、VoiceOver/TalkBack 播报和移动浏览器差异未验证。键盘和触摸证据来自 Chromium，200% 来自项目字体 token 调整。
- 只在可控适配器验证写入、拒绝、回滚和访问权限相关的既有用例。真实业务网络、剪贴板系统提示与设备通知实际送达未作视觉结论。此次未逐一测所有本地化字符串和所有状态组合。
- 新截图为审查观察证据。源码、测试、正式规范及已有视觉证据保持原样。
