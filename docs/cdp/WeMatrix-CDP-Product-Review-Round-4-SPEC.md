# WeMatrix CDP 第四轮产品评审 · 遗留问题专项整改 SPEC

- 日期：2026-12-29
- 仓库：`peterisdev42/WeMatrix`，main。
- 审查基线：`00d532541e1c98a945aee0b1f953a23af851b80c`。执行前检查最新 main、实际 HEAD 和工作树，不回退后续有效修改。
- 依赖：当前锁定 TDesign Mobile Vue 1.17.2；不通过升级依赖、修改 node_modules 或引入其他 UI 库解决本轮问题。
- 唯一产品评审入口：设置 → 调试 → 控件展示（`/setting/debug/widgets`）。
- 任务性质：**实施并验证四项遗留问题的专项补丁，不重新设计 CDP，不开展业务迁移，不冻结设计基准。**
- 前置资料：[第三轮报告](https://github.com/peterisdev42/WeMatrix/blob/00d532541e1c98a945aee0b1f953a23af851b80c/docs/cdp/product-review-round-3.md)、[第三轮 SPEC](https://github.com/peterisdev42/WeMatrix/blob/00d532541e1c98a945aee0b1f953a23af851b80c/docs/cdp/WeMatrix-CDP-Product-Review-Round-3-SPEC.md)、仓库根 AGENTS.md、src/cdp/AGENTS.md 与 CDP Design System、Component Specifications、前两轮整改契约。
- 依据：第三轮提交的源码、报告和候选图的独立核查。R4-01 是已定位的规则冲突；R4-02、03 是可由源码推导的边界风险；R4-04 是已观察到的视觉差异。实现前通过真实浏览器复现，不把源码判断谎称为已独立运行的缺陷。

## 0. 执行边界及非目标

1. 本轮仅修 R4-01～04：Form 行内 Segmented；List 刷新 vs 分页失败；无标题远程块/多数据块空状态；Inline 密码行高度与点击区域。若在同一公共路径发现直接相关的边界问题，纳入对应 ID；与本轮无关的发现仅报告，不自行扩大设计范围。
2. 对本文件明确修改的条款以本文件为准。此前“三种形态的颜色选择器、顶部 Search/Segmented、两种 Form Demo（独立页、可展开半屏 Sheet）、Cell Card/SwipeCell、输入校验、Toast 与 Dialog”等约定全部保持。
3. 修改共享 schema/renderer/composable 与公共布局。Playground 应从同一公共能力获得正确行为。禁止根据 route、fixture ID、业务文字、截图尺寸或测试环境做特例；禁止为通过验收隐藏真实状态、移除有效测试、固定坏现状为 golden。
4. TDesign 原生 props、style token、布局及交互优先；确有缺少的能力才做最小 CDP 补充。Card Cell 必须保持原生 Card Group 组合，普通业务行和 FormField 不允许另行裸布局。List 的状态反馈、Navbar/顶部工具区及原生面板内部是既有明确例外。
5. 不创建第三个 Form Demo、不增加同一组件的重复目录项、不另建 reference 入口。允许深化现有测试路径、回归 fixture 或利用配置切换数据状态，测试专用夹具不进入真实业务逻辑。
6. 不改变业务数据类型、保存契约、权限或导航语义。涉及兼容类型时显式规范化；不得无提示丢弃旧值。所有修改检查暗色、窄屏及动态字号。未实测能力如实报告。
7. 本轮各项必须有独立的基线证据、修复后的真实行为及失败/成功回归，不能只提交分析方案。完成后停止于集中式产品评审，不做大规模设置/Room/Space/MCR 迁移，不发布。

## 1. 基线问题定位与证据

| ID | 审查发现 | 优先检查 |
| --- | --- | --- |
| R4-01 | `CdpFormField.vue` 仍将 segmented 当 direct control，并放进 Cell description；fullFormDemo 把 segmented 列入 Selectors，报告称保留兼容字段。这违反已批准的 Segmented 场景。 | `src/cdp/form/CdpFormField.vue`（direct、description、selector）、`src/cdp/form/types.ts`、catalog、core/validate、`src/cdp/pages/playground/form-demo.ts`、registry、旧 fixture/书签/文档 |
| R4-02 | `remote.ts` 已区分 first/next 及提供 paginationFailed，`CdpRemote.vue` 仍把 state=error 且 visibleRows 非空统称 loadMoreFailed；刷新失败也可能保留记录。独立选择页同类条件需核查。 | `src/cdp/list/remote.ts`（useDataSource、retrying、paginationFailed、refresh）、CdpRemote、CdpListStatus、CdpList pullToRefresh、`src/cdp/selection/CdpSelectionPage.vue` |
| R4-03 | `CdpList` 汇总 pageEmpty，但 `CdpRemote` 还以 Boolean(block.group) 决定 compact，故无标题的空块可能与其他已有内容并存时渲染大号 Empty；同类错误/加载与残留状态需验证。 | CdpList、CdpRemote、CdpListStatus、CdpGroup、list/types、remote.ts、member-list、组状态测试 |
| R4-04 | 第三轮 390px 中文 Form 候选图中常规单行约 56px、两个密码行约 76px（图像估测）；24px 原生 eye、44×44px 命中目标已经修正，不应以降低它为代价恢复紧凑行。 | `src/cdp/form/CdpFieldInput.vue`（password CSS/Button）、CdpFormField、CdpCell、FormItem 公共样式、CdpTextDialog、原生 Input 对照 |

候选图与测量均以该 commit 为准：

- [独立 Form 截图](https://github.com/peterisdev42/WeMatrix/blob/00d532541e1c98a945aee0b1f953a23af851b80c/docs/cdp/product-review-round-3-evidence/visual-390-zh-light/form-page.png)
- [半屏 Form 截图](https://github.com/peterisdev42/WeMatrix/blob/00d532541e1c98a945aee0b1f953a23af851b80c/docs/cdp/product-review-round-3-evidence/visual-390-zh-light/form-sheet.png)
- [原生与 CDP 密码、Desc 测量](https://github.com/peterisdev42/WeMatrix/blob/00d532541e1c98a945aee0b1f953a23af851b80c/docs/cdp/product-review-round-3-evidence/native-comparison/measurements.json)
- [分组空状态截图](https://github.com/peterisdev42/WeMatrix/blob/00d532541e1c98a945aee0b1f953a23af851b80c/docs/cdp/product-review-round-3-evidence/visual-390-zh-light/member-header-and-group.png)
- [分页失败截图](https://github.com/peterisdev42/WeMatrix/blob/00d532541e1c98a945aee0b1f953a23af851b80c/docs/cdp/product-review-round-3-evidence/header-list/pagination-error.png)

请用最新实际 HEAD 复现；若某一边界已经在后续提交修复，只补充缺失回归与证据，不重复改写。

## 2. R4-01 Segmented 仅允许切换视图或颜色编辑模式

### 2.1 决策消除冲突

| 位置及用途 | 允许 | 理由 |
| --- | --- | --- |
| 页面顶部、Navbar 下方（有 Search 时在 Search 下方）切换内容视图 | 是 | 页面级 Tabbar |
| ColorPicker Sheet 中图形选择/RGBA/HEX 模式 | 是 | 已批准的唯一面板模式例外 |
| 普通 Card Cell、SwipeCell 内，作为值输入 | 否 | 它不是通用单选字段 |
| 独立页 Form 或 Sheet Form 的字段、Cell description、FormItem 内 | 否 | 与容器无关 |
| Navbar 内部 | 否 | 保持既有禁止规则 |
| 其他业务 Sheet 内临时新增 Segmented | 否 | 不自行扩大例外 |

此前 R3-13 的“覆盖所有已注册 FormField”从本轮起明确为**所有符合当前设计系统的有效字段类型**，不包括已弃用的 segmented 兼容类型。这并不是减少有效控件覆盖，而是修复注册表中残留的历史能力。

### 2.2 实现契约

- 检查 widget/form schema、registry、catalog、assertPageConfig/validate 入口、运行时 renderer、生产调用方和所有 fixture。删除 normal rendering 中的 segmented-as-field 分支，不能只在完整 Form Demo 删除一行。
- 页面顶部分段继续通过已实现的 CdpConfiguredSegmented/CdpSegmentedBar 配置驱动，Label/Search header、权限和原地视图切换保持。ColorPicker 的三种模式及草稿同步保持。不要全局删除 Segmented 组件或 CSS。
- 如历史配置仍传入 form.kind=segmented，一次性迁移仓库内实际调用点；若必须保留兼容输入形状，只允许在公共 schema 规范化/适配层转成合规选择字段，随后走正常 renderer。兼容只意味着识别旧输入，不意味着保留旧 UI、继续宣传 deprecated 类型或复制第二套 renderer。
- 迁移默认建议：已有 Form 单选能力（若已有表单 ActionSheet 且语义为即时选择，则优先；需要明确当前选中/确认时用既有 radio-group，选项较多可用 Picker）。如果当前 Form registry 没有 ActionSheet，不为本轮另写一个自定义选择器；用已有合规单选路径完成等价迁移。默认映射须在正式文档明确，其他业务特例由配置表达。
- 不转换标量类型、不改初值、name、label、required、help、placeholder、option value/label、disabled、动态权限、依赖校验、onChange 草稿更新与外层提交语义。若旧 option 类型与目标不完全一致，使用明确 adapter；禁止字符串化合法数字/布尔值、用数组替代单选标量、把初值默认选成第一项。旧值无效/未选、全禁用按现有策略显示并不可误提交。
- 在外层 Form 中，合规选择器的即时选择或确认只修改父 Form 草稿，不执行服务端写入。取消内部面板不改变此前值；外层取消零写入，确认一次真实写入，错误后保留草稿。沿用目前的 Sheet 编辑层规则，不产生双遮罩或页面栈污染。
- 移除完整 Form schema 的 segmented 字段；独立页与半屏 Sheet 继续使用同一份 schema。覆盖表从 registry 当前有效字段推导，不写死“24 个必须包含 segmented”的数字。将旧兼容 fixture 转到迁移测试，正文目录仍只有两个 Form Demo。原有顶部 Segmented 地址仍有效，不另建单选迁移演示，也不删除旧有价值的交互测试。
- 更新正式设计系统、组件规格、src/cdp/AGENTS.md、types/生成 registry 文档和 Playground 覆盖台账：明确合法位置、弃用/兼容映射策略；解决旧文档中的行内控件表与本规则冲突。若项目内不存在外部旧 schema 兼容要求，可直接移除旧类型并迁移调用方，明确记录 invalid config 如何反馈，不用为了假想兼容无限保留死代码。

### 2.3 验收矩阵

| 用例 | 必须证明 |
| --- | --- |
| 独立 Form 与半屏/展开 Form | 两者同一 schema；遍历全部有效字段；实际 DOM 中没有 FormItem/Card 内 Segmented；没有额外 Form Demo |
| 旧 schema/fixture | 无非法 Segmented；等价迁移至合法单选或明确受控配置拒绝；已有调用点均迁移；保持数值/布尔/字符串的原始类型 |
| 迁移后单选 | 原值/未选、合法值、禁用/全禁用、取消、改选、依赖校验、外层提交防重；0 与 false 不被错误当空值 |
| 页顶 Segmented | Navbar→Search→Segmented 顺序；原地切换不增加历史条目、保留相关搜索/筛选策略 |
| ColorPicker | 图形/RGBA/HEX 模式可切换、同一草稿、无额外导航或写入 |
| 旧书签 | 原页面工具条目的 canonical 路由正常；退役的 FormField 旧地址保持现有 replace 兼容，无动画 |

证据：迁移前配置/实际 DOM、迁移后两份 Form 的直接地址、覆盖清单、选择器操作及请求计数、保留合法 Segmented 的截图。禁止仅隐藏非法 DOM 或通过测试删除字段绕过架构检查。

## 3. R4-02 List 必须准确区分首载、刷新、分页与查询失败

### 3.1 统一状态契约

失败类型由**实际请求语义**决定，而不是从 rows.length、visibleRows.length、是否有分组标题或错误文案推断。共享 useDataSource 记录当前/最后失败操作（可沿现有 first/next、retrying、paginationFailed 扩充为语义化 reason / failureKind / failureScope；类型命名依仓库惯例）。不重复创建 CdpRemote 和 CdpSelectionPage 各自的状态机。

| 请求场景 | 成功/Loading | 失败展示及操作 | 重试 |
| --- | --- | --- | --- |
| 首次加载 | 原生 Skeleton；完成后正常 Card 或 Empty | 无数据时，对应 page/block 的加载失败与原生 Retry | 同一查询的首请求，cursor=null |
| 当前已有数据，下拉刷新/重新加载同一查询 | 保留现有记录、位置及原生刷新/Loading 反馈 | 保留旧数据与其滚动，不展示“加载更多失败”。明确“刷新失败”/“重新加载失败”，提供该列表范围的可见重试入口 | 当前查询重新首载，cursor=null，成功后原子更新数据与新 cursor |
| 加载下一页 | 保留已加载 Card；原生 footer Loading | 现有低强调「加载更多失败 + 重试」footer；不能清空已有数据 | 原失败 cursor，成功 append 一次 |
| 更换搜索词或分段/过滤条件 | 依现有 clearOnQueryChange 与 queryDelay，隔离旧请求 | 新查询失败明确归属该查询，不能显示旧查询已成功或错误写成分页失败；如配置保留旧缓存，标明陈旧状态并保留既有安全语义 | 新查询的 cursor=null；不可使用旧查询的分页 cursor |
| 查询成功但 0 行 | 非错误，走 R4-03 正确 scope 的 Empty | 不出现 Retry | 等待查询/刷新操作 |
| 终止、取消、过期响应、切换路由 | 不继续更新旧 scope | 不显示误导性失败 Toast 或调用旧 retry | 无 |

- 具体语义区分：当前代码 `load('first')` 可能用于初次、refresh 或 query change，不能只把 first 全归 initial。保留操作 intent 与失败上下文，包括 source identity、query/filter/version、attempt cursor；retry 使用失败的同一语义且当前上下文仍有效。HMR/Reset/新 query/新 source/卸载使旧 generation 失效。禁止直接用最新 query 搭配旧 cursor。
- 首载/查询失败在无数据范围内使用 R3 定义的 Empty/错误说明 + 原生 Button，若有其他 page block 内容则依 R4-03 使用局部状态。刷新失败的低强调状态应在该 List visible 区域可发现：优先靠近列表起始位置的独立轻量重试区（或复用已有原生组件确有相同效果的刷新反馈）；不要只有底部离用户很远的分页样式。保持响应式，不覆盖业务 Card。
- 非全页错误不替换页面其他内容；持久重试入口不能只用 Toast 一闪而过。全局已有 PullDownRefresh 状态只管刷新手势，刷新失败不能虚假显示成功；若并行刷新两个数据块，一个失败另一个成功，分别维持各自状态，失败项可以单独重试。避免每块错误都叠加 Toast。
- 分页失败仅在真实 next 请求失败时显示 pagination retry；尽量复用现有 paginationFailed。刷新失败即使已有旧 items 也不能再发 next，直到成功恢复或明确合法刷新状态；不能重用过期 cursor。原分页 retry 要复用失败的 cursor、保留记录与位置、去重，不重复 append 或跳过 page。
- 所有 retry 使用同一公共原生 Button 语义，可点击/键盘可达并可理解。操作中 Loading/禁用、防重复；成功恢复对应状态、无重复反馈；不把错误状态塞进业务 Cell 的 label/desc。已有 manual load-more 和自动 loadNearFooter 都应保持原生语义，失败时不要在滚动时无限自动重试。
- `CdpSelectionPage` 同样消费统一失败语义，保留已选值和已加载数据/搜索草稿，错误不会触发确认或改变导航。继续禁止全禁用/无有效选项时误确认；选择页的单全页 data scope 与混合列表 scope 规则保持一致。
- 文案需完整中英文 i18n；不要将 refresh、load more、initial loading 绑定到相同泛化文案，也不暴露原始异常堆栈。可复用 message keys，但要能正确表达场景。

### 3.2 专项端到端/单元证据

使用共享数据源的 mock fault injection，实际操作 PullDownRefresh、刷新按钮或公开 adapter、分页及 Retry，不能只直接赋值 state：

1. 首载失败→重试成功：原请求 query/cursor、Skeleton→错误→Loading→Card，零重复。
2. 已有 A/B 记录、滚动到某位置，刷新失败：旧记录保留；实际提示刷新失败且非 loadMoreFailed；重试以 cursor=null，成功替换新记录/游标，不重复 append。
3. 已两页，next 失败→连续点击重试→再次失败→第三次成功：相同失败 cursor；每次有效激活一请求；旧行/滚动保持、只追加一次。确认刷新失败后的重试没有调用旧分页 cursor。
4. 页内两个独立数据源：并行 refresh，A 失败 B 成功；只有 A 的重试区，B 数据已更新；点击 A Retry 不向 B 发请求；PullDownRefresh 不声称全部成功。
5. 新搜索/换分段时立即清除/隔离旧 failure；旧 Promise 成功或失败迟到不污染新视图；重新请求失败时上下文正确；query debounce/取消以及 cursor 去重继续有效。
6. 独立选择页：已选项跨搜索/重试、远程分页、查询失败/恢复，确认写入及返回一次；与混合 List 共用同一状态机制。
7. retry 可通过触摸/鼠标/键盘触发；disabled/pending 无重复请求；暗色和 320px 文案合理换行。保存含 query、request intent、cursor、request id、状态 transition 及按钮状态的事件记录、真实失败/恢复截图。

## 4. R4-03 全页 Empty 与局部 Empty 的作用域与组合规则

### 4.1 核心原则

`scope` 是 page/list-block/group 的语义，不由 **有没有 Group Title** 决定。第 3 轮修了成员场景，但公共 renderer 还可能为无标题远程块显示完整 Empty，导致页面其他内容仍存在却展示“暂无内容”的大图。必须在公共层解决。

| 页级内容 / 远程块组合 | 预期 |
| --- | --- |
| 一个单独的、已完成、无数据的远程 List | 一个完整原生 Empty；无重复局部状态 |
| 多个已完成的远程块均为空，且无其它业务行/表单 | 一个完整页级 Empty；隐藏相同语义的局部 Empty，配置了业务必要标题时按页空语义处理，不伪装内容存在 |
| A 有静态业务 Cell，B 无标题 remote 已为空 | 保留 A；B 如无需表达则完全隐藏，如配置明确需要占位则小型局部反馈；禁止大号通用 Empty |
| A 有 remote 数据、B 无标题 remote 已为空 | 同上；禁止根据 group 标题缺失错误升级为页级 Empty |
| A 有数据、B 有标题 required/keep group 为空 | B 保留标题及轻量局部提示，文案指明对象 |
| A 有数据、B 可选 hide group 为空 | B 标题、内容、状态区与额外间距全部隐藏 |
| A 为空，B 正在加载/刷新，尚无确定值 | 不展示全页 Empty；B 显示原生 Loading/Skeleton，A 按局部策略 |
| A 为空，B 加载失败 | 不展示全页 Empty；保留 B 的可见局部 Retry（或若它是唯一实际待恢复的数据源则恰当的 page 错误，不混同 Empty） |
| A/B 均失败 | 按独立 data source 语义呈现可重试 UI；不能报告“暂无内容”，不得隐藏失败 |
| 空态数据后恢复/动态隐藏/新数据源 | 正确恢复 Card/标题，不遗留旧空态或空白占位 |
| 过滤后可见行为零但仍可分页/未穷尽 | 不能过早宣告终态 Empty；按适用的分页策略保留可继续加载能力，不能阻塞有效后续项 |

### 4.2 实现要求

- 由 CdpList 或统一页面聚合逻辑计算 pageEmpty；孩子以 shared block status contract 提供“当前数据源是否已确定为空、是否仍 loading / error、是否有实际可见数据或待分页”状态。不能仅用布尔 empty map 或 Boolean(block.group) 作为唯一来源，若既有 map 足以扩充则最小改造；不必另引入全局状态库。
- 必须区分真正无数据与尚未完成、失败、暂时筛选、暂时可见行为空。统计以**当前可见的、有意义业务内容和确定结果**为准：普通静态/分组 Card、Form、列表项均算实际内容；Navbar、Search、顶部说明 Card（不是结果集）、分组标题、Skeleton 和错误提示不被误算成业务结果。保持非列表业务页既有空内容约定，不凭空给只有说明无数据业务的页面加新 Empty。
- 空 scope 计算使用当前有效 blocks 及 identity/generation；监听配置增删、动态 group/permissions（visible）、数据源切换、Refresh/Reset/新 query，卸载/旧回调清理。不使用过期 Map 值判全页空。局部空态在首次状态未知时不闪现；全部确定为空才显示页级 Empty。若分页 cursor 仍可继续取得数据，保留自动/手动加载入口，且有防重/重复 cursor 校验，不引发无限请求。非分页、终止游标 `null` 依既有语义。
- 子块统一消费父级 scope（例如明确 pageEmpty/scope/visibleContent，设计以现有结构最小扩展为准），CdpListStatus 只依据 scope/variant 渲染全页或紧凑样式，不根据 group Title 选择“大号图标”。
- 带标题 required/keep 分组：保留标题；局部提示靠近其分组标题/容器，采用小型/纯文本等共享 variant 与原生 token，明确数据对象。不把单独空提示当业务 Cell；不留巨大空白。
- **无标题的局部空块默认隐藏**（这是本轮提出的默认，组级 keep/hide 以既有配置为准）；若业务需要保留，配置显式声明局部空状态与明确语义的局部文案/可访问名称，紧凑展示。不能在无标题块 render 一个「暂无成员」通用大图，也不要从业务 label 随意猜测含义。无标题块无局部语义配置时不制造含糊提示。只有 page-scope 的结果完全确定为空，才使用原生完整 Empty。
- 加载/错误/分页/重试都必须与对应 block 一致。隐藏空块不能隐藏 loading 或 error / retry；无标题失败在混合页面必须有实际归属和可操作入口。避免状态区占位导致下一组内容掉落到异常位置。
- R3 组空配置和 i18n 保持兼容，只需扩充处理无标题块的策略；迁移有关 fixture，优先使用公共状态 renderer。在普通 CdpPage 的 mixed blocks 和独立 CdpSelectionPage 的单一结果集合使用一致规则，不能在 Playground 独有布局里伪造状态作用域。

### 4.3 专项矩阵

用最少共享 fixture 可组合如下场景（非生产新增目录；可复用已有 matrix 测试路径）：

- A static + B untitled remote empty；A remote 有数据 + B untitled remote empty；交换 A/B 顺序；
- A 有数据 B untitled 显式 keep/局部文案；A 有数据 B titled keep；A 有数据 B titled hide；
- 单 remote empty、多 remote 均空、仅页面介绍 + remote 空；对于仅介绍页不凭空产生错误或 UI；
- A empty+B pending，A empty+B error，A/B errors、A 数据+B error 无标题；所有状态都有正确归属及 Retry；
- group visible/权限变更，空 group 被移除再加入或 source change，已隐藏块恢复有数据；多个异步请求乱序；
- 当前页 visibleRows=0 但分页未耗尽，加载后出现实际记录；query change 后旧状态不干扰；全空→部分数据→全空的真实 UI 变化、正确分组标题和间距；
- 复现 Segmented 成员 Away tab 的已修复示例，保留正确局部「暂无访客成员」；Search 无匹配只有一个全页 Empty；
- 320/390/430px 与英文/暗色；截图需可见整个组合及相邻块，不得仅截孤立 Empty；使用 DOM 实际测量证明全页 Empty 数量与局部状态 scope（不能仅断言某文字存在）。保存 source status、当前有效 block IDs、page scope 的变化与可见业务数据数量。

## 5. R4-04 密码行保持一致的单行高度，保留舒适的 eye 命中区域

### 5.1 基线复现与优先级

- 第三轮报告的 native-comparison 测量证明 24×24px glyph 和 44×44px hit target；此项必须保留。候选 Form 图显示文本行约 56px、password row 约 76px。先在当前 HEAD 的 390×844 正常字体和默认主题实测原生形态、同组普通 Input 与密码行的 Cell、FormItem、Input、Button、上下 padding/line-height/有效点击区域；确认差异来源（例如 44px Button 高度加外层 16px×2 padding、extra wrapper）。报告精确实测，不用截图估计作最终数据。
- **目标：正常单行的视觉节奏一致（常规 56px 的同行基准），不牺牲 44×44px 点击区、24px 图标、可访问性或文字编辑空间。** 保持用户可舒适触控优先；在长文案、错误、Desc、大字体、Avatar 等真正需要更多内容时允许自然增高，不强制所有 Cell 固定 56px。
- 原生 style 与共享 CDP Card 行 token 优先。缩减 password 的重复垂直占位 / 按交互中性 button 的实际内容调整该类单行 padding，使 44px 控件在行内自然容纳（正常 56px row 的可用垂直余量约 12px）；优先使用原生 padding/size/token 与统一 field row 对齐策略，避免固定 height、负 margin、绝对 top 位置或 transform 补偿。
- 不能拉高所有普通 Input/所有 Cell 到 76px 来伪称一致；不能将眼睛 target 改成 24/32px、只扩大透明不可点击 wrapper 或将 hit area 溢出并覆盖相邻行。实际交互目标须完全在本行（可交互区域不叠输入框、分隔线、下一行/上一行或其它 icon）。没有 reveal 或禁用时仍保持该类单行正常高度。
- 维护原有 native password 与 CDP 的可访问性适配（TDesign 1.17.2 默认眼睛 pointer-only，而 CDP 保留单一可访问 Button）。不要重复渲染两个眼睛或将密码 input 再套重复 Cell。默认遮蔽、显式 allowReveal=false 和动态权限、禁用/只读重遮蔽；眼睛与 input 右侧布局使用自然剩余宽度。预留眼睛宽度和 Label/输入合理间距、placeholder 原生字级、text alignment；不压缩文本到不可编辑，不闪动。
- 同规格 Input 右侧保持视觉轨道：有眼睛时文本在眼睛左侧留原生/既定 gap；图标自身与其他行的右控制区一致，input 不遮挡。单行 Label 和眼睛/输入居中。对 Desc/多行场景按内容/控件语义对齐，勿为一处 56px 破坏多行 Arrow 与首行对齐。
- 普通 Widget 单字段 Password Dialog 继续使用它的容器语义、默认字号、无重复 Label 和无额外 Border。不得要求 Dialog 与 Card 行高度相同；它仍需保留 44px target、24px glyph、键盘可操作和合理留白。Form 独立页与半屏/展开全屏 Sheet 的内部密码行应使用同一 renderer/layout。
- 校验 change+300ms/latest、错误持续直到合法、blur/submit flush、跨字段验证、原生错误显示继续正常。若错误出现导致自然增高，错误区位置与正常 text/number 相同、密码输入和 eye 对齐不偏移到错误中间。网络失败 Toast、详细业务 Dialog、草稿/Loading 规则不变。

### 5.2 几何、实际点击及交互验收

| 场景 | 相对尺寸/行为 |
| --- | --- |
| 390px，正常字体，无 Desc 或 error 的 text/number/password/confirm password 连续 Card 行 | 同类单行高度目标一致，正常基准约 56px，允许 1–2 CSS px 原生舍入误差；Label、Input、eye 中心对齐；不修改全局普通行高度 |
| password eye | glyph 原生 24×24；实际可点击 rect ≥44×44 CSS px，完全位于 row；测量左右/top/bottom 边界、布局和颜色 |
| target 边缘 | 在实际点击区域四边/角内点击可切换、点击目标外边输入/前后行不会触发 eye；keyboard Tab/Space/Enter 正常；不靠屏幕截图证明命中 |
| 允许/禁止 reveal、disabled、readonly、重开 | 不显示多余 eye，值权限变化即重遮蔽；无重复交互或无故行高变化 |
| 有 Desc、必填、正常/非法值、长输入、长 placeholder、窄屏、大字体 | 行高按内容增长；文字可见/可编辑；不 overlap、不截断必要错误信息；真实 glyph/命中目标不被裁切 |
| Dialog / page Form / half & full Sheet | 单一共用输入实现，符合各自原生尺寸和容器语义；键盘焦点正常、无 Cell 蓝色 border；切换 reveal 不改变草稿、校验、请求次数、重挂载或导航 |
| 组合输入/快速 change / dependency | 现有输入法、粘贴、自动填充、焦点/选择范围、持续校验、相关字段复验不退化；失败后恢复/再次提交一次 |
| 320 / 430 / 暗色 / 200% 字号 | 不把 56px 当硬限制；保留安全命中、自然流布局和可访问性 |

若在原生当前布局约束下确实无法同时满足正常行高度与 44px 命中区域，**不允许有害取舍**：留出可用行高确保编辑与命中，报告具体实测限制、尝试过的最小布局调整以及待设计复审事项。不得声明该视觉项已通过，也不得自行改写 TDesign 全局 spacing 或牺牲可访问性。

## 6. 交叉回归与可交付证据

### 6.1 执行顺序

1. 阅读前序规范、确认 HEAD/依赖。基线先运行相关已有测试；针对 4 个问题新增或扩充失败用例，记录复现/无法复现原因。不得因为当前测试全绿就忽略上述实际组合。
2. R4-01 先修合法 schema / 迁移 & shared renderer，双 Form coverage 与旧书签回归。
3. R4-02、03 同属共享数据状态，统一请求意图和 scope 后，再修 List/Selection UI；不要两套相互冲突的判断。相关边界矩阵一次跑齐。
4. R4-04 修共享 field row 布局，在 Form 与 Dialog 实测 target / 行高 / 原生对照。
5. 运行真实端到端和浏览器视觉审查，检查所有受影响的代表性组合（不是只修指定 fixture）；同类问题修复并重拍。进行前序规则回归、更新文档和交付报告。

### 6.2 测试纪律与已有规则

- 主视口 390×844、补 320/430、英文/暗色/大字体的边界。操作浏览器真实 DOM、click、keyboard、scroll、pull-to-refresh、触摸模拟、Popover/Sheet；不能用源码注释、fixture 数据、仅 class/existence/token 断言替代最终实际交互或几何。截图需包含完整上下相邻结构。
- 单测重点覆盖：legacy normalization/validator、明确的 intent/retry/generation、source/context invalidation、scope aggregator、数据块新增/移除、非空/空/error/loading、合法值类型，实际组件测试与 browser e2e 验证与真实 UI 相符。
- 保留已验收的 R1–R3 关键规则：Card & SwipeCell、原生 props 优先、Cell 单多行对齐及无蓝框、禁用/只读/无选项隐藏交互 icon、Hero 全 ID、单字段 Dialog 无重复 label、连续白底 Textarea 与计数、输入持续校验、Toast/Dialog 区分、Navbar Loading、push/pop 动画与 replace/reset 无、Checkbox 整行、Slider/Rate、选择器空/禁用、ActionSheet 即时选择无勾选、Picker/TreeSelect/Cascader、跨月 Calendar、顶部 Search、颜色三模式、单/多上传、半/全屏表单 Sheet、独立单/多选页配置驱动及两种 Form Demo。上一轮 53 个唯一入口是当时结果不是本轮硬性数量指标，但去重规则不倒退。
- 将旧 segmented-as-field 的测试迁移为 legacy/validation 与合法单选行为断言，移除仅绑定无效 DOM 的断言须注明替代覆盖；不要删掉历史交互、异常状态、权限、草稿、取消、重试等有价值测试。
- 运行仓库实际命令及初次/最终结果，至少 `npm run cdp:test`、`npm run cdp:e2e`、`npm run cdp:check`、`npm run cdp:docs`、`npm run cdp:docs:check`、`npm run test:unit -- --run`、`npm run build`、`git diff --check` 与现有应用导航专项。可按项目既有约定设 workers、tmp output。不得以更换依赖、mock 真实生产文件、跳过发布审批等掩盖错误。命令缺失或被环境拦截如实写明。
- 193 browser / 466 CDP unit / 769 app unit 为上轮报告的基线数量（非硬编码验收阈值）。本轮统计新覆盖、迁移、通过与失败，不用数量替代证据。
- 真实系统返回手势、实体设备键盘/输入法、Safari、实际触摸、读屏与系统 File Picker 如未实测仍列待人工设备验证。不得把 Chromium 模拟当真机证明。

### 6.3 每项通过条件、报告和停止条件

| ID | 必须有的证据 |
| --- | --- |
| R4-01 | 配置/注册表/调用方迁移清单、旧值语义、两种完整 Form 运行 DOM/截图、合法页顶及 ColorPicker 分段运行证据 |
| R4-02 | 刷新与分页失败实测对照截图、明确不同提示与 Retry 位置、query/intent/cursor/请求次数/数据保留/迟到取消记录、两块并发与独立选择共用状态 |
| R4-03 | 无标题混合块、有标题 keep/hide、全空/部分空/加载/错误/恢复/权限/未穷尽分页的实测组合，具体 scope 与图像、无错误全页 Empty 和额外空白 |
| R4-04 | 基线和修复的同组 text/password/number 行高、padding、icon & clickable bbox；实际命中边缘；page/Sheet/Dialog、错误/长文字/大字号与 a11y 回归 |

交付：
- 将本文件落入 `docs/cdp/WeMatrix-CDP-Product-Review-Round-4-SPEC.md`，更新必要正式规范、src/cdp/AGENTS.md、registry/coverage 生成文档。历史第三轮报告不改写，新增第四轮报告即可。
- `docs/cdp/product-review-round-4.md`：逐项列基线 HEAD/实际 commit、复现、原因、共享改动、直接地址、操作步骤、测量/状态/事件证据、测试结果、未验证/未通过和兼容决策。附件建议在 `docs/cdp/product-review-round-4-evidence/`，遵守仓库已有证据存放约定。证据链接必须有效；日志若不存 repo，明确本地位置/可获取方式。不得只用“全部通过”概括四项。
- 只有本轮各个可运行条件实际满足、没有已知 R1–R3 回退时，才能交付“第四轮专项整改候选，等待产品评审”；无法满足的子项写明失败/阻塞及原因，不能伪造通过。第四轮不等于整个 CDP 产品设计通过。
- 停在现有 `/setting/debug/widgets`，提供可运行地址与各项直接复验路径。**不完成最终设计冻结、不开发长期审查制度、不启动所有业务页面替换、不合并 MCR 业务试点、不新建 Playground、不发布。** 等用户进行下一次集中评审。

## 附录：实施默认与设计决策来源

用户此前已确认：Segmented 仅页面顶部 Tabbar，第三轮明确允许颜色编辑器模式切换；列表必须合理分组，空状态范围清晰，List 错误反馈可预测；密码眼睛应使用原生尺寸且容易点击。上一轮核查尚无新的用户截图，本文件以既有仓库证据为准。

为可执行性补充的默认：旧 segmented 字段迁移到既有合规单选（不新增临时自制控件）；无标题局部空块默认隐藏，可配置保留；当前列表刷新失败的轻量重试优先放在可见的列表起始区域；44px hit target 保留，正常 password 单行以同组普通行约 56px 为相对目标、非全局固定高度。技术实现可以采用等价共享结构，但不得改变这些语义；如已存在更精确的原生/项目配置约定，记录兼容理由与实际证据。
