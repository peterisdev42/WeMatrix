# WeMatrix Configuration-Driven Page System (CDP) — Unification SPEC

| 属性 | 内容 |
|---|---|
| 规范版本 | 1.3 |
| 日期 | 2026-12-15 |
| 目标仓库 | `peterisdev42/WeMatrix` |
| 调研基线 | `main` @ `1dc59b0bd8412f0c2cb9b54fc8205e549bdec2c3` |
| 技术基线 | Vue 3 / TypeScript / Pinia / Vue Router / TDesign Mobile Vue 1.17.2（package-lock.json） |
| 实施分支 | `main`（同步远端，在全部门禁通过后正常推送） |
| 任务范围 | 全新 CDP、Widget Catalog、设置与调试页面迁移、AGENTS.md、独立验收 |
| 明确不在范围 | MCR 接入、房间/空间创建及管理迁移、成员管理迁移、Timeline/房间/空间列表重构 |
| 状态 | 实施与验收规范；执行结果见 [验收报告](acceptance-report.md) |

## 0. Codex 执行契约（最高优先级）

本文件是实现与验收的规范，不是设计参考、头脑风暴或可任选的方案集合。MUST/必须、MUST NOT/禁止均为强制要求。表格中的 Widget kind、基础容器、控件组合、呈现位置、触发方式和提交语义构成**封闭白名单**，不存在通用 `custom`、`editor`、`component`、`render`、任意 slot 或自由组合的逃生口。业务代码只能选择既有 kind 并填写该 kind 的强类型参数。

1. 不得根据个人偏好重新设计 UI、合并/拆分/重命名 Widget kind、添加额外组合、改用其他库、替换原生控件或删减规范要求。表中同名组合为唯一合法实现，必选行为不得降级为 TODO。
2. 先调查现状与锁定版本的实际 API，再按本规范实现；调查阶段不是授权改写方案。若发现 API 不存在、原生能力不能满足无障碍或视觉要求、规范内部冲突或业务契约不可满足，记录具体证据、受影响条款、最小修订提案，并将相关验收项标为 `BLOCKED_SPEC_CHANGE_REQUIRED`。不得通过悄悄更换控件、伪造属性、依赖升级、兼容层、跳过测试或静默忽略解决。可继续其他无关工作，但不可宣布全量完成。
3. 所有公共 CDP API 必须来自真实源代码与类型声明；禁止 any、双重断言、`@ts-ignore`、未声明字符串属性、透传任意组件 props、未注册 kind 的默认 fallback。TDesign 原生 API 只有本规范指定组合的必要属性才可被适配；不得把全部原生 props 暴露给页面配置。
4. 不以旧 Settings、旧 Widget V2 或 MCR UI 接口为设计约束。可复用已经验证的样式、工具和测试思想，不能引入旧渲染路径作为新 CDP 运行依赖。旧 MCR 的必要代码暂时保留，直到独立的后续任务完成。
5. 不改变业务语义、现有路由对外契约、权限、数据写入目标、i18n、Mock/真实服务边界、许可证或 CLA。不得调整项目其他功能。不得自动合并、发布、修改远端设置、重写 main、删除历史分支。
6. 实施全过程使用 macOS 基线；不引入 Linux CI。命令以仓库实际 package scripts 为准，保留现有测试，新增 CDP 专项脚本。只有运行结果与证据满足 §12 才可宣告 `CDP_ACCEPTANCE_PASS`。

### 0.1 文档优先级和变更控制

本 SPEC 中的精确组合表优先于示意代码和目录描述。任何新增或替换组合必须先由项目维护者明确批准 SPEC 修改，再实现、更新 Registry、文档、Playground 与测试。Codex 不拥有自行批准权限。TDesign 官网展示与锁定版本不同时，以锁定版本事实为实现依据；但与本规范不一致时必须阻塞而不是私自改写规范。

### 0.2 基线调查（G0）

实施前记录 HEAD SHA、工作树、Node/npm 版本、lockfile 实际依赖版本、已有测试结果；查阅仓库全部适用 AGENTS.md、`src/settings.ts`、`src/pages/SettingsPage.vue`、`src/pages/WidgetGalleryPage.vue`、`src/widgets/`、路由、设置入口、LicensingLinks、i18n、数据服务和现有测试。递归枚举所有普通设置、子路由、调试入口和可达分支，记录 route / item id / 旧行为 / 新 kind / binding / test ID。不得仅依赖本文件列举的快照。

在安装后的 `node_modules/tdesign-mobile-vue` 中核对组件导出、类型、事件及实际行为，形成 `docs/cdp/tdesign-api-audit.md`；逐项记录本规范的所有组合与依赖 API、锁定版本的文件路径、测试结果。特别核实 Form 实例方法、Navbar right TNode、List load-more/scroll、Collapse header 渲染、SwipeCell 事件、所有选择器、Skeleton、Segmented、ColorPicker、Rate、Calendar range、Upload。不得通过官网 develop 分支推定 1.17.2 完全相同。禁止修改 package-lock 以规避检查。

## 1. 架构定义与不变量

CDP = Navbar + List + Widget。所有 CDP 页面由一个 `CdpPage` 管理页面 shell、一个标准 Navbar、一个主滚动内容区域（List），并由 Registry 渲染注册 Widget。常规 Widget 基于 Cell 或 SwipeCell + Cell；Form 是封闭且明确的编辑界面例外（§6），不允许把 FormItem 再强行包装成 Cell。Skeleton、Empty、Loading、Error、CellGroup、Form 是 List 容器/状态或标准编辑界面，不是随意注册的普通 Widget。`readonly-collapse` 的唯一标题 Cell 由原生 CollapsePanel 内置渲染（§5.1）。

```text
Business page definition + bindings + service adapter
                         |
                    CdpPage
                   /       \
         CdpNavbar         CdpList (TDesign List)
                              |
                Ordered static / group / remote / form blocks
                              |
                     Widget Registry + Renderer
                        /                  \
                  TDesign Cell      TDesign SwipeCell
                        |                  + Cell
                   approved control / editor / action
                              |
                  TDesign native components and APIs
```

CDP 核心不得 import `@/mcr`、`@/mcr-ui`、matrix-js-sdk、具体 Matrix Store、旧 Settings 渲染组件、旧 Widget Renderer、VirtualList、`@tanstack/vue-virtual`。应用设置定义位于 `src/cdp/pages/settings/`，这些业务定义/绑定允许使用现有 store/service，但核心目录不允许。依赖方向：业务配置 → CDP public API；CDP 核心 → Vue/TDesign/通用 i18n、router 适配契约；核心不能反向 import 业务页面。禁止循环依赖。

### 1.1 固定目录及公开入口

```text
src/cdp/
  AGENTS.md
  README.md
  index.ts
  CdpPage.vue
  core/             # 页面/区块/绑定类型、注册及校验
  navbar/           # CdpNavbar.vue、类型
  list/             # CdpList.vue、区块渲染、请求状态、Skeleton
  widget/           # Registry、Renderer、共用 CdpCell/CdpSwipeCell、catalog、editors
  form/             # FormConfig、TDesign Form/FormItem 适配
  runtime/          # 页面生命周期、操作、草稿、导航、绑定
  pages/settings/   # 普通设置定义及适配器
  pages/playground/ # 调试页面定义、fixture
  __tests__/        # 单元及组件测试
```

可在上述目录内拆分文件，但不能另建并行框架。`index.ts` 是外部唯一入口；业务不得 import 内部 Renderer。公开类型至少 `PageConfig`, `NavbarConfig`, `ListBlock`, `WidgetConfig`, `WidgetKind`, `WidgetBinding<T>`, `FormConfig`, `PageAction`, `DataSource<T>`；命名以此为准。

## 2. Navbar — 唯一合法结构

| 区域 | 内容 | 允许 API/实现 |
|---|---|---|
| 左 | 返回箭头，默认显示，Home Tab 隐藏 | Navbar `leftArrow`、`onLeftClick`；导航 adapter 实现 history back/fallback/dirty guard。Home Tab 之间使用 replace |
| 中 | 单行非交互标题 | Navbar `title`（字符串）、`titleMaxLength`（可选）；不得塞入 TNode 交互 |
| 右 | 无 / 一个文字操作 / 一个图标操作 | Navbar `right` TNode 属性、`onRightClick`；按钮类型由配置封闭枚举 |

强制：使用 `t-navbar` 原生 `leftArrow`、`title`、`right`、`left-click`、`right-click`；不使用 `#left`、`#title`、`#right`、`#capsule` 等自定义插槽，不使用 AppHeader 重建。原生 `right` 属性接受 TNode；渲染文字或 TDesign Icon，不通过自定义 slot。右侧操作如需多个业务动作，唯一方案为一个 ellipsis 图标操作触发 ActionSheet。不得在 Navbar 中嵌入 Segmented、Tabs、Search、Picker、Switch、Form、多个按钮或其他业务控件。

`NavbarConfig`：`title`（必须、支持响应式 i18n）、`back`（返回契约；默认返回，可配置安全 fallback，Home Tab 使用 `back: false`）、`right?: { kind:'text'; label; actionId; disabled?; pending? } | { kind:'icon'; icon; ariaLabel; actionId; disabled?; pending? }`。按钮处理中原生 Loading 替换按钮内容，非表单动作完成后使用 Toast 反馈。实际实现必须确保 pending/disabled 时不触发操作、键盘 Enter/Space 可操作、焦点可见、可访问名称正确；优先使用原生 TNode 及最小必要语义增强，不得用 slot 规避。原生区域不能满足时记录阻塞并请维护者批准最小修订。安全区仅由一个层负责；不可重复 padding。Navbar 与内容各有明确滚动职责。右操作关联 Form 时调用原生 Form 实例 `submit()`。

## 3. List — 有序可混合内容块

所有 CDP 页面内容采用 TDesign List。禁止使用 VirtualList、TanStack Virtual、独立虚拟滚动库、自制无限滚动组件。现有 Timeline、房间列表、空间列表的 VirtualList 不受影响；未迁移的旧 MCR 不要求此阶段改写。

`ListBlock` 为封闭判别联合，使用稳定唯一 ID；`blocks` 按配置顺序混合而非全局三选一。

| block kind | 内容 | 唯一实现 |
|---|---|---|
| `static` | 固定 Widget[] | TDesign List 内容区 + 卡片 CellGroup + WidgetRenderer |
| `group` | 有标题/可选描述的 Widget[] | 卡片 CellGroup + WidgetRenderer |
| `remote` | 独立数据源、固定 row kind、可选分组标题及描述 | TDesign List 的动态内容区 + 卡片 CellGroup + 同一 WidgetRenderer |
| `form` | 独立编辑页的 FormConfig | TDesign Form + FormItem（§6）；不套任意 Cell |

remote 支持一次加载和 cursor 分页（显式 `pagination: 'none' | 'cursor'`）；一个页面允许多组静态和多个独立远程源混合。禁止业务任意 HTML/组件区块。分组标题不是 Widget；不在分组内嵌套滚动容器。多个 remote block 共享一个主滚动容器：每个 remote block 固定使用内层 TDesign List（即使不分页），外层 TDesign List 仅组织有序区块且不设置 `asyncLoading`。cursor 默认在向下滚动接近本区块末尾时自动分页，使用锁定版本的原生 List `scroll` 事件，由 CDP 根据当前区块尾部位置触发请求。仅 cursor 区块可显式指定 `paginationTrigger: 'manual'`，使用 TDesign `asyncLoading="load-more"` 和原生 `load-more`，同时提供键盘操作。所有远程区块的状态、游标和重试互相独立。

数据契约：`DataSource<T>.load({cursor, signal, query}) -> Promise<{items:readonly T[]; nextCursor:string|null}>`；稳定 item ID、去重、顺序、仅请求当前 generation，防止重复请求，支持 abort/ignore stale result。请求失败保留已加载内容；重试使用原游标；`nextCursor=null` 完成，重复游标报错不死循环。刷新清除旧游标并保留已有内容直到新结果提交，取消筛选旧请求；离开页面停止回写。多个数据源的加载、错误、空态互不覆盖。分页不是业务自行发请求的 Vue slot。

### 3.1 Skeleton 与网络状态（强制）

每个 remote block 必须声明 `skeleton: {count, layout}`；count 为正整数，layout 由 Registry 中该 row kind 的模板产生，不能使用任意 CSS 灰条。使用 TDesign Skeleton 的 `rowCol`/原生动画 API（以锁定版本类型核对）。Skeleton 使用与真实 Cell 相同的行高、边距、分隔线、头像大小、右侧空间和 group 标题；多行内容用对应模板。不可操作、无焦点、标记忙碌，不展示虚构数据。Skeleton 只替换等待数据的区块；静态区块继续可用。

| 状态 | 显示（唯一方案） |
|---|---|
| 首次加载无内容 | TDesign Skeleton（布局已知）；不全屏盖住 Navbar |
| 部分区块等待 | 该区块 Skeleton |
| 已有内容继续分页 | 保留内容 + TDesign List 原生 loading/footer |
| 已有内容刷新 | 保留内容 + 原生加载状态，不重置全部为 Skeleton |
| 初次失败 | TDesign Empty 通过 `description`、`icon` 和 `action` 属性传入内容，使用原生间距 |
| 分页失败 | 保留已有内容，在 List 的原生加载尾部用文字样式 Button 重试，沿用原游标 |
| 成功空数据 | TDesign Empty 展示空状态，不显示 Skeleton 或重试按钮 |
| 完成 | 结束加载状态，不再提供 load-more |

模板编号：S1 标题+右值；S2 标题+描述+右值；S3 头像+标题+描述+右值；S4 标题+控件轮廓；S5 标题+多行；S6 标题+导航区域。SwipeCell 使用其对应 Cell 的同一模板；Collapse 使用收起状态的模板。Skeleton 使用配置明确的 `layout.icon`、`layout.avatar`、`layout.description` 等布局信息。无头像时可显式设置 `avatar: false`。当左侧有图标或 `avatarPosition: 'right'` 时，头像占位在右侧。不得猜测网络返回值或在加载时渲染可操作控件。

## 4. Widget 基础容器及配置规则

### 4.1 Cell / SwipeCell

所有 Cell 和 SwipeCell 行均位于原生 `CellGroup theme="card"`，包括设置、Playground、静态与远程列表。组标题通过原生 `title` 入参传入，使用默认标题字体和间距，禁止使用组标题 slot。

常规行以使用 TDesign Cell 的 `CdpCell` 为唯一内容渲染器。`readonly-collapse` 使用 §5.1 的原生标题 Cell 特例。`CdpSwipeCell` 是 TDesign SwipeCell 包装同一个 CdpCell，不得复制其 markup 或独立 CSS。闭合时相同内容的高度、padding、字体、图标、Avatar、note、border、背景、圆角、对齐、交互反馈完全一致。支持单行/描述/多行自然高度；禁止固定所有行高度。分隔线和圆角由 CellGroup/Cell 原生能力及共同 token 决定。滑动按钮采用 TDesign Button；滑动能力仅在明确登记的 swipe kind 中启用；没有合法 action 时保持普通视觉且不可滑动。

滑动仅右侧操作区域，明确禁用 fullSwipe 自动执行；关闭时不暴露可聚焦按钮，打开一个关闭其他（同 List）；滑动完成不得触发导航；取消手势关闭；危险动作先确认；必须有键盘/非滑动等价操作（使用同一 action ID 的详情页菜单或标准 action-menu），不得新增 Cell 内任意按钮。不能把 Slider/RangeSlider/横向手势控件、Switch、Checkbox、Picker、Segmented 放入 SwipeCell。

### 4.2 强类型契约

`WidgetConfig` 为 §5 全部 kind 的 discriminated union。公共字段：`id`, `kind`, `label` 或 `labelKey`（二选一），`description?`, `icon?`（真实 TDesign icon 名），`visible?`, `disabled?`, `disabledReason?`，仅值类允许 `binding`，仅导航/动作类允许 `actionId` 或 `target`；具体字段由对应 kind 定义。运行状态与配置分离：`idle/loading/saving/error/disabled/readonly`（适用集合见 §5.4）。`kind` 固定决定 container、控制器、交互、值类型；**不允许**公共 `container`、`presentation`、`component`、`slots`、`render`、`html`、`props:any`、可任意注入 VNode 的字段。Navbar TNode 仅由内部 adapter 构造；业务不得提供自由 TNode。

Cell 标题、说明、图标、右侧值统一使用原生 Cell 对应 API。禁用和只读的导航或编辑入口隐藏原生 arrow，直接控件也不加导航箭头。可展开的 Collapse 保留折叠指示，禁用或显式锁定时隐藏该指示。Cell 与内部控件单击只执行一次操作；键盘焦点及 screen reader label 明确。禁止将原始密码/密钥作为 note、日志、持久化调试 fixture。

`avatar`、`avatar-upload` 和 `swipe-avatar` 可填写 `avatarPosition: 'left' | 'right'`，默认在左侧 image，右侧模式使用 note。有图标时图标使用左侧 leftIcon，头像移到右侧。无说明时，任一侧的头像均与标题垂直居中；两者均不进入 description。`tag` 可填写 `tagPosition: 'right' | 'label'`，默认在右侧 note，`label` 模式紧接 Cell 标题文字显示。两种模式均支持多标签和换行。

`WidgetBinding<T>`：读取响应式值、可选异步写入、可用性/错误；写入返回明确成功或失败，不能吞掉异常。UI 不直接调用 SDK。动作使用同一个 PageAction registry；不在 Widget renderer 内 hardcode 业务 ID。输入编辑草稿不直接覆盖当前值，只有确认并成功才提交；取消丢弃；失败保留草稿；防重复提交。文本 Dialog 在编辑说明位置用错误色提示校验和写入失败；Textarea Sheet 使用 Toast。具体业务写入策略见 §7。

## 5. Widget Catalog — 封闭枚举（规范性）

表格每行是一种独立合法 kind。`Cell` 指 TDesign Cell，`Swipe` 指 TDesign SwipeCell + 同一个 Cell；`Dialog`、`Popup`、`Picker` 等均指 TDesign Mobile Vue 原生组件；原生组件名称以 API 审计为准，不可换库。组合中 `→` 表示点击触发，`+` 表示固定组合。所有弹窗使用单一确认/取消生命周期；无描述与带描述不是两个 Widget。提交栏定义 UI 事件（最终写入或写入页面草稿由 binding 决定）。

### 5.1 信息展示（8 种）

| kind | 容器 | 唯一组合 | 触发 / 提交 | 值类型 | Skeleton |
|---|---|---|---|---|---|
| `readonly` | Cell | Cell + 原生 note 文本 | 无 | string | S1 |
| `readonly-multiline` | Cell | Cell + description 多行纯文本 | 无 | string | S5 |
| `readonly-collapse` | Cell | Collapse + CollapsePanel；使用 CollapsePanel 内置 Cell，panel body 为只读纯文本或结构化 label/value 列表 | 点击 header 切换展开，无写入 | `{text:string}` 或 `{items: {label:string;value:string}[]}` | S2 |
| `copy-text` | Cell | Cell + note 文本 + TDesign Icon（可复制时显示） | 点击复制，成功或失败均使用 Toast | string | S1 |
| `secret` | Cell | Cell + masked note + TDesign Icon（可切换显隐时显示） | 点击切换显隐，不自动复制；禁用、离开时重新遮蔽 | string | S1 |
| `status` | Cell | Cell + TDesign Badge（状态标记）+ 状态文本 | 无 | `{label:string; tone:'neutral'|'success'|'warning'|'error'}` | S1 |
| `tag` | Cell | Cell + TDesign Tag | 无 | 单个 `TagValue` 或 `readonly TagValue[]`，每项为 `{label:string;theme}`（theme 取真实 Tag 支持的封闭子集） | S1 |
| `avatar` | Cell | Cell + TDesign Avatar | 无 | `{src?:string;fallback:string}` | S3 |

CollapsePanel 内置 Cell 为唯一标题 Cell。只通过已核实的 `header`、`headerLeftIcon`、`headerRightContent` 和 `expandIcon` 投影封闭的标题、说明、图标和值。不得嵌套 CdpCell、重复箭头或叠加行边距；body 不允许任意 HTML、交互控件或未经登记组件。必须使用原生 Collapse/CollapsePanel 状态；不自行实现折叠动画。折叠默认关闭，可配置 `defaultExpanded`。含动态内容时 skeleton 使用收起态。

### 5.2 输入及选择（23 种）

| kind | 容器 | 唯一组合 | 触发 / 提交 | 值类型 | Skeleton |
|---|---|---|---|---|---|---|
| `text` | Cell | Cell → Dialog + Input | 确认提交 | string | S1 |
| `textarea` | Cell | Cell → 可调整高度的底部 Popup + Textarea + 原生取消/确认 Button | 确认提交 | string | S2 |
| `password` | Cell | Cell → Dialog + Input(type=password) | 确认提交；note 遮蔽 | string | S1 |
| `number` | Cell | Cell → Dialog + Input（原生数字输入模式，类型以实际 API 为准） | 确认后严格解析校验 | number 或 null | S1 |
| `stepper` | Cell | Cell + Stepper | change 提交 | number | S4 |
| `switch` | Cell | Cell + Switch | change 提交 | boolean | S4 |
| `checkbox` | Cell | Cell + Checkbox | change 提交 | boolean | S4 |
| `radio-group` | Cell | Cell → Popup + RadioGroup + Radio + 标准确认/取消 Button | 确认提交 | scalar | S1 |
| `checkbox-group` | Cell | Cell → Popup + CheckboxGroup + Checkbox + 标准确认/取消 Button | 确认提交 | scalar[] | S1 |
| `action-sheet` | Cell | Cell → ActionSheet | 选择立即提交；取消不改值 | scalar | S1 |
| `picker` | Cell | Cell → Popup(bottom) + Picker | 原生确认提交，取消不改值 | scalar[]（单列长度=1） | S1 |
| `cascader` | Cell | Cell → Cascader | 原生选择完成确认提交 | scalar[] 路径 | S1 |
| `tree-select` | Cell | Cell → Popup + TreeSelect + 标准确认/取消 Button | 确认提交 | scalar[] 路径 | S1 |
| `segmented` | Cell | Cell 描述区 + TDesign Segmented | change 提交 | scalar | S4 |
| `slider` | Cell | Cell + Slider（下方内容区域） | 拖动更新本地值，结束提交一次 | number | S4 |
| `range-slider` | Cell | Cell + Slider(range=true；实际属性核对)（下方内容区域） | 拖动结束提交一次 | [number,number] | S4 |
| `rate` | Cell | Cell + Rate，隐藏悬浮数值 | change 提交 | number | S4 |
| `color-picker` | Cell | Cell 显示色值与方形色样；Popup + ColorPicker + 标准确认/取消 Button | 确认提交 | 颜色字符串 | S1 |
| `calendar` | Cell | Cell → Calendar（单选） | 原生确认提交 | YYYY-MM-DD | S1 |
| `date-range` | Cell | Cell → Calendar（范围） | 原生确认提交 | `{start:string;end:string}` | S1 |
| `date-picker` | Cell | Cell → Popup(bottom) + DateTimePicker（mode=['date']；format=YYYY/MM/DD） | 原生确认提交 | YYYY-MM-DD | S1 |
| `time-picker` | Cell | Cell → Popup(bottom) + DateTimePicker（mode=[null,'minute']；format=HH:mm） | 原生确认提交 | HH:mm | S1 |
| `datetime-picker` | Cell | Cell → Popup(bottom) + DateTimePicker（mode='minute'；format=YYYY/MM/DD HH:mm） | 原生确认提交 | 本地 YYYY-MM-DD HH:mm，业务 adapter 转换时区 | S1 |

`scalar = string | number | boolean`，实际原生控件支持的类型必须由各 kind 精确限制；若原生仅支持 string/number，通过无损、可逆编码适配，不直接强制类型断言。选项稳定 ID、label、value、disabled；禁止使用索引作为业务值。ActionSheet 的值选择与 action-menu 的动作执行不可混用。所有选择器取消/遮罩关闭不写入；确认后保留正确 label，选项动态变化时不得擅自重置为第一个值。未知值应显示明确未识别状态并由业务决定处理，不静默覆盖。

**Text Dialog 强制**：完全参照 https://tdesign.tencent.com/mobile-vue/components/dialog 的“输入类-无描述”“输入类-带描述”。Cell description 与 `editor.description` 独立。Dialog 标题、可选描述（置于 Input 上方）、单一输入控件、原生取消/确认按钮。Input 使用官方示例 8px 上间距、带描述 16px、12px vertical padding、6px radius、`--td-bg-color-page` 对应主题 token；如锁定版本示例不同以审计报告核实并报差异。禁止自行增加编辑页替代 `text`，禁止任意多字段装入 text dialog。password/number 沿用同样布局。仅 editor 可配置 title、description、placeholder、maxLength、具体 kind 允许的校验。数字不得把空字符串当 0。不得泄漏密码。

**Textarea Sheet 强制**：`textarea` Widget 打开底部全宽 Popup，默认占可用视口高度的 75%，拖动顶部手柄可扩展至全高或收回。标题和取消/确认原生按钮位于顶栏。文本 Cell 仅预览第一行。`editor.maxLength` 默认为 0，表示无限制；正数启用原生右下角字数计数。确认只提交一次，取消丢弃草稿，校验或写入失败保留草稿。需要反馈时使用 Toast。独立 FormField 的 `textarea` 仍使用 §6 的原生 FormItem + Textarea。

普通文本 Dialog 的校验和写入错误使用入参提供的内容，在编辑说明位置显示错误色文字，沿用普通编辑说明的间距。Cell 操作错误使用 Toast。所有日期在界面显示时使用 `/` 分隔，业务绑定继续使用已有的 ISO 日期值。多选框使用原生矩形图标，单选和多选组的底部按钮居中排列。滑动选择器在 Cell 右侧显示当前数值或范围。

### 5.3 文件、导航、操作、滑动、表单（20 种）

| kind | 容器 | 唯一组合 | 触发 / 提交 | 值/操作 | Skeleton |
|---|---|---|---|---|---|---|
| `duration` | Cell | Cell → Popup(bottom) + Picker（时长数字列+单位列） | 确认转换毫秒 | number|null（毫秒） | S1 |
| `file-picker` | Cell | Cell → 原生 HTML file input（系统选择，隐藏输入） | 选中文件提交；取消无变化 | File|null | S1 |
| `file-upload` | Cell | Cell → Popup + Upload + 确认/取消 Button | 确认后由业务上传 | File[]（单文件限制1） | S1 |
| `image-upload` | Cell | Cell → Popup + Upload + ImageViewer + 确认/取消 Button | 确认后由业务上传 | File[] | S1 |
| `avatar-upload` | Cell | Cell + Avatar → Popup + Upload + 确认/取消 Button | 单图片确认后上传 | File|null | S3 |
| `navigation` | Cell | Cell arrow + Router adapter；仅 Home 账户入口保留 Cell 内的原生 Avatar | 点击导航 | target；Home 账户入口保留昵称、Matrix ID 和头像 | S6 |
| `external-link` | Cell | Cell + TDesign Icon（external link） | 点击安全外链 | http/https URL | S6 |
| `action` | Cell | Cell + action label | 点击执行非危险操作 | actionId | S1 |
| `action-menu` | Cell | Cell → ActionSheet | 选中 actionId 执行 | action options | S6 |
| `confirm-action` | Cell | Cell → Dialog | 确认执行 | actionId | S1 |
| `danger-action` | Cell | Cell danger 文本 → Dialog（danger confirm Button） | 明示后果、确认执行 | actionId | S1 |
| `download` | Cell | Cell + Icon(download) | 点击业务下载 | actionId | S1 |
| `share` | Cell | Cell + Icon(share) | 点击系统 Web Share；不可用时同一 Cell 禁用并说明 | actionId | S1 |
| `swipe-navigation` | Swipe | navigation Cell + 右侧 Button actions | 点击导航；滑动操作独立 | target+actions | S6 |
| `swipe-avatar` | Swipe | Cell + Avatar + arrow + 右侧 Button actions | 点击详情；滑动操作独立 | avatar+target+actions | S3 |
| `swipe-status` | Swipe | status Cell + 右侧 Button actions | Cell 无导航；滑动操作独立 | status+actions | S1 |
| `swipe-action` | Swipe | action Cell + 右侧 Button actions | 点击默认 action；滑动操作独立 | actionId+actions | S1 |
| `form-dialog` | Cell | Cell → Dialog + Form + FormItem | 原生校验后确认提交 | FormConfig | S6 |
| `form-page` | Cell | Cell → CDP 子页 + Form + FormItem | Navbar 右按钮提交 Form | FormConfig/target | S6 |
| `swipe-form-page` | Swipe | form-page Cell + 右侧 Button actions | 点击编辑子页；滑动独立 | FormConfig+actions | S6 |

共 **51 个 kind**，没有其他允许值。`swipe-form-dialog` 不纳入此版本（已有 swipe-form-page 足以承载复杂编辑，避免滑动后立即弹出表单的额外手势分支）；如果需要必须经维护者修改 SPEC。文件选择使用浏览器原生 API 是必要例外，并非自制文件选择器。Upload 不得未经明确确认自动上传；需核实 `autoUpload` 或实际等价原生 API。图片 MIME/大小/数量校验由 binding + 原生规则处理，释放 object URL；外链限制协议，禁止 javascript/data URL；Share 不自行实现假分享。危险动作包含明确对象和后果，确认成功后才更新列表。

### 5.4 状态矩阵及组合封锁

每个 kind 生成默认、有图标、有描述、长文本、浅/深色、适用 Skeleton fixture；值型 Widget 还必须覆盖有效值、空值（允许时）、禁用、只读、保存中、写入失败、取消（有编辑器时）、验证失败（有规则时）。操作型覆盖 disabled、pending、失败、成功；危险动作额外覆盖取消；Swipe 覆盖关闭、打开、切换、拖动取消、非触屏等价操作。只读类无写操作；`secret` 覆盖隐藏/显示/卸载清理；Collapse 覆盖收起/展开。Registry 明确为每一 kind 声明适用状态，不能全部套用同一个状态集合。对于未适用状态记录 N/A 原因。

禁止矩阵（非穷尽示例，白名单以 §5.1–5.3 为准）：

- 禁止 `SwipeCell + Switch/Checkbox/Slider/RangeSlider/Segmented/Picker/Input`；禁止 SwipeCell 内再嵌套 SwipeCell。
- 禁止 `Cell + arbitrary component/slot/VNode`；禁止未注册的 `choice`、`editor`、`custom`、旧 `radio`、`multi`、`cascade`、`tree`、`datetime` 直接作为新 kind。
- 禁止把简单文本改为自制 Dialog 或把 RadioGroup/CheckboxGroup 强行替换为 Picker、ActionSheet；禁止在不同页面改变同一种 kind 的 presentation。
- 禁止把 Collapse 实现为自定义 show/hide + CSS 动画；禁止将只读 collapse body 作为任意组件容器。
- 禁止裸露业务控件在 List 中，Form/状态/分组的明确例外除外。不得以 Form 为理由制作第二个通用 Renderer。
- 禁止 Navbar 中的 Segmented、Tabs、搜索及其他业务控件。

### 5.5 原生选择器全量覆盖审查

依据 TDesign Mobile Vue 组件索引及安装版本导出清单，逐一分类。上表覆盖 ActionSheet、Picker、Radio、Checkbox、Switch、Cascader、TreeSelect、Calendar、DateTimePicker、ColorPicker、Rate、Slider、Segmented、Stepper。以下非 Cell 值选择器明确排除：DropdownMenu（顶部菜单布局）、Tabs（内容导航）、SideBar（侧栏导航）、TabBar（应用级导航）、Indexes（列表索引导航）、Search（搜索输入）、Swiper（内容轮播）。如锁定版本存在表中未列出的选择器，报告为待批准 Catalog 变更，不得自动新增、静默遗漏或假称已覆盖。原生 CheckTag 已核实为独立可选控件，本版明确排除。Radio/Checkbox 的单选/多选必须由原生 Group 控件处理，不能模拟成普通按钮。

锁定版本 DateTimePicker 运行时已验证支持 `[null, 'minute']`，只有类型声明遗漏 null。仅在 CDP 内部 DateTimePicker 适配处对 `mode` 补充该精确元组类型，共用于 Widget 和 FormField。禁止改写依赖包、全局扩大类型或加入双重断言。

### 5.6 Registry 为唯一事实来源

`widget/registry.ts` 导出冻结的 51 条规范定义，分别包含 kind、container、composition ID、配置 schema/type、value contract、event/commit、renderer、适用状态、Skeleton 模板、fixture factory、test IDs。配置不能覆盖 composition；内部映射不得有 default renderer。类型从封闭映射推导或使用穷尽性静态检查；Registry key 与 discriminated union 双向一致。运行时校验未知 kind、非法字段、错误类型、缺少绑定、重复 ID、不合法 action、无可访问名称。开发/测试 fail-fast，生产显示明确不可用且不执行操作；禁止静默回退。生成 `docs/cdp/widget-catalog.md`；Gallery 直接读取 Registry；测试以独立 SPEC oracle 验证完整组合，而不是只证明 Registry 与自身相等。

## 6. Form — 固定编辑组合，不强行 Cell 化

参考 https://tdesign.tencent.com/mobile-vue/components/form。复杂表单必须使用 TDesign Form + FormItem，不能自行实现 schema-form 渲染框架或重复校验器。Form 可以由 `form-dialog`、`form-page`、`swipe-form-page` 唯一入口打开，也允许已明确为编辑任务的 CDP 页面使用 `form` block（一个表单提交域，不嵌套 Form）。所有入口的 Form 使用原生卡片 CellGroup。FormItem 直接置于 Form 内，保留原生行样式和校验。

### 6.1 FormField 白名单（固定组合）

| field kind | 唯一组合 | 类型 |
|---|---|---|
| `text` | FormItem + Input | string |
| `textarea` | FormItem + Textarea | string |
| `password` | FormItem + Input(type=password) | string |
| `number` | FormItem + Input（数值输入模式） | number|null |
| `stepper` | FormItem + Stepper | number |
| `switch` | FormItem + Switch | boolean |
| `checkbox` | FormItem + Checkbox | boolean |
| `radio-group` | FormItem + RadioGroup + Radio | scalar |
| `checkbox-group` | FormItem + CheckboxGroup + Checkbox | scalar[] |
| `picker` | FormItem arrow + Popup(bottom) + Picker | scalar[] |
| `cascader` | FormItem arrow + Cascader | scalar[] |
| `tree-select` | FormItem arrow + Popup + TreeSelect + 确认/取消 Button | scalar[] |
| `calendar` | FormItem arrow + Calendar(single) | 日期字符串 |
| `date-range` | FormItem arrow + Calendar(range) | 日期范围 |
| `date-picker` | FormItem arrow + Popup(bottom) + DateTimePicker（mode=['date']） | 日期字符串 |
| `time-picker` | FormItem arrow + Popup(bottom) + DateTimePicker（mode=[null,'minute']） | 时间字符串 |
| `datetime-picker` | FormItem arrow + Popup(bottom) + DateTimePicker（mode='minute'） | 本地日期时间字符串 |
| `color-picker` | FormItem arrow + Popup + ColorPicker + 确认/取消 Button | 颜色字符串 |
| `slider` | FormItem + Slider | number |
| `range-slider` | FormItem + Slider(range) | [number,number] |
| `rate` | FormItem + Rate | number |
| `segmented` | FormItem + Segmented | scalar |
| `upload` | FormItem + Upload（不自动上传） | File[] |
| `readonly` | FormItem + 纯文本 | string |

FormField kind 是独立枚举，不得直接传 WidgetConfig，不能嵌套 Cell、SwipeCell、Dialog、任意 Vue 组件、任意 VNode。Popup 内选择器提交只更新 form draft，不触发服务。所有 field 支持 label/name/help/rules/disabled/readonly 等真实 FormItem API 对应的封闭配置；原生校验 rule 允许实际 `FormRule` 支持项和业务 validator（函数不得渲染 UI）。未知字段/不支持组合必须报错。不得允许任意字段 renderer。

### 6.2 交互选择的确定规则

独立单值编辑：必须选择 §5 对应的 Widget；不使用 Form 代替 Text Dialog。多个关联值共同提交：使用 Form。若字段数量不超过 3 且全部是 text/number/password/switch/checkbox/radio-group，不需要复杂选择器、媒体、长文本或独立导航，选择 `form-dialog`；其他多字段编辑使用 `form-page`。具有滑动列表快捷操作的复杂表单入口唯一为 `swipe-form-page`。如果业务天然是独立编辑任务，允许 `form` block；不因字段数限制而强行返回 Cell。Form page 仍使用 CDP Navbar + List；FormItem 位于 List 的 form block。禁止单纯以减少代码行数来选择交互。

`FormConfig<T>` 固定字段 `id`, `fields`, `initial/read`, `rules`, `submitActionId`, `title`, `description?`；类型与字段 name/value 一致。TDesign Form `data`/`rules`/`onSubmit`/`validate`/`setValidateMessage`/`submit`/`reset` 等原生 API 负责校验与展示；服务端错误映射至具体字段，非字段错误用标准反馈；成功关闭或返回，失败保留表单和焦点；dirty 返回弹出 TDesign Dialog，确认丢弃或继续编辑；无 dirty 直接返回。禁止全局 store 直接作为 form draft。每个提交域仅一次校验后的服务操作，提交中锁定重复点击，离页忽略过期响应。

## 7. Runtime、导航及数据生命周期

页面配置只描述页面，业务 adapter 负责读取/写入现有业务服务；不得把 Matrix 业务迁移到 CDP 核心。支持响应式 locale、主题、权限/可用性、数据更新；禁止在创建配置时冻结翻译字符串导致语言切换不生效。保留旧行为及业务默认值。页面 ID、block ID、widget ID、action ID 必须稳定，避免重渲染丢草稿或焦点。

| 语义 | 固定行为 |
|---|---|
| 立即保存 | Switch/Checkbox/Stepper/Segmented/Rate/change、ActionSheet select；调用绑定一次；失败回滚并显示错误 |
| 编辑确认 | Dialog/Popup/Picker/Calendar 等先持有局部草稿，确认后提交一次；取消/关闭不写入 |
| 页面草稿 | 创建或独立编辑表单的所有字段写入 draft；仅明确 submit 操作调用服务；离页 dirty guard |
| 只读 | 不绑定可写 handler；无隐式默认值写入 |
| 独立动作 | PageAction 处理导航、菜单、下载、分享等；危险动作必须确认 |

每个 operation 维护独立 pending/error；失效响应不得覆盖更新后的值；权限/可用性在真正提交前重检查。「已复制」等短暂操作成功提示使用轻量 TDesign Toast，Cell 布局不随提示改变。异步错误不吞掉，不重复发 Toast；字段错误就地展示，页面级错误用 TDesign Message/Toast（可访问）或 List 状态。对外导航保留 router 名称、路径、参数、查询参数、回退语义；路由直达、刷新、系统返回键、前进、未知参数及未登录守卫必须测试。页面间状态按路由实例隔离，不能使用全局可变草稿；不保留密码草稿跨页面。

## 8. 迁移范围和逐项映射（强制）

新 CDP 独立通过 G1/G2/G3 后，才迁移设置。迁移不能为了适配旧 `Setting` 类型而做长期双轨 renderer。设置业务函数可移动到 adapter，旧值/默认值/国际化/权限和写入语义必须原样保留。任何现有额外可达项须在 G0 清单补充；其映射若不在本规范明确组合内，不得凭猜测创建新 kind，必须报维护者确定映射。

### 8.1 main 基线中的设置项

| 路由/类别 | 旧 item id 或功能 | 新 kind | 强制行为 |
|---|---|---|---|
| 设置入口（包括 HomePage 内入口） | account/general/notifications/privacy/about/debug 各入口 | navigation | 保持原路由、图标、显示条件；不改 HomePage 其他 Tab |
| account/profile | nickname | text | Dialog 输入；读写现有昵称服务，带/无描述按业务文案，保留原校验 |
| account/profile | matrix-id | readonly | 保留只读语义，不新增复制行为 |
| account/profile | homeserver | readonly | 保留只读语义；长值可自然换行 |
| account/session | logout | confirm-action | 保留原注销确认、安全清理及跳转 |
| general/appearance | language | picker | Picker 单列；确认时立即保存和切换 locale，取消保留现有语言 |
| general/appearance | theme | action-sheet | 原浅色/深色/系统选项、即时切换 |
| notifications | message-notifications | switch | 原权限/订阅及失败行为 |
| notifications | notification-sound | switch | 原绑定/禁用条件 |
| notifications | notification-content | action-sheet | 保留 details/room/hidden 三值及文案 |
| notifications/diagnostics | notification-permission | readonly | 保留真实诊断结果与更新 |
| notifications/diagnostics | web-push-subscription | readonly | 保留真实诊断结果、说明 |
| privacy/visibility | read-receipts | switch | 保留读回执设置 |
| privacy/visibility | presence | switch | 保留状态设置 |
| about/application | app-name | readonly | 保持当前展示 |
| about/application | version | readonly | 保持真实构建版本 |
| about/application | protocol | readonly | 保持真实协议值 |
| about/application | LicensingLinks 中有 URL 的实际许可项 | external-link | 保持原链接、文字及许可信息，不修改法律文件 |
| about/application | 许可证及免责声明、预览版无 URL 的源代码说明 | readonly | 保留现有文字和可见条件，预览说明没有链接 |
| debug/notice-scenarios | notice-${scope}（按实际 scope 枚举） | action-sheet | 保留原 Mock 场景选项、可见条件及切换语义 |
| debug/notice-scenarios | notice-open-direct | navigation | 保留原 demo 路由和条件 |
| debug/notice-scenarios | notice-open-group | navigation | 同上 |
| debug | widget-gallery | navigation | 保留 `/setting/debug/widgets` 入口，转入 CDP Playground |
| announcement detail（现有非 MCR 设置路由） | announcement-body | readonly-multiline | 保留原文本与访问条件 |
| announcement detail | announcement-limit | readonly-multiline | 仅现有条件成立时展示 |
| announcement detail | announcement-contact | readonly-multiline | 仅现有条件成立时展示；不自动创建外链 |

基线 `SettingsPage.vue` 同时承载普通设置和 MCR。迁移后必须分离为纯 CDP 的普通设置路由入口和 legacy MCR 专用入口；可以保留原 `SettingsPage.vue` 为 legacy MCR 入口或将其重命名并仅调整 router component 映射，不能让新 CDP 继续经过其旧普通设置模板。`/setting/:category?` 按 room/space 与普通 category 明确分派，保留 URL 和 route name；MCR 对应 `/create/room`、`/create/space`、`/create/:kind/:section`、`/setting/:kind/:section`、成员子路由及 legacy noticeRoomDetails 不在本次迁移范围。不得移动 MCR UI 的实际业务实现或调整其 Widget 契约。若旧 MCR 仍引用 `SettingsRow/SettingsSection/SettingsDialog` 等，保留其最小必要 legacy 版本，不删除仍有消费者的代码。

已批准语言从旧 ActionSheet 选中即写入改为单列 Picker 确认后保存。主题维持原 ActionSheet。其余选择器如与旧真实 UX 冲突，继续依 §0 记录差异与审批。

### 8.2 迁移完整性

建立 `docs/cdp/settings-migration-inventory.md`（基线清单、迁移后清单、逐项测试）。所有普通设置可达路径、新旧业务绑定、条件显示、许可链接、调试页和子页必须 100% 对应。保留现有默认值、可达路由及 locale zh-CN/en-US 等现有语言；不要新增无需求的设置项。保留 AppHeader/VirtualList 在其他业务中的必要用途；删除已无消费者的旧普通设置组件和旧 Gallery 代码，保留 MCR 依赖清单。现有 MCR 测试必须通过；不能改测试预期以掩盖回归。

## 9. CDP Playground（完整、由 CDP 自身生成）

保留 `/setting/debug/widgets` 和 `widget-gallery` 兼容入口，页面可命名 CDP Playground。入口、分类子页、测试实例均由 CdpPage + Navbar + List + Registry 渲染；禁止单独写一个演示渲染器、直接拼 t-cell 演示、使用 VirtualList 或在生产业务状态上演示危险操作。示例使用可控 Mock service，不联网，不访问真实账户，不上传真实文件，不执行真实退出、删除、分享、下载；对于涉及浏览器 API 的例子使用受控测试 adapter。所有示例都有可复现的初值与重置方式。

Navbar 目录及示例在当前页面原地更新，选中示例时 URL 和路由历史不变，点击反馈使用 Toast。入口和分类菜单无重置操作，Widget 详情可重置示例值与草稿。列表目录及示例保留可返回的历史，从示例返回列表目录。其他 Playground 内部跳转沿用 `replace`。列表示例提供足以滚动的内容，分别展示自动分页与手动加载更多，刷新示例以 `pullToRefresh: true` 启用原生 PullDownRefresh，顶部下拉超过阈值后重新加载全部远程区块并重置分页。专门的 Skeleton 示例至少展示五秒，各 Widget 详情的等待区位于默认示例下方，使用实际控件形状和布局。所有控件（包括调试控件、选项、原生弹层和状态提示）跟随应用语言设置，支持简体中文和英语。

固定导航结构（分类入口都是 `navigation`）：

```text
CDP Playground
  Navbar
    Default / Text Action / Icon Action / Disabled / Pending / Pending Failure / Overflow Title
  List
    Static / Grouped / Remote / Paginated / Manual Pagination / Mixed / Multiple Data Sources
    Skeleton / Empty / Initial Error / Pagination Error / Retry / Refresh
  Widget Catalog
    Information (8)
    Input & Selection (23)
    File, Navigation, Action, Swipe & Form (20)
  Form
    Dialog / Page / Swipe Page / Standalone Form Block / All FormFields (24)
    Validation / Cross-field / Server Error / Dirty Back / Submit Pending
  Runtime
    Binding / Commit / Cancel / Error / Disabled / Readonly / Locale / Long Text
    Swipe Gesture / Keyboard / Skeleton Layout
```

Registry 中每个 kind 的 fixture 均必须可在 Gallery 找到；展示每个适用状态、唯一组合与实际交互，不只展示静态截图。Text 至少无描述与带描述两个真实交互例；只读 collapse 至少纯文本和 label/value；Picker 单列与多列；Radio/Checkbox 单/多选；Calendar 日期/范围；DateTime 三种；Swipe 每种、闭合对齐、操作展开、危险确认；Form 三种入口与独立 block，所有 24 个 field kind；每个 Skeleton 模板和所有 remote 状态；混合页至少两个 remote block + static + group，验证独立 cursor。测试页面应有稳定 data-testid，不使用测试选择器作为业务规则。新增 Widget 没有示例或状态覆盖则验收失败。

## 10. Agent 指令与文档（强制交付）

创建 `src/cdp/AGENTS.md`。基线读取根 `AGENTS.md` 返回 404；实施时确认是否存在，存在则保留原规则并追加，不存在则创建最小根指令。根 AGENTS.md 必须写明：任何涉及 CDP 创建、修改、消费、配置、Widget 扩展、设置迁移或 MCR 后续集成的任务（无论修改文件位于何处），先读取 `src/cdp/AGENTS.md`、生成的 Catalog 和真实类型定义；不得以文件不在 CDP 子目录为由跳过。

`src/cdp/AGENTS.md` 至少包含下列**可执行强制指令**，建议直接写入英文或中文（不改变含义）：

```markdown
# CDP Agent Rules

Scope: all files under src/cdp and all CDP consumers, including adapters outside this tree.

- Read the CDP SPEC, README, generated Widget Catalog, public types and registry before changing code.
- Treat the registry and approved SPEC as closed contracts. Never invent a widget kind, prop, event, component, slot, form field or TDesign API.
- Use only TDesign Mobile Vue, at the lockfile version; verify exports, types, examples and actual runtime. Desktop Vue/React/mini-program APIs are not valid evidence.
- All standard pages use CdpPage, native Navbar API, TDesign List and registered widgets. Navbar: back / title / single right action; no custom slots or embedded controls.
- Never use VirtualList, TanStack Virtual, custom infinite-scroll or a second widget renderer in CDP.
- All widget entries use Cell or SwipeCell + the same Cell renderer. Only the catalog defines combinations. Do not use arbitrary components, VNodes, HTML, props or presentation overrides.
- Use native card CellGroups with the title prop, native Dialog input examples, the textarea Widget's bottom Popup sheet, native selectors, native Collapse, native Skeleton and native Form/FormItem. Use a native card CellGroup around each Form and keep FormItem directly within Form.
- Do not import MCR, SDK or concrete business stores into CDP core; use business bindings/adapters. MCR migration is out of scope until separately approved.
- If no existing kind fits, do not implement a workaround: cite the SPEC restriction, propose the smallest explicit catalog amendment, and wait for maintainer approval before changing the contract.
- For an approved extension update the registry, strict types, renderer, skeleton, generated docs, Playground, independent contract tests and E2E evidence together.
- Do not claim completion without actual gate results. Report blocked/missing APIs or regressions explicitly. Do not bypass validation or weaken tests.
```

`src/cdp/README.md`：架构、消费范例、完整公开入口、业务 binding、Form、分页、错误处理、如何运行测试；只引用真实可用 API。`docs/cdp/widget-catalog.md` 从 Registry 生成且包含全部组合、状态、配置字段、示例和限制；不得在 AGENTS.md 手抄第二份枚举。`docs/cdp/tdesign-api-audit.md`、`docs/cdp/settings-migration-inventory.md`、`docs/cdp/acceptance-report.md` 为验收证据。将本 SPEC 保存至 `docs/cdp/CDP-Unification-SPEC.md`（未经维护者批准不修改正文）。

## 11. 实施顺序与阶段门禁

| Gate | 必须完成 | 禁止提前进行 |
|---|---|---|
| G0 Inventory & API Audit | 基线 SHA、全部路由和 item、锁定 API 全量核验、独立测试基线；列出任何阻塞 | 不实现 Widget，不迁移 MCR |
| G1 Contract | 封闭 51 Widget / 24 FormField 白名单、固定组合 oracle、强类型、Registry、非法配置校验、目录及依赖边界 | 不迁移普通设置 |
| G2 Core | Navbar/List/Cell/SwipeCell/Form/runtime/Skeleton、所有 51 kind、所有 24 field、单元/组件测试 | 不迁移设置以掩盖核心缺陷 |
| G3 Playground | 完整 Registry-driven Playground，所有 kind/state/网络/表单示例及 E2E | 不跳过不存在的组件或状态 |
| G4 Settings | 普通设置及对应子页/调试全迁移，旧路径清理，MCR 路由隔离，inventory 对应 | 不调整 MCR 业务契约 |
| G5 Acceptance | 全部 §12 测试、文档、AGENTS、回归、最终报告，工作树状态及提交证据 | 不合并 main 或宣布未验证功能通过 |

如果某个 Gate 受阻，记录 blocker 并允许在不违反依赖的独立项目上继续，但后续依赖 Gate 不得标 PASS。G0～G3 与业务设置迁移分开提交；建议分别提交 contract/core/playground/settings/docs+tests，避免混杂 MCR。在 main 开发，全部验收通过后正常推送。

## 12. 自动化验收（不可放宽）

### 12.1 测试脚本与证据

新增 `cdp:check`（静态架构与 catalog 一致性）、`cdp:test`（Vitest CDP 单元/组件测试）、`cdp:e2e`（Playwright CDP 专项）、`cdp:docs:check`（生成文档与 Registry 一致）、`cdp:accept`（顺序运行专项及回归并输出结构化报告）。沿用仓库工具链、npm scripts、macOS 环境。使用独立 SPEC oracle（手工从规范批准清单提取，非从实现 Registry 生成）检查 kind、容器、组合、提交、适用状态，验证配置与实际渲染。不要只通过源代码关键词检查或仅生成报告而不运行测试；不得使用虚构 evidence。E2E 选择实际 DOM、原生事件及调用次数，不只是 `data-kind`。所有测试使用确定性 Mock 数据，禁止真实服务器写入。

| ID | 验收要求 | 通过条件 |
|---|---|---|
| A01 | 类型与构建 | `npm run type-check`、`npm run build` 成功，无新增类型逃逸 |
| A02 | 依赖边界 | CDP core 禁止依赖全部命中项为 0；反向依赖与循环为 0 |
| A03 | 原生 API 核验 | 锁定版本全部规范组合有类型/实际运行证据，未核实=0 |
| A04 | 封闭 Widget | 恰好 51 kind；独立 oracle 精确集合与 composition 匹配；未知 kind 失败 |
| A05 | 封闭 FormField | 恰好 24 kind；每个真实 FormItem 组合可操作，未知 field 失败 |
| A06 | 禁止组合 | 所有 §5.4 禁止项有负例；未知配置、重复 ID、缺 binding、任意 component/slot/props 被拒绝 |
| A07 | Navbar | 默认返回、标题、文字/图标操作、禁用/加载、长标题、安全区、键盘操作通过；无自定义 slot |
| A08 | List | static/group/remote/form、mixed、多个 remote 分页游标互不影响、原生加载事件可用；无 VirtualList |
| A09 | 网络竞争 | 初始/后续失败、重试、空态、结束、刷新、重复请求、重复游标、取消/离页、乱序响应均通过；错误文案和重试按钮的间距与对齐有浏览器测量 |
| A10 | Skeleton | 6 模板、remote 初始局部占位、非交互、静态内容保留；分页不清空已有列表；SwipeCell 闭合占位一致 |
| A11 | Cell/SwipeCell | 所有行使用原生卡片和标题入参，验证 Avatar/Tag 摆位；同一数据、主题、viewport 下闭合内容 bounding box 一致（像素差不超过1 CSS px），字体/padding/border/token 一致，所有 swipe kind 手势与键盘替代操作通过 |
| A12 | 文本编辑器 | Text 无/带描述与官方原生示例 DOM 对比；Textarea 默认 75% 高度且可拖至全高；输入确认/取消/遮罩/验证/失败/重复提交；密码不泄漏 |
| A13 | Selector | §5.2 全部选择类真实操作、确认/取消、disabled、空值、动态选项；Picker 单多列、Radio/Checkbox Group、时间模式、颜色、Slider 提交次数 |
| A14 | Readonly | 所有只读 kind 正常；Collapse 展开/收起、长文本、label/value、无重复箭头 |
| A15 | Form | 24 field kind 全量交互；dialog/page/swipe-page/form block；原生 required/格式/关联字段/异步错误；Navbar submit；dirty cancel；提交一次 |
| A16 | Runtime | 立即写入成功/失败回滚、编辑草稿确认/取消、页面草稿、权限失效、并发与错误反馈通过；简短成功提示不改变 Cell 布局 |
| A17 | Playground | 51/51 Widget、24/24 FormField、所有适用状态有 fixture 和真实可达示例；无未登记展示；跟随应用中英文设置，Navbar 示例原地更新，列表示例可返回列表目录 |
| A18 | Settings | G0 可达项及路由迁移覆盖率 100%；每项有 binding/测试；现有业务语义/语言/主题/许可/调试保持 |
| A19 | MCR regression | 原有 MCR 单元、E2E、验收脚本保持通过；房间/空间/成员旧路由与行为不变；不新增 MCR→CDP 集成 |
| A20 | Non-CDP regression | Timeline/房间/空间列表 VirtualList 保留；登录、聊天、导航回退相关现有测试通过 |
| A21 | Accessibility | 触屏/键盘操作、焦点管理、ARIA/可访问名称、disabled/pending、遮罩关闭、Swipe 替代操作通过 |
| A22 | Visual | 浅/深色、375px/390px/768px 宽度、长中文/英文、描述/无描述；无溢出、内容遮挡或重复导航 |
| A23 | Documentation | SPEC、AGENTS 两级入口、README、生成 Catalog、API Audit、迁移 inventory、acceptance report 齐全；文档检查通过 |
| A24 | Scope | git diff 不涉及 CLA、许可变更、非必要依赖更新、MCR 业务修改或 Linux CI；遗留文件保留理由明确 |


覆盖率：Registry key、FormField key、组合、可达普通设置项、适用状态 fixture 必须 100% 覆盖。CDP 核心 statements/lines/functions ≥ 90%，branches ≥ 85%；不准通过删分支、扩大 ignore、跳过失败测试达到阈值。视觉验收记录真实截图与测量；至少 375px 和 390px 移动 viewport、768px、深浅主题。不要凭文字宣布像素一致。

浏览器验收使用无头 Chromium。MCR 验收支持在 main 运行，调整浏览器和分支条件时保留所有非浏览器门禁、既有独立场景、单次运行、变异、模块图、业务与像素证据要求。按浏览器重复的同一断言只在 Chromium 执行。开发期间按受影响功能分组测试，最终验收执行全量规定脚本。

运行现有 `npm run test:unit`（按 Vitest 非 watch 参数）、`npm run test:e2e`、`npm run mcr:test`、`npm run mcr-ui:test`、`npm run mcr-ui:e2e`、`npm run mcr-ui:accept`、`npm run mcr-widget:accept`、`npm run mcr-ia:accept` 及所有受影响已有测试；实际脚本名以 G0 核实为准。若现有已知失败，保留基线证据并区分回归；仍不得声称该项 PASS。不能用重复运行挑选成功结果掩盖不稳定测试；记录 flaky 并阻塞相应 Gate。不得添加线上服务依赖。

### 12.2 最终状态与报告

`docs/cdp/acceptance-report.md` 包含基线/最终 SHA、变更文件、实际测试命令/退出码/日志路径、A01–A24 每项结果及证据、51/51 和 24/24 清单、迁移覆盖、遗留代码依赖图、未解决问题、执行环境、提交记录。`cdp:accept` 输出 JSON（每 gate/test `PASS|FAIL|BLOCKED|NOT_RUN`）及清晰汇总。失败、阻塞或未运行任一强制门禁即非 PASS。最终唯一成功标志 `CDP_ACCEPTANCE_PASS`；其他合法最终状态 `CDP_ACCEPTANCE_FAIL`、`BLOCKED_SPEC_CHANGE_REQUIRED`、`CDP_ACCEPTANCE_NOT_RUN`。不自动合并 main。

## 13. 后续 MCR 任务（仅说明边界）

本次验收成功后才创建独立 MCR CDP Integration SPEC，重新设计 adapter、迁移房间/空间创建/详情/成员管理及所有子页。届时继续读取 `src/cdp/AGENTS.md`；MCR 能力评估、权限、协议版本、事务及 Mock/真实 service 继续独立。不得为了未来 MCR 需求在本次添加任意 editor 或预埋未批准 Widget。后续确认消费者迁移完毕再删除 legacy Settings/MCR Widget V2。Timeline、房间列表、空间列表继续 VirtualList。

## 附录 A. 调研来源及已知限制

WeMatrix 基线（GitHub 只读）：

- https://github.com/peterisdev42/WeMatrix/tree/1dc59b0bd8412f0c2cb9b54fc8205e549bdec2c3
- `package.json`、`package-lock.json`（锁定 TDesign Mobile Vue 1.17.2）、`src/settings.ts`、`src/pages/SettingsPage.vue`、`src/pages/WidgetGalleryPage.vue`、`src/router/index.ts`、`src/widgets/types.ts`、`src/widgets/gallery.ts`、`src/widgets/SwipeRow.vue`、`src/components/AppHeader.vue`、`src/mcr-ui/ia/config.ts`、`src/components/mcr/McrSurface.vue`。
- 根 `AGENTS.md` 读取返回 404；G0 必须重新检查。未运行仓库测试，未修改仓库。

官方参考（官网及 develop 源码用于设计调查，不能代替 1.17.2 安装版本核验）：

- Dialog: https://tdesign.tencent.com/mobile-vue/components/dialog ，https://github.com/Tencent/tdesign-mobile-vue/blob/develop/src/dialog/demos/input.vue
- Form: https://tdesign.tencent.com/mobile-vue/components/form ，https://github.com/Tencent/tdesign-mobile-vue/blob/develop/src/form/type.ts
- Navbar: https://github.com/Tencent/tdesign-mobile-vue/blob/develop/src/navbar/type.ts ，https://github.com/Tencent/tdesign-mobile-vue/blob/develop/src/navbar/navbar.tsx
- List: https://github.com/Tencent/tdesign-mobile-vue/blob/develop/src/list/type.ts ，https://github.com/Tencent/tdesign-mobile-vue/blob/develop/src/list/list.tsx
- Skeleton: https://github.com/Tencent/tdesign-mobile-vue/blob/develop/src/skeleton/demos/cell-group.vue
- Collapse: https://github.com/Tencent/tdesign-mobile-vue/blob/develop/src/collapse/demos/base.vue
- Picker: https://github.com/Tencent/tdesign-mobile-vue/blob/develop/src/picker/demos/base.vue
- Calendar: https://github.com/Tencent/tdesign-mobile-vue/blob/develop/src/calendar/demos/base.vue
- DateTimePicker: https://github.com/Tencent/tdesign-mobile-vue/tree/develop/src/date-time-picker/demos
- Cascader: https://github.com/Tencent/tdesign-mobile-vue/blob/develop/src/cascader/demos/base.vue
- SwipeCell: https://github.com/Tencent/tdesign-mobile-vue/blob/develop/src/swipe-cell/type.ts

此 SPEC 对用户未逐项指定的 Widget 名称、组合、Form 阈值、分页触发、视觉阈值、分支名及测试门槛作出明确设计决策，以消除 Codex 自由发挥空间。其含义是维护者批准本 SPEC 后这些规则即固定，不代表这些组合已在运行环境中得到验证。锁定版本的 GitHub tag 树未能通过连接器取得，因此 G0 为强制 API 级门禁；如不支持，阻塞相关实现而不是自由替换。
