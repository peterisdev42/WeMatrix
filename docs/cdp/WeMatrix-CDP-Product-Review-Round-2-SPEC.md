# WeMatrix CDP 第二轮产品评审整改 SPEC

- 日期：2026-12-28
- 审查基线：`main @ 1471be120e628ff09b3073e8164a2fa216c8d009`（执行前检查实际 HEAD，记录差异，不覆盖后续有效修改）。
- UI 依赖：锁定的 TDesign Mobile Vue 1.17.2。不得升级依赖来回避本轮问题。
- 入口：设置 → 调试 → 控件展示（`/setting/debug/widgets`）。在原入口完成，禁止创建第三套 reference 页面。
- 用户本轮反馈 21 条 + 第一轮复审遗留 Textarea 内边距（并入 R2-04）。本文是本轮实施及验收契约，不是对现有代码的完成声明。

## 0. 执行原则与范围

1. 先读仓库根 AGENTS.md、`src/cdp/AGENTS.md`、CDP Design System、Component Specifications、Card Cell Refactor、Reference Playground Integration、第一轮产品评审 SPEC 和报告。本文对下述明确冲突处有优先级；其他既有已确认规则保持。
2. 本轮改动涵盖共享 CDP UI、配置/运行时、路由及相应 Playground。修共享组件和配置契约，再让业务与样本共用；不能仅对截图路径、测试环境、固定样例 ID 或文案加特例。共享改动影响现有业务时做回归，不开启其他业务迁移。
3. Card Cell 仍是常规业务行、Widget、FormItem、独立选择列表的基本承载。Cell 包括 Cell 和 SwipeCell。本轮明确例外：**页面顶部分段导航 Segmented 不嵌入 Cell；独立选择页/列表页的顶部 Search 也作为页面工具区直接展示**。弹出面板的原生组件内部结构、Navbar、Popup footer 等保持其自身语义，不嵌套伪造 Cell。不得借例外改回非 Card 业务列表。
4. TDesign 优先：props/API 优先于 slot，原生 token、交互、字体、间距、禁用、按钮和校验反馈优先于重写 CSS；必要适配注明具体原生行为和证据。官方 Demo 是组件使用参考，不要求复刻其非 Card 业务行。
5. 保留第一轮已验收要求：顶部描述 Card、Hero Avatar/Label/完整 ID、隐私垂直对齐、状态点、零 Badge、不重复 Label、错误在原生 FormItem 下方、等待时不要在背景 Cell 重复 Loading、Cell 无蓝框、真正可编辑的 Textarea 自适应、草稿隔离、Navbar Button Loading，网络错误 Toast、需用户处理的业务错误 Dialog。不要为通过本轮测试弱化这些条件。
6. 用户反馈第 2 条为本轮明确要求的**全目录语义去重**。不是靠删除测试或减少有效状态覆盖达到目标；允许将独立旧演示合并为同一个 canonical 实现。不得开展本轮范围外的漫无目的大审计或最终产品冻结。
7. 用户下一步继续评审第三批问题。交付停在集中产品评审，不得自行宣布全部 CDP 设计通过、进入最终冻结、生产迁移或发布。

## 1. 基线源码线索与 TDesign API 核实

以下基于已读取的 main 提交，行号/文件名变动时以当前实现为准。

| 问题 | 已定位事实 |
| --- | --- |
| R2-01 | `src/router/index.ts` 能识别 push/replace/pop，`src/App.vue` 的 workflow pageKey 固定 scenario；`PlaygroundPage.vue` 的普通详情、control-actions、部分返回实际上使用 replace，Navbar 子演示使用局部变量，并非真实栈。独立 workflow 子页和弹层都使用 query，不能一刀切重挂载。 |
| R2-03 | `CdpNavbarView.vue` 左侧已使用 Button variant=text shape=square icon；`CdpNavbarAction.vue` 右侧一律 theme=primary，icon 被塞入 content。 |
| R2-04 | `CdpSheet.vue` / `CdpTextareaForm.vue`；后者直接设置 `--td-textarea-padding: 0px`，上轮截图实际文本和计数贴边，尺寸测试却要求 editor 与外层严格等宽。 |
| R2-05/08 | `CdpCell.vue` 全局 align=middle；Checkbox indicator 通过 rightIcon 插入 Checkbox，可能产生默认 Checkbox 背景与间距；`CdpWidgetRow.vue`、`CdpFormField.vue`、workflow 内原生 Cell 都须审查。 |
| R2-06/07 | `CdpFieldInput.vue` 已有自定义可访问 password eye，但仅 allowReveal 为 true 显示；`CdpTextDialog.vue` edit 立即清除 validationError 且 emit edit，WidgetRenderer 绑定 model.reset；其余 Form、workflows 另有校验路径。 |
| R2-09 | `CdpSegmentedBar.vue` 目前 CellGroup 包 Cell 包 Segmented；registry 仍存在行内 segmented 类型。 |
| R2-10 | `CdpDirectControl.vue` allowHalf 时 gap=0，默认 gap 不同；半星 fixture count=4 而默认 5。 |
| R2-13/15/16/18/21 | `CdpSelector.vue` 共用 selector footer 为 text Button，ActionSheet suffixIcon 显示 CheckIcon，Cascader 使用原生独立面板，ColorPicker 不传 type（默认 base），Calendar 不传 switch-mode。 |
| R2-14/17 | `choices.ts` 把空字符串当未知 scalar；WidgetRenderer 的 disabled 未统一纳入空 options；FormField 同理。 |
| R2-02/11/12/19/20 | `workflow-catalog.ts` 中 account-details、volume-preset、notification-settings、alert-preferences、choose-recipients 等与 Widget 详情叠加；`control-showcases.ts` 默认 text 两行视觉近似，专门 FormField 和 Widget 的保存契约则不同。 |
| R2-21 | `widget-fixtures.ts` 中默认 calendar/date-range 都用 2026 年 12 月一个月，control-showcases 的 bounds 更窄；需同步检查 Form fixture。 |

官方版本源码（全部以 tag `1.17.2` 为准，实施前在项目 node_modules 对照实际安装包）：

- [Navbar props](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/navbar/props.ts)：left/right 为 TNode 函数，leftArrow、点击事件；没有专门带 disabled/loading 的 Navbar icon Button 配置。Navbar 自身 animation 属性不是 SPA 页面栈动画。
- [Button props](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/button/props.ts)：icon、shape=square/circle、variant=text/base、theme=default/primary、disabled、loading、content。原生 Button 是 Navbar icon action 合适承载。
- [Cell props](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/cell/props.ts)：align 和右侧 icon；优先用原生能力，实测首行对齐。
- [Input props](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/input/props.ts) 与 [Input 实现](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/input/input.tsx)：原生 type=password 有眼睛切换，change 是值变化回调，而非 HTML 原生只在失焦时触发的 change。现有 CDP 自定义密码 input 是为键盘操作/显示权限适配；不得为追求原生而损坏其可访问性。
- [Rate props](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/rate/props.ts) 与 [Rate 实现](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/rate/rate.tsx)：原生 gap 默认 8，点击坐标与间隔有关。
- [Cascader props](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/cascader/props.ts)：独立 visible/options/theme 等，未提供高度 prop；本轮只做必要的局部尺寸适配，不自行实现级联。
- [ColorPicker props](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/color-picker/props.ts)：type=base 默认只显示预设；type=multiple 显示完整色板和系统预设；swatchColors=null/[] 不显示预设，不代表禁用调色板。
- [Calendar props](https://github.com/Tencent/tdesign-mobile-vue/blob/1.17.2/src/calendar/props.ts)：switchMode 默认 none（平铺多月、滚动）；month（月切换）；year-month（年/月切换）。支持 minDate/maxDate、panelChange、select、confirm。因此无法切换不是 TDesign 的能力限制。

## 2. R2-01 页面导航栈与过渡动画

规则以**真正的导航操作和页面语义**为依据，不以 path/query 是否变化或组件名称决定。

| 操作 | 栈 | 视觉 |
| --- | --- | --- |
| 从设置进入调试/Playground，再进入控件详情、Form Field、共享基础、独立选择页、导航目标、Navbar/List 详情、成员详情或真实编辑页 | push 一次 | 现有 page-forward 动画 |
| Navbar 返回、浏览器 Back、系统返回对应真实上一页 | pop 一次 | page-back |
| 浏览器 Forward 回到真实下一页 | pop 正 delta | page-forward |
| replace 当前页、兼容地址规范化、同页筛选/标签状态替换、根页/tab replace | 不增加栈 | page-instant，无页面滑动/淡入淡出 |
| 首次直达/刷新、登录后 replaceRoot、无父历史的 fallback replace | 不创造虚假上一页 | 无动画 |
| Dialog、Sheet、ActionSheet 等既有通过路由记录的弹层 | 保留既有栈语义，打开/关闭 | 只使用原生弹层入退场，不叠加一次全页动画；弹层不是页面跳转 |
| 同页展开目录、折叠、表单输入、局部搜索、重置 | 不增加栈 | 无页面过渡 |

实施：
- 以 router/index.ts 已有 historyEntryId、transition、delta 为基础，修正 Playground adapter 的错误 replace/局部假页面。目录→真实详情、详情→独立子页用 push；返回优先真实 backToParent（兼容从深链直达时 replace fallback）。不要为了动画将同页状态改造成 push，也不要用 setTimeout 模拟跳页。
- Navbar 样本子页若视觉上是独立页面，改为 canonical URL 与真实 push/back；不要依赖 navbarPreview 局部状态伪造页面。control-actions 键盘等价操作页进入为 push；保存其原条目状态和 disabled command 语义。
- 修正 App.vue 对同 workflow 子视图 pageKey 的处理：页面级子 query 如 profile、choose、member、实际编辑页必须能形成独立过渡；纯 layer 弹层及同页状态不使整页重挂载。明确 route→页面身份映射。可使用稳定 workflow owner、entry state 或局部页面 Transition 保留草稿，但禁止通过直接替换全 workflow key 抹掉状态来实现动画。
- 现有速度、方向、easing 和 reduced-motion 策略统一（查实际样式）；不用为不同页面指定各类时长。离场页面 inert/aria-hidden，不得出现正在离场页面仍响应操作、焦点落在旧页、双滚动、漏白、快速返回卡死或重复导航。
- 保留目录展开、滚动位置、筛选、父级已提交数据和合法草稿；本轮不得因统一动画破坏弹层取消/系统返回/未保存保护。
- 验收：实际浏览器记录 history.state.position、historyEntryId、transition class 与中途 transform/动画完成；逐项覆盖 settings→debug→directory→text（路径不同及同路径 query）、独立选择→返回、成员详情→返回、导航结果、Navbar 子页、List 子页、control-actions、Forward、replace、旧书签 canonicalize、连续点击、直接刷新。replace 不产生 forward/back classes；系统减弱动效不强制动画。录制至少一条 push+back、一次 replace 短视频或连续时间截图，并证明历史位置。不要以 meta 字符串即代表用户看到了动效。

## 3. R2-02 全目录去重及 R2-11/12/19/20 独立流程整改

先制作**全部可见目的地与每页所有样本**的清单，记录 canonical 控件/字段、展示独特性、动作契约、保留/合并的去向。基于目录源、control-showcases、workflow-catalog、shared/List/Navbar 及生成 coverage 搜索，不只删除用户指出的四页。

判据：
- 控件、配置差异、交互和可见状态都相同，仅业务名称/初始值不同的示例合并。
- 若必须点开才能发现区别，使用清晰的分组名（如「带编辑说明」「输入校验」「失败重试」），不能“默认”中放两行看似重复且不解释区别的昵称。保留有/无说明、required、权限、空值、长文本、出错/重试等实质差异，但相同能力不重复铺陈。检查例如 text default/with-editor-description/validation/retry。
- Widget 即时写入与 Form Field 更新草稿/外层提交具有不同契约，不能因视觉相同取消覆盖。复用同一 renderer，可精简重复纯展示状态；保留必要的 Form 独立验证与真实组合 Form 注册资料/创建房间、跨字段等。
- 资料 Hero 不是三套账户信息组件。将 account-details 改成以明确控件能力为名的唯一 Hero Cell 示例（「账户 Hero Cell」，可归入信息/Navigation）；仅保留可跳转、不可跳转且完整多行 ID、头像 fallback 等有区别的实例。移除下面普通账户 ID、Matrix ID、头像等重复普通业务展示，若其可复制/头像预览测试未覆盖，迁往 canonical Copy/Avatar。保留进入 profile 所需的真实导航验证。
- 删除「音量与提醒」独立入口 `volume-preset`，有价值的单滑块、区间滑块、预设选择分别归入 Slider、Range Slider、Picker/ActionSheet 对应能力页；旧 URL replace 到相关 canonical（默认 Slider）。不丢拖动、边界、步长、失败契约。
- 删除「通知设置」独立入口 `notification-settings`，开关打开/关闭、禁用（管理员管理）、只读、失败/回退等归入 Switch 已有样本，去重。旧 URL replace 到 Switch。
- 删除「提醒偏好」独立入口 `alert-preferences`，已有选择器重复内容归入其 canonical（如 Picker、ActionSheet/RadioGroup）；旧 URL replace 到 Picker。不得把业务命名换一遍后仍保留相同页面。
- `choose-recipients` 不再展示“通知对象”“通知成员”“默认联系人”“来电通知偏好”等业务包装。真正独特能力是**独立选择页面：RadioCell 单选和 CheckboxCell 多选（含 Navbar 确认、Search）**。目录直接明确「独立单选页面（RadioCell）」及「独立多选页面（CheckboxCell）」两项，或同一明确命名组下两个直接可进页面。唯一实现共享选择页 renderer/配置，单/多选各有真实路由，可直接复审；移除该 workflow 内重复的内联 bool Checkbox/设备编辑等。是否有搜索由配置驱动，成员/设备可作样例数据，不作组件目录名。
- 选择页使用 Card list、RadioCell/CheckboxCell 原生语义（若库无独立同名组件，复用标准 Cell+原生 Radio/Checkbox indicator 的等价共享组合），整行命中、Navbar 右侧确认，无额外底部提交按钮，取消/返回丢弃当前草稿并保持既定草稿保护，无业务请求时不虚构 Loading；Widget 即时保存与 Form 草稿分别测试。
- Search 是顶部工具非 Cell 嵌套。统一使用共享 List/选择页 Search 表面，浅色白底（实际输入控件及有效背景，不是仅外 wrapper）；暗色使用主题容器 token。默认 block/full-width，横向外边距和 Card 外边距一致，正常上下间距、文字与 clear 图标；不因空结果缩窄。使用 Search 原生 API 和 token。搜索无结果不是源 options 为空，清空可恢复，选中的隐藏项不能因此丢失。
- 旧 URL 保持兼容：volume-preset/notification-settings/alert-preferences/choose-recipients 及其 child query 经 replace 归到 canonical 页面，单/多选择旧书签按 `choose=single/multi` 或对应实际 query 映射；无历史的新深链不人为 push。原有 `edit-nickname`、`edit-description` 重定向继续有效。
- 只保留真正不同的 workflow（如注册资料/创建房间的多字段提交与成员 SwipeCell 组合），按功能语义审查。去重不是删除整个 WidgetKind 或破坏 API。保留所有生产注册项（本轮另有明确语义调整除外），垃圾实现、旧 translation/测试引用据实清理；旧已有配置兼容策略写明。
- 更新目录、widget-catalog、playground-coverage、导航兼容映射、测试。不要使用原 92/90 等硬编码总计作为目标；报告 before/after canonical 数量、每个合并的能力归属、保存契约、旧地址及对应的新测试。
- 验收：从主页逐一打开每一个保留的目的地，检查全部示例和其实际操作区别。覆盖台账中不允许任何 orphan、重复目的地、仅换业务 label 的重复流程、消失而未迁移的关键用例。出具精简逐页去重表，不能只说「看过了」。

## 4. R2-03 Navbar 右侧 Icon Button

- 所有 Navbar 图标型 action（Reset、编辑、更多、复制类如确有页面级动作）统一使用原生 Button 的 icon prop（TNode）、variant=text、shape=square、theme=default，与左侧返回 Button 使用相同图标尺寸、前景色 token、对齐、44px 左右的点击区域。Navbar 的 right prop 返回该 Button。禁止裸 SVG click、content 手塞 icon、额外右侧图标容器、业务页各自硬编码蓝/灰色。
- 有明确语义的**文字提交/确认**仍使用现有主色文字 Button 与 Loading；本条不把保存/注册文字改成黑色或全部变成 icon。危险动作仍按安全确认设计。Navbar 左右视觉平衡、长标题与大字体正常，不因图标/禁用/加载抖动。
- 不可用 icon action 优先用原生 disabled prop 与 TDesign 禁用颜色、事件阻断；不得用 CSS opacity 伪造 disabled 或允许禁用 icon 执行。Loading 仍为整个 Button 的原生 loading 状态，只有一个 spinner，不在旁额外加；防重入，错误恢复可用状态。图标类型默认中性色，不宜对所有按钮全局改 TDesign theme。
- 找出 CdpNavbar、CdpNavbarView、CdpNavbarAction、各配置 renderer 和 Playground/业务实际 Navbar 调用；共享修复。至少 reset 正常/禁用、原生 Button 左右图标颜色取样、文字提交正常/等待/失败、320 宽及暗色/200% 验收。保持 aria-label、禁用、键盘焦点与 hit region。

## 5. R2-04 Textarea：连续白色编辑表面与合理原生内边距

用户已认可 Sheet 高度与可编辑区域撑满的方向，禁止推倒重做。现状灰色 body + 白色内 Card 显得割裂。

- 浅色主题从 grab handle、header 到 body/textarea/计数区域采用连续白色容器背景（TDesign container token），背景页面和遮罩不变。暗色使用主题容器颜色保持统一，不强制 #fff。无灰色内圈、页底灰条或第二层卡片背景色差；Textarea 仍按 Card Cell/FormItem 合法内部组合存在，但白色层面视觉连续，不新造阴影/外框。
- 修复第一轮发现的 padding=0：优先恢复 TDesign Textarea 默认内容内边距，或经实测消除重复 Cell padding 后保留一组与项目规范一致的内边距；文字、Placeholder、计数不可贴边、遮挡、溢出；禁止同时保留双重水平 padding 让内容过窄。参考同版本原生 Textarea Demo 与普通 Cell 内容线。白色全屏不等于文本贴外边。
- 保持真实 textarea flex 填充剩余空间，扣除自然 padding、说明/错误、计数、安全区；长文只在 textarea 内滚动。保留折叠/展开拖柄、头部取消/确认，安全区和键盘适配；150/200、200/200 字数与不限字无占位、禁用/失败、组合输入不损坏，Form 子 Sheet 确认仅改变父草稿。
- 改掉上轮“编辑器 width 严格等于外包装 width”的测试；以有效 content box 计算，测文字/计数相对边缘留白和实际 textarea 尺寸。实测容器背景与主题 token 一致。390/320/430 浅色（空、短、长、满字数、展开），暗色、200% 文本；实际点击低位空白区域可编辑，计数不覆盖最后一行；留截图及 bbox/padding/color。

## 6. R2-05 所有 Cell 的 Label/Desc/Note/Arrow 组织

用户截图的多行简介失败示例中，Label 和 Note 在上方、Arrow 在整行垂直中心偏下，视觉上不属于同一行。统一共享 Cell 的内容结构：

- 单行：Label 为左、摘要 Note 为右、Arrow 紧随 Note 的右侧，并垂直居中。
- Label+Desc（或 Label+下方多行辅助内容）：Label、右摘要的首行、Arrow 在**同一首行基准**，Desc 从 Label 下方按自然行高向下扩展；Arrow 不随 Desc 增高而下移。右侧没有摘要但可导航时，Arrow 仍在首行右端。合理留出左右空间；Desc 能使用原生允许的宽度，不与 Arrow 重叠。
- Note 长文本默认单行省略；Label 与右侧摘要之间保留 TDesign 原生/经确认的间距，优先收缩摘要，不挤压 Label 到只剩几个字；摘要省略不能遮盖 Arrow。按现有无交互空值/可交互 placeholder 规则。
- Hero Cell 仍为左 Avatar、右 Label 和完整 ID 的 Desc；Avatar 按第一轮语义居中，若可导航 Arrow 与昵称首行对齐，不因长 ID 居中到第二/三行。无交互无 Arrow。避免统一 align=top 导致隐私眼睛、头像、Switch、勾选和其他控件错位。
- 直接操作控件（Switch、Checkbox、Stepper、Rate 等）与其原生交互区按控件语义居中；Slider/Range Slider 保留首行 label/note + 下一行全宽；图标按钮、复制/眼睛仍保持对应行正确居中。不把所有 rightIcon 当 Arrow。真正只读、禁用、无可选项状态隐藏 Arrow/可操作图标。
- 优先使用 TDesign Cell 的 align 和 note/rightIcon/arrow props。若 align=top 只能对整行生效，最小范围适配 heading、note 和 arrow（含图标自带 line-height），避免重写全部 Cell；不使用局部位置 magic number/负 margin/固定 top 来拟合某图。对 CdpCell/CdpWidgetRow/CdpFormField、SwipeCell 内 Cell、原生 workflow Cell、设置 Hero、List、Search 结果等实际组合逐项检查。
- 验收：空 note、正常/长 note、单行、2/3 行 desc、Hero 长 ID、Form 内选择/textarea、禁用、只读、左图标+右箭头、多行英文和宽度 320/390/430，200% 字体与暗色。用第一行文字 line box 的中心或基线与 Arrow 中心对照，允许约 1–2 CSS px 的渲染/图标光学差；Note 与 Arrow 的相对方向正确且没有叠加。比较只读隐私、Checkbox、Switch 等无回退。不得仅判断 DOM 中存在 Arrow。

## 7. R2-06 密码输入支持可见性切换

- 所有**正常可编辑** password 输入（Widget Dialog、Form inline、FormDialog、独立 Form、注册资料以及其他复用 CdpFieldInput 入口）默认提供右侧眼睛。初始 masked，点击 eye 展示当前草稿明文，再点击恢复 masked。使用 TDesign browse/browse-off 图标和原生 Input/Button 能力。保留现有 keyboard-accessible 适配：原生 password 模式自带 pointer-only eye，如果直接用原生达不到可访问性，不得重复渲染两只眼睛；保留一份共用 CdpFieldInput 适配或原生 suffixIcon + 可访问 Button，不能为每个业务手写。
- 保留既有显式安全权限：如果配置明确 allowReveal:false 或数据权限禁止明文，不显示 eye；未显式禁止的普通 editable password 默认 true。禁用、readonly、等待/权限撤销时禁用或按禁用无图标约定移除 eye，并立即恢复遮蔽。Registry、types、文档、配置校验、默认值和旧 fixtures 同步；原来未设置而被当 false 的“禁止显示”样例必须明确 false（仅保留它确有安全语义的场景），校验示例默认有眼睛。
- 切换只改变编辑器显示方式，不触发提交、校验 change、请求、清空值、意外关闭 Dialog 或外层 Cell 显示明文；不改变输入/按钮尺寸，不破坏光标、选择、自动填充、组合输入及键盘 Tab/Space/Enter；aria-label 随「显示密码/隐藏密码」变化，aria-pressed 正确。
- 每次打开默认隐藏；提交/取消/返回/权限撤销/切换不同字段后不得继承 reveal。普通摘要 Cell 继续只显示掩码（除独立 secret widget 的既定行为）。日志、截图、错误、调试请求只用虚构密码，不记录真实敏感值。
- 320/390、Dialog 和 inline 各验证隐藏→显示→隐藏、点击 eye 不重复提交、禁用及明示禁止、失焦、校验错误仍存在、等待/取消重开。截图对比字号、间距及 eye 位置。

## 8. R2-07 所有输入统一 change + 防抖持续校验

### 8.1 固定行为契约

TDesign change 是值变化回调；HTML 原生 change 通常在失焦才发生，二者不可混淆。共享输入组件可以用原生 input/IME 更新草稿，但必须统一向业务校验层 emit 已确认值的 change。不能以 input/keydown/focus 直接清除反馈。**默认触发策略：change 后尾缘防抖 300ms（本 SPEC 提议的统一参数），blur/confirm/submit 立即验证最新草稿。** 防抖参数集中管理。业务规则通过配置传入，不在组件里写死业务条件。

| 状态或事件 | 要求 |
| --- | --- |
| 初始打开未编辑 | 不主动展示 required 错误；已有明确业务反馈保留 |
| 首次有效 change（包括粘贴、清空） | 草稿立即更新，安排最新值的 debounce；连续输入重置计时 |
| 校验结果非法 | 使用原生 FormItem 错误区或已批准 Input 原生 status/tips，输入下方显示一条可解释信息 |
| 已有错误，继续修改仍不合规 | 旧错误至少保留到最新校验已完成；新非法结果可更新文案；绝不能刚键入一个字符便消失、随后再出现 |
| 已有错误，修改到合规 | 最新值通过后清除该字段对应本地错误（默认 300ms 后）；其他字段不清除 |
| blur | flush 当前字段防抖并按已编辑/提交规则验证；不凭 blur 清除 |
| Confirm/Submit/Enter | 取消或 flush 所有相关等待，强制用最新值完整验证；非法零请求，定位首错；合规按现有写入契约仅一次 |
| 服务端字段拒绝 | 关联到被拒绝值/字段，显示原生错误。单纯输入不能伪装已通过服务端约束；本地新值仍非法则更新本地文案，本地通过后如果需要异步验证，只有最新权威验证/重新提交成功才解除服务端错误；允许修正后重试，不因旧反馈永远禁用提交 |
| 网络失败或不属于字段的业务错误 | 遵循已有 Toast/Dialog 逻辑，保留草稿；不能被混作每击键 validation |
| composing、异步 validator、快速切换/卸载 | 不校验半成品拼音，不提交；compositionend 对真实值一次 change。旧定时器/请求和 Promise 结果作废，最新结果胜出；取消、重置、权限撤销后不可迟到写 UI |

原生 maxlength/计数限制可即时处理，它们是输入约束，并非清除/显示校验错误的替代机制。对确实没有规则的输入不虚构错误。

### 8.2 共享实现要求

- CdpTextDialog.vue edit 当前直接清除 validationError，WidgetRenderer 当前 @edit=model.reset；拆分草稿更新、校验 feedback、持久化操作错误，不再在 edit 时清空所有反馈。数值入参验证应包含原始编辑串、badInput、范围；非法数字不得由于 model 沿用上次合法数而显示已通过。
- CdpFieldInput.vue 对 TDesign Input @change 与 password DOM input/IME 统一 emit change；补齐 password blur；CdpTextareaForm.vue、独立 Widget Textarea 与 Form Field 子 Sheet 同样使用变化事件与真实原始草稿。Form 子 Sheet 只更新父表单验证所需值，确认/取消与外层提交职责不变。
- CdpForm.vue、CdpFormField.vue、form-field-feedback.ts、workflows/fields.ts（注册资料和创建房间等）、所有复用 CDP 的输入场景汇入同一时序机制。可以复用原生 Form validate/trigger 和 setValidateMessage，但要避免原生默认 change/blur 与 CDP 手工规则竞争、过早清空或重复跑。共享 composable/validator 调度应有明确 dispose 和 latest generation/version，使用原生 FormItem renderer。
- 本地规则含 required、长度、格式、数值上下界/整数、跨字段等；跨字段依赖变化使相关字段重新校验（不是清掉全部错误）。Support async validator，独立检查态不等于保存 Loading；编辑时不能因为后台校验把输入禁用。确认/提交校验与真实提交防重，Buttons 依既有约定。
- 只修改生产/共享路径，测试 fixture 不得绕开同一机制。非 CDP 产品 Input 如聊天发送、搜索不需要凭空加校验；实际有业务校验的 CDP 数据输入全部覆盖。
- 测试用真实浏览器 + fake timer 单元：短密码 5 位报错→继续删减/仍不足 6 字不消失→满足 6 后 debounce 清除；首次 change 后非法报错，不必先点确认；未动字段无错误；rapid change/latest async 逆序完成；粘贴/IME；blur flush、submit flush 零无效请求，原生错误与 aria-invalid/aria-describedby 正确；数字非法串、范围、文本/textarea、注册多字段、FormDialog、Widget Dialog 逐项。服务端字段拒绝、本地修复、重新提交、请求失败/重试；取消再打开不出现迟到错误。保留过程截图/事件时间线（不是只最终一张通过图）。

## 9. R2-08 Checkbox/Radio 指示器与整行按压

- 问题不是 DOM 不能存在原生必要 wrapper，而是嵌套 Checkbox 的额外背景/盒子/留白造成按压时出现白块。Cell 的右侧是**纯 indicator**，不再呈现独立可操作组件的白色背景、双层 hover 或额外行级 padding；使用 TDesign Checkbox 原生 icon=rectangle、borderless 和合适的主题 token，必要时只对 indicator 局部透明背景/去额外 spacing（保留选框本身未选中应有的原生边界/填充）。
- 整行成为唯一可操作 hit target，indicator 不另开 tab stop、不给 Cell 内重复 checkbox role、不发生冒泡两次切换。用户触发 Label/Desc/空白/勾选图标各一次，点击区域一致。真实的 RadioGroup/CheckboxGroup 原生控件保持合法交互，但不可另套有可见白底的卡片；独立选择页同一共享实现，disabled/checked/ARIA 状态正确。
- Row press/hover/focus 时背景连续一致，indicator 周围无白框；不要将整个 unchecked 背景全局透明破坏原生视觉。禁用/只读无额外交互；有 Desc 的行合理垂直居中/符合 R2-05，不为所有控件使用 Arrow 对齐规则。
- 逐个审查 Widget bool checkbox、Form bool checkbox、checkbox/radio group、RadioCell/CheckboxCell 页面、workflow 原生 choice。截图 pointerdown/touchstart 持续按压状态（不仅 click 完成时），普通/选中/禁用、暗色、键盘。断言每次恰一次 change/write 且只有一个语义焦点、无背景覆盖。

## 10. R2-09 Segmented 仅作为页面顶部切换栏

- 以 page-level CdpSegmentedBar 为实现：Navbar 下方/页面顶部，直接渲染原生 Segmented block，不再包 CellGroup/Cell、额外白色大卡片或 Label。原生 Segmented 本身背景/选中态保持。左/右边缘对齐 Card 外边缘，宽度与 Card outer width 一致；顶部、与 Search/List 的上下间距取现有页面 spacing token，避免重复容器 padding（常规主视口 16px 页面边距）。
- 与 Search 同处 leading toolbar 时排序为 Navbar→Segmented→Search（按需）→Card List；各区域只负责自身布局，Search 不跟 Segmented 叠加额外卡片。
- 正常切换为同页 Tabbar/内容切换，不新增导航栈、不做 page-forward/back；若 URL 保存 tab 则 replace，无动画。保留选项禁用、键盘方向键、aria-current/selected、空项禁用与页面内容映射。
- 更新 Widget/Form registry、组件规格、AGENTS.md 等，使页面顶部是唯一推荐用法。既有 segmented Widget/FormField 类型如果还有真实消费者，保留兼容入口并确定迁移策略（表单值选择用 scalar selector；不要直接删除生产类型导致编译失败）；从 Playground 去掉行内重复/不推荐样本，legacy canonical 仍指向顶部示例。不得继续新增行内 Segmented 配置实例。报告旧消费者清单、是否仍需兼容。现有 memberStatus 展示应直接走共享实现。
- 验收：320/390/430、正常/禁用单项、空/全禁用、长标题、暗色、keyboard；实际截图没有外部白 Card，测 bar / 首 Card left/right 等宽；切换不产生新栈且列表数据正确，搜索、滚动与页面返回不损坏。

## 11. R2-10 Rate 评分

- 去除 allowHalf 时的 gap=0 特例，普通与半星默认统一使用 TDesign 1.17.2 的 gap=8（或同一已确认 theme token，经原生换算后保持真实数值），star size、半星覆盖层、右边缘、行高一致。半星选中仅改变填充比例，不改变星星外框/宽度/间距及点击目标。
- Playground 同一示例对照统一 5 星（默认、0、2.5、最大、禁用）；确需展示动态 count 时另名为「自定义星数」，不能用 4 星样本比较半分间距。用户截图“未评分”似有一颗橙星，须验证并修复 0 实际不填充任何星（检查 native initial default/falsy fallback 等，不只改样例 label）。
- 不用手绘 SVG 假组件、CSS 强制改变图标点击位置；若 TDesign 半星必要适配，保证视觉和原生坐标同用 gap/size（其 rate.tsx 按 gap 计算点击位置）。普通使用 1 step，半星支持 .5，拖动/点击/键盘最小 0、最大 count、正确半步，触屏竖向滚动不误写；禁用零写入。
- 测量每颗 star full rect、中心距、选中半层 clip、所有普通和半星间隔偏差 <=1 CSS px；实测点击左右半颗、连续滑动、Home/End、最大/0、Form draft 与 Widget commit。390 默认，320 长 label 与暗色/200% 不溢出；图示 0/2.5/5。

## 12. R2-11 / R2-12 / R2-19

在第 3 节集中完成并验收，不增加新的音量/提醒/通知专用组件和替代目录。下方索引保持用户原编号，报告分别写结果。Switch 与 Slider/Range Slider 生产能力不减少。

## 13. R2-13 单选组与多选组底部按钮

- RadioGroup / CheckboxGroup 弹层 footer 使用原生 Button variant=base（可省略默认值），确认 theme=primary，取消 theme=default；同等高度、合理并排间距、宽度共享父容器，不保留 max-width 引起的大空白或 pure text 样式。同一 footer 布局取 TDesign token/默认尺寸，安全区可见。保持 Cell 内 group 选项依原设计，按钮不嵌入 Cell。
- 不能用全局按钮样式覆盖 Navbar/Sheet 标题栏按钮、ActionSheet 自带 cancel、原生 Picker/Calendar 等不同语义。对于 TreeSelect/ColorPicker 等自己实现的确认 footer，也用同一原生 base Button 规则协调；用户本条具体要求 Radio/Checkbox，统一共享 footer，不对原生 Dialog footer 随意改造。
- 原生 disabled/loading，确认没有合法值禁用，取消允许关闭（真实提交等待依既定保护）；取消不写，修正选择后确认才生效（Widget 立即写入一次，Form draft 只更新父草稿）。失败恢复确认，保留草稿；加载时背景 Cell 不重复 spinner。选项超多时 list 区内部滚动，footer 固定在可视区。
- 截图 normal/disabled/loading 及大量选项、320/390、暗色/大字；验证 base variant 实际形状与点击、键盘、失败与重试。独立页面选择保持 Navbar 确认，不添加 footer。

## 14. R2-14 选择器未选/无效值提示

- 统一 ChoiceSummary、PickerSummary、TreeSummary 等的显示逻辑。显式未选（undefined/null/空数组；空字符串在没有对应真实 Option 时视为未选）显示本地化「请选择」（具体控件必要时「请选择日期」），而不是「未识别的值」。0、false、空字符串如是合法实际选项则仍匹配正确 label，不因 truthy/falsy 替换。
- 已有保存值不在最新选项（服务器变化、历史值）与未选的内部状态区分，不能在展示时无声改写/提交第一个值；对用户显示可操作的「请选择」或「请重新选择」（后者用于真正失效的历史值），保持原始值内部，直到显式重新选择并确认。禁止向用户显示开发内部 unknown sentinel、encoded value 或类型串，不能用未选项 fixture 制造伪“未识别”。
- 已保存且仍存在、但选项被禁用的值可展示原 label，不作为可新选；多选保留合法旧值、用户显式清除/变更受配置限制，不能自行丢失数据。对无可选项状态结合 R2-17，使用「暂无可选项」/保留有效摘要，不展示可交互 placeholder/Arrow。
- 所有选择类型共享该规则，Widget、Form Field、独立页面（单/多选、Picker、Cascader、TreeSelect、ActionSheet scalar 等）；未选 RadioGroup 打开时无虚假默认选中，确认禁用，选择合法选项后才可确认。
- 测试 undefined/空串/空数组、0/false、真空串选项、过期值、当前禁用选项、未选打开取消零写入、历史值保持、英文暗色。不要通过捕捉未知值后自动写默认来使截图好看。

## 15. R2-15 ActionSheet 的选择语义

**记录到 Design System、AGENTS.md、Widget Catalog 与配置指引。**

| 用户目标 | 控件 | 生效时机 |
| --- | --- | --- |
| 就地执行命令，或者少量平级选项点一下即应用 | ActionSheet（action-menu/action-sheet） | 点击可用项立即执行/提交对应值（需要危险操作确认时按原确认流程） |
| 需要表达单选选中状态、编辑草稿再确认 | RadioGroup | 原生 Radio 表达选中，确认后生效 |
| 多选 | CheckboxGroup / 独立 CheckboxCell 选择页面 | 确认后生效 |
| 大量平级列表/滚轮合适的数据 | Picker，或独立 RadioCell 选择页（按需求） | 确认后生效 |
| 层级 | Cascader / TreeSelect | 遵循各自既定路径和确认语义 |

- ActionSheet 不显示当前 option 的选中 checkmark、选中高亮、Radio/Checkbox 伪控件或确认 footer。不为强调“当前值”重写 ActionSheet。现有 scalar 使用方式可继续：当前值可在外部 Cell 摘要显示，面板内部不标 selected；点同一值直接关闭且无不必要的重复写。纯命令型没有选择值，按实际动作执行。普通动作不要求二次确认。
- 移除 CdpSelector.sheetItems 内默认 check icon，核对其他 action-menu/workflow。原生 selected 事件只执行一次；若需要请求，保持既有防重复/失败/Toast/Dialog 反馈。等待期间用于反馈的 Loading 不是选中图标，不得呈现一个常驻错号或 check；不要为异步等待打造伪单选面板。优先原生 close/select 行为，若必须冻结仍打开的面板至写入结果，确保选择和关闭不竞态、不丢重试；不重复背景 Loading。
- 保留此前「优先 ActionSheet，数据多再考虑 Picker」的约定，但明确仅用于无需呈现选中态的即时单项；**需求要求看见当前选中时改 RadioGroup**。不能把全部 selector 全局换成 RadioGroup。
- 测试点击普通项立即触发一次写/动作、同值关闭零写入、取消/遮罩无写、disabled option 不能生效、网络失败和重新操作、危险操作继续有确认；原图显示无选中 check。RadioGroup 对照有 checked 状态和确认按钮。

## 16. R2-16 Cascader 和 TreeSelect 高度

- 两者是同一层级选择器家族，在同一设备、可视 viewport、文字尺寸、安全区下采用相同的共享面板高度政策；以本轮 TreeSelect 合理常规面板为视觉锚点，不把 TreeSelect 一并拉高到原 Cascader 的超高规格来满足“相等”。
- 先实测当前 populated TreeSelect 的正常打开高度、TDesign Cascader default height 与 viewport；核查原生 TreeSelect/Cascader 样式 token。将 TreeSelect 原有合理面板高度转换成共享响应式 token（上限随 visual viewport 变化，确保完整 header/footer 与必要 safe area）。不要从截图模仿固定像素，也不要因 options 数量变成满屏大空白。少项时可以使用统一紧凑规范或共同面板高度；长列表在面板内容区滚动。
- Cascader 优先原生组件（原生 props 无 height），如需 scoped CSS/BEM 或 token 适配只作用于共享层级面板；必须保留原生 step/tab/header/close/父子选择、路径显示与禁用，TreeSelect 保留确认。高度统一不强制将二者改成完全相同的交互。
- 无可用空树直接禁用（R2-17），不打开用户截图所示“空白树面板”。可选择的真实数据、长路径/多级、失效或禁用分支、超量节点使用正确滚动。确认/关闭始终可见、不会因大字/键盘溢出。
- 验收：分别打开**有合法选项**的 Cascader 和 TreeSelect，取面板外框 top/bottom/height，390 默认差异目标 <=2 CSS px；若原生因安全区计算产生确有依据的差异，记录原因并检查同一高度策略。320/430、暗色、200% 文本、少项/多项，逐级点击、修改父级、确认/取消和返回。不得用空面板作尺寸参照。

## 17. R2-17 所有选择器无可选项即禁用

- 抽象共享响应式 canSelect / availability predicate，在 WidgetRenderer、CdpFormField，及独立选择页入口、ActionSheet action-menu、Segmented 的实际启用判断中一致使用。不能只在 CdpSelector open 后禁用 footer，必须从源 row 入口就不可开启。动态 options、permission/read-only、pending 原规则同时生效。
- 平级列表：无 options 或全 disabled 则无可选项。Picker 多列：任必填列没有可用值则无完整合法组合（包含空 columns、空列、全禁用列）。Duration 同理 amount/unit。层级：递归检查实际叶/合法路径，禁用祖先的子树不可当可用，不可因容器节点存在就放行；以本配置合法选择语义判定何为可确认。允许选择父节点的真实契约不要误判。Action-menu 还要检查 actionAvailable。
- 日期/时间型：合法日期范围空（min>max 等非法配置应按配置校验/安全不可用处理）、已限制到没有可选值时不可打开；不要把 Calendar 没有 options prop 当成空选择器。ColorPicker 完整调色板可自由选色，即使 swatchColors=[]/null 仍可用。Slider 非 option 列表，不错误套规则。Search 过滤结果为空不等同源数据无可选项。
- 不可用显示清晰的「暂无可选项」（或保存值 + 必要描述）及原生 disabled 效果，移除 Arrow、click/keyboard activation、避免焦点落在伪入口；不能打开空白 Popup、发请求或显示 loading。已有保存值/未选草稿不被自动更改。
- 异步源初始 loading 按既有 skeleton/加载状态，数据回来根据合法选项恢复；源动态变为空/全禁用或权限丢失，已开弹层按现有关闭/还焦规则处理，不提交陈旧值；新 options 到来可再次开启。
- 覆盖每个有离散选项的 Widget/Form Field/独立选择组合空、全禁用、混合、恢复、深层无可用、Picker 缺列、menu 所有 action 不可用、日期范围；Browser 尝试点击/Enter/Space 和读取 history/request log，均零打开、零写入，恢复后合法交互。以原生 disabled + 实际事件验证，不只看 CSS 灰色。

## 18. R2-18 ColorPicker、有限颜色单选及色值输入

- kind=color-picker 的产品语义固定为完整自由调色板：使用 TDesign Mobile Vue type="multiple"，保留原生饱和度/亮度二维板、hue slider、实际格式/色值反馈及可选系统预设（按配置）。swatchColors 仅改变/隐藏面板内辅助预设，不会切换成只有几个正方形的假 ColorPicker。保留 TDesign 完整调色板自身的原生格式输入（若存在），无需拆掉原生内部组件；独立的“仅输入颜色值”业务使用 Input。
- 少量封闭颜色预设：使用 RadioGroup（或独立 RadioCell 页面，按场景），每个选项 Label 前有尺寸统一的色块，使用既有 Option 配置可扩展一个明确的可选 colorSwatch 字段（名称按现有 schema 约定），或等价类型安全配置；优先已有 props/TNode 能力。色块不是独立可点击按钮，不是把用户限制为三色的 ColorPicker。Radio 原生表示选中，确认后生效。名称、颜色、禁用样式和勾选均清晰，不能只靠颜色辨义。支持浅/暗背景、白/黑色块可见原生边线，禁止任意 HTML/CSS 注入。
- 仅输入 HEX/RGB 等色值：使用 Text Widget 或 Form Input + 配置 validator（依 R2-07 change debounce），有合适 placeholder 与说明；输入有效/非法/失败的可见行为复用已有文本组件。保存值格式尊重现有 binding/schema，不静默改写已经保存的颜色。
- 演示保持唯一：ColorPicker 条目示范完整调色板（可以有/无辅助预设，若区分有意义）、禁用；把原三色 presets 示例迁至 RadioGroup 的「有限色值」组合，Input 如需演示格式校验放 Text/FormField canonical 中，不新增冗余业务页。Widget 与 FormField 都要证明草稿/提交语义正确。
- 源码修 CdpSelector.vue type、配置 Options/renderer/registry/docs/test；检查 production 使用旧 swatchColors 的调用，若确实要求值只能有限枚举，迁到 Radio（本轮仅必要语义修复，不盲改业务范围）。确认支持自由拖动、色相变化、选色预览、原生指针/触摸和键盘回归；取消不写，确认 Widget 一次写或 Form 草稿，禁用无弹层，色块单选不会接受列表外颜色。320/390/430、暗色、大字，截图显示完整调色板和色块 Radio（非三块独立按钮）。

## 19. R2-20 独立选择页与 Search

执行第 3 节明确规则。额外检查现有 CdpPage List Search 与 memberStatus Segmented+Search 组合也使用统一全宽白色（浅色）输入表面；不要仅修 CheckboxSample.vue 的 reference-search。原生 Search 内部 token 核实实际输入背景、清除按钮、placeholder 字号、左右 padding、全宽，不加白色包裹导致控件本身仍灰/窄；截图按下/清除/无结果/滚动。页面标题应是「独立单选页面」「独立多选页面」等控件名，确认仍在 Navbar，无第二套通知设置。

## 20. R2-21 Calendar 日期和月份导航

- 事实：1.17.2 Calendar 默认 switchMode='none'，平铺各月以滚动浏览，month 和 year-month 原生模式有对应的面板切换能力。CDP 目前既没传 switch-mode，示例又给了仅一个月的 min/max，故用户不能切换。不是 TDesign 不支持。
- CDP Calendar 默认采用 switch-mode="month"，明确展示可选上一月/下一月；跨多年业务可通过共享 CalendarLimits 等配置使用 year-month；若仍有真实场景需要平铺滚动模式，仅在业务明确配置时使用 none（不得作为常规示例的默认）。这是本 SPEC 选择的默认交互；不自造日历导航栏，不替换原生 Calendar。
- date-range 与 calendar、Widget 与 FormField 共用该配置和默认值、校验 registry/documentation。Calendar 不等于 DatePicker/DateTimePicker 滚轮，不改坏后者；多选 Calendar 仅若已有真实支持才测试，不为本轮扩增新的 WidgetKind。
- 更新固定 calendar/date-range 测试 fixture 的日期范围：默认覆盖至少连续 3 个月，初始值中间月，使上一/下一月都操作得到；另有跨年示例（若保留，清楚分组）和明确「受限日期」场景（同月边界允许导航被禁用）。固定可复现本地日期，不能基于当前系统日期导致下月测试过期。Widget 与 FormField 的共享 fixture 统一调整，更新相应原测试期望。
- 进入/切换月份只换展示面板，不选中日期、不提交、不使之前合法草稿丢失；空值时不得把原生自动初始日期伪装已选择。保留第一轮 empty formatter 的正确语义并与 native switchMode 实测兼容：用户实际 select 才启用确认、跨月范围第一个端点后确认禁用、完成后可确认。检查 min/max 禁止月份或日期、不能通过年/月移到越界可选、范围跨月和跨年、同日行为沿用既定 allowSameDay 约定，避免时区或 UTC 日期偏移。
- 验收：真实浏览器打开默认日历，点击原生上一月、下一月，断言年月标题真实变化及日期网格变化；跨年 year-month 选择；min/max 边界原生切换禁用；空值打开、跨月选单日、区间起点本月终点次月、取消、确认、重开，验证值与请求次数。Form Field 确认只更新草稿直到 Navbar submit。键盘、320/390/430、暗色、大字及真机触摸未测单列。提供两次切换过程截图和跨月 range 确认截图，不接受只断言 switch-mode 已设置。

## 21. 交叉回归、证据与停止条件

### 21.1 必跑专项矩阵（用户原编号）

| ID | 必须证明的最小证据 |
| --- | --- |
| 01 | push/back/Forward 实际动画帧 + 栈记录；replace 无动画；workflow 子页保留草稿，弹层无双动画 |
| 02 | 全目录与所有样本逐项去重台账，保留/合并理由和旧地址、新覆盖归属 |
| 03 | Navbar 左右 icon 同色、原生禁用/Loading、文字确认保持主色 |
| 04 | 白色连续 Sheet，内边距/计数留白，真实 textarea 自适应，空/长/限字及暗色 |
| 05 | 单/多行、Hero、Form、SwipeCell, note/arrow 首行几何与不交互无 arrow |
| 06 | password Widget/Dialog/Form 眼睛切换、权限/disabled、重开、输入值稳定 |
| 07 | 输入变化后防抖、错误持续到验证合规、原生错误、async 竞态、submit flush、IME、服务端重试 |
| 08 | checkbox/radio 整行操作及 press 时无白块，禁用不执行、仅一个事件 |
| 09 | 顶部裸 Segmented 等宽、合理间距、页内切换不加栈 |
| 10 | 0/2.5/5 真实星数、统一 gap/星数/半星比例，交互和几何 |
| 11 | volume-preset 合并 Slider/Range Slider/选择器，旧地址 |
| 12 | notification-settings 合并 Switch，旧地址 |
| 13 | Radio/Checkbox Button base 正常/禁用/等待，取消/确认 |
| 14 | 未选 placeholder 与历史失效、合法 0/false/空串，不静默提交 |
| 15 | ActionSheet 无 checkmark 并点击立即生效，RadioGroup 选中+确认对比 |
| 16 | 两层级面板有内容时等高，长列表可滚动，确认/关闭可见 |
| 17 | 每种 choice 空/全禁用/恢复入口 disabled/No Arrow，零开层/零写入 |
| 18 | 完整 ColorPicker + 色块 Radio + Input 复用，原生实际选色和保存 |
| 19 | alert-preferences 合并，旧地址 |
| 20 | 独立单/多选页真正导航+Navbar 确认，Search 白底全宽，旧地址 |
| 21 | 原生 Calendar 上月/下月/年切换、跨月日期与区间、边界、空值 |
| R1 回归 | 第一轮 11 条均不退化，尤其 Dialog 默认字号、Hero、无蓝框与 Textarea 计数 |

### 21.2 测试纪律

- 基线先跑与本轮相关的已有 e2e，记录复现问题、失败与无法实测条件；在能运行的浏览器里操作真实 CDP，不接受仅源码 class 检查或仅静态快照。
- 390×844 正常浅色为主，涉及宽度/字号/安全区的例子另测 320、430、英文、暗色、200% 文本 token。模拟浏览器输入法/粘贴与触摸事件必须注明模拟；真实设备软键盘、系统返回、Safari/device touch、读屏未实测如实报告。测试中的 fixture、mock adapter、事件记录不得进入生产功能。
- 新增/迁移共享专项（例如 e2e/cdp-reference/cdp-product-review-round-2.spec.ts 及相应单测），覆盖功能、几何、动态状态及真实事件，不把不合理现状写成“固定 oracle”。如 R2-04 padding 测试改为 content box、R2-05 真实首行对齐、R2-07 按时间图验证错误连续性、R2-16 以 populated 面板比较、R2-21 实际点击月按钮。不得删除有价值的旧断言来使测试通过。
- 使用 locked 依赖内原生示例/源码作参照。修复后由执行者逐张打开本轮关键原图，检查字体、间距、对齐、留白、禁用可辨识、重复标签、背景、控件比例/命中、按压/加载/错误/空值/取消/返回；发现本轮范围内残留则修复并重拍。关键图以正常 390px 而非经过裁剪隐藏问题的截图。截图是审查候选证据，不自动冻结。无需对所有未涉及的历史图重新拍摄。
- 运行 npm run cdp:test、npm run cdp:e2e（如项目约定可加 workers）、npm run cdp:check、npm run cdp:docs 与 npm run cdp:docs:check、npm run test:unit -- --run、npm run build、git diff --check；另运行实际路由过渡的既有回归。生成文档与测试引用核对；不得绕过真实依赖版本或 flaky 失败不报。

### 21.3 交付

- 把本 SPEC 放到 docs/cdp/WeMatrix-CDP-Product-Review-Round-2-SPEC.md。更新 src/cdp/AGENTS.md 与正式设计规范的相关条款（导航、唯一目录、Navbar icon、Segmentation 页面级例外、校验时序、Cell Arrow、Choice/ActionSheet/Color/Calendar、空选项），解决旧规则冲突，不让历史条款与新规则同时指导开发。
- 在 docs/cdp/product-review-round-2.md 交付逐项 1–21 复审结论，另列 R1 遗留合入 4 和第一轮回归。每项包括基线复现、修改共享源码、实际直达 URL、原图/几何/事件证据、测试结果和残留限制。附全目录去重表、导航矩阵、可用性矩阵。截图/短录屏/测量放 docs/cdp/product-review-round-2-evidence/（按项目既有证据规则保留，避免无关大批量截图）。
- 报告最后只列真实已完成与未验证事项。不宣称视觉已全部合格，即便测试全绿。用户将从统一 Playground 继续集中视觉和交互验收，若有后续问题第三批另立 SPEC。不冻结基准、不启动大规模业务迁移、不另建页面。

## 附录 A. 用户提供的第二轮原始截图索引

ZIP 中 user-feedback/ 存放用户原图（原始 WEBP 未修改）。这些是现状问题证据，不是目标截图；R2-01 和 R2-21 以真实操作复现，无对应静态截图。

| 反馈 | 原图（user-feedback/） | 现状 |
| --- | --- | --- |
| R2-02 | image(20261228-020542).webp | 账户 Hero 与普通账户展示重复 |
| R2-02 | image(20261228-022251).webp | 默认组两个昵称外观重复 |
| R2-03 | image(20261228-022358).webp | Navbar 右侧 reset 图标为蓝色 |
| R2-04 | image(20261228-022543).webp | Sheet 灰色边缘且文本贴边 |
| R2-05 | image(20261228-022649).webp | Arrow 垂直居中而非首行 |
| R2-06 | image(20261228-022743).webp | 密码 Dialog 无眼睛 |
| R2-07 | image(20261228-022832).webp | 密码校验错误样例 |
| R2-08 | image(20261228-023023).webp | Checkbox 右侧额外嵌套与背景 |
| R2-09 | image(20261228-023141).webp | 顶部 Segmented 外部白 Card |
| R2-10 | image(20261228-023258).webp | 评分间距与星数不统一 |
| R2-11 | image(20261228-023343).webp | 音量流程冗余 |
| R2-12 | image(20261228-023415).webp | 通知设置流程冗余 |
| R2-13 | image(20261228-023443).webp | 单选组底部纯文字按钮 |
| R2-14 | image(20261228-023601).webp | 未选显示未识别的值 |
| R2-15 | image(20261228-023653).webp | ActionSheet 当前选项 checkmark |
| R2-16 | image(20261228-023820).webp | Cascader 面板过高 |
| R2-17 | image(20261228-023939).webp | 空 TreeSelect 面板仍可打开；与第 16 条比较 |
| R2-18 | image(20261228-024011).webp | 仅三色预设的 ColorPicker |
| R2-19 | image(20261228-024102).webp | 提醒偏好冗余 |
| R2-20 | image(20261228-024126).webp | 独立多选页命名及 Search 灰底 |
