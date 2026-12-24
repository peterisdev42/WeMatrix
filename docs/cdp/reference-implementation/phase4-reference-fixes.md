# WeMatrix CDP 第四阶段修复与复验

> 历史阶段存档。文中的独立入口、服务器命令和实现路径对应本报告记录的提交。当前评审入口为 WeMatrix 设置 → 调试 → 控件展示。参阅 [集成审查记录](../reference-playground-integration-review.md)。

以 `main` 的 `57adfaa2332bd874794b78226dfd3664b95489fe` 为起点。修改前工作树干净，重新获取的远端 main 指向同一提交。自主审查基线 `b2dfd54` 到该提交只增加原审查报告与证据。锁定依赖为 TDesign Mobile Vue 1.17.2。先以原始浏览器证据核对 A01–A12，并在修复前再次复现 Tab 焦点、失败 Toast 与原生及参考双端重合后的触摸问题。[独立入口](http://127.0.0.1:5186/cdp-reference/) · [自主审查报告及原始证据](autonomous-visual-review.md) · [修订后的回归用例](../../../cdp-reference/tests/phase4.spec.ts)

五项产品决策均纳入复验。允许双端重合并按首次横向意图锁定端点。独立多选页确认按钮保留不带数量的「确认」。消息和来电同步保留各自状态与提交边界。布局以 TDesign Token 分配留白。Switch 保留 45×28 原生本体与原生触达范围。

## A01–A12

| 编号与结论 | 根因与改动 | 操作、断言和证据 |
| --- | --- | --- |
| A01 修复 | TDesign Input 与浏览器 HTML input 原来用不同键盘轮廓。参考实现统一使用主题色的 2px 内轮廓，用 `:focus-visible` 控制。限定 TextField 的 Enter 提交只监听真实编辑器，清空按钮保有自身键盘行为。 | 从昵称、密码、数字按 Tab 往返，逐次记录 Computed CSS 并检查焦点。Tab 到清空后按 Enter，清空并还焦。原有 Dialog 关闭还焦场景继续复验。 [修复前焦点](autonomous-review-evidence/keyboard-focus.json) · [修复图](phase4-fix-evidence/R03/phase4-fields/keyboard-focus.png) · [焦点与类型记录](phase4-fix-evidence/R03/phase4-fields/measurements.json) · [Dialog 键盘焦点](phase4-fix-evidence/R02/phase4-keyboard/typing-focus.png) · [共享字段](../../../cdp-reference/TextField.vue) |
| A02 修复 | Toast 的默认位置和应用层单行样式导致遮挡、截断。失败在弹层上方按 safe area 与 spacer 摆放，参考作用范围内允许换行。英文简化为 `Failed. Try again.`，保留重试动作。 | 320 英文暗色 200% 下拒绝 R02 昵称、R06 简介、R08 Picker、R10 移除。分别断言一次 Toast、实际文字 Range 不出边界、Toast 与整个弹层无交集。同位置重新确认成功。 [R02](phase4-fix-evidence/R02/phase4-error-200/failure.png) · [R06](phase4-fix-evidence/R06/phase4-error-200/failure.png) · [R08](phase4-fix-evidence/R08/phase4-error-200/failure.png) · [R10](phase4-fix-evidence/R10/phase4-error-200/failure.png) · [R06 几何与请求](phase4-fix-evidence/R06/phase4-error-200/measurements.json) · [原遮挡](autonomous-review-evidence/textarea-network.png) |
| A03 修复 | 1.17.2 原生触摸事件在相交时排序数组，移动端点因此可在相邻帧交换。参考实现记录初值与实际触摸端，复用原生位置、步长、范围值，在 change 阶段保留未动端并限制交叉，最后提交用户看见的值。 | 从 `[90,90]` 向左至 `[70,90]`、向右至 `[90,100]`。变更日志的每次渲染值保留固定端，拖动过程零写，松手一次。覆盖 0、100、反向、交叉、轻触、取消、拒绝、同页重试、键盘端点和 Form 草稿。 [原生复现](autonomous-review-evidence/range-native-touch-left.json) · [修复后的事件](phase4-fix-evidence/R04/phase4-coincident/measurements.json) · [左拖](phase4-fix-evidence/R04/phase4-coincident/left-rollback-pending.png) · [右拖](phase4-fix-evidence/R04/phase4-coincident/right-pending.png) · [同页重试](phase4-fix-evidence/R04/phase4-coincident/left-retry.png) · [端点实现](../../../cdp-reference/SliderRow.vue) |
| A04 按决策保持 | 选项草稿独立于过滤结果。独立选择页保持文字「确认」，保留原有入口摘要语义。 | 筛选隐藏张三，选李四，再搜无结果，以键盘清除后两行保持勾选。一次确认提交 `['alice','li']`；取消零新增。 [恢复后的两行](phase4-fix-evidence/R09/phase4-choices/filtered-selection-restored.png) · [稳定 ID](phase4-fix-evidence/R09/phase4-choices/measurements.json) · [修复前筛选场景](autonomous-review-evidence/checkbox-selection-filtered.png) |
| A05 修复 | 同文案原先用于两种独立状态。即时项命名为「同步消息通知」并说明同步范围。独立页使用「来电通知偏好」「同步来电通知」及对应英文。 | 即时打开消息后，来电仍有其原始值。来电草稿取消保留旧值，随后保存 false 为一笔；消息保持打开。 [消息待决](phase4-fix-evidence/R09/phase4-choices/message-pending.png) · [来电页](phase4-fix-evidence/R09/phase4-choices/call-preferences.png) · [两种写入](phase4-fix-evidence/R09/phase4-choices/measurements.json) · [修复前同名设置](autonomous-review-evidence/checkbox-device-context.png) · [状态与文案](../../../cdp-reference/samples/CheckboxSample.vue) |
| A06 修复 | HTML 密码和数字从 Cell Note 继承小号字体与不同占位色。改为共享 TDesign Input 正文 token，HTML 保留浏览器默认输入字体与 Placeholder 策略，同 R02/R03/R05 的原生 Input 对照一致。原有遮罩、数字中间态和输入法处理保留。 | 中文浅色及常规英文暗色逐字段比较 family、size、weight、line-height、color、opacity、letter-spacing 及 `::placeholder`。密码填入仍遮罩且无眼睛。 [修复前](extended-review-evidence/r03/normal/target.json) · [匹配原生的样式](phase4-fix-evidence/R03/phase4-fields/measurements.json) · [常规英语](phase4-fix-evidence/R03/phase4-english/regular.png) |
| A07 修复 | 固定标题列被自然内容列取代，宽度仅在内容过长时受限。16px gap、剩余宽度归编辑器，说明跨内容区，错误使用完整内容行，从内容左边缘开始。无标题 Dialog 仍使用全宽。 | 同一 390 视口替换「名」「昵称」「服务器地址」和长英文，逐次量真实标题、输入与 Card 内边界。短标签令编辑区增宽；清空目标保持 44。320 大字 R05 无效数字显示全宽错误，英文单词各在一行内，改 0 后错误消失。旧测试从机械比较错误与输入起点改为对齐内容左边界并检查实际可用宽度。 [宽度矩阵](phase4-fix-evidence/R03/phase4-fields/measurements.json) · [大字长错误图](phase4-fix-evidence/R05/phase4-error-field-200/invalid-limit.png) · [逐词测量](phase4-fix-evidence/R05/phase4-error-field-200/measurements.json) |
| A08 修复 | 无标题 Card 的顶部及相邻组间距由共享规则负责，原生组标题继续负责带标题组，末尾为 16px 加安全区一次。Search 自身 8px 与卡前 8px 组成同一间距。Navbar 大字短标题保留完整可访问名称。 | 四种环境 × 十页实测，未加第二层左右缩进。R07 滚到列表底，最后一张卡与可视底部相距 16px。R05 大字显示 Room 与 Create，R09 选择页显示 People 与 Confirm。 [R03 首卡](phase4-fix-evidence/R03/phase4-390-zh-light/measurements.json) · [R07 滚底测量](phase4-fix-evidence/R07/phase4-390-zh-light/measurements.json) · [R07 滚底图](phase4-fix-evidence/R07/phase4-390-zh-light/bottom.png) · [R05 大字](phase4-fix-evidence/R05/phase4-320-en-dark-200/page.png) · [R09 大字](phase4-fix-evidence/R09/phase4-search-200/search.png) · [R10 详情](phase4-fix-evidence/R10/phase4-detail-layout/measurements.json) |
| A09 修复 | 常规中文侧滑动作为短文案。英文和大字视口使用紧凑原生图标按钮，从带成员名的 ActionSheet 进入危险确认。确认沿用原生纵向布局并让视觉顺序与 Tab 一致。 | 320 大字用键盘展开后 Alice 依然可见，More 为 40px。菜单名称明确，进入确认后取消先获焦。实测危险按钮和文字左右留白均大于 8px，未选确认不写。 [修复前](extended-review-evidence/r10/stress/open.png) · [展开](phase4-fix-evidence/R10/phase4-member-action/opened.png) · [带成员名菜单](phase4-fix-evidence/R10/phase4-member-action/named-actions.png) · [确认](phase4-fix-evidence/R10/phase4-member-action/confirmation.png) · [320 常规英文](phase4-fix-evidence/R10/phase4-english-swipe/member-visible.png) · [边界](phase4-fix-evidence/R10/phase4-member-action/measurements.json) · [侧滑源码](../../../cdp-reference/samples/SwipeSample.vue) |
| A10 修复 | R04 和 R09 用局部原生 Loading 表达待决。R05 被联动锁定的 Picker、R06 正被保存的草稿入口暂时退为只读。R01 Copy 的适配器待决有原位反馈。R07、R08 继续用其已有的原位 Loading。 | 保持请求未决，Slider 局部可见忙态，CheckBox 不重复写且其他入口可操作，Form 按钮自身 Loading、Picker 暂无箭头与焦点，失败后重新可打开且草稿保留。 [R04](phase4-fix-evidence/R04/phase4-coincident/left-rollback-pending.png) · [R09](phase4-fix-evidence/R09/phase4-choices/message-pending.png) · [R05 锁态](phase4-fix-evidence/R05/phase4-pending/locked.png) · [R05 恢复记录](phase4-fix-evidence/R05/phase4-pending/measurements.json) |
| A11 修复 | 原生固定 Search 壳高在 200% 时小于输入。参考 Search 按 token 行高增加空间，保留原始字号和原生筛选与清空。 | 320 英文大字 `Find people` 完整可见，实际 input 在 Search 壳范围内，下一卡总间距 16。清空键盘过程无丢选。 [修复前](extended-review-evidence/r09/stress/multiple.png) · [修复图](phase4-fix-evidence/R09/phase4-search-200/search.png) · [实际边界](phase4-fix-evidence/R09/phase4-search-200/measurements.json) |
| A12 按决策保持 | 原生 Switch 尺寸、点击区域和事件入口均保持，没有加入透明命中层或整行切换。 | 实测原生与参考为 45×28，中心、±13 命中，±25 落在行。实际点中心一笔，点行标题和控件外零笔，Loading 可见。原有键盘、禁用、说明点按、只读及失败重试用例保留。 [待决图](phase4-fix-evidence/R07/phase4-native-touch/switch-pending.png) · [边界与事件](phase4-fix-evidence/R07/phase4-native-touch/measurements.json) |

## 开放式复查

从全部十页的四种视口候选开始，另走了键盘清空、错误引用、搜索清空、危险菜单和成功移除后的返回。以下是当轮实际复现或观察到的额外问题。

| 发现 | 调整与复验 |
| --- | --- |
| R03 Tab 能到清空图标，按 Enter 原先被字段容器的提交处理拦截 | Enter 提交只从输入本身响应，清空键仍用原生 Button。回归确认删除值并把焦点还给输入。 [键盘复验](phase4-fix-evidence/R03/phase4-fields/measurements.json) |
| R03/R05 HTML 数字错误只有 `aria-describedby` 字符串，错误节点缺少被引用 ID | 共用命名指令处理直接 HTML 输入与 TDesign 内部输入，并等待 FormItem 错误渲染后绑定 ID。大字非法数字回归先查真实 `#limit-error` 再量词边界。 [复验图](phase4-fix-evidence/R05/phase4-error-field-200/invalid-limit.png) |
| R09 Search 清空图标原生为不可 Tab 的 div | 补可读名称和 Enter/Space 激活，沿用原生清除事件，清除后还焦结果搜索。核对全部已选保留和零新增写入。 [筛选清除后的结果](phase4-fix-evidence/R09/phase4-choices/filtered-selection-restored.png) |
| R10 成功移除当前详情成员后，画面回到列表但地址仍为 `?member=alice`，多消耗一层返回 | 写入成功后归还到有效列表路由并还焦，随后 Navbar 返回一次就回目录。危险确认纵排按视觉顺序遍历，取消先获焦。确认层退场时仍保留原操作对象的名字，采集等待弹层完成退场。 [修复前失败记录](phase4-fix-evidence/exploratory-before/removed-member-route.json) · [修复后事件与地址](phase4-fix-evidence/R10/phase4-exploratory/measurements.json) |
| R01 英文大字下短说明标点单独成行，R06 大字简介摘要曾缩到一个字母 | 精简 R01 说明。R06 在大字条件让说明占整行，保留首行右侧的单行摘要。复验首行摘要实际宽度大于 100px、说明宽为 256px。 [R01 图](phase4-fix-evidence/R01/phase4-320-en-dark-200/page.png) · [R06 图](phase4-fix-evidence/R06/phase4-320-en-dark-200/page.png) · [R06 几何](phase4-fix-evidence/R06/phase4-320-en-dark-200/measurements.json) |

极端本地化字符串下，普通 Cell 摘要依旧可能按 D43 省略。入口能打开完整信息，暂无证据表明需要改变该产品策略。实体设备的系统字体缩放、软键盘、系统返回、物理安全区、读屏和 Switch 物理触达还需实机验证。这里的 200% 由项目 Token 注入，仅覆盖模拟环境。

## 回归与候选证据

- Playwright **36/36**，退出码 0、零跳过。原有 25 项全部保留，补充 11 项。已有测试更新了 R09 产品文案、失效的固定错误缩进断言，以及与大字字段显示相符的定位。
- 独立 `vue-tsc`、`npm run cdp:check`、`npm run cdp:docs:check` 和 `git diff --check` 退出码均为 0。生产 `build-only` 产生 HTML、JS 与 source map，扫描无参考入口、适配器或组件标记。Vite 仍报告生产主 chunk 超过 500 kB。
- 候选截图在 Chromium 159.0.8154.6 移动模拟运行中采集。四组视口的十页逐张检查，并复看交互与故障原图。TDesign 原生对照使用未改动的参考页面和锁定包。以下图与原始测量均供独立复审。 [运行环境](phase4-fix-evidence/environment.json)
- [390 中文浅色](phase4-fix-evidence/390-zh-light.jpg) · [320 中文浅色](phase4-fix-evidence/320-zh-light.jpg) · [430 中文暗色](phase4-fix-evidence/430-zh-dark.jpg) · [320 英文暗色 200%](phase4-fix-evidence/320-en-dark-200.jpg) · [390 原生对照](phase4-fix-evidence/native.jpg)

本地入口启动与复验

```sh
node node_modules/vite/bin/vite.js --config vite.cdp-reference.config.ts
CDP_REFERENCE_EVIDENCE=/tmp/wematrix-cdp-phase4 node node_modules/@playwright/test/cli.js test --config cdp-reference/tests/playwright.config.ts
```

生产 CDP 和既有候选证据保持原样。停在独立复审，修订证据保持候选状态。
