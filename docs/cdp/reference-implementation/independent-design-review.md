# WeMatrix CDP 第四阶段独立设计审查

> 历史阶段存档。文中的独立入口、服务器命令和实现路径对应本报告记录的提交。当前评审入口为 WeMatrix 设置 → 调试 → 控件展示。参阅 [集成审查记录](../reference-playground-integration-review.md)。

**审查结论为退回修订。** 五个阻断项涉及 R04、R05、R06、R08、R10。R02 的唯一标题、原生 FormItem 的错误样式和 R04 的全宽轨道，经独立复测达标。截图继续保留为候选。

## 审查范围与方法

- 重读 Design System v1.0、Component Specifications v1.0、Reference Implementation SPEC 全文。前两份用于设计判断，第三份用于确定样本、数据和交互边界。第三阶段自查用于定位入口及候选图。
- 基线为 WeMatrix e8726118e6c97333d1d1670ae04ebdd1474095d1 工作树。使用实装 TDesign Mobile Vue 1.17.2、Playwright 1.65.1 和 Chromium 159.0.8154.6。实跑十个目标与十个原生对照，独立点击、触摸、按键、检查焦点和浏览器 Back。异常由新的浏览器会话控制本地应答，判定来自实际操作和渲染。 [运行入口](http://127.0.0.1:5186/cdp-reference/)
- 逐张查看第三阶段 65 张候选图。按样本排版完整画面通览，再按原尺寸复看问题。独立证据采用 390×844 中文浅色，另在 320×568 英文暗色模拟 200% TDesign 字号和行高，Slider 补测 430×932。 [候选图索引](README.md#十个样本的操作与结果)
- 读取附件快照与锁定发布版的官方 Demo，核对模板、状态及事件。按样本查阅 Cell Group 和 Avatar Image、Dialog Input、Input Base/Special/Align、Slider Range、Form Base/Rules 与 Navbar Base、Textarea Autosize 与 Popup Base、Switch Base/Status、ActionSheet List 与 Picker Base、Checkbox Base/Right/Type 与 Radio Base、SwipeCell Left/Right，以及共用 Button、List、Search、Empty、Toast。上游 SwipeCell Left 表示向左划开右侧动作。表中原生图是同项目包和主题下、全新浏览器会话中的运行对照。 [官方 1.17.2 源码](https://github.com/Tencent/tdesign-mobile-vue/tree/0b4f11a87117ef032ccb38fde29fcc96b9002d95/src) · [附件快照](https://github.com/Tencent/tdesign-mobile-vue/tree/bac6d8fe1e401434279e20a3b624b702a11042ae/src)

## 阻断项与修复条件

| 编号 | 独立复现及用户影响 | 建议与复验条件 |
|---|---|---|
| **P1-01 · R04 已保存的值在返回后重置** · D26/D33/D39 | 默认 20%，右方向键调为 21%，适配器收到一次请求并应答成功。进入「音量预设」直接返回，主列表回到 20%，且没有撤销请求。界面与最近成功状态不一致。 [返回截图](independent-review-evidence/R04/after-preset-back.png) · [变更及请求记录](independent-review-evidence/R04/observations.json) | 将即时调节的最近成功值保留在样本的页面状态，预设单独持有草稿。复验进出预设仍为 21%，取消及失败恢复最近成功值，并补测双端路径。 |
| **P1-02 · R05/R10 Modal 允许操作遮罩后的页面** · D21/D22/D35/D39 | R05 业务拒绝 Dialog 出现后，Tab 到后方昵称、清空、人数、Switch 和提醒间隔。按 Enter 后业务 Dialog 和 Picker 同时可见。R10 危险确认打开时无可访问的 dialog 角色，Tab 可进另一位成员。取消后焦点回到已收起的侧滑按钮。 [双层截图](independent-review-evidence/R05/two-layers.png) · [R05 按键证据](independent-review-evidence/R05/modal-recheck.json) · [R10 焦点记录](independent-review-evidence/R10/observations.json) | 打开后将焦点移到顶层，隔离背景的焦点与激活，声明可访问的弹层名称。关闭还焦到仍可操作的原位，侧滑已收起时回成员行。复验 Tab、Shift+Tab、Enter、Esc、Back 和撤权。 |
| **P1-03 · R06 320 宽大字时确认按钮被裁掉** · D15/D21/D34/D45 | 英文暗色 200% 时，Confirm 按钮实际横跨 x=249.78 至 403.14，超出 320 宽视口 **83.14 CSS px**，画面只剩部分文字。 [截图](independent-review-evidence/R06/320-dark-200-interactive.png) · [DOM 记录](independent-review-evidence/R06/320-dark-200.json) | 保留原生按钮及顶部操作区，空间不足时允许标题单独换行，让取消、确认有完整的可显示空间。长正文滚动时操作仍可达。复验窄屏放大、软键盘和安全区。 |
| **P1-04 · R08 待确认时仍可触摸改变选择** · D19/D21/D28/D29 | 确认 30 分钟，适配器收到 m30 后保持未决。此时触摸 10 分钟仍改变高亮并发出 pick。请求失败后再次确认发送 m10。原确认按钮消失，底部出现等待图标，焦点掉到 BODY，用户无法把恢复的按钮理解为重试上一次。 [未决截图](independent-review-evidence/R08/picker-pending.png) · [实际 payload](independent-review-evidence/R08/observations.json) | 暂存本次确认快照，未决时锁定滚轮和取消动作，稳定呈现确认忙态。失败后恢复原草稿和焦点。若锁定版公开接口不足，说明限制并保留原生滚轮和工具栏。复验触摸、键盘和取消期间都不会改动快照。 |
| **P1-05 · R10 危险确认无法辨认要移除谁** · D35/D37/D43 | 张三、李四的确认都显示「移除成员」和「该成员将失去访问此房间的权限」。侧滑时姓名已被裁掉大半，弹出确认后侧滑收起，背景两人都没有选中提示。 [滑开](independent-review-evidence/R10/swiped.png) · [确认](independent-review-evidence/R10/confirmation-target.png) | 在确认文案包含姓名，有同名时补一项可区分身份的信息。从两行及详情入口分别验证，确认页的可见文本和可读名称均能明确目标。 |

## 其他问题

| 编号 | 观察与建议 |
|---|---|
| **P2-01 · R02 错误 Toast 遮挡可编辑值** · D28/D29 | 草稿保留、输入还焦，但居中的 Toast 与输入重叠约 **156×22 CSS px**，命中测试落在 Toast。保留一次原生短提示，调整到编辑区以外，复验失败后可立即复核并点入当前值。 [截图](independent-review-evidence/R02/pending-rejected.png) · [碰撞测量](independent-review-evidence/R02/toast-overlap.json) |
| **P2-02 · R03/R05 窄屏大字标签和编辑区难识别** · D11/D12/D43 | 320 大字下，32px 的 Member limit 约需 218px，实得 102px，显示为「Me…」，说明碎成多行。390 下，点左标题不会聚焦，昵称输入实际高 24px，清空 28×28。应增加关联标签的可激活区域，扩大编辑触达，再按内容分配左右空间或采用可区分的简短本地化标签。常规尺寸维持横排。 [R03 压力图](independent-review-evidence/R03/320-dark-200.png) · [实测](independent-review-evidence/R03/observations.json) · [R05 压力图](independent-review-evidence/R05/320-dark-200-interactive.png) |
| **P2-03 · R06 同名入口有两种保存结果** · D15/D19/D27/D34 | 两行均叫「房间简介」，初值一样，打开后的标题和按钮也相同。一行确定即写，另一行要再点 Navbar 保存。实际取消隔离正确，首次使用者难以从分组名推断生效点。让两个组合位于可区分的业务上下文，或明确哪一对象立即更新、哪一对象随页面保存。 [入口](independent-review-evidence/R06/live.png) · [两种写入](independent-review-evidence/R06/observations.json) |
| **P2-04 · R08 当前项、行忙态及大字标题不清晰** · D20/D24/D29/D43 | ActionSheet 有禁用项，打开时没有当前项标记。通知级别写入未决会挡两个入口，箭头均保留且可见 Loading 为 0。320 大字的 Picker 标题只分到 **35.7px**，近似只剩一个字母，底层的摘要也换行。失去稳定 ID 后确认正确被禁用，滚轮却高亮第一项，需避免暗示系统已自动改选。建议采用原生内容属性标示当前项、相关行就地忙态，并为窄屏工具栏留出可读名称。 [当前项](independent-review-evidence/R08/action-current.png) · [行忙态](independent-review-evidence/R08/level-pending.png) · [失效项](independent-review-evidence/R08/picker-option-removed.png) · [大字图](independent-review-evidence/R08/320-dark-200-interactive.png) |
| **P2-05 · R09 禁用弱辨识、单选缺方向键、F07 路径缺证据** · D18/D23/D24/D25 | 王五禁用且点击不生效，文本颜色与可用成员相同，暗色下与未选的李四难以区分。单选组 ArrowDown 仍停在张三，Space 和确认可操作。当前「同时通知其他设备」直接写入，未观察到 F07 的草稿 false 随外层提交路径。建议明确禁用及原因、补单选方向键，并单独验证 F07 布尔稿值。 [暗色单选](independent-review-evidence/R09/320-dark-200-interactive.png) · [禁用与失败](independent-review-evidence/R09/availability-recheck.json) · [按键记录](independent-review-evidence/R09/observations.json) |
| **P2-06 · R01/R07 的状态难归因** · D25/D28/D42 | R01 在线 Badge 依赖红点，浏览器可访问快照只输出头像回退字母。R07 多个开关同名，滚至浏览器组后失败提示仍在屏幕中央，离出错行较远。建议 Badge 带可读含义，失败提示可定位具体行或组，保持一次反馈。Switch 45×28 与原生一致，无组合缩小。 [Avatar 状态](independent-review-evidence/R01/readonly-and-badge.png) · [Switch 底部](independent-review-evidence/R07/lower-groups.png) · [尺寸](independent-review-evidence/R07/observations.json) |
| **P2-07 · 候选图混入前一步 Toast** · D28/D47 | R01、R02、R06、R07、R09、R10 的 390 原生候选留有目标业务的失败 Toast，R04 的 390 100% 候选也混入回滚提示。复拍时按状态隔离，失败图保留对应提示。下表原生图已用独立全新浏览器会话重拍。 [受污染的原生 Dialog 候选](evidence/R02/390-zh-light/native.png) · [复拍](independent-review-evidence/R02/native-live.png) · [受污染的 100% 候选](evidence/R04/390-zh-light/target-100.png) |

## 十项逐一对照

独立 JSON 记录实际尺寸、焦点、回显和相关请求。下表的通过结论限定于已验证的动作。

| 样本 | 原生差异与实测 | 判定 |
|---|---|---|
| **R01 Cell** | Card 同宽 358px、行内左右 16px。目标增加复制图标，长 ID 缩略且整行一个操作。点标题、值、图标各一笔，Enter 一笔拒绝，撤权移除操作且无空白图标槽。缺图用字母回退。 [原生](independent-review-evidence/R01/native-live.png) · [目标](independent-review-evidence/R01/live.png) · [记录](independent-review-evidence/R01/observations.json) | 核心通过，状态与候选采集跟进 P2-06/07。 |
| **R02 Dialog** | 原生保留更明显的输入分隔线及内缩。目标用同样的双按钮结构、一个 heading，输入和错误从 x=63.5 对齐。必填只一处，修改即清。取消和组合期间 Enter 零笔，确认拒绝和重试各一笔，失败保稿。 [原生](independent-review-evidence/R02/native-live.png) · [有说明与必填](independent-review-evidence/R02/required-help.png) · [记录](independent-review-evidence/R02/observations.json) | 标题回归通过，错误位置待修 P2-01。 |
| **R03 Input** | 原生首部标签和输入相邻，密码有眼睛。目标保持左标题右值，密码遮罩且无眼睛。99 字符长值可移动到末尾，失焦缩略，清空还焦。空值、非法人数和 0 分开显示，实际零写入。 [原生](independent-review-evidence/R03/native-live.png) · [目标](independent-review-evidence/R03/live.png) · [记录](independent-review-evidence/R03/observations.json) | 常规尺寸横排及安全语义通过，命中区和大字待修 P2-02。 |
| **R04 Slider** | 原生对照轨道独立排列，目标标题、说明和滑块在同一 Card 行。手势 20→81 移动中 0 笔，松手 1 笔，拒绝回 20。触摸取消 0 新写入。独立测量见下节。 [原生](independent-review-evidence/R04/native-live.png) · [目标](independent-review-evidence/R04/live.png) · [手势与返回](independent-review-evidence/R04/observations.json) | 轨道回归通过，成功值返回重置阻断 P1-01。 |
| **R05 Form** | 原生底部提交，目标用 Navbar 公共 right Button。必填错误与输入同起点并聚焦首错。重名、网络、详细业务拒绝、成功各一笔。Button 自身 Loading，额外按键未新增请求，网络拒绝后保稿并恢复。成功页标题和行右侧重复同一房间名，建议合并。 [原生错误](independent-review-evidence/R05/native-live.png) · [目标](independent-review-evidence/R05/live.png) · [等待](independent-review-evidence/R05/creating.png) · [记录](independent-review-evidence/R05/observations.json) | 提交计数与错误分流通过，业务弹层阻断 P1-02。 |
| **R06 Textarea** | 原生 Popup 有 Textarea 横排标签，目标 Sheet 内无重复标签，390 的正文与错误同 x=32、宽 326。直接提交拒绝和重试各一笔，Enter 换行。Back 退栈并还焦。表单内确认 B、取消 C 后，外层仅写 B 一笔。 [原生](independent-review-evidence/R06/native-live.png) · [目标](independent-review-evidence/R06/live.png) · [长内容](independent-review-evidence/R06/long-content.png) · [记录](independent-review-evidence/R06/observations.json) | 草稿边界通过，大字确认阻断 P1-03。 |
| **R07 Switch** | 原生和目标开关均 45×28。目标 Card 六组的行数为 2/1/2/2/2/1，两笔初始同步各自未决。点说明零笔，未决重复按 Space 共一笔，拒绝仅回滚当前行。末组拒绝后可再切换成功。 [原生](independent-review-evidence/R07/native-live.png) · [目标](independent-review-evidence/R07/live.png) · [记录](independent-review-evidence/R07/observations.json) | 核心通过，长列表错误归因建议跟进 P2-06。 |
| **R08 Picker** | 底层目标用 Card。Picker 维持原生滚轮和操作栏。ActionSheet 取消零笔，有效点选一笔，拒绝回滚。Picker 预选零笔。确认后发生触摸改选，失败前后 payload 变化。 [原生](independent-review-evidence/R08/native-live.png) · [目标](independent-review-evidence/R08/live.png) · [记录](independent-review-evidence/R08/observations.json) | 正常生效点通过，待确认状态阻断 P1-04。 |
| **R09 Checkbox** | 原生图形常在左，目标选项图形在右，方形表示多选、圆形表示单选。跨搜索保持临时值，Back 不写且还焦。单选 Space 选中后确认才一笔，拒绝保留已选。 [原生](independent-review-evidence/R09/native-live.png) · [目标](independent-review-evidence/R09/live.png) · [单选](independent-review-evidence/R09/radio-keyboard.png) · [记录](independent-review-evidence/R09/observations.json) | 提交边界通过，禁用、键盘和 F07 证据见 P2-05。 |
| **R10 SwipeCell** | 同为左滑露右侧，原生动作约 96px，目标保留原生侧滑并加头像、危险确认。实际滑开未导航，键盘可打开动作，取消零笔。确认一笔后撤权，收到中止，行变成普通浏览而仍可进入详情。 [原生](independent-review-evidence/R10/native-live.png) · [目标](independent-review-evidence/R10/live.png) · [记录](independent-review-evidence/R10/observations.json) | 手势与撤权通过，确认隔离及目标身份阻断 P1-02/05。 |

## 三项首要回归

- **A · 标题和留白。** R02 的可见 heading 为 1，输入可读名称为「昵称」，没有占宽的重复标签。320 和 430 候选的长错误不遮控件。网络失败 Toast 的位置需单独修正。 [R02 独立截图](independent-review-evidence/R02/required-help.png)
- **B · 错误与恢复。** R02、R05、R06 的错误均为原生 FormItem 的 12px、rgb(213, 73, 65)，与各自编辑区左沿对齐。390 宽时实测起点分别为 x=63.5、178.39、32。R05 网络失败恢复、业务拒绝时 Toast 数为 0，仍须修复 Modal 的背景激活。 [R05 独立记录](independent-review-evidence/R05/observations.json)
- **C · Slider 宽度。** 320/390/430 的容器宽为 256/326/366 px。9% 和 100% 时左右偏差均为 **0 CSS px**。原生与目标绘制宽均为 224/294/334 px，保持两端各 **16px** 内缩。已写值跨样本内返回的状态问题独立处理。 [三宽原始记录](independent-review-evidence/R04/width-recheck.json)

物理设备的触感、输入法、系统返回键、软键盘、安全区和读屏播报留待真机审查。R07 首次并发探查出现一次入口解析异常，单样本重开及压力会话正常，暂未将其归为可复现产品缺陷。交付范围为本报告及新证据，审查状态停在退回修订。
