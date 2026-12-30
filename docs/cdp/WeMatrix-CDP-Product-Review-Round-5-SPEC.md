# WeMatrix CDP 第五轮产品评审 · Playground 目录与演示组织专项 SPEC

- 日期：2026-12-29
- 仓库：`peterisdev42/WeMatrix`，`main`。
- 审查基线：`09027b7ac8bba8169f635b9fffa98274d97891d5`（已核对远端 main）。执行前再次检查实际 HEAD、工作树与已有后续修改。
- 产品评审入口：设置 → 调试 → 控件展示（`/setting/debug/widgets`）。
- 依赖：沿用当前锁定 TDesign Mobile Vue 1.17.2，不升级依赖、不修改 node_modules、不引入新 UI 库。
- 参考：[第四轮整改报告](https://github.com/peterisdev42/WeMatrix/blob/09027b7ac8bba8169f635b9fffa98274d97891d5/docs/cdp/product-review-round-4.md)、仓库内第四轮及前三轮 SPEC、根 AGENTS.md、src/cdp/AGENTS.md、CDP Design System、Component Specifications、Widget Catalog、Playground Coverage。
- 任务性质：**落实用户本轮四项产品意见，调整目录与状态展示，修复共享折叠分隔线，简化 Navbar 交互。完成后交付用户继续评审，不自主扩展到其它问题。**

## 0. 范围、优先级与总体规则

本轮不是重新设计 CDP，也不是新增 Widget。现有 Playground 应更像生产控件目录，而不是把内部架构概念、测试分类、运行时能力、控件状态各自做成页面。

1. 每种面向产品的控件或独立能力只有一个 canonical 评审目的地。操作反馈、编辑绑定、主题语言、焦点键盘、Cell 公共布局、Skeleton 是横切能力或状态，不是新的业务控件类别。
2. 测试覆盖与产品目录解耦：删除独立 Demo 不等于删除功能、测试或降低状态覆盖。应将已有可见示例和可独立验证的行为迁移到最合适的真实控件示例或测试专用 fixture。
3. 与之前规则冲突的部分，以本 SPEC 为准：取消上述基础 Demo 与独立 Skeleton 目的地；Navbar Demo 是对“普通控件详情不得通过状态选择器切换示例”的明确、局部例外，因为 Navbar 只有一个页面实例。
4. 共享基础组件（Shared Foundations）保留，但其目录内只保留真正独立的页面结构能力：Navbar、List。不要新增“基础能力”“通用状态”“Skeleton”等替代目录。暂不重命名或重排其它一级分组。
5. 保持第四轮已通过的 Segmented 限制、列表请求意图及重试、Empty scope、密码行 56px 常规几何与 44px eye 命中区域，以及前三轮全部未被本文件修改的规范。普通控件仍通过原生 Card Cell/SwipeCell，Navbar 仍通过原生 API 且最多一个右侧动作。
6. 不为演示新增生产 schema 中无意义的类型、裸 UI、路由特例 CSS 或业务分支。允许在 Playground fixture 和测试适配层表达有意义的配置和模拟异步结果。可复用的实际分隔线与 Skeleton 布局修复须落在共享 renderer。
7. 不开展业务页面/MCR 迁移，不发布，不冻结 CDP v1.0。不得把本轮变成另一轮无范围限制的 53 个页面视觉重设计。
8. 使用仓库当前代码逐项复现并记录；本文件依据用户截图和已检查的基线源码，不宣称已运行浏览器或确认每一条分隔线的实际 CSS 来源。

## 1. 基线定位

| ID | 用户问题 / 已定位源码 | 优先检查 |
| --- | --- | --- |
| R5-01 | Shared Foundations 有五个不应成为独立产品 Demo 的页面。catalog 的 sharedPages 与 fixtures 的 shared 分支明确生成它们；另有历史 runtime 入口。 | src/cdp/pages/playground/catalog.ts、fixtures.ts、PlaygroundPage.vue、state-catalog.ts、scenario-evidence.ts、showcase-evidence.ts、覆盖台账与 i18n |
| R5-02 | 用户提供的暗色 /setting/debug/widgets 截图：折叠后的每张独立分类 Card 底部均可见分割线。Card 底端不是下一行之间的分隔位置。目录与 readonly-collapse 共用 CdpDisclosure，需查清实际 native divider 来源。 | src/cdp/list/CdpList.vue、CdpGroup.vue、src/cdp/widget/CdpDisclosure.vue、CdpCollapse.vue、Cell/SwipeCell、锁定版本的 CollapsePanel/Cell/Card 样式 |
| R5-03 | 独立 Skeleton Layout 页面及 List → Skeleton 子页。CdpSkeleton 已使用原生 Cell + Skeleton，CdpRemote 已在初载路径调用它；主要问题是演示组织，另需核对真实行布局及末行线。 | src/cdp/list/CdpSkeleton.vue、CdpRemote.vue、types.ts、remote.ts、widget/registry.ts、playground/fixtures.ts、control-showcases.ts、widget-fixtures.ts、state-catalog.ts |
| R5-04 | Navbar 的七个示例由 cases('navbar', navbarModes) 生成导航 Cell，canonicalPlaygroundRoute 与 parentPlaygroundRoute 把每个模式作为路由下钻。当前页的 navbar 随 scenario 切换，实际还发生路由跳转及 mock state reset。 | src/cdp/pages/playground/catalog.ts、fixtures.ts、PlaygroundPage.vue、src/cdp/navbar/CdpNavbar.vue、types.ts、src/cdp/components/CdpNavbarView.vue、CdpNavbarAction.vue、运行时 operation 与 app navigation |

基线证据至少包含：目录展开前后截图和 computed style、Shared Foundations 展开项目、Skeleton 旧入口及实际加载过程、Navbar 菜单及点击各模式时的 URL/导航记录。图中底线的具体来源由实际 DOM 与 native CSS 确认，不预设为 Cell border 或 Collapse pseudo-element 中的某一个。

## 2. R5-01 · 移除五个独立 Shared Foundations Demo

### 2.1 必须移除的产品入口

| 现有 Demo | 页面 ID | 整改后的归属 |
| --- | --- | --- |
| 操作反馈 (Operation Feedback) | operation-feedback | Navigation & Action Cells 的真实操作；Text 等控件的异步保存；Form 的提交；List 的首载/刷新/分页失败 |
| 编辑与绑定 (Editing & Binding) | editing-binding | 文本、多行、密码、Switch、选择器等原有 Control Demo，以及独立页与 Sheet Form 的真实绑定 |
| 主题与语言 (Theme & Locale) | theme-locale | 应用已有的主题/语言设置与所有 Playground 页面实际使用的主题/语言；可通过测试环境切换并运行全局回归 |
| 焦点与键盘 (Focus & Keyboard) | accessibility | Dialog、Sheet、Text、Password、Checkbox、Radio、Collapse、SwipeCell 等对应真实操作，保留可访问性行为及自动化测试 |
| Cell 公共布局 (Cell Layout) | cell-layout | Information/Text/Avatar、Navigation & Action Cells、SwipeCell、各个 Form 与真实 Cell Group；基础对齐和分隔线由共享组件保证 |

Skeleton Layout 亦须移除（R5-03）。因此整改后展开 Shared Foundations 只显示：

- Navbar
- List

不用把上述五项另放到其它目录、再加一个二级菜单或一组和真实控件重复的全部控件组合页面。主题/语言不属于 Navbar 示例的配置项。

### 2.2 已有能力、示例与测试的迁移

- 从 visible directory、sharedPages、对应独立 fixture 渲染分支、导航与 canonical catalog 移除退役目的地；不留隐藏但仍可打开的产品 Demo。
- 已经在 canonical Control Demo 中展示的状态直接复用，不再复制。未覆盖且真实有意义的状态才补入该控件页的 Cell Group 示例。如操作失败、编辑失败可恢复、只读/禁用/不可用、取消不提交、异步写入一次、重复点击锁、焦点返回、键盘等。
- Operation Feedback 必须保持既有轻量 Toast、详细业务错误 Dialog、字段校验 inline、Loading 和重试语义；不要因取消基础 Demo 而移除 feedback 或 useOperation。用户需能仍在对应控件真实触发。
- Editing & Binding 继续实测草稿和已保存值隔离、失败留稿、取消零写入、成功只写一次、只读/禁用不可操作。可测计数器与模拟服务属于测试证据，不需要新的产品目录或无意义的可见“内部写入次数” Cell。
- Theme & Locale：使用应用真实主题 token、i18n 和现有设置路径检查同一控件，而不是在某个 Demo 中复制主题。不能因删除预览页而修改应用正常主题/语言偏好或破坏主题切换。若有仅服务于退役页的 preview 参数/逻辑，确认其它调用后清理；自动化允许通过原有设置或已支持的测试初始化切换，不新增专用产品 Demo。
- Focus & Keyboard：保留 keyboard equivalent、aria、焦点恢复、disabled 禁止操作；迁移退役页面测试到实际控件。屏幕截图不能替代键盘实际操作测试。
- Cell Layout：收敛为共享 Cell/Card/Disclosure 几何契约；已有图标、头像、说明、长文本、多行与 SwipeCell 示例用于回归，勿为每个控件重复一堆通用布局 Demo。
- 不移除共享 runtime、bindings、i18n、focus、Cell 组件或已生效的 production 支持；只移除重复的独立产品展示层和经验证已无调用的演示私有代码。

### 2.3 旧地址兼容

继续遵守旧书签用 replace 归一化、不播放 push/pop 动画的规则。旧地址只作为迁移入口，不能在目录出现或变成合法的新目的地。

| 旧地址（含等价的历史 runtime alias） | 建议 canonical 目的地 |
| --- | --- |
| shared/operation-feedback；runtime/error | control/navigation（集中操作） |
| shared/editing-binding；runtime/binding、commit、cancel、disabled、readonly | control/text（文本编辑） |
| shared/theme-locale；runtime/locale | Playground 根目录（实际主题/语言在应用设置，不再造 Demo） |
| shared/accessibility；runtime/keyboard、swipe-gesture | control/swipe-navigation（已有键盘等效操作） |
| shared/cell-layout；runtime/long-text | control/readonly（只读 Cell） |
| shared/skeleton-layout；runtime/skeleton-layout；list/skeleton 或 list/loading | list/remote（实际远程列表包含初载 Skeleton） |
| shared 无具体 ID | 根目录并展开 Shared Foundations |

表中为本轮规定的默认兼容映射，执行者按实际 canonical route 构造 `?section=...&control=...` 或 `?section=...&scenario=...`，验证有效、无循环；如库内历史 alias 有其它已明确语义，映射到对应现有控件并记录。迁移不能聚合所有无关功能到一个替代页面。删除历史 route fixture 的行为覆盖前，应先证明其新测试已落实。

## 3. R5-02 · 所有 Card/Collapse 的末行不显示底部分隔线

### 3.1 统一视觉契约

分隔线表达相邻内容之间的边界，不是卡片底部装饰。Card 的圆角、背景和间距已经形成组间边界。

- 独立 Card 中只有一条 Cell（包括关闭的目录分类 header、独立关闭的只读 Collapse）：底部不显示内部 divider。
- 多行 Card：只有相邻可见业务行之间保留一条符合 TDesign 原生 inset、颜色与厚度的线；最后一个可见行没有底线。
- 目录 Accordion 展开时：header 与第一条可见内容之间如原生结构需要内部分隔，可保留一条；中间两相邻 Cell 有一条；最后一个子 Cell 无底线。收起后 header 作为唯一的行，无底线。没有子内容的独立 header 同样无底线。
- 不应产生 header 线与第一行线重叠、两线叠加；Card 底部不得通过透明遮罩、白/黑线覆盖等方式伪装。外轮廓如属于原生形态，与内部末行 divider 区分，不随意移除。
- readonly-collapse 展开后允许 header 与详情正文的内部边界，正文末端不画额外底线；如果它与下一条业务行同属于一个 Card，正确保留相邻行之间的边界。一个 Collapse 实例可能只有一个原生 panel，但它不一定是外层 Card 的最后一行：不要用错误的全局 :last-child 判断。
- 动态可见性、权限、过滤、展开/收起、删除/新增、loading→loaded、分组或 SwipeCell wrapper 都以当前真实渲染的最后一行/组边界计算，不以 schema 数组末项或某个固定 ID 判断。
- 保持已有圆角、Card spacing、Cell alignment、点击/焦点态、键盘、长标题多行以及明/暗 token。不要删掉所有 divider 或通过改变组间距掩盖问题。focus-visible outline 不是分隔线，不能将其去除。

### 3.2 查找范围与实现

1. 排查实际基线截图中的每个 Accordion；分别检查 DOM、普通 CSS border、::before/::after、CollapsePanel header 与 content、CellGroup last-child 以及 wrapper 对 native selector 的影响。比较原生 TDesign card + collapse 正确边界。
2. 检查全部 CDP 相关共用 Collapse、Card、Cell、SwipeCell/Form/Selection/Skeleton；仓库其它直接消费同一共享路径的界面也需回归。在全仓查找 Collapse/CollapsePanel、CdpDisclosure、相关 divider override（包括相邻行和 wrapper）。
3. 优先使用锁定版本真实存在的 API、Card Group 原生的末行规则/样式 token。若原生结构不足，使用最小的共享 CSS 或明确的行边界配置，落在负责实际布局的 CdpDisclosure、CdpGroup、共同 Cell renderer 或 Skeleton 等正确层次。不得根据路由、示例名、主题或屏宽写补丁；不修改第三方 CSS 源码；不采取全局隐藏 Collapse 边线。
4. 修复时保证目录 Accordion 与 readonly-collapse 行都能正确消费外层边界语义；若其它控件已正确，只测试验证，不重写。
5. 处理 Skeleton 多行与实际 loaded rows 的 divider 一致性（R5-03）。独立 Skeleton wrapper 不应破坏 Card 原生对最后一行的识别。

### 3.3 验收

使用真实浏览器记录 light/dark 分组几何、computed style（包含 pseudo-element）、最后一行实际可见边界与截图，不只断言 class 存在。

| 场景 | 预期 |
| --- | --- |
| 根目录各 Accordion 全部关闭 | 每张 Card 底部零内部 divider，组间距不变 |
| 开启单个/多个分类；再关闭 | header 与 children 的正常内部边界，末子行零底线，无重复线或状态滞留 |
| 单项/多项 Card；readonly-collapse 默认、展开、禁用、多行 | 正确末行与中间分隔；点击和键盘仍正常 |
| 隐藏最后一项、恢复、切组、搜索筛选 | 最后可见项动态正确 |
| 真实 Cell、SwipeCell、Form、选择页、Skeleton 初载与 loaded | 同一 Card 均遵守分隔线规则；当前正常的场景无回归 |
| 320/390/430px、明暗、中文/英文、动态字号 | 无多余底线、双线、裁切、横向溢出；保留可访问焦点 |

## 4. R5-03 · Skeleton 是对应控件或 Cell 的加载状态，而不是独立 Demo

### 4.1 产品交互

- 移除 Shared Foundations → Skeleton Layout 及 List → Skeleton 独立路由目的地、独立的 S1–S6 汇总展示页；不再让用户先进入通用骨架屏目录，随后猜测其对应哪个控件。
- 在每个具有适用的远程读取/加载状态的 canonical 控件示例中，**直接增加或整合其自身的加载状态示例**：同一控件页、同一真实 Card/Cell 结构、同一位置先展示 Skeleton，完成后切替为该类型的真实 Widget Cell。不创建第二个控件详情页面，也不把所有控件骨架放进一个新列表。
- 对合并展示的控件按既有 grouping：例如 Navigation & Action Cells、Files & Images、SwipeCell 的相应行展示自己的适用布局，而不是再次拆出独立页面。只读文本、Avatar、带 Desc 控件、Switch、Slider 等已有 Skeleton 适配应该能在对应真实控件内验证。
- 对既有 S1–S6、List Skeleton 中 icon/avatar 组合、registry 的 Skeleton 形态逐一建立迁移覆盖清单。公共类型或几何不等于一个新的 Demo；具有相同布局的控件可复用公共实现及测试，但不能用一个无关控件替代该控件应有的加载表现。
- 对实际只有本地表单草稿、纯同步动作且无等待读取内容的控件，不强行伪造 Skeleton，注明不适用的原因。Form 若已有实际异步初载，通过它的真实读取路径展示占位；Form 提交 pending 继续 Button Loading，而不是把已填写表单变成骨架屏。
- List 仍保留 Remote、Paginated、Mixed 等真正不同的数据组织/交互示例。在其真实初载中自然呈现 remote block 的 Skeleton，包括不同 Card 行布局、加载中已有内容保留的示例，而不是创建一个新的 Skeleton 列表。
- 提供可重复的加载演示方式：同页实际初载的可观察模拟延迟（建议约 2–3 秒），以及已有回滚/重置或合规的本组“重新加载”动作。重新加载在相应真实 Card 中演示可控的重新初始化；不得规定真实网络最短耗时，或把已完成的正常刷新伪装成全页初载。禁止为了看 Skeleton 导航到其它页或只永远停留静态灰条。具体复现方式可用测试 fixture 控制 completion，保证无需依赖长 sleep 验收。
- 不新增通用状态选择器、Tabbar、Skeleton 全局切换器或全页遮罩。原则仍是普通控件页按有意义的状态分组展示；重放只是触发真实对应数据来源的加载，不是路由切换。

### 4.2 实现与共享布局

- 保留内部可重用的 CdpSkeleton、SkeletonTemplate、SkeletonLayout 及 registry 映射；**删除的是独立产品页面，不是共享渲染器或类型**。
- 现有 CdpRemote 已以 state === 'initial' 在 CdpGroup 内调用 CdpSkeleton。优先复用该机制，把适用的 remote source fixture 与现有 canonical control-showcases.ts 整合。仅当真实 production 场景缺少共享能力时补最小抽象，不为每个控件创建手写 Skeleton renderer。
- 每个占位行是实际布局的加载替身：原生 TDesign Skeleton 放进匹配的 Cell slots（标题、描述、note、icon、avatar、arrow、control track）。保留同一个 Card 容器、group title、内边距、行高、边距、圆角和边界；不在 Cell 外额外绘制整块灰色板、不用通用图形替代所有类型、不重复显示真实行与骨架行。
- 通过 registry 中 rowKind、现有布局参数和真实 Cell 轨道推导位置。已有 switch/checkbox/stepper/rate/status/tag、avatar、password、slider/range-slider、readonly-collapse 等占位契约不得退化。多行、左右头像、描述、长文本尺寸按真实布局自然适配。
- 优先通过 native Cell 布局和共享 token 处理 Wrapper 导致的末行 divider（见 R5-02）。Loading row 数量由配置决定；已约定 mock 初载数与返回数一致的示例，应实测对齐。正常单行高度之间允许原生舍入误差（建议 1–2 CSS px），不对动态真实数据强行锁高。
- 未加载完成的 Skeleton 不可点击、不获得键盘焦点，不打开选择器或执行操作；保留正确作用域 aria-busy/status，避免每条装饰条重复朗读。
- 完成后应渲染实际 WidgetRenderer 及正常绑定/权限/控件状态。失败路径退出 loading 转为原有可重试反馈；不能被错误当作 Empty。刷新时保留已有业务行、分页使用 footer Loading、查询 staleRows、abort/context/重试严格沿用第四轮契约。在同页混合 blocks 中只替换需要初载的目标区域，其它 Card、Navbar、Search 和滚动位置保持正常。
- 不将 Skeleton 放在“全部控件演示”静态页面重复展示 S1–S6；记录到真实控件与 coverage/测试的映射，以覆盖清单取代独立目录。

### 4.3 验收矩阵与覆盖台账

对每个已有 Skeleton 适用类型列出：`rowKind/布局变体 → canonical control route → 具体 Card/数据来源 → 对应测试和证据`。每个既有 S1–S6、List 骨架视觉变体和原有已测 registry 适配均有明确归宿；不适用项写明真实语义，不做无意义覆盖。

- 从根目录进入对应控件页面，观察真实初载，同页同一 Card 中 skeleton→loaded；点击本组或已有 Reset/replay 再现，不新增 history。
- 核对单行、多行、描述、左右 avatar、图标、arrow、各种 inline control track 的尺寸和轨道，单一/多行 Card 的末条无分隔线；不得因加载结束出现重复 Card 或异常跳变。
- 存在 static + 2 remote，A 加载而 B 有数据；只在 A 原位置出现 Skeleton，B/静态仍可使用，Navbar 不替换。
- Initial failure→Retry；Empty；分页、Refresh 保留旧行；筛选/更换源、离开页面取消旧请求；没有重复操作、stale 请求写回或加载态永久滞留。
- 320/390/430px、明暗、中/英文。保留此前独立六种布局和 control-specific Skeleton 的几何断言，迁移到真实控件或 test-only fixture；不能删除已有验证以匹配新的目录数量。

## 5. R5-04 · 单页实时配置当前 Navbar，禁止模式路由跳转

### 5.1 目标页面

Shared Foundations → Navbar 进入 **唯一一个** Navbar Demo 页面，canonical URL 为：

```text
/setting/debug/widgets?section=navbar
```

页面顶部就是正在演示和被修改的真实 CDP Navbar。页面正文使用普通 Card Cell Group 展示配置，不在详情里嵌套一个静态的 Navbar 预览图或第二个 Navbar。

建议页面结构（体现产品交互，使用现有合规控件，不另造可视编辑器）：

```text
┌────────────────────────────────────┐
│ ‹           Navbar           [右动作]│ ← 当前页面真实 Navbar
├────────────────────────────────────┤
│ 配置                               │
│ ┌────────────────────────────────┐ │
│ │ 标题                  Navbar  › │ │ ← 既有 Text 控件编辑
│ │ 右侧动作/示例模式         默认 › │ │ ← 既有 ActionSheet / RadioGroup
│ │ 恢复默认配置                   │ │ ← 普通操作 Cell
│ └────────────────────────────────┘ │
└────────────────────────────────────┘
```

实际文案随中英文 i18n；保留现有可用示例模式的语义。为降低复杂度，本轮使用一条“示例模式”选择 Cell 和一条标题编辑 Cell，默认大多数模式标题为 Navbar；长标题预设可一键演示溢出。无需创建七个不同页面、七个互相跳转的导航 Cell，或实现与生产 Navbar 契约无关的低代码设计器。

### 5.2 原有模式合并到同一页

| 配置模式（沿用现有能力） | 真实顶部 Navbar 行为 |
| --- | --- |
| Default | 默认标题、有真实 Back、无右动作 |
| Text action | 原生 primary text Button，例如 Run，点击执行示例成功操作 |
| Icon action | 原生 default-theme text square Button，语义明确、可访问标签完整，点击执行操作 |
| Disabled | 现有右动作禁用，不触发提交或反馈 |
| Pending | 点击当前右按钮触发真实异步 operation → Loading → 成功反馈，同一页面；不以假的静态 Spinner 表示 |
| Pending failure | 点击当前右按钮触发真实异步失败 → Loading 结束 → 轻量错误 Toast → 按钮恢复可用，可再操作；不导航，不丢失配置 |
| Overflow title | 使用长标题测试真实 Navbar 原有截断、两侧对齐与无障碍标题，按现有 titleMaxLength 等契约处理；不牺牲实际 Back/右按钮 |

选择上述模式使用已有 ActionSheet 或 RadioGroup，选择成功后只写当前页面本地配置，不执行 Navbar 的右动作。标题文本使用既有 Cell 编辑机制，保存只改当前 Navbar 的 title，取消不改。可以把两个配置组合为一个状态模型；使用预设时清晰决定该模式的默认标题与右按钮，恢复默认重置整个当前配置。无需在 Navbar 中嵌入 Segmented 或其它业务控制项。

### 5.3 状态、路由、操作与返回

- 入口仍是真实的从 Playground 根目录 push 一次；在 Navbar 页面内改变 title/mode、恢复默认、触发右侧操作、等待、成功/失败均不调用 router.push/replace/back，不改变 URL，不增加 history、不发生页面 push/pop/replace 动画、不 remount CdpPage/Navbar、不清除其他无关的 mock 状态或滚动。原生编辑 Dialog/ActionSheet 的面板开合动画允许，且它不是页面切换；优先当前页现有的非页面路由绑定方式。
- 模式使用 page-instance 本地响应式状态，避免把每个 mode 塞进 query。基线 fixtures 当前依据 scenario 生成右动作，改为由本地配置驱动同一个 `PageConfig.navbar` 和真实 `CdpNavbar`。不要通过七个动态 key 假装同一页面，也不要调用导航 adapter 来更新 Navbar。
- 同一个 Navbar 仍使用 CdpNavbarView、CdpNavbarAction、native Navbar/Button 与既有运行时 action/reports；不走任意 slot、手写第二套 DOM 或 CSS 模仿。保留一个真实左 Back，右侧仅一个动作或无动作，完整 title/aria、原生按钮 Loading/disabled、两侧布局和安全区规则。为保证此专用 Demo 可退出，不增加可隐藏 Back 的配置模式（本轮既有模式不含该项）。
- 动态响应式配置变化后，右动作、label/icon、pending/disabled 必须一致。关注 CdpNavbar 目前 watch config.right 并 cancel：仅在语义切换、Reset 或离开时取消旧动作，不因无关 reactive UI 更新意外 cancel 正在运行的操作；Loading 期间防重。建议在 pending 期间禁用可能造成冲突的配置动作，或显式取消旧 operation 后再应用新配置；二者都必须避免迟到结果写入、旧 Toast 或错误状态污染新模式。Back/离页应取消旧任务。
- 本地配置恢复不触发页面重建、无导航或返回动画；如动作正在执行，可取消后恢复默认并保持唯一真实 Navbar。不要占用被演示的右动作来做全局 Reset，否则 Default/Disabled 模式无法真实演示。Reset 作为正文的操作 Cell。
- 从目录正常打开时使用默认配置，新进入实例不沿用其它详情状态。用户完成测试后点击真实 Back，一次返回根目录并保留 Shared Foundations 展开、恢复原滚动。浏览器历史返回也遵守真实页面语义。
- 旧 `?section=navbar&scenario=default/text-action/icon-action/disabled/pending/pending-failure/overflow-title`（即旧七个模式目的地）可在初次解析时将合法旧 mode 作为初始本地配置，然后用 **一次 replace** 归一化为 `?section=navbar`；禁止产生二级 history 或 transition。其它无效 mode 回默认。旧链接兼容不等于日常操作修改 URL。处理直接打开旧链接的 fallback Back（返回目录而不是另一个 Navbar 模式），不写入全局设置。
- List 的独立真实数据行为页面与已有导航语义不在本次 Navbar 单页化范围，不把此规则推广为所有页面都不能使用真实路由。

### 5.4 专项验收

1. 从根目录展开 Shared Foundations，点击 Navbar 一次；记录 URL、history.length、app navigation stack、页面实例 ID、main scroll 位置与 Navbar DOM element。
2. 在当前页依次变更全部七种模式、文本标题、长标题、回滚默认；每一步校验当前真实 Navbar 的内容、左/右位置与可访问状态。URL、history、页面实例、main scroll 不因配置操作变化；实际无 page transition class/event，只有合法面板动画。
3. 真实点击 text action、icon action，禁用状态尝试点击及键盘均不执行；pending 期间可观察真实 Loading，连续点击只调用一次；失败后有错误 Toast 且恢复，重复操作有效。记录请求次数与最终状态。
4. 在 pending 时切换或 Reset（按所实现契约）；验证禁用或取消、迟到结果无旧反馈；退出页面后未完成操作不污染其余页面。
5. 正常与超长中/英文标题、320/390/430px、明暗、200% 字体：标题不覆盖左/右按钮；图标、标签和命中区域不退化。使用 DOM rect 及实际点击证明，保持上一轮导航、Button 居中及 safe area。
6. 旧七种链接与不合法 mode、直接深链、浏览器 Back、应用 Back：正常化只 replace 一次；没有二级 Navbar 模式页面。目录 → Navbar → 任意次数修改 → Back 只需一步。
7. 检查无重复 Navbar：非 inert 当前页面只能有一个真实 Navbar；不依靠隐形复制或 overlay 冒充 Preview。目录中 Navbar 只有一个入口。

## 6. 文档、覆盖、测试更新

### 6.1 守护规范及生成文件

- 更新 src/cdp/AGENTS.md：本 SPEC 管辖四项明确变更；共享基础目录仅 Navbar/List；横切能力由自己的控件承担；Skeleton 为控件加载状态，无独立产品路由；末行无 divider；Navbar 单页模式配置为旧静态示例规则的唯一新增例外。其余规则保持。
- 更新 CDP Design System / Component Specifications 中冲突条款、canonical catalog、生成文档/coverage 源；若历史 SPEC 为归档，保留历史并增 supersession 指引，不改写当时结果为新实现。
- 检查 src/cdp/__tests__/playground-oracle.ts、playground.spec.ts、e2e/cdp-playground.spec.ts、前三轮专项 E2E、scenario-evidence、showcase-evidence 及生成脚本。原来依赖 sharedPages、旧 Skeleton/旧 Navbar 路由、预览主题页面的断言要迁移到新的真实场景。Coverage ledger 明确重新分配的证据，不再宣称独立共享页面是覆盖来源。
- 独立的测试 oracle 应验证新的产品目录，不由同一实现自证；不可硬编码旧 route 总数（第四轮 53），也不能简单降低测试总数来掩盖功能丢失。报告新的唯一目的地数量、退役路由及原行为迁移清单。
- i18n 中英文、无翻译 key、无死链；仅清理已确认无调用的 Demo 专用翻译、fixture 和路由，不误删生产公共能力。

### 6.2 必跑检查

依仓库实际 package.json/脚本调整命令参数，完整记录结果，不得仅运行本轮小部分而声明全量通过。

```bash
npm run cdp:test
npm run cdp:check
npm run cdp:docs
npm run cdp:docs:check
npm run cdp:e2e
npm run test:unit -- --run
npm run build
git diff --check
```

- 新增或更新第五轮 E2E（建议 e2e/cdp-reference/cdp-product-review-round-5.spec.ts），测试上面四项及旧地址兼容；保留其它测试的行为语义。
- 运行已有 app navigation / action sheet / scroll 恢复回归。检查前三轮与第四轮覆盖，不因减少目录而误删除实际页面、丢失状态数据、改变真实路由。
- 对全部受影响可见控件进行目录遍历；代表矩阵至少 390px 中文 light、390px dark、320px 暗色/英文/200% 字号、430px；视觉证据包含相邻 Card、全页面 Navbar/实际控制区、加载前后，而不只截孤立 icon/灰条。已存在的极端 320px 大字号密码布局问题本轮仅回归记录，不另做专项重构。
- 若有真实设备/Safari/移动端输入法/触摸、系统返回手势未运行，明确标未验证；不要将 Chromium 模拟冒充真机。

## 7. 交付与终止条件

交付给用户的候选必须包括：

1. 代码与测试补丁，docs/cdp/WeMatrix-CDP-Product-Review-Round-5-SPEC.md（本文件）。
2. `docs/cdp/product-review-round-5.md`：按 R5-01～04 逐项报告基线复现、具体修改位置、实际验证、未验证/限制，以及精确的删除/保留/归一化路由表。
3. `docs/cdp/product-review-round-5-evidence/`：代表性截图和机器数据，至少包括：
   - 旧/新 Shared Foundations 展开对比及 canonical 目录清单；
   - 目录关闭/展开、只读 Collapse 与 Card 末行的明/暗对比及 border/pseudo-element 实测；
   - 各代表控件真实 Skeleton→loaded 同 Card 同位置成对截图、几何/状态/覆盖映射；混合 blocks 及失败恢复证据；
   - 单一 Navbar 页 Default、text/icon/disabled、pending/失败后、overflow、Reset；记录 URL/history/stack/实例/滚动与实际 action 次数；
   - 旧链接 replace 兼容、全量测试与回归结果。
4. 唯一评审入口仍为 `/setting/debug/widgets`，给出本地实际服务地址及必要启动方式；不要创建第二套评审应用。将本轮精确代码提交 ID 和候选状态写入报告。无真实证据的条目标为未验证或失败，不给空泛的“全部通过”。

**完成定义：**

- [ ] R5-01 五个独立基础 Demo 全部退出目录和有效目的地，功能与测试迁回真实控件；Shared Foundations 只剩 Navbar、List。
- [ ] R5-02 每个 Card 的最后可见内容没有内部底部分隔线，闭合 Accordion 无底线，内部必要分隔线保留，所有相关共享控件实际检查。
- [ ] R5-03 Skeleton 没有独立 Demo；已有真实适用的骨架形态在对应控件/Cell 的加载路径可观察、可重放，加载结束呈现原控件，回归与覆盖保持。
- [ ] R5-04 Navbar 只有一个 canonical 页面，当前 Navbar 可同页直接修改并触发真实右动作；模式切换零路由变化、零页面过渡，Back 一次回目录。
- [ ] 第四轮和先前保留规则无回归，测试/构建/生成文档通过，提交可核查证据及未验证项。

本轮完成后停止，回到用户继续产品评审；不要自作主张开启第六轮、发布、冻结 CDP 或迁移现有业务。若发现超出四项的独立问题，报告但不扩大本轮范围。
