# WeMatrix CDP 第四阶段扩展独立设计审查

> 历史阶段存档。文中的独立入口、服务器命令和实现路径对应本报告记录的提交。当前评审入口为 WeMatrix 设置 → 调试 → 控件展示。参阅 [集成审查记录](../reference-playground-integration-review.md)。

**参考实现需修订，等待审查结果确认。** 在当前提交复现 5 项 P1、6 项 P2、1 项 P3。优先处理页面与分组留白、同语义输入的字体和宽度、大字错误提示，以及侧滑后完全看不到成员身份的问题。本轮只生成审查报告和独立证据。

## 审查范围与方法

- 审查提交 `2efe3f643add963e6a1d539a293ac324114ba121` 从任务书起点往前一笔参考实现提交。通读 Design System v1.0、Component Specifications v1.0 和 Reference Implementation SPEC，分别按设计决策、控件预期和样本范围使用。逐例查阅相关官方 Demo 的实际 Vue 源码和锁定包渲染逻辑。29 个相关 Demo 文件在设计所引上游快照和 1.17.2 发布提交中逐字节一致。原生对照为在本地运行的 Demo 摘录。R03 另用三个同文案、同右对齐的 TDesign Input 做对照，R09 另挂载同一 Search 做独立对照。[官方发布源码](https://github.com/Tencent/tdesign-mobile-vue/tree/0b4f11a87117ef032ccb38fde29fcc96b9002d95/src) · [29 项源码索引](extended-review-evidence/upstream-source-index.json) · [本地对照入口源码](../../../cdp-reference/NativeComparison.vue)
- 使用 Chromium 159.0.8154.6、TDesign Mobile Vue 1.17.2、移动端模拟及触摸输入。对十例分别采集 390×844 中文浅色、320×568 中文浅色、430×932 中文暗色、320×568 英文暗色及 200% 字体与行高 token。对关键状态实际点击、输入、滑动、使用键盘，并通过本地适配器保持请求未决或返回失败。记录 `getBoundingClientRect`、文字 Range、`getComputedStyle` 和 `::placeholder`。下文长度为 CSS px，截图和 JSON 同名配对。200% 是 token 压力测试，真机系统字体、软键盘、系统返回手势、安全区和读屏需实机验证。[环境](extended-review-evidence/environment.json) · [独立入口](http://127.0.0.1:5186/cdp-reference/)
- 已查看四套两侧对照及关键状态原图。判断依据为截图、测量与实际操作结果。原有测试仅用于定位遗漏的断言。P1 表示核心内容、布局或高风险操作的明显阻塞，P2 表示一致性、辨识或可达性的实质问题，P3 表示已实测的原生边界与待约定的验收准则。[390 R01–R05](extended-review-evidence/normal-1.jpg) · [390 R06–R10](extended-review-evidence/normal-6.jpg) · [320 中文 R01–R05](extended-review-evidence/narrow-1.jpg) · [320 中文 R06–R10](extended-review-evidence/narrow-6.jpg) · [430 暗色 R01–R05](extended-review-evidence/wide-1.jpg) · [430 暗色 R06–R10](extended-review-evidence/wide-6.jpg) · [320 大字 R01–R05](extended-review-evidence/stress-1.jpg) · [320 大字 R06–R10](extended-review-evidence/stress-6.jpg)

## 逐项问题

### E01 · P1 · 页面与 Card 边界留白不统一

- **范围、实测和现状。** 无标题首卡 R01/R03/R04/R08/R09 接在 Navbar 下，间距 **0**。R10 详情也为 0，成员资料卡与危险操作卡间隔仍是 **0**，两块独立卡片在视觉上粘连。R02/R05/R06/R07/R10 列表首卡距 Navbar **45**，这 45 全来自组标题盒。R04、R09 的无标题相邻卡用 **16**。R07 滑到底后末 Card 下边界 y=844，List 同为 y=844，底部只余 **0**。R09 的独立 Search 下有 8 的容器留白，说明页面顶部确实存在不同组合，需要分别定义。
- **预期和原生对照。** Navbar 下首个内容区域有明确的页面留白。组标题和其 Card 形成一个单元，相邻组有节奏一致的间隔，危险区与资料区清晰分隔，List 滚到底后仍保留底部余量。原生 Card 摘录 R01 同样顶边 y=48，官方 Card Demo 只给分组，页面外层间距由组合负责。[原生 Card](extended-review-evidence/r01/normal/native.png) · [R01](extended-review-evidence/r01/normal/target.json) · [R07 滚底](extended-review-evidence/r07/operations/target-bottom.json) · [R10 详情图](extended-review-evidence/r10/operations/target-detail.png) · [R10 详情测量](extended-review-evidence/r10/operations/target-detail.json)
- **根因与归类。** List 只有 `env(safe-area-inset-bottom)`，没有普通上下留白。无标题 Card 的 16 间距靠调用点手工加类，详情漏加。代码和规范均需处理。D06/D44/D45、组件规格 §2.1 规定容器职责及避免重复 padding，缺少首尾与不同标题组合的间距矩阵。原生 Card 局部默认值本身正常。[List 与间距样式](../../../cdp-reference/reference.css#L34) · [R10 两张卡](../../../cdp-reference/samples/SwipeSample.vue#L135)
- **修复建议与断言。** 明确页面容器负责首尾、CardGroup 负责组间、Cell 负责行内。以原生 spacer token 和实际对照确定数值。逐一测 Navbar→标题、Navbar→无标题卡、标题→卡、卡→下组、滚底时末卡→可视底部。覆盖 R10 独立危险组和 R09 Search，断言标题贴卡并主动检测重复边距。

### E02 · P1 · R03/R05 同语义输入使用不同字体与占位符样式

- **范围、实测和现状。** R03 昵称使用 TDesign Input。值和 Placeholder 均为 **Arial 16/24、400**，浅色 Placeholder 为 **rgb(117,117,117)**。密码和人数上限实际是 HTML input，继承 Cell Note，值和 Placeholder 为 **PingFang SC / Microsoft YaHei / Arial Regular，14/22、400**，Placeholder 为 **rgba(0,0,0,.4)**。在英文暗色大字条件下仍是 **32/48** 对 **28/44**，昵称占位符仍为 rgb(117,117,117)，HTML 为 rgba(255,255,255,.35)。R05 的昵称与人数上限同样分裂。已核对普通状态字重和正文前景色一致，当前差异集中在字体族、字号、行高与 Placeholder 前景。R02 Dialog 的同语义昵称走 16px 原生 Input，R06 文本域正文也为 16px。
- **预期和原生对照。** 横向编辑器的三类文字使用同一主题字体契约，值、Placeholder、错误各有一致的语义色。官方特殊输入 Demo 展示了密码眼睛与数值类型。同数据的三条原生 Input 都为 16/24、400，三种占位符同色，放大后统一为 32/48。[R03 当前图](extended-review-evidence/r03/normal/target.png) · [R03 样式](extended-review-evidence/r03/normal/target.json) · [大字样式](extended-review-evidence/r03/stress/target.json) · [原生同文案图](extended-review-evidence/r03/normal/native-matched.png) · [原生样式](extended-review-evidence/r03/normal/native-matched.json) · [R05 样式](extended-review-evidence/r05/normal/target.json) · [官方特殊输入源码](https://github.com/Tencent/tdesign-mobile-vue/blob/0b4f11a87117ef032ccb38fde29fcc96b9002d95/src/input/demos/special.vue)
- **根因与归类。** HTML 替代用 `font: inherit` 从 Note 接入，用另一套 Placeholder token。TDesign 1.17.2 密码模式附带眼睛，浏览器原生 number 也会丢弃某些未完成输入，这两项限制解释替代的必要性。视觉失配由本地样式引入。D01、D11、D30、D45 与 F01/F03/F04 已要求一致的原生视觉和语义，欠缺替代实现的逐属性验收清单。[样式](../../../cdp-reference/reference.css#L105) · [分支](../../../cdp-reference/TextField.vue#L73)
- **修复建议与断言。** 以锁定版正常编辑文字与 Placeholder 的有效 token 建立共同契约。在明暗、空值、输入值、遮罩、放大和只读条件下，比较真实 input 与 `::placeholder` 的 family、size、weight、line-height、color、opacity。保留未授权无眼睛的保护，新增有授权才可显示、显隐不改变焦点及光标的专项验证。

### E03 · P1 · Inline Input 固定比例浪费右栏

- **范围、实测和现状。** R03 昵称、密码、人数上限，R05 昵称、人数上限。390 宽时昵称、密码、人数上限编辑器同从 **x=178.39** 开始，宽 **179.61**。320 暗色 200% 时 Label 栏一律宽 **148.47**，Name 含必填标记的可见文字约 **109.53**，Limit 约 **97.42**，编辑区却同为 **91.53**。昵称有值时，44×44 清空按钮及邻距将输入压至 **35.53**，图上只剩 `L…`。原生行同条件下，Nickname 编辑区宽 **125.47**，Password 仍附原生眼睛。常规 390 无图标原生昵称编辑区 x=64 至 374，布局语义与参考卡不同，但能验证左区随实际 Label 改变。
- **预期和原生对照。** Label 按文字与必填标记的自然宽度布局，受合理最大宽度约束。Label 与编辑区之间保留同一最小间距，编辑区吃满剩余宽度并右对齐。清空/眼睛只在适用状态保留宽度，图标可触达。描述仍按完整单词换行。短标和长标的宽度应有可测差别。[大字填值图](extended-review-evidence/r03/stress/fields-filled-error.png) · [框测量](extended-review-evidence/r03/stress/fields-filled-error.json) · [原生横排](extended-review-evidence/r03/normal/native-matched.png) · [大字原生测量](extended-review-evidence/r03/stress/native.json)
- **根因与归类。** `--field-title-fraction` 为 .4、容器查询后 .58，Label 用固定 flex basis，Input 的说明也被锁在该列。原有测试检查 Label 在编辑器左侧与编辑器高 ≥44，输入实际宽度和保留图标状态缺断言。D11/D12 和规格 §2.1 要求弹性和最小间距，未明确自然宽、上限与编辑区最小预算，本轮用户已明确预期。[字段布局](../../../cdp-reference/TextField.vue#L98) · [既有断言](../../../cdp-reference/tests/review-fixes.spec.ts#L281)
- **修复建议与断言。** 使用自然宽收缩的 Label 和共享 gap，以剩余空间作为编辑区。先保留真实图标触达再分配宽度。逐档测试短/长 Label、必填、带描述、空值、长值、清空和有/无显隐权限。测量自然 Label Range、Label 盒与输入起点间距、输入可用宽度和最右边界。点击 Label、编辑内容和图标分别验证焦点、值和写入次数。

### E04 · P1 · R03/R05 错误机械继承窄编辑列

- **范围、实测和现状。** R05 英文大字的 `Enter a nickname` 在约 **91.53** 宽的错误文字区分成三行，最后一个 `e` 独占一行。R03 人数上限的短必填错误占四行，错误容器高 **124**。R03 数字说明另被放在左列，200% 时分成两行，输入与最下方错误相隔显著。两页错误确实从输入 x=196.47 起，当前对齐只保证坐标。390 下 R05 同一原生 FormItem 反馈宽 **258**，从输入 x=116 起即可读。R02 全宽无标题编辑的错误和输入同起点 x=63.5 也可读。
- **预期和原生对照。** 普通横向输入的错误读起来连续，保留可区分的必填、说明和错误层级。空间足够时错误与编辑起点一致。窄宽时允许错误使用更宽的行内或下一行内容区，并按整词换行。错误状态不挤压图标和输入。[R05 大字截图](extended-review-evidence/r05/stress/required.png) · [实际盒与文字位置](extended-review-evidence/error-alignment.json) · [R03 大字](extended-review-evidence/r03/stress/fields-filled-error.png) · [原生 Form 错误](extended-review-evidence/r05/operations/native-required.png) · [原生测量](extended-review-evidence/r05/operations/native-required.json) · [R02 参照](extended-review-evidence/r02/operations/target-error.json)
- **根因与归类。** FormItem 左 padding 用与固定 Label 同一比例手算，继而用 `overflow-wrap:anywhere`，导致单词拆碎。D14/D43、规格 §2.1 与任务书回归 B 已要求完整可读、原生间距和反馈。对“输入起点对齐”与“错误易读”冲突时可占整行的避免策略欠明确。既有验收只比起点和纵向顺序。[错误偏移](../../../cdp-reference/TextField.vue#L114) · [断词](../../../cdp-reference/reference.css#L88) · [既有几何](../../../cdp-reference/tests/layout.spec.ts#L86)
- **修复建议与断言。** 用实际 Label 和内容区对齐代替重复比例公式。编辑区小于已定义的可读宽度时让错误退到更宽的可用列。用 Range 或逐词布局测量确认普通英文单词不被拆开，另测长 URL 等必须断行的例外。覆盖同一错误在 R02/R03/R05/R06 的首错定位、修复消失、一处反馈，以及有说明时的垂直顺序。

### E05 · P2 · 大字下 Navbar 标题失去页面辨识度

- **范围、实测和现状。** 320 英文暗色 200% 下，R03/R04/R05/R06/R07/R08/R09/R10 页标题发生省略，R05 创建页和 R09 确认页最严重。R05 标题自然宽 **214.75**，实得 **122.42**，右侧 Create 按钮宽 **133.58**。画面为 `Crea…`。R09 选择页标题自然宽 **273.94**，实得 **102.64**，画面为 `Not…`。R01 的 Account details 在约 267 刚可放下，R02 的 Profile 完整。当前按钮可操作，页面语义只剩零碎前缀。
- **预期、原生对照和分类。** 保留原生 Navbar 公开 action，空间不足时仍能辨认所在任务。R05 原生对照因提交按钮在表单底部，完整显示 Create room，这一差异反映可用空间。R09 原生基础页同样会省略，属于锁定版本的单行限制。参考实现的三列最小内容预算把业务标题进一步压缩。D15/D39/D45/D43 给出按钮位置与普通省略原则，缺少关键页面标题的可读降级规则。既有测试只测范围不重叠。[R05 对照](extended-review-evidence/stress-1.jpg) · [R09 图](extended-review-evidence/r09/stress/multiple.png) · [R09 测量](extended-review-evidence/r09/stress/multiple.json) · [三列布局](../../../cdp-reference/reference.css#L15) · [既有断言](../../../cdp-reference/tests/layout.spec.ts#L144)
- **修复建议与断言。** 先用可区分的短本地化标题和适度缩减按钮外侧留白，再验证原生可支持的断行或密度变体。以文案实际宽度或约定的关键短语验证标题完整保留，额外测同屏标题、返回、带 Loading 的 action 均不碰撞且可操作。

### E06 · P2 · Cell 左右区限宽让主次信息一起坍缩

- **范围、实测和现状。** 主要影响 R01 账户说明、R02 两条昵称入口、R05 提醒间隔、R06 两类简介摘要、R07 Switch 行、R08 通知级别、R09 三类设置入口、R10 成员说明。R01 在 320 常规浅色下，短值 alice 占 **122.25**，标题说明列约 **117.75**，中文句尾单字落下一行。英文 200% 出现 `Identifie / s this / account.`。R06 同一个初始简介，390 时因第二行左说明长，右摘要获得 **100**，第一行却有 **142**，相同值只有第二行省略。320 大字两个摘要都只剩 **43.05** 和 `T…`。R08 的 All messages 实际 **66.09**、文字自然宽 **170.53**，同时只剩 `Alert le…`、`All…`。R09 通知成员和默认联系人长 Label 分到 **117.75**，仅凭前缀辨认。R07 的 Notification previews 和 Message alerts 共用右侧 45 宽控件，大字下同页出现多个相近截断项。R10 的 48px 头像与箭头保留，对照原生无头像行能在大字完整显示 Room admin、Product team，参考行各占两行。该差异需作为 Avatar 组合的宽度代价纳入验收。
- **预期和原生对照。** 优先保留操作对象和当前值的可辨识性，描述用剩余区域自然按词换行。必要时使用短本地化文案或给描述整行，保留控件与箭头边界。原生 R01 同样有说明窄列，R08 原生会让右标题跨行，R10 无头像对照揭示空间来源。优先认可有语义的缩略，避免两列同时失去区分性。[原生与参考大字对照 01–05](extended-review-evidence/stress-1.jpg) · [06–10](extended-review-evidence/stress-6.jpg) · [R06 测量](extended-review-evidence/r06/stress/target.json) · [R08 测量](extended-review-evidence/r08/stress/target.json) · [R09 测量](extended-review-evidence/r09/stress/target.json)
- **根因与归类。** 通用 46% 上限和 nowrap 遇到 R06 的 66% 例外、R08 的 57% 例外及原生 Note 剩余区，没有按内容角色分配宽度。全局 `overflow-wrap:anywhere` 优先填行会拆普通单词。D20/D43 已规定单行摘要与描述自然换行，规格未给左右同时不足时的降级、说明参照边界和最小可读内容。原生限制是单行省略契约和 Card 自带缩进，参考三种限宽及断词规则是代码选择。[共享样式](../../../cdp-reference/reference.css#L43) · [R06 样式](../../../cdp-reference/samples/TextareaSample.vue#L127) · [R08 样式](../../../cdp-reference/samples/PickerSample.vue#L76)
- **修复建议与断言。** 先给箭头、头像、Switch 保留实际足迹，再按主 Label、说明、摘要角色分配文字区域。对同任务的并排语义要求相同值有稳定可比较宽度。使用文字 Range、盒可用宽度、行数与溢出方向断言，定义长标与合法最长值的测试集，在人审中验证省略后仍能区分相邻入口。

### E07 · P2 · R04 轨道正确，首行的标题与当前值贴合

- **范围、实测和现状。** R04 即时音量、双端范围、复用 SliderRow 的预设。大字下音量标题盒 x=32、宽 **195.23**，值从 **227.23** 起，水平间距 **0**。双端标题盒宽 **144.13**，范围值从 **176.13** 起，同为 0。图上省略号直接挨着 20% 或 10–90%。轨道容器在 320 的内容边界仍为 x=32–288，保持了先前审查验证过的整行轨道。
- **预期、原生对照与根因。** 同一个首行给标题和值保留原生 Cell 提供的语义间隔，长值只影响首行。参考用 `display: contents` 展平 title 后，原生 title 的 16 margin 不再形成布局，Grid 未定义列间隔。范围 Demo 单独使用原生 Slider，横向标题值对照来自本地原生 Cell。D12/D33/D45 和 P08 足以覆盖间距和轨道要求，原有几何断言集中在轨道，对顶行没有测量。[参考图与测量](extended-review-evidence/r04/stress/target.json) · [原生大字图](extended-review-evidence/r04/stress/native.png) · [Grid 布局](../../../cdp-reference/SliderRow.vue#L121)
- **修复建议与断言。** 在顶行恢复与同宽原生 Cell 一致的 token gap，明确轨道跨两列。验证 9%、100%、10–90% 加长文本时标题和值的间隔，同时约束轨道容器的两端边界和双端触达保持稳定。

### E08 · P2 · 部分写入锁定无法从界面辨认

- **范围、实测和现状。** R04 Slider 从 20% 到 21%，适配器一笔请求正在等待，控件被禁用，页面只以浅色轨道表示，**0 个可见 Loading**。R09 即时 Checkbox 等待时仍是普通已勾选，**0 个可见 Loading**，再次点无新增请求，失败才恢复。R05 Navbar 创建 Button 有明显 Loading，但同屏「提醒间隔」仍显示箭头、仍可 Tab（tabIndex=0，无 aria-disabled），等待中点不开，失败后用同一入口立即能打开。R07 原生 Switch 等待态和 R08 级别行提供了可辨认的就地忙态，同语义页面已有可参照模式。
- **预期、原生对照与根因。** 冻结的操作应反馈其暂时状态。原生 Slider、Checkbox 没有等价的公开 Loading 属性，参考把等待映射到单纯 disabled 或仅 aria-busy，Form 子入口则只在 click 内静默拒绝。D24/D28/D29 已明确最小范围忙态和不可兑现暗示。原测试检查禁重或 payload，遗漏状态可见性。[R04 请求与布局](extended-review-evidence/r04/operations/target-pending.json) · [R04 浏览器截图](extended-review-evidence/r04/operations/target-pending.png) · [原生 Slider](extended-review-evidence/r04/normal/native.png) · [R09 待决](extended-review-evidence/r09/operations/target-inline-pending.png) · [R09 失败](extended-review-evidence/r09/operations/target-inline-failed.json) · [R05 入口实测](extended-review-evidence/form-pending-interval.json) · [原生 Switch 状态](extended-review-evidence/r07/normal/native.png)
- **修复建议与断言。** R04、R09 在被写入的控制区显示就地等待反馈并保持宽度，区分权限禁用。R05 子入口根据实际锁定同步可交互状态、焦点与箭头。保留 Navbar 发起者的 Loading。测试保持请求未决，断言唯一视觉忙态、兄弟控件仍可用、锁定范围与可见暗示一致，失败后恢复焦点和值。[Slider](../../../cdp-reference/SliderRow.vue#L112) · [Checkbox](../../../cdp-reference/samples/CheckboxSample.vue#L168) · [Form](../../../cdp-reference/samples/FormSample.vue#L101)

### E09 · P3 · 原生 Switch 的可操作高度小于表单图标

- **范围、实测和现状。** R05、R07 的原生 Switch。在 390 下两页 Switch 绘制尺寸 **45×28**，R07 原生同尺寸。R07 参考和原生的 `elementFromPoint` 都显示中心偏移 ±13 仍命中开关，偏移 ±18 进入 Cell。移动 Chromium 对实际 tap 还有近邻目标修正，不能把 DOM 边界直接当作真机的物理命中范围。另一侧 R03 清空是 44×44，R09 Checkbox/Radio 可点整行。实际使用时同样是右侧操作，允许的触达区域不同，R07 组中仍能通过原生 Loading、禁用皮肤和只读文本区分不同状态。
- **预期、原生对照和分类。** 保留仅操作开关的语义。设计需决定是否在同一区域扩大开关的透明命中范围，且不能让说明文字切换。当前属于锁定 TDesign 默认尺寸与 D32 的组合边界，两份规范没有统一可接触范围或真机验收口径，未发现参考实现缩小开关本体。[实测命中点](extended-review-evidence/switch-hit.json) · [R07 实际图](extended-review-evidence/r07/normal/target.png) · [同包原生](extended-review-evidence/r07/normal/native.png) · [R05 同类尺寸](extended-review-evidence/r05/normal/target.json) · [行实现](../../../cdp-reference/SwitchRow.vue#L40)
- **修复建议与断言。** 若采用与清空键一致的高度，验证原生可配置的透明触达区或最小组件内扩展，让开关外观维持已测尺寸。分别测绘制矩形与真实命中矩形。实机点两端、中心和新边界，再点说明、禁用及只读区，分别断言允许一次、禁止零次。

### E10 · P2 · R06 错误与 Textarea 被计数和 Cell 底部留白隔开

- **范围、实测和现状。** R06 独立和表单草稿复用同一 Sheet。独立模式必填时，Textarea y=704–776，计数占 y=776–796，Cell 底部再留 **16**，FormItem 错误容器从 **y=812** 开始。编辑文字区到错误容器相差 **36**。x=32 的左边界正确，但实际上先看到右下灰色计数，再向左下找红字。R02 无计数 Dialog 中编辑器底到错误容器为 **8**。R05 原生 Form 的相同错误机制容器紧接 24px Input 底部。原生 Textarea autosize Demo 自身没有这一套计数和错误，不能单独提供两状态的排列基准。
- **预期、来源与根因。** 计数应从属于编辑与校验区域。错误、计数在内容区构成同一组，视觉上可从编辑内容顺序到达，无需跨一层 Card 留白。计数放 Cell 内，错误由 Cell 外侧 FormItem 输出，虚增了一层 Cell 内边距。D14/D34 和任务书回归 B 已明确整体反馈规则，未明确同时有计数和错误的排序与期望间隔，属规范缺口和组合实现问题。[Sheet 错误图](extended-review-evidence/r06/operations/target-required.png) · [Sheet 实测](extended-review-evidence/r06/operations/target-required.json) · [原生 Textarea](extended-review-evidence/r06/operations/native-editor.png) · [原生 Form 反馈](extended-review-evidence/r05/operations/native-required.json) · [计数与编辑模板](../../../cdp-reference/samples/TextareaSample.vue#L109) · [Cell padding](../../../cdp-reference/reference.css#L206)
- **修复建议与断言。** 约定计数和错误的上下位置或并排规则，错误仍唯一来自 FormItem。只消除该组合重复占用的垂直留白。测 textarea 底、计数、错误的文字与容器边界，覆盖无错、必填、超长及 200% 的两种保存边界，断言能滚动看到首错及操作。

### E11 · P2 · R09 Search 壳高没有跟随放大输入

- **范围、实测和现状。** R09 单选、多选选择页使用同一个 Search。320 暗色 200% 时，参考壳 x=16、宽 **288**、高 **40**、y=56–96。输入矩形 x=53、宽 **238**、高 **50**、y=51–101。输入区域从上下各伸出 **5**，占位文案尾部看不到完整的 members。查无匹配项仍能输入和清除，结果 Empty 正常渲染。独立原生 Search 的壳同为 **40**、内部输入同为 **50**，无 Card inset 的可用编辑区宽 **270**，截图能显示完整文案。
- **预期、来源与根因。** 文本、放大焦点与清除图标应在壳范围内，独立 Search 跟 Card 左右对齐时仍留有可读编辑宽度。底层是 1.17.2 固定壳高和 token 放大后的输入行高不同步，本地 16px inset 放大了横向空间不足。D07/D23/D45 规定位置和适配，规格缺少 Search 壳与控件放大尺寸的专门条件。[参考 Search](extended-review-evidence/r09/stress/multiple.png) · [参考尺寸](extended-review-evidence/r09/stress/multiple.json) · [原生 Search](extended-review-evidence/r09/stress/native-matched.png) · [原生尺寸](extended-review-evidence/r09/stress/native-matched.json) · [Search 组合](../../../cdp-reference/samples/CheckboxSample.vue#L148) · [外层间距](../../../cdp-reference/reference.css#L190)
- **修复建议与断言。** 优先核实原生支持的壳高调整，保持独立 Search，选择合适的窄屏文案。测壳与 input 的相交范围、搜索图标、键入值及清除的对齐和命中。通过接近视口边界的长查询验证选中值保留、零结果和恢复全量。

### E12 · P1 · R10 大字侧滑后危险按钮覆盖整个成员行

- **范围、实测和现状。** R10 两位成员复用 SwipeCell 与 Button。390 常规中文时，动作宽 **96**、成员 Card 宽 **358**，第一位成员的姓名和头像已随滑动离开左侧一部分。320 英文暗色 200% 时，按钮自然宽 **289.03**，超过 **288** 的卡宽。截图稳定后的第一行向左移约 **289**，卡中可见 **0** 的原始成员行，红色操作占满第一行 **288×172**。以键盘打开也出现同样布局。随后打开确认，标题正确显示 Remove Alice，保护仍有效。触发前整片红色区域已失去对象定位。
- **预期和原生对照。** 滑开后仍能辨认被操作的成员并有空间取消，危险命令始终要求带对象确认。常规原生右侧命令占 96，官方 Demo 的动作随文案自然伸展，库没有“正文保留可辨宽度”这一约束。项目采用按钮实现等价键盘操作，动作宽按放大文案和 32px 水平 padding 计算，没有按可用行宽降级。D35/D37 与 W45/W46/P06 规定命令与确认，未规定危险侧栏动作的最大占比或大字替代手段。过去的动作可点测试漏了主体可见宽度。[原生真触摸展开](extended-review-evidence/r10/operations/native-open.png) · [参考常规](extended-review-evidence/r10/operations/target-open.png) · [大字展开](extended-review-evidence/r10/stress/open.png) · [大字矩形](extended-review-evidence/r10/stress/open.json) · [确认对象](extended-review-evidence/r10/stress/confirm.png) · [实现](../../../cdp-reference/samples/SwipeSample.vue#L105)
- **修复建议与断言。** 为侧操作留可读宽度上限，通过短本地化动作或原生等价入口保持对象可辨认。测试明暗、双语言、200% 和长成员名称，测展开动画结束后头像或姓名的可见边界、危险命令边界与触达。实测滑动不导航、点命令只开一层、返回还焦、撤权中止。确认层按钮同步核对文字边界，200% 的英文 Remove 已贴近按钮两侧，应纳入本项复验。

## 每个样本的独立复做

| 样本 | 已实际检查的路径及结果 | 问题 | 对照及复现入口 |
| --- | --- | --- | --- |
| R01 Cell | 点击 Matrix ID，驱动收到一次复制并显示成功提示。核对可复制图标、非交互头像、长值缩略，320 中文描述因左列太窄断行。 | E01、E06 | [原生](extended-review-evidence/r01/normal/native.png) · [参考](extended-review-evidence/r01/normal/target.png) · [复制](extended-review-evidence/r01/operations/copy.json) |
| R02 Dialog | 打开昵称，清空提交，只有一个可见标题及一条字段错误。填写后模拟网络失败，草稿仍可见。其全宽错误为 R03/R05/R06 的跨页面对照。 | E01、E06 | [原生](extended-review-evidence/r02/operations/native-dialog.png) · [必填](extended-review-evidence/r02/operations/target-error.png) · [失败](extended-review-evidence/r02/operations/target-failure.png) |
| R03 Input | 分别输入长昵称、密码、空值和非法数字。遮罩可见且无眼睛，数字 0 初值在，窄屏有值时可见字宽锐减，错误断行。 | E01、E02、E03、E04、E05 | [原生同文案](extended-review-evidence/r03/normal/native-matched.png) · [参考](extended-review-evidence/r03/normal/target.png) · [非法数字](extended-review-evidence/r03/operations/target-invalid-all.png) |
| R04 Slider | 使用方向键微调，保持请求未决后拒绝，观察即时数值和回滚。量双端轨道及顶行。 | E01、E05、E07、E08 | [原生](extended-review-evidence/r04/normal/native.png) · [参考](extended-review-evidence/r04/normal/target.png) · [回滚](extended-review-evidence/r04/operations/target-rollback.png) |
| R05 Form | 空值提交定位昵称，填写后进入等待及业务拒绝 Dialog，单独复现网络拒绝恢复。子 Picker 的阻塞状态与可见入口比较。 | E01–E06、E08、E09 | [原生](extended-review-evidence/r05/normal/native.png) · [参考](extended-review-evidence/r05/normal/target.png) · [业务拒绝](extended-review-evidence/r05/operations/target-business.png) |
| R06 Textarea | 从普通编辑入口打开 Sheet，分别输入空文本和长文。观察计数、错误和滚动区域，复看暗色大字工具栏。 | E01、E05、E06、E10 | [原生](extended-review-evidence/r06/operations/native-editor.png) · [参考](extended-review-evidence/r06/normal/target.png) · [长内容](extended-review-evidence/r06/operations/target-long.png) · [大字 Sheet](extended-review-evidence/r06/stress/editor.png) |
| R07 Switch | 滚到最后一组点开关，保持未决后拒绝。核对禁用、只读、Loading 与失败反馈的形态，测几何命中范围。 | E01、E05、E06、E09 | [原生](extended-review-evidence/r07/normal/native.png) · [参考](extended-review-evidence/r07/normal/target.png) · [底部失败](extended-review-evidence/r07/operations/target-failure.png) |
| R08 Picker | ActionSheet 操作走 Tab、Shift+Tab、Enter，选择仅提及我产生一笔。打开滚轮见现值，常规直接确认相同值零新增请求。大字参考标题可见，原生工具栏标题只剩首字母附近，证实已有工具栏调整的必要性。 | E01、E05、E06 | [原生滚轮](extended-review-evidence/r08/stress/native-picker.png) · [参考滚轮](extended-review-evidence/r08/stress/picker.png) · [ActionSheet 键盘记录](extended-review-evidence/action-sheet-keyboard.json) |
| R09 Checkbox | 点即时勾选保持未决、重复点、拒绝回滚。进入多选、搜索无匹配、进入单选和外层设备偏好，并检查右侧勾选、禁用理由与 Empty。 | E01、E05、E06、E08、E11 | [原生](extended-review-evidence/r09/normal/native.png) · [参考](extended-review-evidence/r09/normal/target.png) · [单选](extended-review-evidence/r09/operations/target-single.png) · [多选](extended-review-evidence/r09/operations/target-multiple.png) · [设备偏好](extended-review-evidence/r09/operations/target-form.png) |
| R10 SwipeCell | 原生对照用触摸左滑，参考从键盘展开危险操作，查看具体成员确认，Esc 后进入详情。小屏大字下复测主体完全移出。 | E01、E05、E06、E12 | [原生展开](extended-review-evidence/r10/operations/native-open.png) · [参考展开](extended-review-evidence/r10/operations/target-open.png) · [参考详情](extended-review-evidence/r10/operations/target-detail.png) |

## 归类与验收落点

| 类型 | 进入下一轮的问题 |
| --- | --- |
| 设计规范缺陷 | 补 E01 的页面/分组/末尾几何矩阵，E03/E04/E06 的紧凑宽度与降级规则，E05 的关键标题预算，E09 的触达口径，E10 的计数和错误组织，E11 的 Search 放大容器，E12 的危险侧栏宽度预算。D01/D29 已能判定 E02/E08 的实现偏差。 |
| 代码实现缺陷 | E01–E08、E10–E12。E09 的绘制尺寸与原生一致，先由设计决定交互口径。 |
| 自动化测试缺陷 | 现有测试对行为、可见性、轨道和若干边界有覆盖。缺少页面留白矩阵、输入及伪元素样式比较、清空状态下的实际宽度、逐词可读及安全动作打开后的主体可见宽度。E07、E08、E11 同样需要可见状态和两层边界断言。每条建议均在上文列出。 |
| TDesign 原生限制 | E02 的原生密码眼睛与替代动机，E05 的单行 Navbar，E08 的 Slider/Checkbox 无对应公开忙态，E09 的 Switch 默认绘制及命中尺寸，E11 的 Search 放大壳高，E12 的原生动作区随内容宽度。R08 的原生 Picker 大字工具栏限制已实测，现有参考内调整有效。 |

建议复审先确认 E01–E04 和 E12 的预期，再用同一条件复测全部十个样本。证据为本轮观察记录，视觉基准仍待审查确认。
