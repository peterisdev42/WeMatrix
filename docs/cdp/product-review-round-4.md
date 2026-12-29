# CDP 第四轮专项整改报告

以 GitHub `main` 的 `00d532541e1c98a945aee0b1f953a23af851b80c` 为基线。实际 HEAD 与远端 SHA 一致，开始时工作树干净。本轮补丁和证据随当前工作树交付，依赖仍为 TDesign Mobile Vue 1.17.2。基线实测在该提交的独立快照运行。验收使用 Playwright 1.65.1 驱动 Chromium。

产品评审入口统一为 [设置 → 调试 → 控件展示](http://127.0.0.1:5192/setting/debug/widgets)。以下链接以本地评审服务为准。故障注入与原生对照通过浏览器测试夹具执行。若出现登录页，使用本地演示服务器 `https://matrix.example`、用户 `@demo`、演示密码 `sample`，登录后重新打开评审入口。

## R4-01 · Segmented 合法位置与表单迁移

- 基线在独立页和展开 Sheet 中各测得一个行内 Segmented。Widget 与 FormField 注册表、直接控件渲染、远程 Skeleton 以及完整 Form fixture 均保留了历史 kind。[独立页基线](product-review-round-4-evidence/baseline/form-390/page-inline-segmented.png) · [Sheet 基线](product-review-round-4-evidence/baseline/form-390/sheet-inline-segmented.png)
- 从两份注册表、公开联合类型、共享渲染和占位布局移除了旧 kind。仓库内实际调用限于 CDP 自带 Playground 和测试夹具。双 Form 从同一 fixture 生成，覆盖 23 种有效字段，共 24 行，含第二个密码字段用于跨字段校验。两种展示的行内 Segmented 数量均为 0。页顶工具保留独立目录入口。[独立 Form](http://127.0.0.1:5192/setting/debug/widgets?section=control-form&control=form-page) · [半屏及展开 Sheet](http://127.0.0.1:5192/setting/debug/widgets?section=control-form&control=form-sheet) · [测量与字段清单](product-review-round-4-evidence/form-390/measurements.json)
- 旧业务配置使用显式迁移。把 `kind: 'segmented'` 改为 `radio-group`，保留字段名、原始标量、选项、权限、校验与外层保存边界。有选择器设置需求时沿用各自合法的配置契约。存量旧 kind 触发 `assertPageConfig` 的受控配置错误，开发环境给出字段 kind，生产页面显示本地化无效配置反馈。测试验证数字 `0`、布尔 `false`、字符串 `'0'` 的严格类型。浏览器覆盖未选、禁用、取消、父级依赖校验、权限撤销拦截、重复提交、失败留稿及重试。已保存的失效选项仍保留其已有值，已编辑的选择必须在提交时仍可用。[迁移后的操作与写入](product-review-round-4-evidence/radio-430/measurements.json)
- 原 `?section=field&control=segmented`、`?section=widget&scenario=segmented` 和历史 family 地址均通过现有 replace 归到页顶工具。原地切换保留各视图搜索，ColorPicker 的图形、RGBA、HEX 共用草稿。原先验证旧行内点击、键盘和禁用选项的断言分别迁移至页顶键盘测试和合法 RadioGroup 操作。旧行内 Skeleton 比对随注册项退役，其他行的 Skeleton 几何继续验证。[页顶 Segmented](http://127.0.0.1:5192/setting/debug/widgets?section=control&control=segmented) · [ColorPicker](http://127.0.0.1:5192/setting/debug/widgets?section=control&control=color-picker) · [顶部顺序](product-review-round-4-evidence/regression/search-before-segmented.png) · [颜色模式](product-review-round-4-evidence/regression/hex-invalid.png)

## R4-02 · 首载、刷新、分页与查询失败

- 基线拉动原生 PullDownRefresh 后，A 的首游标请求失败，14 条旧记录保留。旧渲染读取到有可见行的 error，把刷新故障放到块尾并显示 “Could not load more”。[基线截图](product-review-round-4-evidence/baseline/requests-390/refresh-mislabeled-as-pagination.png) · [基线请求](product-review-round-4-evidence/baseline/requests-390/measurements.json)
- `useDataSource` 记录初始、刷新、分页、查询意图和失败快照。首载及查询以空游标重试，分页重试复用失败游标。查询、源、版本和页面实例变化会使旧尝试失效。刷新失败暂停分页，保留记录并在块首提供重试。保留的旧查询结果会标示陈旧，且暂时停止交互。List 和独立选择页消费同一失败语义，重试使用原生 Button。
- 390px 实测请求 1 首载失败，请求 3 用空游标恢复。原生下拉发出请求 4、5，A 失败、B 更新，点击 A 独立重试只发请求 6，游标为空。随后从新游标 `fresh-2` 加到第二页。请求 8、9、10 均使用 `fresh-3`，两次失败、一次成功，最终 16 条唯一记录。重试等待时按钮 Loading 并禁止重复请求，重复失败时滚动仍为 182px。分别使用触摸、鼠标和键盘操作。[刷新失败与块首重试](product-review-round-4-evidence/requests-390/refresh-failure.png) · [分页失败与块尾重试](product-review-round-4-evidence/requests-390/pagination-failure.png) · [请求、游标与恢复结果](product-review-round-4-evidence/requests-390/measurements.json)
- 另用公开 `refreshVersion` 配置在滚动 410px 时刷新 A。失败前后，同一条记录的视口 Y 都为 102px。显式查询保留旧缓存时，待加载和失败文案标示旧结果，旧 Card 禁止交互，重试成功后恢复。[滚动锚和查询请求](product-review-round-4-evidence/retained-results/measurements.json) · [保留的旧查询结果](product-review-round-4-evidence/retained-results/retained-query-failure.png)
- 320px 暗色选择页实测分页故障后发起新查询，旧失败立即消失。迟到的旧查询成功响应未写入当前结果，新查询重试使用空游标。跨搜索的选择草稿最终一次提交并返回。[选择页截图与记录](product-review-round-4-evidence/selection-320-dark/measurements.json) · [暗色查询失败](product-review-round-4-evidence/selection-320-dark/query-failure.png) · [独立多选](http://127.0.0.1:5192/setting/debug/widgets?section=workflow&scenario=multiple-selection) · [分页示例](http://127.0.0.1:5192/setting/debug/widgets?section=list&scenario=pagination-error)

## R4-03 · Empty 作用域与混合列表

- 基线 A 有一条有效业务行时，无标题 B 的空结果仍渲染了高 182px 的原生全尺寸 Empty。[基线截图与 DOM 高度](product-review-round-4-evidence/baseline/scope-390/untitled-empty-at-page-size.png) · [测量](product-review-round-4-evidence/baseline/scope-390/measurements.json)
- CdpList 根据有效块、当前源和各结果状态聚合页面 Empty。可继续分页、加载、失败均阻止全页 Empty。无标题本地空块默认退出布局，必要时配置 `empty: 'show'` 和专属 `emptyMessage`。有标题组保留原 `group.empty` 行为。读取失败仍保留相应块的重试。仅介绍页沿用介绍自身的显示结构。
- 实测覆盖静态行或远程行与无标题空块混排、顺序交换、显式保留的无标题块、有标题 keep/hide、全空、空加加载、空加失败、双失败、权限移除、重加、换源和旧响应拒绝。当前页可见行数为零时保留手动分页，后一页出现新有效记录。原成员 Away 视图显示局部访客提示，搜索无匹配仅一个页级 Empty。[场景与作用域记录](product-review-round-4-evidence/scope-390/measurements.json) · [有标题局部反馈](product-review-round-4-evidence/scope-390/titled-keep.png) · [320px 暗色无标题局部反馈](product-review-round-4-evidence/scope-390/explicit-untitled-320-dark.png) · [430px 全空](product-review-round-4-evidence/scope-390/both-empty-430.png) · [后续分页恢复](product-review-round-4-evidence/scope-390/filtered-page-recovers.png) · [成员页回归](product-review-round-4-evidence/regression/member-header-and-group.png)

## R4-04 · 行内密码几何与命中

- 390×844 默认字体下，两种完整 Form 的普通文本 Cell 为 56px，两个密码 Cell 各 76px。基线内容高由 44px Button 决定，Cell 上下各 16px 内边距。完整 Form 的人数上限字段自带 Desc，正常测得 82px。[基线实测](product-review-round-4-evidence/baseline/form-390/measurements.json) · [基线密码行](product-review-round-4-evidence/baseline/form-390/page-password.png)
- 共享 FormField 根据原生单行 token 为密码输入行计算内边距。390px 实测上下各 6px，文本、密码和确认密码 Cell 均 56px。独立同组对照的无说明文本、数字、可显隐密码及不允许显隐密码也均为 56px。按钮 44×44px，图标 24×24px，和输入垂直居中。按钮两侧与输入框、上下相邻行互不重叠。点过内缩 2px 的四个实际角、输入框以及 Tab、Space、Enter。尺寸只限制触控区域和输入轨道，行高随内容自然计算。[同组对照](product-review-round-4-evidence/form-390/same-group-text-number-and-password.png) · [页面与 Sheet 实测](product-review-round-4-evidence/form-390/measurements.json) · [展开 Sheet](product-review-round-4-evidence/form-390/sheet-password.png) · [原生对照](product-review-round-4-evidence/form-390/native-password.png)
- Dialog 使用同一 FieldInput，保留自身留白和单一可访问按钮。动态取消权限或禁用会重新遮蔽，重新打开从掩码开始。320px 暗色及 200% 文字 token 下，长标签换行和校验反馈仍可见，确认密码编辑宽 64px，按钮保持 44×44px。430px 暗色编辑宽约 162px。浏览器回归涵盖 change 300ms、错误持续直到合法、跨字段复验、blur/submit、长文本及失败重试。[Dialog](product-review-round-4-evidence/form-390/password-dialog.png) · [320px 大字号](product-review-round-4-evidence/password-320-dark-200/invalid-password.png) · [430px 暗色](product-review-round-4-evidence/password-430-dark/invalid-password.png)

## 前三轮规则回归

| 范围 | 同轮检查 |
| --- | --- |
| 第一轮 | 原生 Card、Cell 描述与徽标、Hero ID、密码/文字 Dialog、Textarea 计数与白底、Sheet 返回、表单错误与单次提交 |
| 第二轮 | push/pop 动效与 replace、Checkbox 整行、原生 Radio/ActionSheet、Slider/Rate、Picker/TreeSelect/Cascader、Calendar 跨月、错误持续、禁用与无选项 |
| 第三轮 | Navbar/Reset、分页与局部空态、顶区 Search、颜色三模式及同步、单/多上传、独立单/多选、半屏和展开 Form、SwipeCell、Toast/Dialog 与作用域、目录去重 |

两次目录遍历在 390px 中文和 320px 暗色英文 200% 字号下分别覆盖 53 个唯一目的地，记录 0 项布局检查异常。[390px 目录记录](product-review-round-4-evidence/regression/directory-390.json) · [320px 目录记录](product-review-round-4-evidence/regression/directory-320-dark-200.json) · [历史栈记录](product-review-round-4-evidence/regression/navigation.json)

实体设备触摸、系统返回手势、移动键盘与输入法、Safari、读屏和真实系统文件选择器仍待人工设备验收。本轮触摸与大字号凭证来自 Chromium 模拟。

## 命令和交付状态

| 检查 | 实际结果 |
| --- | --- |
| 基线 `npm run cdp:test`、`npm run cdp:e2e` | 466 项 CDP 单测、193 项 Chromium 测试通过 |
| 基线问题复现 | 独立快照以 `CDP_R4_BASELINE=1` 运行 3 个脚本，取证覆盖四个整改 ID |
| `npm run cdp:test` | 最终 466 项通过。新增旧配置严格标量校验与共享数据源失败、取消测试，移除退役控件派生的历史用例 |
| `npm run cdp:e2e -- --project=chromium --workers=7 --output=/tmp/wematrix-r4-verified-e2e` | 同一轮 199 项通过，覆盖前三轮回归及六项第四轮浏览器专项。补充的滚动锚和旧查询缓存场景另跑 1 项通过，共 200 项 |
| `npm run test:e2e -- e2e/vue.spec.ts --grep 'slides detail pages\|animates the settings Action Sheet\|restores settings scroll'` | 应用导航与设置 ActionSheet 动画 3 项通过 |
| `npm run cdp:check` | 类型和 CDP 架构边界通过 |
| `npm run cdp:docs`、`npm run cdp:docs:check` | 生成并校验 Widget Catalog、Playground 覆盖台账 |
| `npm run test:unit -- --run` | 应用 769 项通过 |
| `npm run build`、`git diff --check` | 均通过。Vite 保留已有大分块提示 |

首次沙箱浏览器运行因本地监听权限退出，经批准后在本机运行。整改过程的失败记录包括退役字段的旧计数、旧 Search 空态断言和新增夹具的定位问题，已逐项纠正。基线和最终 Chromium 日志均出现已有的 ResizeObserver 提示及旧文件示例翻译缺项，未涉及本轮交互断言。

原始日志保存于本机 `/tmp/wematrix-r4-*.log`，完整浏览器截图与数据位于 `/tmp/wematrix-r4-evidence`。仓库证据目录保留逐项代表性截图和实测数据。可用 `npm run cdp:e2e -- cdp-product-review-round-4` 单独复验全部第四轮流程。

**第四轮专项整改候选，等待人工产品评审。**
