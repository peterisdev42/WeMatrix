# WeMatrix — CDP Playground 分类与示例重构 SPEC

> Historical reference. The [unified CDP UI Composition and Playground Demo SPEC](CDP-UI-Composition-and-Playground-Demo-SPEC.md) governs current composition and Playground acceptance. The original material is retained below.


- 版本：v1.0.1
- 日期：2026-12-16
- 仓库：`peterisdev42/WeMatrix`
- 工作分支：**`main`（直接开发，不创建独立分支或 PR）**
- 规范性质：对现行 CDP Unification SPEC 的专项增补与冲突条款修订；不是重新设计 CDP 核心。
- 已调查基线：`fb319d1afef199bc4d4c34e49413a7253ef37587`，`docs/cdp/CDP-Unification-SPEC.md` v1.3。开始实施时必须重新确认最新 main。
- 面向：Codex / 维护者 / 验收人员。

## 0. 执行契约

本规范规定最终的展示目录、控件族、示例差异、覆盖矩阵、实施流程及验收条件。MUST（必须）和 MUST NOT（禁止）均为强制。项目维护者批准本规范后，Codex 可以按本规范直接在 main 实施；不得自行增加、拆分、合并、替换控件族或生产 Widget kind，不得自由设计额外控件组合。

1. 先读所有适用 AGENTS.md、现行 CDP SPEC、生成 Catalog、CDP README、现行 UI/fixture/测试/验收报告，再进行基线调查。锁定版本以 `package-lock.json` 为准，检查实际 TDesign Mobile Vue API、CDP public types、renderer 与 runtime；本规范中的例子不得被解释为授权透传任意原生 props。
2. 本任务只改善 **CDP Playground（调试 → 控件展示）** 的信息架构、实例编排、Mock 数据、共享演示、覆盖测试、关联文档与 i18n。原生控件组合、生产 Widget 强类型、所有业务消费者、路由对外入口、绑定、提交、权限、数据生命周期、MCR、Settings 业务语义均不变。
3. 全程使用 macOS 基线及现有 Chromium 专项 E2E。禁止新增 Linux CI、依赖升级、引入其他 UI 库、第二套 Renderer、任意 Widget/组件/slot、自定义 Navbar、VirtualList 或新业务服务。
4. 遇到真实 API / 配置契约 / 规范冲突时，记录实际证据、受影响条款与最小修订提案，标记 `BLOCKED_SPEC_CHANGE_REQUIRED`。不得用改名、占位图、伪造状态、删测试、放宽类型或偷偷改生产契约来通过验收。仅可继续不受影响的工作。
5. 在最新 main 上增量提交；禁止 checkout 新工作分支、开 PR、强制推送、重写已存在的历史、删除分支或修改远端规则。保留他人未提交修改，若出现冲突先停止处理冲突部分。通过全部门禁后正常推送 main（若执行环境无推送权限，则报告实际状态，不虚报）。不发布 Release。

## 1. 问题及目标

在已调查基线中，`src/cdp/widget/registry.ts` 给每个 kind 统一附加 `default/icon/description/long-text/light/dark/skeleton`，并叠加 `write/edit/action` 等状态集；`src/cdp/pages/playground/fixtures.ts` 按 `entry.group` 生成目录、按 kind 创建详情、按 `entry.states` 批量实例化行。现有 51 个 kind 对应 51 个详情页；静态一轮枚举约 506 条状态行（不计额外手写例、主题行和 Skeleton，实施前重新测量）。

已观察到：Slider 单值和 range 模式本来是同一个原生 Slider，却分成两个详情页；Calendar、DateTimePicker、Input、Upload 等也存在组件族被拆分的问题。多种控件的 default 与 value 初态相同，saving/error 仅改变回调却呈现重复的空闲行，secret 的 hidden/shown 等及 swipe 多种手势初态没有可靠的真实差异。通用图标、描述、长文本、主题、Skeleton 被重复铺在每个 kind 页面。测试还将这些行的存在当作覆盖证明，错误强化了重复设计。

用户目标：**按真实控件及交互能力组织展示，而不是把 Registry 和测试矩阵直接打印成页面。**

成功定义：可找到全部 51 Widget、24 FormField；同族变体相邻对照；每个 Demo 有可观察、可操作的不同意义；共享性质只展示一次或在明确代表性组合中展示；背景自动化覆盖不缩水；界面和文档能帮助开发者理解正确组合方式。

### 1.1 三个不同的概念

| 概念 | 事实来源 | 职责 |
|---|---|---|
| Widget kind / FormField kind | 现有生产类型、Registry、独立 SPEC oracle | 强类型、组合、值、事件、提交和 Skeleton；仍分别为 51 / 24 |
| Demo family / scenario | Playground 专用的显式、类型校验的目录及示例描述 | 以原生控件或相同组合能力归类，决定导航、示例目的和操作路径 |
| Test Matrix | 独立规范 oracle、测试代码、可生成覆盖清单 | 验证所有适用配置、状态转换、运行时行为、边界与回归；不产生常规展示页 |

一个 Widget kind 必须在一个且仅一个控件族中有主要展示归属；同族可含多个 kind。FormField 的真 FormItem 与 Cell Widget 是不同组合，两者可分别展示，但不得因此把同一个 Slider kind 拆成目录中的两个控件族。通用性质不是某个控件独有的状态。

## 2. 规范冲突与修订（实施前落实到仓库文档）

本规范仅覆盖以下现行 v1.3 条款的 Playground 专属部分；其余条款与白名单继续有效。Codex 不得把本次批准视为修改生产 Widget kind 的授权。

| 原条款 | 新规则 |
|---|---|
| §5.4 状态矩阵 | 保留每 kind 适用状态、禁止组合、N/A 原因和验证任务。废止“每种状态必须占据一个 Demo 行”的隐含要求；通用性质归共享演示和独立测试，真实动态状态由操作和状态转换验证。 |
| §5.6 Registry | Registry 继续是 51 kind 的唯一生产事实来源；生成生产 Widget Catalog 仍由 Registry 驱动。Playground 导航改用独立的 `DemoCatalog` 显式映射 Registry，不从 `group` 或 `states` 推导导航/行；Registry fixture 可供 Demo 复用，但不是分类规则。 |
| §9 Playground | 用本规范 §3–§8 替换旧目录与逐 kind/逐状态展示要求，并保留原 Navbar/List、CDP 自身渲染、语言、Mock 安全、重置、导航历史、全部实际组合体验等约束。每 kind 详情单独 theme/Skeleton/公共装饰行的旧要求废止。 |
| §11 G3 | 完整 family-driven Playground + 51/24 组合可达 + 独立 Test Matrix，替换 Registry 自动全状态展示门禁。 |
| §12 A17 | 采用本规范 §9 的 A17R，通过标准不再是每个状态有一个独立页面行；必须证明完整映射、真实变体与状态转换，以及适用状态独立验证 100%。 |
| §12 覆盖率文字 | 不降低状态覆盖；“适用状态 fixture 100%”更新为适用状态测试/演示操作路径覆盖 100%，可复用 fixture 和动态转换；保留原 CDP 代码覆盖阈值及其余 A01–A24。 |

将批准后的本 SPEC 存入 `docs/cdp/CDP-Playground-Refinement-SPEC.md`，同步更新主 `CDP-Unification-SPEC.md` 版本及对应条款、`src/cdp/AGENTS.md`、README / 生成 Catalog 说明、Playground 相关说明与测试 oracle。不要破坏未涉及的规范条款。先完成文档变更，再实现。

## 3. 信息架构（固定）

### 3.1 一级导航

所有页面由 `CdpPage`、原生 Navbar、TDesign List、原生 card CellGroup、已注册 Widget 及允许的 Form block 组合。目录使用 `navigation`；分组标题用原生 CellGroup `title`。禁止为展示自制组件布局。

```text
CDP Playground
  Navbar                       # 沿用现行真实示例
  List                         # 沿用现行混合列表/网络/分页示例
  Widget Catalog / 控件目录
    Information / 信息展示
    Input & Direct Controls / 输入与直接控件
    Selectors / 选择器
    File & Media / 文件与媒体
    Navigation & Actions / 导航与操作
    SwipeCell / 滑动操作
    Forms / 表单入口
  Form / 表单                  # 真 FormItem、独立 block 与表单交互
  Shared & Runtime / 通用与运行时
    Cell Layout / Cell 公共布局
    Theme & Locale / 主题与语言
    Skeleton Layout / 骨架屏布局
    Editing & Binding / 编辑与绑定
    Operation Feedback / 操作反馈
```

分类 ID 依次固定为 `information`、`input-controls`、`selectors`、`file-media`、`navigation-actions`、`swipe`、`forms`，与 §4 各节一一对应。Widget Catalog 按 §4 固定顺序，合计 **7 类、32 个控件族，51 kind**（基线未发生生产契约变化时）。每个族只有一个主要详情页。`Form` 一级入口是独立表单示例/字段，不能把既有表单 Widget 重复成一套详情目录；可链接到 Forms 和 SwipeCell 的主要展示页。共享和运行时页面使用 §6 的代表性场景，不将全量测试矩阵变成另一套 Gallery。保留 List 和 Navbar 全部独立场景及可达性。

### 3.2 路由、兼容和回退

- 保留 `/setting/debug/widgets` 与 `widget-gallery` 兼容入口；不改变普通设置对外契约。
- 新家族 ID 使用 §4 表中英文 kebab-case 稳定 ID；推荐 `section=family&scenario=<family-id>`，分类 `section=category&scenario=<category-id>`。使用现有 query 路由，不新增独立业务路由。
- 历史 `section=widget&scenario=<widget-kind>` 通过唯一归属映射 canonical replace 到控件族，不留下旧式详情页；旧 `information`/`input-selection`/`file-action-form` 分类入口兼容重定向（information 到新 Information；另外两个由于拆分，回 Widget Catalog）。旧 Runtime 示例链接映射到新的共享场景或所属族，不恢复重复页。非法 ID 明确回到目录或现有安全不可用页，不能静默渲染错误的 kind。
- back：族详情 → 其分类 → Widget Catalog → Playground → 调试设置。保留 Navbar 示例原地切换且不改变 URL/history；List 示例有独立历史并正确返回列表目录；其他内跳维持 replace 规则。测试直接打开旧链接、进出多级目录及回退。
- 一级/分类页无 Reset。需要重置的族详情使用 Navbar 唯一文字动作 `Reset example / 重置示例`；只读静态族无须 Reset。保留原 Scroll/Safe Area/App 导航规则。

## 4. Widget Catalog 封闭控件族及示例清单

以下表格是批准后的主要展示映射与最小**语义示例**，不是每个词一行的状态列表。分号区分有意义的变体/交互；同一组可用少量初态行加操作完成，详见 §5。每个 kind 至少一个真 Widget 实例、每个被列出的能力可在同族直接体验（共享行为可链接至 §6）。不支持的原生能力须阻塞并报告，禁止伪造。所有具体值均为安全本地样例。

### 4.1 Information / 信息展示（6 族，8 kind）

| ID / 中文标题 | Widget kind | 必须展示的语义区别 |
|---|---|---|
| `read-only` / 只读文本 | `readonly`, `readonly-multiline`, `readonly-collapse` | 单行 note、多行 description；Collapse 的纯文本与 label/value 两种内容，实际展开/收起，不复制两个闭合行假装不同状态。 |
| `copy-text` / 复制文本 | `copy-text` | 显示值、点击复制取得 Mock 成功反馈；允许失败用操作反馈场景验证，不创建无效的默认/value 行。 |
| `secret` / 隐私文本 | `secret` | 非空且默认遮罩，点击真实显隐切换；空值无秘密；离开后再进入必须重新遮罩。禁用若行为不同，展示或在适用矩阵验证。只用合成字符串。 |
| `status` / 状态 | `status` | neutral/success/warning/error 四种真实 `StatusValue.tone`，相应文本与 Badge；不能四行同为 success。 |
| `tag` / 标签 | `tag` | 单标签、多标签；note/right 与 label 两种合法位置；default/primary/warning/danger/success 合法主题用少量组合完整呈现，不做笛卡尔积。 |
| `avatar` / 头像 | `avatar` | 左/右合法位置；本地已有图片与 fallback 对比，禁止远程图片依赖或其他布局。 |

### 4.2 Input & Direct Controls / 输入与直接控件（9 族，13 kind）

| ID / 中文标题 | Widget kind | 必须展示的语义区别 |
|---|---|---|
| `input` / 输入框 | `text`, `password`, `number` | 单行文本无/带 editor description 的原生 Dialog；密码输入与遮罩；数字空值和有界数字、可检验超限。真实输入、确认和取消。三种模式同页，不以 default/value 拆行。 |
| `textarea` / 多行输入 | `textarea` | 多行、字符上限/空值；原生底部 Popup、75% 初始高度与拖至全高；输入确认/取消；与 Dialog Input 的不同呈现方式保持。 |
| `stepper` / 步进器 | `stepper` | 有上下限和步长；实际增减、边界不可继续、禁用；最小/最大可由交互到达。 |
| `switch` / 开关 | `switch` | 开/关真实初值对照，可切换；禁用开关实际不能写入；不另铺 saving/error 等相同空闲态。 |
| `checkbox` / 复选框 | `checkbox`, `checkbox-group` | 单选框勾选/未勾选；CheckboxGroup 空选、多选，实际打开、勾选并确认/取消；禁用代表例。禁止擅自添加生产未支持的半选 API。 |
| `radio` / 单选组 | `radio-group` | 至少两个不同选项，已选项与其他项可实际切换；确认/取消，选项禁用仅在现有契约支持时呈现。 |
| `segmented` / 分段选择 | `segmented` | 单选切换、选中视觉、禁用；只在 Cell 内容允许位置，不置于 Navbar。 |
| `slider` / 滑块 | `slider`, `range-slider` | **同页**单值（例如 40）、区间双滑块（例如 [20,60]）、非默认 step、禁用；拖动实际改变值，松手提交一次；不为区间模式新增独立目录。数值合法类型及 [min,max] 约束保持。 |
| `rate` / 评分 | `rate` | 整星与 `allowHalf` 半星、实际选择变化；合法 `count` 变体、禁用。 |

### 4.3 Selectors / 选择器（7 族，12 kind）

| ID / 中文标题 | Widget kind | 必须展示的语义区别 |
|---|---|---|
| `action-sheet` / 操作面板 | `action-sheet`, `action-menu` | 同一原生 ActionSheet 的两种语义：选择后更新绑定值 vs 触发 Mock 命令而不修改选择值；取消不提交/执行，选项内容真实可辨。 |
| `picker` / 滚轮选择器 | `picker`, `duration` | 单列、多列；时长数值+单位选择并显示正确换算（例如 5 秒=5000 ms，1 分钟=60000 ms）；实际确认/取消。 |
| `cascader` / 级联选择 | `cascader` | 至少两层树、改变父级后可选子级变化，确认路径；空值/取消适用。 |
| `tree-select` / 树形选择 | `tree-select` | 实际树形分组及层级选择，变更节点、确认/取消；保留本 kind 既有原生交互，与 Cascader 不混用。 |
| `calendar` / 日历 | `calendar`, `date-range` | 日期单选、日期范围，处理限制外日期不可选择；确认、取消和相应格式显示。 |
| `datetime-picker` / 日期时间滚轮 | `date-picker`, `time-picker`, `datetime-picker` | 日期、时间、日期+时间三个模式；各自采用正确值格式。日期和日期时间验证配置边界，纯时间验证原生 00:00–23:59 自然边界；操作确认/取消，不做三个目录项。 |
| `color-picker` / 颜色选择 | `color-picker` | 自由颜色与有 swatchColors 的色板变体、值/颜色预览、确认/取消。 |

锁定版实测纯时间模式忽略 `start` 和 `end`。维护者于 2026-12-16 确认采用自然边界，保留现有生产契约。见 [TDesign API 核查](tdesign-api-audit.md#纯时间模式边界复验)。

### 4.4 File & Media / 文件与媒体（2 族，4 kind）

| ID / 中文标题 | Widget kind | 必须展示的语义区别 |
|---|---|---|
| `file-picker` / 本地文件选择 | `file-picker` | HTML file input 的本地选择、空值/已选文件及取消不改变原值；accept 使用现有契约；不发上传请求。 |
| `upload` / 上传选择器 | `file-upload`, `image-upload`, `avatar-upload` | 单文件、图片列表/预览、头像选择与原 Avatar 左/右位置；空→选择→移除/替换，大小或类型不合法时真实提示，图片数限制按现有 `maxFiles`；确认/取消，不发真实网络请求。 |

### 4.5 Navigation & Actions / 导航与操作（6 族，7 kind）

| ID / 中文标题 | Widget kind | 必须展示的语义区别 |
|---|---|---|
| `navigation` / 页面导航 | `navigation` | 普通 Cell 跳至本地示例页，可返回；如现有 accountAvatar 专用 variant，以安全 Mock 账户数据、不打开真实账户的方式保留既有受控演示/测试。 |
| `external-link` / 外部链接 | `external-link` | 通过 Mock browser adapter 捕获合法 HTTP(S) 链接及错误反馈，不实际打开网站。 |
| `action` / 操作 | `action` | 普通操作及合法 `actionLabel` 变体，真实调用 Mock；禁用、pending/success/error 可由操作反馈共享场景覆盖。 |
| `confirm-action` / 确认操作 | `confirm-action`, `danger-action` | 普通确认与危险确认视觉/语义对照；点击打开原生 Dialog，取消 0 次执行、确认一次 Mock 执行。 |
| `download` / 下载 | `download` | 本地 Mock 下载请求、反馈；无真实下载。 |
| `share` / 分享 | `share` | 支持/不支持分享能力两个可观察分支，后者显示 `unavailableReason`；全程 Mock。 |

### 4.6 SwipeCell / 滑动操作（1 族，5 kind）

| ID / 中文标题 | Widget kind | 必须展示的语义区别 |
|---|---|---|
| `swipe-cell` / 滑动单元格 | `swipe-navigation`, `swipe-avatar`, `swipe-status`, `swipe-action`, `swipe-form-page` | 五种真实组合各可操作；avatar 左/右、status 各类值按代表性组合验证；普通非 SwipeCell 对照与闭合对齐；右侧动作、危险确认、拖动取消、打开另一行时前行关闭、键盘/非手势等价操作。页面内真实 swipe 转换而不是五行“open/closed”标签。`swipe-form-page` 链接共享真实表单页；不在 Form 目录再生成同样的 Widget 详情。 |

### 4.7 Forms / 表单入口（1 族，2 kind）

| ID / 中文标题 | Widget kind | 必须展示的语义区别 |
|---|---|---|
| `form-entry` / 表单入口 | `form-dialog`, `form-page` | 使用相同的小型业务 Mock 表单比较 Dialog 和二级页面，真实提交、取消/dirty-back；链接到 SwipeCell 的 `swipe-form-page` 和一级 Form 独立 block / 全字段示例。 |

主归属数量校验：8 + 13 + 12 + 4 + 7 + 5 + 2 = 51；6 + 9 + 7 + 2 + 6 + 1 + 1 = 32。目录名使用中文和英语 i18n，不把 raw kind 名或内部状态枚举当作用户可见标题。家庭名称、归属和目录顺序必须由独立 oracle 精确验证。

## 5. 示例编排与状态枚举规则

[交互状态专项 SPEC](CDP-Interactive-State-Coverage-SPEC.md) §4–§10 规定每个家族的适用状态、可操作控制器、异步反馈和覆盖要求。保留本规范的 7 类、32 族、主要归属及共享布局。适用异常状态须在对应家族的真实生产路径上可操作并有独立断言。

### 5.1 五类状态，不再混为一谈

| 状态性质 | 如何处理 |
|---|---|
| 控件特有模式、值形态、配置 | 同族相邻的独立真实实例，方便看见区别，例如单滑块/双滑块、Calendar single/range、Badge tone、Avatar 左/右。 |
| 可在一次真实交互内到达的状态 | 操作同一个实例验证，比如 open/closed、hidden/shown、checked/unchecked、选中变化、确认/取消、提交成功；如有直观必要可展示真实初态对照（Switch、Checkbox）。 |
| 异步成功/等待/失败、回滚 | 家族专属场景使用生产绑定或动作和可控 Mock。共享场景可复用相同生产路径，前提是验证相同行为。 |
| 跨控件公共布局/应用上下文 | Cell 公共布局、主题与语言、Skeleton 统一展示；针对各 kind 和主题/尺寸等的测试继续独立验证。 |
| 生命周期、竞争、无障碍、极值与非法输入边界 | 依交互状态专项的适用性矩阵验证。迟到响应等竞态主要由自动化验证。 |

### 5.2 Demo 必须有可验证的差异

- 每个 scenario 有稳定 ID、语义目标及期望结果：初始 DOM/原生控件模式至少有一项实质差异，或在明确的用户操作后产生不同的可观察值、UI、命令调用、确认语义或反馈。仅标签、ID、文案、相同回调空闲状态不同，不构成两个 Demo。
- 对于变化只在操作后可见的场景，提供简短必要说明（使用已有 Cell description）且实际可触发。例如“拖动并释放后提交一次”“输入过短字符后确认显示校验错误”。说明本身不是证据。
- 禁止统一追加 default/value/icon/description/long-text/saving/error/cancel/pending/success 等行；禁止 `states.map(...)` 或 `WidgetKind × 状态/主题` 作为用户 UI 生成逻辑；禁止把主题和 Skeleton 挂在每个详情页。
- 禁止把不同 kind 仅改名成相同标题但仍各自保留旧详情；禁止把状态清单转移到另一入口继续全部渲染重复行。可用 family 明确声明的有意义场景列表迭代渲染。
- 族页优先次序：常用/基础 → 特有模式与合法约束 → 较少用的交互；同一个 CellGroup 放同一语义组。无需装饰性的编号、badge、重复标题或说明。表格规定的是能力而非一个能力必须一个 Cell；常用场景可与合法 step/边界组合在一起。
- 对视觉相同但绑定/操作语义不同的真实变体（如 action-sheet vs action-menu），确实要有两个实例，必须用真实操作与独立断言证明区别。共享演示也不得重复 family 专有案例，使用导航链接即可。
- 每个 family 的 reset 恢复初值、草稿、展开状态、计数、Mock 错误/延迟状态及未完成的异步任务；不得修改应用级全局语言或真实业务数据。兄弟实例独立，不因任意一行操作时另一行值被污染。

### 5.3 Slider 的强制参考样例（非可选）

同一 `slider` 家族页：

1. 单值 Slider（`slider`）：初值 40，范围 0–100，步长 1；可拖动到其他值。
2. 范围 Slider（`range-slider`）：初值 [20,60]，合法双滑块；拖动分别验证两个端点。
3. 步长示例：选用实际 `step` 参数（例如 10）并配合可达边界，真实验证离散变化；不得伪造刻度或透传未支持的 props。
4. 禁用示例：清楚呈现不可交互，尝试拖动后值/调用计数不变。另一模式的 disabled/readonly 适用覆盖由 Test Matrix 验证。
5. 利用当前页面现有的只读 Cell 或真实反馈显示提交计数（按实例分开；每个拖动手势 release 一次写入，拖动过程中不重复写）。重置后计数归零。不为“默认/有值/拖动中/已提交”复制四个单滑块。

Slider/range-slider 的 number 与 tuple 类型、commit=`drag-end`、Skeleton S4、Cell 内呈现位置保留原样。该原则对其他 family 同等适用。

## 6. 共享能力与保留的基础页面

### 6.1 Shared & Runtime

| 共享页 ID | 最小独立场景 |
|---|---|
| `cell-layout` | 同一现有只读/代表性输入 Cell 的基础、icon、description、长中文/英文，以及合法 Cell 卡片分组；区分 Widget 的描述与 Input 编辑 Dialog 内的 description；后者仍归 Input。Avatar/Tag 位置归各自家族，不重复。 |
| `theme-locale` | 一处浅/深色预览选择器及应用语言切换入口（保留应用语言机制），用少量代表性信息、直控及编辑器展示。主题预览作用于 Playground，会在退出整个 Playground 时还原原主题；进入不同族仍能探索同一预览主题，不在各族复制选择器。不因内部导航或 Reset 重置主题。应用语言不伪造，沿用当前用户实际选择。 |
| `skeleton-layout` | 现有 S1–S6 六种真实布局（代表 kind 由脚本/Registry 验证），至少 5 秒可见；同时保留 List 页的真实 remote 初始加载/分页场景。保持位置、尺寸、非交互、静态内容保留、SwipeCell 对齐；不在 51 个详情重复区域。 |
| `editing-binding` | 代表性立即提交、草稿确认/取消、真实 readonly vs disabled、写入计数及失败回滚；如果只读形态本来无交互，使用可写种类作为对照；不得重复相同 idle Text 10 次。 |
| `operation-feedback` | 代表性异步更新与动作，使用受控 Mock（成功、等待、失败可切换或按明确操作触发），真实显示 pending、禁用重复执行、完成反馈、错误恢复。保留现有 copy/navigation/external link 等分支的自动化验证，不得真实调用服务。 |

共享设置、写入和反馈均通过合法已注册 Widget / action / binding 实现。禁止新增通用“状态切换 Widget”或给页面塞额外自定义控件。测试可通过 adapter 控制 deferred resolve/reject、时钟，不依赖偶然 900ms 的截图时机。

### 6.2 Navbar 与 List

现行 Navbar 的 Default / Text Action / Icon Action / Disabled / Pending / Pending Failure / Overflow Title 等独立场景保持真实。List 的 Static / Grouped / Remote / Paginated / Manual Pagination / Mixed / Multiple Data Sources / Skeleton / Empty / Initial Error / Pagination Error / Retry / Refresh 等独立场景保持。列表需足够滚动；混合块至少两个 remote + static + group，独立 cursor；原生 PullDownRefresh、错误、重试、load-more、路由历史和既有测试不得缩水。禁止将这些本身确实不同的功能场景误判成重复。

### 6.3 Form：真实 FormItem 表单，而非重复全字段表

一级 Form 菜单固定：`Composition`（Dialog / Page / Swipe Page 链接至对应主场景、实际 standalone Form block）、`Field Catalog`（分组真实 FormItem）、`Validation & Submit`（验证、跨字段、服务器失败/重试、提交 pending、dirty-back）。不得为每个通用表单状态复制包含所有 24 个 field 的完整长表。

Field Catalog 按下表四组生成各自的 FormConfig，使用现有原生 Form/FormItem + 已批准控件组合，不使用 Cell Widget 代替 FormField。

| 字段组 | FormField kind（准确 24 个） | 场景重点 |
|---|---|---|
| 输入 | `text`, `password`, `number`, `textarea`, `stepper` | 文本/密码/数字模式；字符、数字边界及步进。 |
| 直接控件 | `switch`, `checkbox`, `radio-group`, `checkbox-group`, `segmented`, `slider`, `range-slider`, `rate` | 选择状态；单/双滑块同组相邻；整/半星能力。 |
| 选择器 | `picker`, `cascader`, `tree-select`, `calendar`, `date-range`, `date-picker`, `time-picker`, `datetime-picker`, `color-picker` | 单/多列、层级；单日/范围相邻；日期、时间、日期时间相邻；颜色。 |
| 文件与只读 | `upload`, `readonly` | 本地文件选择/限制、无修改只读。 |

每个 field kind 至少一个真实可操作（只读例外）FormItem；同族共享原生操作但保留不同值类型。老的 All FormFields 链接重定向 Field Catalog。验证场景使用最小真实表单：必要字段/格式验证、两字段关联规则、异步提交失败后保留草稿并重试、pending 防重复提交、dirty-back 确认/放弃。场景必须能实际触发对应机制，不以相同 24 项表单改名替代。原 SPEC 的对话框阈值、形式、原生控件、验证 API 与表单契约不变。

## 7. 工程结构、数据与 i18n

### 7.1 目录和数据建模

- 保留 `src/cdp/widget/registry.ts` 的生产 `WidgetEntry` 合同、51 kinds、`states` 测试适用元数据、`fixture`、commit、skeleton 和现有生产 group（即使 Playground 不再依赖它）。无必要不修改 `src/cdp/widget/types.ts` / renderer / production registry。不得为 family 修改 WidgetKind union 或借机引入新 API。
- Playground 专用 `src/cdp/pages/playground/catalog.ts`（明确分类顺序、family ID、主要归属 kind、标题/分组、scenario 的语义/fixture 构造映射）；可在同目录按 `families/` 或 `scenarios/` 拆小模块。现有 `fixtures.ts` 改为组合显式目录与共享示例；`PlaygroundPage.vue` 只处理页面状态、adapter、路由及生命周期。
- 新 catalog 使用严格 TypeScript。建议 readonly 有限常量、`satisfies` 及显式 `Record<WidgetKind, FamilyId>` 或经过双向完整性校验的 family 映射。禁止 `any` / 任意 render / 不受约束 kind 字符串；每个 scenario 通过既有 `WidgetConfig<K>` / `FormConfig` 构建合法配置，`assertPageConfig` 验证全部可达配置。ID 稳定且唯一，不能把 i18n 文案作为测试/路由 ID。
- 示例元数据至少能追溯：`familyId`、`scenarioId`、`widgetKinds`、语义目的、触发方式（静态变体/操作）、预期可观察结果与共享能力/测试引用。无需在生产配置类型添加 Demo 字段；测试映射不等于 UI 行定义。
- 现有 `widgetRegistry[kind].fixture` 可复用作为初值构造；若缺少某变体优先在 Playground 构造同种强类型 binding / config。允许扩充仅用于 fixture 的内部 helper，例如明确初值/可控结果；不允许借 helper 隐式过采样状态或放宽生产配置。
- 现有 `scripts/cdp/docs.mjs` 仍生成生产 Widget Catalog，并说明 production group 不等于 Demo family；必要时增补可审计的 Playground family 与覆盖映射清单，纳入 `cdp:docs:check`，不手改自动生成文件。

### 7.2 Mock 安全、状态和真实行为

- 禁止连接 Matrix 服务、使用真实账户/密码/恢复密钥、真实删除/退出/许可操作、真实上传/下载/分享/打开外部站点。使用安全合成数据、本地测试文件/图片与 Mock browser/service/navigation adapter。Avatar 只取本地图片或现有合法 fallback。
- Mock 通过真实 binding、`AbortSignal`、实际 adapter/action ID、原生验证与运行时提交路径工作；成功真实更新 `read()`，取消/失败不改已确认值，失败回滚/重试符合原契约。不能直接把 CSS、标签、测试 ID 或临时文字改成“结果”冒充 runtime。
- 处理实例 reset、异步取消、离页、对象 URL 释放、导航回退、主题还原、语言切换。重置/卸载后迟到响应不能导致旧状态复活；secret 必须重新遮罩。避免在 computed 重算时无意重新生成 binding，语言变化应保留已提交的用户输入，继续通过现有 localization 契约。

### 7.3 国际化与视觉

全部新增目录标题、变体说明、选择项、反馈与原生弹层跟随当前中英文应用设置。禁止硬编码仅英文或直接显示 raw kind/state。翻译 key 稳定，用户已编辑值不随语言切换被覆盖。浅/深色遵守 app token、无自定义卡片视觉；375/390/768 CSS px 下查看真实布局，无重复箭头、横向溢出、遮挡、截断关键内容。保留 Cell/SwipeCell 闭合对齐的原 1 CSS px 门槛。语义差别靠真实 UI，不用长句替代控件能力。

## 8. Test Matrix：覆盖强度与展示密度分离

### 8.1 独立事实来源及映射

保留并扩展独立 SPEC oracle（如 `src/cdp/__tests__/spec-oracle.ts`）；新增 `playground-oracle.ts` 或同等独立文件，由本规范 §4/§6 手工提取家族归属与必要语义案例，不从 DemoCatalog 反向生成预期。生成覆盖清单如 `docs/cdp/playground-coverage.md`（可由现有 docs 脚本生成）。每一行至少包含：

- kind / field kind、state 或特定能力、适用性（Applicable/N/A + 原因）、owner（专用 Demo、共享 Demo、自动化之一或组合）、fixture 或交互路径、实际 assertion/test ID、结果/证据引用。
- `states` 仍可作适用性基线，但若旧 registry 错把无写值/无编辑器的状态视为通用，必须用现有契约和实际 API 证明 N/A、在独立 oracle 逐项记录理由，并更新文档；不得静默删状态，更不得因展示不出来就宣告 N/A。不得降低原 G1/G2 覆盖。旧的不可观察假状态需以真实操作验证或提出阻塞，不由同名行存在即 PASS。
- 51 Widget × 适用状态全覆盖；24 FormField × 适用控件及表单行为全覆盖；6 Skeleton、公共布局/语言/主题、Navbar/List、既有 runtime / regression 均有可追溯验证。测试中可批量生成 fixture、矩阵、不同主题 viewport，不将同一矩阵用于生成 UI。

### 8.2 调整测试，但不能降级

- 改写 `src/cdp/__tests__/playground.spec.ts` 旧断言（每 kind 独立 page、`entry.states` 全部存在、每页 theme/remote/icon/description/long-text）为：准确 32 family / 7 分类，51 kind 各一个主归属且实际可达、24 真 FormField、无未登记 kind/重复 ID、所有 §4/§6 scenario 和兼容导航可达、无公共行批量生成。以独立 oracle 断言具体 config/参数/绑定/DOM，不只对实现自己。
- 检查 `src/cdp/__tests__/contract.spec.ts`、`scripts/cdp/check.mjs`、`e2e/cdp-playground.spec.ts` 及其他 CDP 生成文档/验收脚本中旧路径、命名、测试 ID 与逐行断言；只替换旧展示架构假设，保留独立生产 contract oracle 和原有实际功能断言。
- E2E 必须实际操作、观察值/弹层/DOM/原生事件/调用次数：Slider 单/双、step、禁用、拖动提交；Switch on/off；Checkbox 单/组；Input 三种；Calendar 单/范围；DateTime 三种；Picker 单/多列/时长；Status 4 tones；Secret 显隐/离页；Upload 三种；ActionSheet 两种语义；Swipe 五种及手势/键盘；Form 24 field 与所有独立验证流程。保留原 E2E 中 Navbar/List、真实渲染、原生控件、像素/无障碍、业务安全的断言。
- 对成功/取消/错误等初态相似的场景建立**操作签名**：初始真实值 + 操作 + observable outcome（绑定、DOM/可访问状态、toast、adapter 计数等）。证明相异；不能用 row label/screenshot 哈希作为唯一去重判据。
- 负例：故意移除 family 的一个 kind、重复 kind 主归属、scenario 无效、生成公共状态行、删除必要语义变体、伪造交互均应让相应独立测试失败。记录验证方法；不提交故意破坏代码。

## 9. 验收要求

### 9.1 A17R（替代原 A17 的 Playground 条款）

| ID | 门禁 | 必须满足 |
|---|---|---|
| P01 | 完整分类 | 基线 7 类、32 个 family、51/51 Widget 唯一主归属；不能因 family 合并变更生产 kind；24/24 FormField 可达。 |
| P02 | 同族合并 | Slider、Input、Checkbox、Calendar、DateTimePicker、Picker/duration、ActionSheet、Upload、确认操作、Swipe、表单入口等与 §4 一致；独立 oracle 集合和顺序完全匹配，无旧 kind 单页重复入口。 |
| P03 | 有效状态 | §4 每项特有能力均有真实例和可验证交互；相同初态标签复制为 0；独立场景有可观察差异，提交/取消/错误真实发生。 |
| P04 | 共享示例 | theme/locale/S1–S6/Cell 布局/通用 runtime 真正集中；family 页无重复统一状态模板、无主题选择器或专属 Skeleton 区；主题跨内部导航，退出还原。 |
| P05 | 表单 | 24 个 field 的合法 FormItem，分组目录、Dialog/Page/Swipe/standalone；最小验证/跨字段/错误/dirty/pending 场景完整，无重复全字段大长表。 |
| P06 | 路由 | 兼容入口及旧 kind/query、目录 Back、Navbar 原地更新、List 历史、Reset 与深链均正确；无死路。 |
| P07 | 安全与生命周期 | 全部 Mock、独立 binding、请求取消/重置/离页、secret mask、无真实服务，语言/主题语义和正常业务不变。 |
| P08 | 覆盖 | 51/24 的适用矩阵与操作断言 100% 可追溯，无未知 N/A；独立 oracle、E2E、负例、CDP 代码覆盖阈值（statements/lines/functions≥90%，branches≥85%）及原 A01–A24（A17 替换）不缩水。 |
| P09 | 视觉与可用性 | 375/390/768 宽度、深浅主题、中英文、长文、真原生 Cell/选择器/Form 等；原闭合像素阈值；提交可见性、Keyboard/Focus/ARIA 原有要求通过。 |
| P10 | 去重证据 | 以同口径列出旧/新 kind 详情数 vs family 页数、按族的实际初始 Demo 行数、公共状态重复行数及无实质差别行数；基准为 G0 实测，后两者为 0；Widget Catalog 内容行实际减少，不含目录/共享测试、无隐藏行代替删重。无削减合法变体。 |
| P11 | 文档与范围 | 主 SPEC 修订与本专项 SPEC、AGENTS、README、生成文档、覆盖映射与验收报告齐全；仅范围内文件修改。 |
| P12 | 回归验收 | 原有 CDP 生产/Settings/MCR/Non-CDP 专项与回归门禁按现行脚本运行；不降低覆盖或改业务以适配展示。 |

行数不是主目标，不设置人为减少百分比；以语义独特性、可达性和无损覆盖判断，必须提供实际 before/after 数值。若 G0 发现在 main 基线后已有合法生产变化导致 51/24 或 §4 映射不成立，停止相应 gate，报告并申请 SPEC 更新，不能为满足计数删除新增生产功能。

### 9.2 命令和证据

以当前 `package.json` 与 `cdp:accept` 实现核对实际脚本，至少执行并保留真实日志/退出码：

```sh
npm ci
npm run cdp:check
npm run cdp:test
npm run cdp:docs:check
npm run cdp:e2e
npm run type-check
npm run build
npm run cdp:accept
```

`npm ci` 按仓库环境要求运行，不改 lockfile；复用依赖仅在确切验证与 lockfile 一致时允许。`cdp:accept` 是否覆盖当期主 SPEC 的所有回归命令须在 G0 明确；未覆盖的 `test:unit`（非 watch）、`test:e2e`、`mcr:test`、`mcr-ui:test`、`mcr-ui:e2e`、`mcr-ui:accept`、`mcr-widget:accept`、`mcr-ia:accept` 等现行要求须补执行。避免在 accept 已有同一测试的情况下为挑结果反复运行；区分开发迭代和最终一次完整验收。按实际 scripts 补格式检查，不运行无关全仓自动 fix。若因缺环境、API、已有失败、flaky 或权限阻塞，如实记录，不把未运行或失败标为 PASS。

视觉证据至少包括新版分类目录、Slider 同族页、Input 模式、Calendar/DateTime 模式、Status 四 tone、Swipe 手势/闭合对齐、表单字段、共享主题/Skeleton 及失败/恢复代表例。真实截图或浏览器测量必须对应实际验收 SHA，说明 viewport、语言、主题和步骤；不能只保存静态预设图。

## 10. 实施阶段与交付

| Gate | 完成条件与顺序 |
|---|---|
| R0 — Baseline | `main` HEAD、工作树、macOS/Node/npm、锁定 TDesign 版本、基线脚本结果；枚举实际 Widget/FormField/旧路由/状态行与重复案例；审计原 SPEC/AGENTS/测试依赖；建立 before 快照和 API 核验。 |
| R1 — Contract & IA | 将本批准 SPEC 纳入 docs，更新冲突条款与 AGENTS；独立 oracle 固定 7 类/32 族/51/24；新增强类型目录、路由和兼容映射，校验未登记配置。 |
| R2 — Family Demos | 实现 §4/§5 所有真实控件族；替换旧 per-kind/per-state 生成逻辑；Mock 值、依赖和 reset 可复现。先实现 Slider 参考样例并确认真实操作，再按固定映射完成其余，不修改生产契约。 |
| R3 — Shared & Form | 共享状态、主题/语言、Skeleton、真实 runtime、最小 Form 场景和字段分组；保留 Navbar/List，检测无重复。 |
| R4 — Testing & Documentation | 独立 Test Matrix、覆盖映射、原 contract/E2E 改造及负例、i18n、视觉/无障碍测量、生成文档。 |
| R5 — Acceptance | P01–P12 与原 A01–A24（A17 替换）通过，记录 before/after，报告和证明归档，提交可审计的 main 历史并在权限允许时正常推送。 |

依赖 gate 失败，则其后依赖项不得标 PASS。建议在 main 上按 docs+contract、catalog+demo、shared/form、tests+docs/report 分逻辑提交，禁止夹带业务/MCR/CLA 等修改。

交付清单：

1. 本专项 SPEC、更新后的主 SPEC 与真实 AGENTS/README/生成 Catalog；
2. 可达且去重后的 Playground，生产类型与真实 Renderer 不变；
3. 独立测试 oracle、全覆盖 Test Matrix、更新后的 unit/E2E、测试日志与图像证据；
4. `docs/cdp/playground-refinement-acceptance-report.md`：基线/最终 SHA、命令与环境、每个 R/P/A 门禁结果、旧新拓扑与实际行数、51→32 主要映射、24 个 FormField 覆盖、N/A 理由、截图、仍有缺陷、diff 范围、是否推送 main。最后报告提交 SHA 可单独记录，明确测试所针对的实现 SHA。

最终状态仅可为：

- `CDP_PLAYGROUND_REFINEMENT_ACCEPTANCE_PASS`：所有门禁通过且证据完整。
- `BLOCKED_SPEC_CHANGE_REQUIRED`：涉及需要维护者批准的契约变更或 API 不支持。
- `CDP_PLAYGROUND_REFINEMENT_ACCEPTANCE_INCOMPLETE`：其他未完成、失败、环境/权限阻塞，不得宣告通过；列明下一步。

如果只缺远端推送权限、所有验收已实际通过，应分别报告技术验收与未推送状态，不能假称 main 远端已更新。不得自动发布。

## 附录 A. 调查依据与本文件边界

本专项依据 2026-12-15 main 静态代码调查（当前提供的基线 commit），包括：

- `docs/cdp/CDP-Unification-SPEC.md` v1.3（§5.4/§5.6/§9/§11/§12）；`src/cdp/AGENTS.md`。
- `src/cdp/widget/registry.ts`、`widget/types.ts`、`widget/fixtures.ts`、`widget/CdpDirectControl.vue`、`widget/CdpSelector.vue`、`widget/CdpWidgetRow.vue` 与 `widget/WidgetRenderer.vue`。
- `src/cdp/pages/playground/fixtures.ts`、`PlaygroundPage.vue`、`src/cdp/form/types.ts`、`form/fixtures.ts`。
- `src/cdp/__tests__/playground.spec.ts`、`contract.spec.ts`、`e2e/cdp-playground.spec.ts`、`scripts/cdp/check.mjs`、`package.json`。

该文档制定的是批准后实施目标，不是本次已经运行验收的证明。目录细分、32 个 family、唯一归属、共享页面位置、兼容映射、测试交付与验收名称为本专项对用户总体建议的明确化设计决定，目的是消除 Codex 自由发挥；允许维护者在实施前修订。未在此阶段验证当前运行环境中的所有原生 API 或截图，实施须执行 R0 门禁。
