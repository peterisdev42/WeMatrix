# WeMatrix CDP 独立设计审查修订与复验

> 历史阶段存档。文中的独立入口、服务器命令和实现路径对应本报告记录的提交。当前评审入口为 WeMatrix 设置 → 调试 → 控件展示。参阅 [集成审查记录](../reference-playground-integration-review.md)。

2026-12-23 · `main e8726118e6c97333d1d1670ae04ebdd1474095d1` · TDesign Mobile Vue **1.17.2**。按原报告顺序处理 5 个 P1 和 7 个 P2。修订仅涉及独立参考实现及其测试。以下是修订方的浏览器复验结果，提交独立复审。[原审查报告](independent-design-review.md) · [独立参考入口](http://127.0.0.1:5186/cdp-reference/) · [复验用例](../../../cdp-reference/tests/review-fixes.spec.ts)

## P1 逐项复验

| 编号 | 操作、结果与证据 |
| --- | --- |
| **P1-01 · R04 已保存值** | 用方向键将媒体音量从 20% 保存到 21%、提醒范围上限从 90% 保存到 89%。进入预设显示独立草稿，返回后仍为 21% 和 89%。把媒体音量调到 22% 并拒绝请求后回到 21%，预设产生零笔写入。 [返回图](revision-evidence/R04/review-fixes/returned.png) · [请求记录](revision-evidence/R04/review-fixes/measurements.json) |
| **P1-02 · R05、R10 弹层隔离** | R05 业务拒绝弹窗打开后，Tab、Shift+Tab 都留在弹窗，Picker 未挂载。Esc 和浏览器 Back 都还焦到「创建」，草稿保留。R10 两条成员行上的移除弹窗同样限制 Tab。关闭后还焦到对应成员行，从详情打开则还焦到详情移除按钮。另复走了待决撤权中止。 [R05 弹窗](revision-evidence/R05/review-fixes/business-contained.png) · [R05 焦点记录](revision-evidence/R05/review-fixes/measurements.json) · [R10 焦点记录](revision-evidence/R10/review-fixes/measurements.json) · [R10 撤权](revision-evidence/R10/390-zh-light/measurements.json) |
| **P1-03 · R06 窄屏 Sheet** | 320×568、英文暗色、200% 字体与行高 token 下，取消和提交按钮完整可见。Confirm 横跨 x=174.64–304，距右边 16 CSS px。原审查中右边界为 403.14。长正文在 273px 编辑区内滚动 783px，两种模式的操作区均完整可见。两次取消产生零笔写入。 [Save](revision-evidence/R06/320-en-dark-200/save.png) · [Confirm](revision-evidence/R06/320-en-dark-200/confirm.png) · [静止后测量](revision-evidence/R06/320-en-dark-200/measurements.json) |
| **P1-04 · R08 Picker 未决** | 提交 30 分钟后实际触摸 15 分钟并按 Esc，选中值和焦点均保留。确认按钮原位显示行内 Loading，失败后保留原草稿，重试前后 payload 均为 `["m30"]`。保留原生滚轮与工具栏，在公开确认按钮属性之外，使用样本内的事件锁和原生 Loading 表达忙态。 [未决图](revision-evidence/R08/review-fixes/picker-pending.png) · [请求与焦点记录](revision-evidence/R08/review-fixes/measurements.json) |
| **P1-05 · R10 移除对象** | 从两条成员行分别打开危险确认，标题和弹窗可访问名称显示`移除「张三」` 和 `移除「李四」`。从张三的详情打开也显示同一对象。三次均取消或返回，产生零笔写入。 [张三](revision-evidence/R10/review-fixes/confirm-alice.png) · [李四](revision-evidence/R10/review-fixes/confirm-lee.png) · [入口和焦点记录](revision-evidence/R10/review-fixes/measurements.json) |

## P2 逐项复验

| 编号 | 操作、结果与证据 |
| --- | --- |
| **P2-01 · R02 失败后可读、可点** | 网络拒绝后 Toast 占 y=186–236，输入占 y=395–419，重叠为 0。Toast 仍可见时点输入可立即聚焦，当前草稿保留。 [失败截图](revision-evidence/R02/review-fixes/error-clear-of-input.png) · [命中与尺寸](revision-evidence/R02/review-fixes/measurements.json) |
| **P2-02 · R03、R05 横向字段** | 点左侧标签聚焦输入。390 宽下昵称输入高 44px，清空 44×44px。320 宽、暗色 200% 时，紧凑英文标签显示 Limit，保留完整可访问名称 Member limit。两页标签右边界 105.92px，输入左边界 196.47px，输入高 44px。R05 成功页只在标题显示房间名。 [R03 触达图](revision-evidence/R03/review-fixes/touch-targets.png) · [390 尺寸](revision-evidence/R03/review-fixes/measurements.json) · [R03 320 图](revision-evidence/R03/320-en-dark-200/field-layout.png) · [R05 320 图](revision-evidence/R05/320-en-dark-200/field-layout.png) · [R05 320 尺寸](revision-evidence/R05/320-en-dark-200/measurements.json) |
| **P2-03 · R06 保存边界** | 两行分别说明在编辑器保存和先存草稿。独立 Sheet 的 Save 直接提交，拒绝后可重试。草稿 Sheet 的 Confirm 只更新页面草稿，随后由 Navbar 保存，取消另一份编辑仍保留上次确认的草稿。 [入口提示](revision-evidence/R06/320-en-dark-200/save-boundaries.png) · [提交与重试记录](revision-evidence/R06/390-zh-light/measurements.json) |
| **P2-04 · R08 当前项、忙态与标题** | ActionSheet 给当前项显示勾选并提供可访问名称。级别请求只在本行原位显示 Loading，通知间隔仍可打开。当前 ID 失效时滚轮显示「请选择」，明确提示并暂时撤去确认。320 宽大字下，Picker 标题独占 320px，取消和确认同行且各完整可见，底层摘要维持单行。 [当前项](revision-evidence/R08/review-fixes/selected-action.png) · [行忙态](revision-evidence/R08/review-fixes/row-pending.png) · [失效值](revision-evidence/R08/review-fixes/invalid-current.png) · [大字工具栏](revision-evidence/R08/320-en-dark-200/picker-toolbar.png) · [尺寸](revision-evidence/R08/320-en-dark-200/measurements.json) |
| **P2-05 · R09 禁用、键盘与 F07** | 王五显示「访客不可选」并声明禁用。按两次 ↓ 在张三、李四间移焦和选择，跳过王五并回绕。设备偏好内取消勾选后零笔写入，仅点页面保存才发送一笔 `{ "notifyOtherDevices": false }`，成功返回显示已关闭。 [单选](revision-evidence/R09/review-fixes/radio-navigation.png) · [false 草稿](revision-evidence/R09/review-fixes/false-draft.png) · [请求记录](revision-evidence/R09/review-fixes/measurements.json) |
| **P2-06 · R01、R07 状态归因** | 头像加载失败时字母回退和「在线」文本一起可见。滚动到浏览器分组，拒绝开关请求，底部提示「浏览器 · 消息提醒更新失败，请重试」，该行可立即重试。目标与原生的开关均为 45×28px。 [头像回退](revision-evidence/R01/390-zh-light/target-avatar-fallback.png) · [失败提示](revision-evidence/R07/390-zh-light/target-retry.png) · [R07 尺寸与请求](revision-evidence/R07/390-zh-light/measurements.json) |
| **P2-07 · 候选采集隔离** | 直达场景重新加载文档。采集原生、常规参考图及 100% 端点图前断言无可见 Toast，异常图保留该场景的反馈。逐组查看重拍的十对原生与参考截图，并复看 R03 输入和 R08 行忙态，确认前页 Toast 和退场动画已清除。 [R02 原生](revision-evidence/R02/390-zh-light/native.png) · [R04 100%](revision-evidence/R04/390-zh-light/target-100.png) · [R03 输入](revision-evidence/R03/review-fixes/touch-targets.png) · [R08 行忙态](revision-evidence/R08/review-fixes/row-pending.png) |

## 十组原生对照

对照使用同一锁定版本、中文浅色及 390×844 视口。官方 Demo 源文件路径及发布版本比对记录见原实现说明。原生列是使用锁定包运行的 Demo 摘录。[Demo 源码与来源记录](README.md#基线与原生证据)

| 样本 | 复看的组合差异 | 运行证据 |
| --- | --- | --- |
| R01 Cell | 保留原生行结构。Card 的 Matrix ID 行增加复制动作，标题、值、图标共用一次写入。 | [原生](revision-evidence/R01/390-zh-light/native.png) · [参考](revision-evidence/R01/390-zh-light/target.png) |
| R02 Dialog | 保留原生双按钮。参考加入就地清空和字段说明，失败提示移出编辑区。 | [原生](revision-evidence/R02/390-zh-light/native.png) · [参考](revision-evidence/R02/390-zh-light/target.png) |
| R03 Input | 参考把输入放在 Card 行右侧，保留错误对齐和密码遮罩。 | [原生](revision-evidence/R03/390-zh-light/native.png) · [参考](revision-evidence/R03/390-zh-light/target.png) |
| R04 Slider | 参考将滑轨放进标题所在 Card，沿用原生滑块。320、390、430 三档有效轨道分别为 256、326、366px。 | [原生](revision-evidence/R04/390-zh-light/native.png) · [参考](revision-evidence/R04/390-zh-light/target.png) · [390 测量](revision-evidence/R04/390-zh-light/measurements.json) |
| R05 Form | 原生在表单底部提交。参考把创建移到 Navbar，使用两组 Card 和行内校验。 | [原生](revision-evidence/R05/390-zh-light/native.png) · [参考](revision-evidence/R05/390-zh-light/target.png) |
| R06 Textarea | 原生 Popup 内有横排标签。参考 Sheet 用标题标识编辑对象，正文独占编辑区。 | [原生](revision-evidence/R06/390-zh-light/native.png) · [参考](revision-evidence/R06/390-zh-light/target.png) |
| R07 Switch | 参考按设备分成六组，保持原生 Switch 尺寸及就地 Loading。 | [原生](revision-evidence/R07/390-zh-light/native.png) · [参考](revision-evidence/R07/390-zh-light/target.png) |
| R08 Picker | 保留原生滚轮。参考从 Card 行打开，额外标示未决和旧项失效。 | [原生](revision-evidence/R08/390-zh-light/native.png) · [参考入口](revision-evidence/R08/390-zh-light/target.png) · [参考 Picker](revision-evidence/R08/390-zh-light/target-picker.png) |
| R09 Checkbox | 原生对照图标居左。参考图标放在 Card 行右侧，多选方形、单选圆形。 | [原生](revision-evidence/R09/390-zh-light/native.png) · [参考入口](revision-evidence/R09/390-zh-light/target.png) · [参考单选](revision-evidence/R09/390-zh-light/target-single.png) |
| R10 SwipeCell | 保持原生侧滑动作。参考加入头像、成员详情，以及明确目标的危险确认。 | [原生](revision-evidence/R10/390-zh-light/native.png) · [参考](revision-evidence/R10/390-zh-light/target.png) |

## 执行记录与独立复审范围

- Chromium 移动端模拟共 **25/25** 通过，其中 8 项为审查问题新增回归。常规证据覆盖 320、390、430 CSS px 三档，另有英文暗色与 200% 字体 token 压力图。触摸、键盘、失败重试、权限撤回和尺寸测量均在实际浏览器执行。独立参考 TypeScript、CDP 架构边界与生成文档检查通过。
- 本轮证据共 **83 张采集图、35 份测量或事件记录**。此前阶段候选和审查记录保留，修订图处于候选状态。
- 320 宽、英文 200% 字体下，部分页面 Navbar 标题和底层摘要仍按单行省略。Sheet 与 Picker 的标题、操作按钮已单独验证。真机软键盘、系统返回手势、安全区和读屏实机体验待独立复审。

复跑命令

```sh
CDP_REFERENCE_EVIDENCE=docs/cdp/reference-implementation/revision-evidence node node_modules/@playwright/test/cli.js test --config cdp-reference/tests/playwright.config.ts
node node_modules/vue-tsc/bin/vue-tsc.js -p cdp-reference/tsconfig.json --noEmit
npm run cdp:check
npm run cdp:docs:check
```
