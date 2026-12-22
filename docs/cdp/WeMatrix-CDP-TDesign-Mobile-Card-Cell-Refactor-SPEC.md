# WeMatrix CDP 重构执行规格 · TDesign Mobile Vue 与 Card Cell

2026-12-22 ｜ 交付对象 Codex ｜ 范围为生产 CDP、现有消费者、Playground、文档与回归测试

## 0. 执行指令

在最新 main 的完整工作树执行本规格。先记录基线 SHA、工作树、实际依赖和已有失败。不得覆盖本地改动。逐项实现并验证，不能止于调试页、样式覆盖或设计稿。沿用仓库提交策略，未经要求不发布、不改远端规则。任务完成时执行第 10 节并交付第 11 节证据。

本次明确批准调整 CDP 内部组合、目录层级、预览内容及对应规范。与旧文档冲突时，本规格仅在这些事项上优先。保留公开配置、kind、值类型、提交时机、权限、业务路由语义和证据要求。禁止新增通用布局 DSL、第二套 renderer、任意 slot、组件注入、HTML、透传 props、style、class、主题开关或每页自行选布局。内部命名由现有代码决定。文中的结构图式与测试 ID 是实现要求示意，不是可直接传入 PageConfig 的新字段。

核心验收问题：从设置页和调试页打开相同 kind、相同数据的组件，除文案及测试标识外，两者应有相同的 Cell 结构、视觉、交互目标、异步行为和错误恢复。删除 Playground 代码后生产 renderer 仍可完整运行。

## 1. 源码依据与取舍

参考 [移动 Demo](https://tdesign.tencent.com/mobile-vue/mobile.html#/) 及 [上游源码根目录](https://github.com/Tencent/tdesign-mobile-vue/tree/develop)。执行时记录上游参考提交，逐项核对项目 lockfile 对应包的类型、源码、实际 DOM 和行为。develop 仅作示例，不能以此升级依赖。不要引入官方站点、复制站点 CSS 或依赖运行时外网。

| 上游文件（相对根目录） | 采纳 | WeMatrix 的收敛规则 |
|---|---|---|
| site/mobile/components/home.vue、site/mobile/router.ts | 首页按类原地展开，选择条目进入详情 | 目录来自注册表与展示配置，分类不再占用一个路由层级 |
| site/mobile/components/demo-block.vue、src/input/demos/mobile.vue | 按用途拆块，各块放真实实例 | 用原生组标题解释样例，省略站点编号、重复大标题、纯样式专章 |
| src/cell/demos/group.vue | 一个主题组容纳多个相邻 Cell | 所有 Cell 强制归属 theme="card" 的原生 CellGroup |
| src/cell/demos/single.vue、multiple.vue | 标题、描述、值、操作彼此分工 | 多行沿用原 Cell，禁止额外拼一行模拟描述 |
| src/switch/demos/base.vue、status.vue | rightIcon 挂 Switch，加载和禁用各列出开与关 | 统一选 Switch 专项示例的槽位，不沿用 multiple.vue 的 note 放开关方案 |
| src/form/demos/mobile.vue | 真 Form、FormItem、真实输入和验证 | 去掉 sticky Tabs、布局选择和全局禁用开关 |
| src/slider/demos/base.vue | 原生拖动 | 放在 Cell description，当前值在 note，去掉独立白底容器 |

执行前读根目录及 src/cdp/AGENTS.md、src/cdp/README.md、docs/cdp/ 下 CDP-UI-Composition-and-Playground-Demo-SPEC、CDP-Playground-State-Model-and-Evidence-Repair-SPEC、CDP-Playground-Control-Centric-Static-Showcase-SPEC、widget-catalog.md、playground-coverage.md，以及真实类型、注册表、渲染器、路由、脚本和测试。将本文件纳入 docs/cdp/，同步修订引用和旧条款，明确失效段落。不要让后续 Agent 同时执行两套导航或槽位规则。

基线已有 card、静态实例和独立草稿。现有 src/cdp/pages/playground/control-showcases.ts 中 Switch 已分默认、禁用、只读，标签按初值命名。保留有效实现，补齐带描述、真实加载、失败恢复，修正切换后标签与当前值矛盾。检查目录、Form 内部、弹层内部、Swipe、Collapse 和远程块，不能仅检查最外层 CdpGroup。

## 2. 生产结构与职责

1. PageConfig 仍描述一个 Navbar 和有序 ListBlock。CdpPage 统一管返回、标题、最多一个原生右操作、可选独立 Search 和唯一主 List。Home Tabs 关闭返回。Navbar 不用自定义 slot、Segmented、业务表单。Search 独立位于 Navbar 后和 List 前，不套 Cell。主滚动区避开导航、安全区和键盘。弹层允许独立滚动。
2. CdpList 保留静态行、显式分组、远程分页的混排及已有 Form block。相邻无组静态行合为一个无标题 Card，遇到显式组、远程、Form 或列表边界就结束。显式组不合并，隐藏行先过滤，空组连标题一起移除。远程同一逻辑组翻页追加行，禁止每页一张卡。不得跨逻辑组重新排序。
3. 远程首次等待用对应 S1…S6 原生 Skeleton，追加只在该块尾部提示。空结果、失败重试、末页互斥。原生 List scroll 按各块 footer 位置触发自动游标加载，手动模式保留 load-more。每块每游标最多一个在途请求，按稳定 ID 去重，重复游标停止，过滤变化取消旧请求并重置，失败不丢已加载行。禁止 VirtualList。测试两个远程块独立加载。
4. CdpGroup 统一生成原生 CellGroup，组标题只用 title prop。卡片边距、圆角、背景和分隔线归 TDesign。每个实际 Cell 最近的组必须是 card，禁止套第二个 Card、用圆角 div 代替、按行创建同主题碎卡、暴露 theme 选项。标题统一在组外原生位置。无标题不留空行。相邻不同用途可独立分卡。
5. 统一 Cell 渲染器依据现有判别联合与注册表确定槽位、可交互区域及状态。Widget 和 FormField 共享对应的展示与控件实现，分别适配 binding 与 draft。以现有类型穷尽检查覆盖每个 kind。若需增加内部元数据，挂到现有注册定义并派生文档与测试，不增加运行时第二份 kind 清单。
6. 业务适配器注入翻译、权限、导航、数据、写入、浏览器能力。核心不得导入 Matrix SDK、MCR 或业务 store。覆盖现有全部 CDP 消费者，包括设置、调试、已有房间和空间页面及外部适配器。不迁移尚未接入 CDP 的 MCR，不修改业务策略、接口或新增产品功能。
7. 保留原生 Dialog、Popup、Sheet、Form、FormItem、选择器和操作按钮。凡 CDP 输出 Cell，包括 Teleport 后弹层中的编辑行，必须在该渲染位置有自己的 Card 祖先。纯 Picker 滚轮、Radio 选项、原生菜单项、按钮、搜索框、反馈条、骨架本身非 Cell，无需强行改成 Cell。检查第三方内部实际生成的 Cell，能用公开组合满足时必须满足，不能以第三方内部为由漏检。

## 3. Cell 组合硬约束

| 区域 | 唯一职责 | 禁止 |
|---|---|---|
| leftIcon | 已注册图标或允许的左 Avatar | 两者并排、放输入控件 |
| title | 本地化字段名、原生必填标记、允许的 inline Tag/Badge | 拼接当前值、重复标题、状态编号 |
| description | 简短说明、长只读正文，或独占下方轨道的 Slider、Segmented | 重复 note、再塞一颗 Cell |
| note | 当前值、摘要、简短占位、右 Avatar、尾部标签，或宽度可伸缩的编辑与评分区 | 同时挤入值、评分数字和第二个动作 |
| rightIcon | Switch、独立 Checkbox、复制、显隐、外链、分享、下载等尾部控件之一 | 和自动 arrow 重叠、另放文字值 |
| arrow | 进入下页或打开带选择/编辑的入口提示 | 开关、评分、只读、直接命令、滑动按钮重复箭头 |

- 每行最多一个主操作。导航及弹层入口整行激活，显示摘要和一个原生箭头。直接操作按附录约定用动作名或图标。嵌入式控件独占交互，父 Cell 不再注册同一 change 或 click。复制、显隐只点图标，图标有可访问名称。单纯展示无点击样式。支持键盘，不能在 button 内嵌另一个 button。
- title 与右区在单行自然对齐。描述在标题下方，右侧控件相对整行对齐。长说明换行，宽值区允许收缩，长 ID、URL 可断行或以可访问方式展开原文。数字、开关、箭头和操作按钮不压缩，不把标题挤成逐字竖排。宽度不足优先给文本换行，避免固定行高、负边距、绝对定位假对齐和全局覆盖 .t-*。必要局部布局使用现有 token 和作用域样式。
- 图标存在时 Avatar 固定右侧，否则 avatarPosition 默认 left。Avatar 可附原生 Badge；Tag 默认尾部，可 inline，保留 tagPosition 兼容。状态文字与 Badge 同源。Home 账户导航保留特例，普通 navigation 不获得 Avatar 能力。
- description 已被轨道占用时，同一槽内上方放短说明，下方放唯一轨道。禁用原因需可读且不覆盖原说明。字段错误由 FormItem 单处展示，异步错误走现有反馈，不向 Cell 填重复提示。无值、0、false、空数组分别按契约格式化，禁止统一用真值判断。
- SwipeCell 是 Card 内包裹公共 Cell 的行为层。右滑出操作区使用现有右侧 Buttons，操作不触发主行，拖动结束不误点，同列表最多开一行。切页、滚动或新行开启时收起旧行。为键盘提供同等操作路径。危险操作保留确认。测首、中、末行圆角、裁切和分隔线。
- readonly-collapse 用原生 CollapsePanel 自带 header Cell，Card 在 Collapse 外，正文是内容。禁止再包一颗 header Cell。目录采用同一原则，展开内容优先同卡连续行，禁止内外双卡。若原生面板强制形成嵌套卡，用已注册可展开行与相邻同级 Card 列表实现目录，保留原地展开与可访问状态，不新增公开 kind。测试原生实际 DOM，不能只看模板。
## 4. 控件与编辑器实现

### 4.1 就地操作

Switch 和独立 Checkbox 固定 rightIcon，均受控。Checkbox 正方形，Radio 圆形。Stepper 在 note，保留原生步进、上下限和合法输入。Rate 在 note，仅星标，无重复分数。Slider 和 range-slider 放 description，note 同步显示实时值或有序区间，拖动只改预览，结束一次提交，键盘等价操作也要提交，取消或失败恢复。Segmented 放 description 下方，严禁放 Navbar 或当示例状态选择器。不得为了统一槽位改变原生事件类型。

### 4.2 文本、数字和多行

- 独立 text、number、password 为摘要 Cell → Dialog → Form → Card CellGroup → FormItem → 单颗编辑 Cell → Input。FormItem 管 name、规则、错误和校验，Cell 管字段名与说明，Input 只管输入，移除重复 label、边框和双重内边距。用原生无边框、可伸缩组合，在锁定版本验证。无说明和有说明都要可用。
- FormField 直接复用编辑 Cell，禁止点击再打开同一层 Dialog。短输入放可伸缩 note，标签和说明在左。长文本允许编辑区独占 description 下方，与标题、说明垂直排列，仅用于实际空间不足的编辑场景，禁止用户切换排版。FormItem 包装必须验证组分隔线与校验定位。
- textarea 独立入口打开可复用底部 Sheet，内部 Form/FormItem 和 Textarea。FormField 入口打开同一 Sheet，确认只更新外层 draft，禁止嵌套 HTML form。取消、返回、遮罩关闭均丢弃本次编辑副本。软键盘出现时焦点、错误、确认和取消可达。
- 中文输入法组合阶段不提交，完成后按契约校验。number 区分空、0、非法及边界，不把空转 0。password 摘要永远脱敏，显隐能力须显式许可，默认无眼睛。关闭、切页、重置清空临时明文，禁止明文进入日志、报告、URL 和截图。
- form-dialog、form-page、swipe-form-page 共享真实 Form。打开复制初始值，字段变化只改 draft，提交校验全表，定位首个错误，成功才写业务，失败保留草稿，取消不写。必填标记只显示一次。逐字段 readonly 与表单整体 disabled 不互相覆盖。

### 4.3 弹层与媒体

入口用 note 展示已提交的本地化摘要，空值显示选择提示。ActionSheet 单选点选即提交，action-menu 只派发命令。其余遵从附录 commit，暂选不污染外部值。RadioGroup、CheckboxGroup 用原生选项和确认/取消，Picker 用稳定值而非索引。联动变更清空失效下级，禁止提交残缺路径。Calendar 保留单日和范围，时间格式、时区、duration 单位按原契约。弹层关闭还焦触发行，系统返回先关顶层。避免 Popup 重复包裹已内置浮层的组件。

file-picker 保持系统文件选择，取消不改值。上传用已有 Upload，手动确认前不得产生业务上传。Form upload 关闭自动上传，文件归草稿。图片预览、删除和重新选择不冒泡，关闭时回收对象 URL。拒绝非法类型、数量和大小时保留有效项，按当前校验能力测试。不添加图库权限、外部上传服务或真实分享。

## 5. 状态与所有权

| 场景 | 可见行为 | 测试观察 |
|---|---|---|
| 首次读 | 匹配结构的 Skeleton | 未就绪不出现可操作假值 |
| 正常 | 当前值与控件同步 | 每次有效动作只派发一次 |
| disabled / unavailable | 原生禁用、必要原因 | 点击、键盘、滑动、弹层均不能绕过 |
| readonly | 值可读，编辑被阻止 | 不写入，不伪造 disabled 原因 |
| pending | 当前操作显示真实 busy，阻止重复 | 不锁死无关行，记录未决 Promise |
| reject | 按原状态模型恢复已提交值或保留编辑稿，显示一次反馈 | 重试成功，无重复通知 |
| reset / dispose | 取消请求、清理临时值和弹层 | 迟到成功或错误都不能改变新实例 |

保留原状态模型的乐观或确认后更新语义。每个实例使用稳定且唯一的 page、group、row、field 身份，不能仅按 kind 或下标缓存。异步通过实际 binding、action 和本地可控 Promise 驱动，支持 AbortSignal 或代次隔离，禁止假 loading CSS 和睡眠碰运气。可见性、权限变化即时阻止失效操作。只读展示不添加无意义的写入测试。不存在的能力记 N/A 并给依据，已有能力未验证记 BLOCKED。

## 6. Playground 信息架构

入口保持 /setting/debug/widgets。首页按官方 mobile home 原地展开。顺序为 Widget 功能分类、表单字段、公共基础。后三者中 Widget 各功能分类直接显示在首页，不需要先进入 Widgets 页面。每个标题展开后直接显示对应条目，点击一次进入详情。不得再经过 Family、Category、Scenario 或样式选择页。条目用本地化名称和可识别的控件名，不显示内部 ID、统计、路由、覆盖率或说明段落。默认展开第一组，回退恢复展开状态和滚动位置。分类开合不写历史。保留现有详情 URL，旧分类地址重定向到首页相应展开位置，旧书签映射到现有详情，非法地址安全回目录。遵守现有 replace、List 示例 history 和 Navbar 原地预览约定，实际返回不得跳出预期页面。

Widget 唯一归类与排序见附录 A 的分段。字段按相同功能顺序筛选实际 FormField，upload 放媒体，readonly 放展示。字段与 Widget 保留独立入口和草稿，禁止多份手写注册表。公共基础只展示 Navbar、Search、List、Cell 布局、主题与语言、Skeleton、键盘、反馈等横切能力，避免各详情重复全套环境矩阵。公共基础的 Cell 也只展示 Card。隐藏的工程诊断留在测试报告。

详情使用 Navbar 控件名，必要时一行用途说明，随后按基础用法、内容差异、约束边界、交互状态、失败恢复的自然顺序纵向展示。删除无适用内容的分组。组标题说明差异，每组相近状态共用一张卡。不要整页重复 Default、Normal、Example 或把状态塞进 label。禁止用 Tabs、Segmented、Switch、按钮、下拉、URL 参数切换示例状态。允许操作被演示控件、确认、取消、真实重试及现有重置。每个实例独立，可同时对照。详情禁止混入其他无关控件。

### Switch 必须实现的样板页

| 原生 Group title | 同一张卡内从上到下 | 验收 |
|---|---|---|
| 基础开关 | 消息提醒（初始开）、通知预览（初始关） | 切换后名称不变，另一行不变 |
| 带描述开关 | 夜间免打扰，下方说明“仅在设定时段内静音” | 说明与控件不重叠 |
| 加载中 | 消息提醒、通知预览各一个，当前显示开、关 | 通过真实未决写入保持两种显示，测试释放或取消 |
| 禁用 | 开、关各一，配置禁用原因 | 无写入 |
| 只读 | 开、关各一 | 保留真实值且无法改写 |
| 保存失败与重试 | 一个可操作开关，说明首次保存将失败 | 首次拒绝恢复，第二次成功 |

共 6 组 10 行。静态枚举指实例同时存在。加载示例在挂载后经生产写入路径进入 pending，按当前乐观策略选择起始值和目标值，确保可见一开一关。不额外添状态开关，不把服务错误当初始伪造状态。字段 Switch 独立制作默认开、默认关、禁用、只读的单字段表单，每例各有真实提交按钮。提交等待属于 Form，不能冒充字段的异步写入。

## 7. 迁移与验证次序

1. 输出实际消费者、路由、旧书签、公共类型、组件树、槽位、样式覆盖、现有测试基线。用源码搜索和运行时遍历共同发现裸 Cell、SwipeCell、CollapsePanel、FormItem、Teleport、原生内部 Cell。对照附录生成缺口表。
2. 修订规范与 AGENTS，先写失败测试。以 Switch、readonly-collapse、带说明 text、FormField text、swipe-avatar 为首批贯通样本。先在真实设置页和 Playground 对照验证，再扩展到全部 kind。
3. 收敛组、行、输入、选择和操作的共享实现。按附录迁移。逐个核对值类型、默认值、禁用和提交。未涉及的业务配置不做格式化重写。清除旧布局分支、重复事件、废弃 CSS 和仅为预览存在的渲染器。
4. 迁移目录、详情、旧链接、i18n 和测试。control-showcases.ts 继续为展示入口，可按组件拆分工厂并在该处聚合。每个示例有固定 ID、标题键、初始化函数、预期操作和断言引用。每次调用新建 refs、选项副本、控制器和草稿。不得把不可序列化对象写入路由。
5. 同步生成器和文档，执行全量门禁。每阶段可按独立提交回退，保留用户修改，不靠永久 feature flag 并存两套实现。

## 8. 附录 A · Widget 逐项最低用例

每行自左向右为示例或操作顺序。相邻状态可同卡，确认型都另测取消零写入和确认一次写入。可变类型保留现有适用的 disabled、readonly、pending、reject、重试与不可用证据，按能力去重。此表是验收清单，生产定义仍从注册表派生。


### 信息展示

| Widget | 必测内容 |
|---|---|
| readonly | 普通值、空值、超长 ID 可读 |
| readonly-multiline | 短正文、多段、连续长字符串换行 |
| readonly-collapse | 默认收起、展开长文、再次收起，只有一个标题 Cell |
| copy-text | 短值、长值、复制成功与拒绝，不触发行 |
| secret | 初始遮罩、显式显示、再次隐藏、离页清理 |
| status | 文字配 Badge，尾部与 inline 各一，缺省值 |
| tag | 单个、多个、inline、长标签换行 |
| avatar | 左、右、带图标强制右、附 Badge、图片失败回退 |

### 文本编辑

| Widget | 必测内容 |
|---|---|
| text | 无说明、带说明、清空、长度边界、校验失败修正 |
| textarea | 短摘要、多行、Sheet 取消和确认、键盘遮挡 |
| password | 无显隐、有显隐、错误重试、关闭清理 |
| number | 空、0、允许的上下界、非法输入不可提交 |

### 就地操作

| Widget | 必测内容 |
|---|---|
| stepper | 中间值、最小、最大、步长连续点按 |
| switch | 按第 6 节六组十行逐项验证 |
| checkbox | 方形选中、未选、带说明、禁用与只读 |
| segmented | 短选项、不同初值、禁用项，直接切换一次 |
| slider | 最小、中间、最大、步长、拖动预览 |
| range-slider | 双端拖动、有序边界、两端值同时可见 |
| rate | 空星、整星、允许半星时半星，禁止附加分数 |

### 选项选择

| Widget | 必测内容 |
|---|---|
| radio-group | 无选择、已有值、禁用项，圆形单选互斥 |
| checkbox-group | 空、多个、禁用项，方形多选增删 |
| action-sheet | 当前项、禁用项、取消、选中即写 |
| picker | 单列、多列、默认定位、滚动后确认 |
| cascader | 路径回显、变更父级、叶节点完成 |
| tree-select | 展开分支、已选路径、切换和确认 |
| color-picker | 初始色、改色取消、确认回显合法颜色 |

### 日期与时间

| Widget | 必测内容 |
|---|---|
| calendar | 空日、已选日、可选起止边界 |
| date-range | 空范围、只选起点、完整区间、顺序校验 |
| date-picker | 已有日期、跨月、闰日 |
| time-picker | 零点、末端时间、格式回显 |
| datetime-picker | 跨日、日期时间联动、往返值一致 |
| duration | 数量与单位变化、毫秒换算、取消不变 |

### 文件与媒体

| Widget | 必测内容 |
|---|---|
| file-picker | 取消、选择、同文件再次选择 |
| file-upload | 无文件、替换、移除、超限拒绝 |
| image-upload | 多图、预览、删除、数量边界 |
| avatar-upload | 无头像、替换预览、取消恢复、确认更新 |

### 导航与操作

| Widget | 必测内容 |
|---|---|
| navigation | 普通、带摘要、Home 账户特例，返回位置 |
| external-link | 合法 HTTP(S)、不可用、非法协议由配置测试拒绝 |
| action | 普通、执行中、防双击、失败重试 |
| action-menu | 多个业务命令、禁用命令、关闭不派发 |
| confirm-action | 取消、确认一次、拒绝重试 |
| danger-action | 危险语义、二次确认、取消无副作用 |
| download | 成功、不可用、失败反馈 |
| share | 支持、用户取消、能力缺失及现有回退 |

### 滑动操作

| Widget | 必测内容 |
|---|---|
| swipe-navigation | 点击导航、滑出按钮不跳转 |
| swipe-avatar | 头像、滑动操作、收起后主行仍可用 |
| swipe-status | 状态回显、操作成功与失败 |
| swipe-action | 主命令和侧边命令各自只触发一次 |

### 表单入口

| Widget | 必测内容 |
|---|---|
| form-dialog | 打开、校验失败、修正、提交、取消 |
| form-page | 带草稿进入、返回、提交失败保留输入 |
| swipe-form-page | 滑动命令不进表单，点击才进，返回恢复 |

## 9. 附录 B · FormField 逐项最低用例

每一例独立 Form、字段 name、初始值副本、校验和提交处理器。触发编辑 → 验证草稿变化且业务写入次数为零 → 提交 → 核对 payload 和次数 → 重置后复核初值。字段不支持的 Widget 专用能力不引入。只读项遵守已有序列化规则。

| Field | 字段特有断言 |
|---|---|
| text | 直接输入、说明、必填空串、长度界限 |
| textarea | Sheet 取消不改稿，确认仅改稿 |
| password | 直接编辑、显隐权限、错误不泄密 |
| number | 空与零、数值类型、边界错误 |
| stepper | 上下限、增量后草稿为 number |
| switch | 开关两种初值、禁用、只读 |
| checkbox | 布尔值 false 不被当作缺失 |
| radio-group | 单选确认后仅一个值 |
| checkbox-group | 多选增删后数组副本隔离 |
| picker | 选项稳定值、取消恢复 |
| cascader | 父项改变清空旧路径 |
| tree-select | 路径确认与回退 |
| calendar | 空字符串与单日 |
| date-range | 双空端点与完整区间 |
| date-picker | 合法日期、闰日 |
| time-picker | 零点格式保持 |
| datetime-picker | 跨日回显与提交一致 |
| color-picker | 确认有效颜色、取消保留原色 |
| slider | 拖动预览与结束后稿值 |
| range-slider | 两端有序且重置不共享数组 |
| rate | 星级变化无附加分值 |
| segmented | 不同选项只改本字段 |
| upload | 不自动上传、删除、拒绝超限、重置释放 |
| readonly | 同一草稿内只读值可见且不可编辑 |

## 10. 测试与通过条件

### 10.1 自动化矩阵

| ID | 测试层 | 必须断言 |
|---|---|---|
| C01 | 类型、配置校验 | 每个 kind 与字段都有唯一组合，拒绝未知 kind、任意槽、theme、style、原生 props 包，保持合法旧配置 |
| C02 | 注册表与目录 | 分别比较集合及重复项，基线 51/24。新增项按实际源补齐。正向遍历入口，反向核对孤儿详情、错误分类、死链接 |
| C03 | 真实组件挂载 | 逐种验证原生组件、父子层级、实际 slot、箭头数量、事件目标。不能全部 stub 成 div。独立测试预期不能直接读被测映射生成 |
| C04 | 浏览器 | 扫描 document 和 Teleport 中 CDP 所属 Cell。按锁定版本真实类名及组件 props 检查最近 CellGroup 为 card、无双卡、无裸行。包括加载后、展开后、滑开后、弹层打开后、Form 校验失败后 |
| C05 | 事件 | spy 记录 binding、action、draft、router。依次点击标题、描述、控件、箭头、图标，核对零或一次，禁用行零次。单测模拟键盘、取消、重复触发 |
| C06 | 静态展示 | Switch 同时六组十行，逐一检查开关位置和真实状态。无状态选择器。交互、失败、取消、刷新、重置均不污染兄弟行 |
| C07 | Form | 每个字段完成附录 B，断言提交对象、校验失败零请求、拒绝后保留输入、重复提交防护、取消并重进 |
| C08 | 生命周期 | 并发两行，逆序完成；卸载、切页、重置后释放旧请求，断言无过期反馈、无引用泄漏、无未处理拒绝 |
| C09 | 目录和历史 | 首页展开不换路径，直接进详情，深链刷新，旧地址兼容，返回恢复，List 历史与 Navbar 原地预览 |
| C10 | List | 静态与显式组及两个远程块混排，自动和手动、空、错误重试、重复游标、追加无重复行和新卡 |
| C11 | 视觉与可访问性 | 对照下表截图并测实际边界。检查可访问名称、Tab 顺序、焦点可见、弹层还焦、读屏状态、键盘替代滑动操作 |
| C12 | 业务 | 真实设置入口、调试入口、现有 CDP 表单和可用业务消费者逐页冒烟。生产与 Playground 共用组件。无真实网络写入、删除或上传 |

### 10.2 视觉基线

- 默认全量遍历用 390×844、中文、浅色。320×568 测最窄布局和长文，430×932 测宽屏，另测英文、深色和 200% 文字放大。补测项目实际支持的语言和运行环境。允许代表性组合，禁止用一张总截图覆盖所有状态。
- 必留目录展开、Switch 全页、Cell 图标与 Avatar、长文折叠、Slider 双端、Swipe 打开、带描述 Input、Form 错误、多行键盘、Picker、上传预览、远程追加失败、真实设置页。截图需真实 URL、环境、fixture ID、预期和实测。不得提交个人信息。无法模拟真实软键盘时标记待真机验证。
- 检测页面无横向滚动，操作区边界不越卡片，标题与右区无交叉，最后一行可滚到安全区之上。检查圆角处无滑动按钮漏色、首尾无多余线、暗色无固定白底。视觉快照变化需人工解释，禁止批量更新掩盖回归。

### 10.3 命令与证据

按仓库 Node 版本与锁文件安装。以下命令按当前 package.json 列出，执行时核对脚本实际内容。先跑受影响测试，再跑完整门禁。保留原有更严格的验收，不新增 Linux CI。

```sh
npm ci
npm run cdp:docs
npm run cdp:docs:check
npm run cdp:check
npm run cdp:test
npm run cdp:e2e
npm run cdp:accept
npm run type-check
npm run test:unit -- --run
npm run build
git diff --check
```

再按仓库规定运行 Settings、相关业务与 MCR 既有回归。检查 lint 脚本自动修复副作用，仅保留本任务变更。生成后再次检查文档无漂移。每条断言使用本次同一版本真实测试名称和结果，记录未执行、失败、跳过、重试。报告按 kind、组、fixture、用例、结果、截图、阻塞原因追踪。N/A 不计通过，公共视觉证据不能替代各控件操作断言。禁止删测、降低覆盖阈值、伪造 acceptance token 或复用旧报告。

## 11. 完成定义与 Codex 回报模板

- [ ] 记录基线与最终 SHA 或工作树差异、依赖锁定版本、上游参考提交和消费者清单。
- [ ] 列出生产 renderer、样式、目录、路由、旧规范、生成器、测试的修改和删除项。说明每个保留的原生例外。
- [ ] 给出实际 Widget/Field 总数、唯一归类、每页标题和实例、裸 Cell 数、嵌套 Card 数、错误槽位数、重复事件数。后四项必须为零。
- [ ] 给出旧地址迁移表和业务回归结果。确认无公开配置、MCR 逻辑与远端服务变化。
- [ ] 附命令、退出码、通过/失败/跳过数量、同次证据路径、截图索引、无法验证的环境和复现步骤。
- [ ] 仅当所有必测项通过且现有验收脚本认可时报告通过。其余写明 BLOCKED、具体影响与剩余工作。不得仅交付目录重排或调试页专用组件。

## 附录 C · 编写时注册表派生契约快照

数据来自 [WeMatrix Widget Catalog](https://github.com/peterisdev42/WeMatrix/blob/main/docs/cdp/widget-catalog.md)。供实现时比对 value、commit、required、optional、Skeleton 和原生组件。下表记录改造前契约，布局细节执行本文第 2 至 4 节。若 main 已变化，先输出差异并按新注册定义补齐覆盖。禁止把本快照变成另一份运行时代码。



| Kind | Pattern | Native composition | Value | Commit | Skeleton | Required | Optional |
|---|---|---|---|---|---|---|---|
| readonly | display | Cell + note | string | none | S1 | binding |  |
| readonly-multiline | display | Cell + description | string | none | S5 | binding |  |
| readonly-collapse | display | Collapse + CollapsePanel + native header Cell | CollapseValue | none | S2 | binding | defaultExpanded |
| copy-text | display | Cell + note + copy Icon | string | action | S1 | binding |  |
| secret | display | Cell + masked note + visibility Icon | string | toggle-view | S1 | binding |  |
| status | display | Cell + Badge + status text | StatusValue | none | S1 | binding | badgePlacement |
| tag | display | Cell + Tag (note or label) | TagValue \| readonly TagValue[] | none | S1 | binding | tagPosition, placement |
| avatar | display | Cell + Avatar (left or right) | AvatarValue | none | S3 | binding | avatarPosition, badge |
| text | form-input | Cell → Dialog + Form + FormItem + Cell + Input | string | confirm | S1 | binding | editor |
| textarea | form-input | Cell → Sheet + Form + FormItem + Textarea | string | confirm | S2 | binding | editor |
| password | form-input | Cell → Dialog + Form + FormItem + Cell + password input | string | confirm | S1 | binding | editor |
| number | form-input | Cell → Dialog + Form + FormItem + Cell + Input(type=number) | number \| null | confirm | S1 | binding | editor, min, max, step |
| stepper | inline-control | Cell + Stepper | number | change | S4 | binding | min, max, step |
| switch | inline-control | Cell + Switch | boolean | change | S4 | binding |  |
| checkbox | inline-control | Cell + Checkbox | boolean | change | S4 | binding |  |
| radio-group | popup-input | Cell → Popup(bottom) + RadioGroup + circular Radio + Buttons | scalar | confirm | S1 | binding, options | title |
| checkbox-group | popup-input | Cell → Popup(bottom) + CheckboxGroup + square Checkbox + Buttons | scalar[] | confirm | S1 | binding, options | title |
| action-sheet | popup-input | Cell → ActionSheet | scalar | select | S1 | binding, options | title |
| picker | popup-input | Cell → Popup(bottom) + Picker | scalar[] | confirm | S1 | binding, columns | title |
| cascader | popup-input | Cell → Cascader | scalar[] | confirm | S1 | binding, options | title |
| tree-select | popup-input | Cell → Popup + TreeSelect + Buttons | scalar[] | confirm | S1 | binding, options | title |
| segmented | inline-control | Cell + Segmented below content | scalar | change | S4 | binding, options |  |
| slider | inline-control | Cell description + Slider; live note | number | drag-end | S4 | binding | min, max, step |
| range-slider | inline-control | Cell description + Slider(range); live note | [number, number] | drag-end | S4 | binding | min, max, step |
| rate | inline-control | Cell + Rate | number | change | S4 | binding | count, allowHalf |
| color-picker | popup-input | Cell → Popup + ColorPicker + Buttons | color string | confirm | S1 | binding | title, swatchColors |
| calendar | popup-input | Cell → Calendar(single) | YYYY-MM-DD | confirm | S1 | binding | minDate, maxDate, title |
| date-range | popup-input | Cell → Calendar(range) | DateRange | confirm | S1 | binding | minDate, maxDate, title |
| date-picker | popup-input | Cell → Popup(bottom) + DateTimePicker(date) | YYYY-MM-DD | confirm | S1 | binding | start, end, title |
| time-picker | popup-input | Cell → Popup(bottom) + DateTimePicker(time) | HH:mm | confirm | S1 | binding | start, end, title |
| datetime-picker | popup-input | Cell → Popup(bottom) + DateTimePicker(datetime) | YYYY-MM-DD HH:mm | confirm | S1 | binding | start, end, title |
| duration | popup-input | Cell → Popup(bottom) + Picker(amount and unit) | milliseconds \| null | confirm | S1 | binding, amounts, units | title |
| file-picker | file-media | Cell → HTML file input | File \| null | choose-file | S1 | binding | accept |
| file-upload | file-media | Cell → Popup + Upload + Buttons | File[0..1] | confirm | S1 | binding | accept, maxSizeBytes, title |
| image-upload | file-media | Cell → Popup + Upload + ImageViewer + Buttons | File[] | confirm | S1 | binding | accept, maxSizeBytes, title, maxFiles |
| avatar-upload | file-media | Cell + Avatar → Popup + Upload + Buttons | File \| null | confirm | S3 | binding, avatar | accept, maxSizeBytes, title, avatarPosition |
| navigation | navigation-action | Cell(arrow) + Router adapter; Home account retains native Avatar | target | action | S6 | target | accountAvatar |
| external-link | navigation-action | Cell + external-link Icon | HTTP(S) URL | action | S6 | url |  |
| action | navigation-action | Cell + action label | action ID | action | S1 | actionId | actionLabel |
| action-menu | popup-input | Cell → ActionSheet | actions | select | S6 | actions |  |
| confirm-action | navigation-action | Cell → Dialog | action ID | confirm | S1 | actionId, confirmation |  |
| danger-action | navigation-action | Cell(danger) → Dialog(danger confirm) | action ID | confirm | S1 | actionId, confirmation |  |
| download | navigation-action | Cell + download Icon | action ID | action | S1 | actionId |  |
| share | navigation-action | Cell + share Icon | action ID | action | S1 | actionId, unavailableReason |  |
| swipe-navigation | swipe-cell | SwipeCell + navigation Cell + right Buttons | target + actions | action | S6 | target, actions, equivalent |  |
| swipe-avatar | swipe-cell | SwipeCell + Cell(arrow) + Avatar + right Buttons | avatar + target + actions | action | S3 | target, actions, equivalent, avatar | avatarPosition |
| swipe-status | swipe-cell | SwipeCell + status Cell + right Buttons | StatusValue + actions | action | S1 | binding, actions, equivalent |  |
| swipe-action | swipe-cell | SwipeCell + action Cell + right Buttons | action ID + actions | action | S1 | actionId, actions, equivalent | actionLabel |
| form-dialog | form-entry | Cell → Dialog + Form + FormItem | FormConfig | form-submit | S6 | form |  |
| form-page | form-entry | Cell → CDP page + Form + FormItem | FormConfig + target | form-submit | S6 | form, target |  |
| swipe-form-page | swipe-cell | SwipeCell + form-page Cell + right Buttons | FormConfig + actions | form-submit | S6 | form, target, actions, equivalent |  |

### Form fields

Each field uses native FormItem and requires `name`, `kind`, and one of `label` or `labelKey`. Common optional fields are `help`, `rules`, `disabled`, and `readonly`. Fields render in Cell and update the form draft. A Form submits the draft through its action.
Text, number, and password inputs inside a Dialog use their captions as accessible names and omit the visible field label.

| Kind | Pattern | FormItem composition | Value | Required | Optional |
|---|---|---|---|---|---|
| text | form-input | FormItem + Cell + Input | string |  | placeholder, maxLength |
| textarea | form-input | FormItem + Cell → Sheet + Textarea | string |  | placeholder, maxLength |
| password | form-input | FormItem + Cell + password input | string |  | placeholder, maxLength, allowReveal |
| number | form-input | FormItem + Cell + Input(type=number) | number \| null |  | placeholder, maxLength, min, max, step |
| stepper | inline-control | FormItem + Cell + Stepper | number |  | min, max, step |
| switch | inline-control | FormItem + Cell + Switch | boolean |  |  |
| checkbox | inline-control | FormItem + Cell + square Checkbox | boolean |  |  |
| radio-group | popup-input | FormItem + Cell → Popup(bottom) + RadioGroup + circular Radio + Buttons | scalar | options |  |
| checkbox-group | popup-input | FormItem + Cell → Popup(bottom) + CheckboxGroup + square Checkbox + Buttons | scalar[] | options |  |
| picker | popup-input | FormItem + Cell(arrow) → Popup(bottom) + Picker | scalar[] | columns |  |
| cascader | popup-input | FormItem + Cell(arrow) → Cascader | scalar[] | options |  |
| tree-select | popup-input | FormItem + Cell(arrow) → Popup + TreeSelect + Buttons | scalar[] | options |  |
| calendar | popup-input | FormItem + Cell(arrow) → Calendar(single) | YYYY-MM-DD |  | minDate, maxDate |
| date-range | popup-input | FormItem + Cell(arrow) → Calendar(range) | DateRange |  | minDate, maxDate |
| date-picker | popup-input | FormItem + Cell(arrow) → Popup(bottom) + DateTimePicker(date) | YYYY-MM-DD |  | start, end |
| time-picker | popup-input | FormItem + Cell(arrow) → Popup(bottom) + DateTimePicker(time) | HH:mm |  | start, end |
| datetime-picker | popup-input | FormItem + Cell(arrow) → Popup(bottom) + DateTimePicker(datetime) | YYYY-MM-DD HH:mm |  | start, end |
| color-picker | popup-input | FormItem + Cell(arrow) → Popup + ColorPicker + Buttons | color string |  | swatchColors |
| slider | inline-control | FormItem + Cell description + Slider; live note | number |  | min, max, step |
| range-slider | inline-control | FormItem + Cell description + Slider(range); live note | [number, number] |  | min, max, step |
| rate | inline-control | FormItem + Cell + Rate | number |  | count, allowHalf |
| segmented | inline-control | FormItem + Cell description + Segmented | scalar | options |  |
| upload | file-media | FormItem + Cell + Upload(autoUpload=false) | File[] |  | accept, maxFiles, maxSizeBytes |
| readonly | display | FormItem + Cell + note | string |  |  |
