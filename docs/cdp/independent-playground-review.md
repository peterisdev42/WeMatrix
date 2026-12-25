# CDP Playground 独立产品一致性审查

候选入口为应用内 **设置 → 调试 → 控件展示**。本轮以远端 `main` 与本地同头的 `96955bbd51bd88bc9729fb0a87c501c54c68e70e` 为起点。修改前重新跑完整套 Chromium，151 项通过。旧报告的验收结论仅作路径索引。

[集中评审入口与原图](independent-playground-evidence/README.md) · [执行规格](WeMatrix-CDP-Reference-Playground-Integration-SPEC.md) · [逐用例浏览器记录](independent-playground-evidence/browser-run.json) · [生成的覆盖台账](playground-coverage.md)

## 修复记录

| 差异 | 修复与回归 |
|---|---|
| 点击范围随路径变化 | W04 复制绑定在单一 Cell。W15/F07 共用 Cell 的复选语义和原生方形图形。分别操作标题、说明、图形和空格，检验各只切换一次。 |
| 即时状态与草稿冲突 | W13 配置 Stepper 实时预览，连续点击安静满 250 ms 后提交最终值。退回原值免写，失败恢复，SPA 返回前先完成写入。Form 内 Stepper 仍只更新草稿。 |
| 配置后备状态会被用户误认为真实数据 | W06/W47 标题固定为会话或邀请对象。W15 标题固定为偏好名称。失效 Picker 显示未选，TreeSelect 确认前重验路径，ActionSheet 重选当前值取消而不提交。 |
| Card 或布局在弹层中丢失 | W16/W17 原生选择项置于同一 Card 的独立 Cell。W34–W36 上传表单置于 Card Cell。配置 Form 去掉会遮盖横向留白的通栏背景。滑条的摘要和轨道分行，配置路径与 R04 共用方向判断和范围端点锁定。 |
| 返回、键盘和权限 | 配置 Form 的选择器接入原有返回守卫。配置文本 Dialog 在包含原生 footer 的范围内处理 Tab、Escape。SwipeCell 执行前重检命令权限，无可用命令退回普通导航 Cell。 |
| 文件和输入摘要 | W01/W04 长 ID 使用单行视觉摘要，仍保留原文。Textarea 取首个非空行，保留完整草稿。时长摘要使用本地单位，数据仍用毫秒。图片入口显示数量，头像编辑允许预览新图。 |
| 原生事件边界 | Rate 的半星交给 TDesign 判定，拖动预览和最终写入分离。数字表单校验原生非法输入，防止空值误提交。 |
| 回归发现高视口分页停留于首批 | 单行摘要最初占固定 60% 宽，把短标题拆到下一行，列表因此变为可滚动。改成自然宽度并限制最大值，继续沿用 40 项的原断言。 |

## B01–B06

| 项目 | 独立复核 |
|---|---|
| B01 | R05 复核整个 Navbar Button 的等待态、工作区尺寸保持、文案隐藏、请求去重、失败恢复。 |
| B02–B04 | R02/R03/R06/R09 的自动、触摸和键盘焦点继续实测。配置 Dialog 的 footer 加入键盘层。实体软键盘、系统读屏未实测。 |
| B05 | 从实际设置入口遍历全部 92 个目的地，在两种视口检查最近的原生 Card、角圆、边界和表面。新增选项及上传弹层 Card 测试。整套按压瞬间、各层分隔线与滚动裁切仍欠逐状态证据。 |
| B06 | 保留既有用例和反向负样本。扩充真实命中、请求次数、全稿保留、稳定值、Card 几何和返回层级。 |

## 逐项审查

每个 W、可见的 F 和参考流程均有新目录原图。右列分别记录实际交互、实现复核和仍缺的状态证据。场景标题对应规格编号。截图是评审候选。

### Widget

| 规格 | 浏览器证据与结论 |
|---|---|
| W01 [readonly](independent-playground-evidence/directory/390-zh-light/readonly.png) | 修复短摘要。实际目录保留空值、0 与无空格长 ID。完整文本仍在 DOM。长摘要与读屏复查见决策表。 |
| W02 [readonly-multiline](independent-playground-evidence/directory/390-zh-light/readonly-multiline.png) | 打开两段正文、说明和长内容示例。未归档连续 URL 的单独测量。 |
| W03 [readonly-collapse](independent-playground-evidence/directory/390-zh-light/readonly-collapse.png) | 操作折叠与还焦。当前 Collapse 使用原生标题；单独历史栈记录待补。 |
| W04 [copy-text](independent-playground-evidence/directory/390-zh-light/copy-text.png) | 标题、摘要、图标改为同一操作，各调用一次。拒绝、不可复制与空值走适配器测试。 |
| W05 [secret](independent-playground-evidence/directory/390-zh-light/secret.png) | 验证空值、隐藏、显隐及禁用。撤权清理由配置测试覆盖。 |
| W06 [status](independent-playground-evidence/directory/390-zh-light/status.png) | 修复状态值重复当作标题。保留四种 Badge 色及文字，现有用例切换并重置值。 |
| W07 [tag](independent-playground-evidence/directory/390-zh-light/tag.png) | 实际查看行内与尾部多 Tag。超宽仍换行，剩余数与完整详情为待补缺陷。 |
| W08 [avatar](independent-playground-evidence/directory/390-zh-light/avatar.png) | 查看左、右、徽标及回退示例。R01 实测加载失败。独立授权预览见决策项。 |
| W09 [text](independent-playground-evidence/directory/390-zh-light/text.png) | 打开原生 Dialog，已有取消、失败、重试、IME 流程。修复取消和确认按钮处的键盘边界。 |
| W10 [textarea](independent-playground-evidence/directory/390-zh-light/textarea.png) | 用前导空行保存并重开，确认摘要只显示首个非空行、编辑仍保留每一行。Form 同步修复。 |
| W11 [password](independent-playground-evidence/directory/390-zh-light/password.png) | 复核遮罩、显隐权限、取消重开。原生强制眼睛已有最小适配。触屏光标边界待设备复验。 |
| W12 [number](independent-playground-evidence/directory/390-zh-light/number.png) | 实测空值、边界与无效数字，现有校验不接收 NaN。粘贴时的系统键盘差异待设备复验。 |
| W13 [stepper](independent-playground-evidence/directory/390-zh-light/stepper.png) | 增加短时间连续操作合并、视觉预览、拒绝还原、净值不变免写及 SPA 离页提交。 |
| W14 [switch](independent-playground-evidence/directory/390-zh-light/switch.png) | 对照 R07 操作单一原生 Switch，复核两态、忙态、只读、禁用及失败回滚。 |
| W15 [checkbox](independent-playground-evidence/directory/390-zh-light/checkbox.png) | 改为整行单一复选语义。点图形、标题、说明或空格，禁用与只读保持值；验证关联 Form。 |
| W16 [radio-group](independent-playground-evidence/directory/390-zh-light/radio-group.png) | 配置选项移入同一原生 Card，每项各一 Cell。弹层 Cancel 和确认继续回归；独立选择页见 P05。 |
| W17 [checkbox-group](independent-playground-evidence/directory/390-zh-light/checkbox-group.png) | 配置多选项移入原生 Card。验证选择、禁用和取消，独立选择跨页表现见 P05。 |
| W18 [action-sheet](independent-playground-evidence/directory/390-zh-light/action-sheet.png) | 修复重复选当前项触发写入。真实弹层已有切换、取消、禁用和拒绝路径。 |
| W19 [picker](independent-playground-evidence/directory/390-zh-light/picker.png) | 修复移除的值静默回到首项，用浏览器验证点 Confirm 零提交，再主动选择才提交。异步多列重排证据待补。 |
| W20 [cascader](independent-playground-evidence/directory/390-zh-light/cascader.png) | 进入级联并验证稳定路径及取消。动态父级异步响应顺序需专门样本。 |
| W21 [tree-select](independent-playground-evidence/directory/390-zh-light/tree-select.png) | 确定前检查当前树节点仍然有效。目录、Form 父子浏览和完整路径已操作；动态撤权待专项采证。 |
| W22 [segmented](independent-playground-evidence/directory/390-zh-light/segmented.png) | 实际浏览器切换 Navbar 下方的成员视图、查询和分页。旧字段映射见 F22。 |
| W23 [slider](independent-playground-evidence/directory/390-zh-light/slider.png) | 修复数值挤占轨道、纵向方向判定与取消还原。Widget/Form 实测短长值同宽。未补齐每个配置变体的真机手势。 |
| W24 [range-slider](independent-playground-evidence/directory/390-zh-light/range-slider.png) | Widget/Form 复用 R04 同一端点锁定算法。R04 验证重合、换向、触边、取消及拒绝。含单位和窄屏组合待补。 |
| W25 [rate](independent-playground-evidence/directory/390-zh-light/rate.png) | 恢复 TDesign 原生半星命中，手势只在结束时提交，纵向滑过不动。整星与半星命中续跑旧断言。 |
| W26 [color-picker](independent-playground-evidence/directory/390-zh-light/color-picker.png) | 浏览器查看预设、选色、取消与确认。非法颜色和暗色边界组合仍有证据缺口。 |
| W27 [calendar](independent-playground-evidence/directory/390-zh-light/calendar.png) | 打开 Calendar 校验最小、最大及空初值，观察本地日历。跨时区遍历待补。 |
| W28 [date-range](independent-playground-evidence/directory/390-zh-light/date-range.png) | 实际选择起止日期、边界与取消。逆序跨月组合待单独采证。 |
| W29 [date-picker](independent-playground-evidence/directory/390-zh-light/date-picker.png) | 实际打开日期轮、确认和取消。闰日／月末／范围穷举待补。 |
| W30 [time-picker](independent-playground-evidence/directory/390-zh-light/time-picker.png) | 实际操作时分滚轮与取消。零点与精度回显的全部组合仍待补。 |
| W31 [datetime-picker](independent-playground-evidence/directory/390-zh-light/datetime-picker.png) | 实际查看日期时间滚轮与边界，保留本地文本。跨午夜和时区矩阵待补。 |
| W32 [duration](independent-playground-evidence/directory/390-zh-light/duration.png) | 修复毫秒直出，摘要显示本地单位，写入仍走原毫秒契约。轮选 1 分钟后重新打开验证回显。 |
| W33 [file-picker](independent-playground-evidence/directory/390-zh-light/file-picker.png) | 真实浏览器文件选择、拒绝和取消路径。系统文件选择器实际画面与同文件真机体验待补。 |
| W34 [file-upload](independent-playground-evidence/directory/390-zh-light/file-upload.png) | 补上传弹层的 Card Cell。确认前仍是暂存，回归本地选择、类型、大小与清除。 |
| W35 [image-upload](independent-playground-evidence/directory/390-zh-light/image-upload.png) | 修复入口数量摘要，复核 ImageViewer、删除、拒绝和 URL 清理，重开验文件名。 |
| W36 [avatar-upload](independent-playground-evidence/directory/390-zh-light/avatar-upload.png) | 新图可在独立 Viewer 预览，成功前原头像保持。只读头像的具体授权与入口见决策表。 |
| W37 [navigation](independent-playground-evidence/directory/390-zh-light/navigation.png) | 操作内部导航及返回，原有适配器验证去重与权限。 |
| W38 [external-link](independent-playground-evidence/directory/390-zh-light/external-link.png) | 操作模拟合法链接及失败链接，检查不可用图标移除。测试适配器不打开外部站点。 |
| W39 [action](independent-playground-evidence/directory/390-zh-light/action.png) | 执行本地命令并验证重复、忙态、失败、恢复和反馈。 |
| W40 [action-menu](independent-playground-evidence/directory/390-zh-light/action-menu.png) | 检验命令菜单与即时选择语义分离，再确认危险命令。 |
| W41 [confirm-action](independent-playground-evidence/directory/390-zh-light/confirm-action.png) | 验证取消、确认、危险样式及拒绝路径。真实业务专用动词由使用方提供。 |
| W42 [danger-action](independent-playground-evidence/directory/390-zh-light/danger-action.png) | 验证重复确认锁定、失败和恢复。高风险业务加强确认页没有新增示例。 |
| W43 [download](independent-playground-evidence/directory/390-zh-light/download.png) | 执行模拟下载及不可用路径，应用不发生真实附件传输。 |
| W44 [share](independent-playground-evidence/directory/390-zh-light/share.png) | 验证模拟系统分享、取消和能力不可用。系统分享面板待设备复查。 |
| W45 [swipe-navigation](independent-playground-evidence/directory/390-zh-light/swipe-navigation.png) | 无可用动作时回退纯 Card Cell。复验开合、导航和键盘入口。 |
| W46 [swipe-avatar](independent-playground-evidence/directory/390-zh-light/swipe-avatar.png) | 复验成员身份、手势收起及移除确认。键盘与手势动作来源一致性见待补缺陷。 |
| W47 [swipe-status](independent-playground-evidence/directory/390-zh-light/swipe-status.png) | 修复标题重复状态值。执行前重检权限，验证撤权关闭与原值保留。 |
| W48 [swipe-action](independent-playground-evidence/directory/390-zh-light/swipe-action.png) | 复核浏览行带 SwipeCell 与命令型普通 Action 两条路径。键盘动作页来源见待补缺陷。 |
| W49 [form-dialog](independent-playground-evidence/directory/390-zh-light/form-dialog.png) | 复验短 Form Dialog 取消、失败、重复确认、首错；单字段保持专用对话框。 |
| W50 [form-page](independent-playground-evidence/directory/390-zh-light/form-page.png) | 复验表单页草稿、提交、拒绝、离页确认。关联选择器 P07 先关顶层。 |
| W51 [swipe-form-page](independent-playground-evidence/directory/390-zh-light/swipe-form-page.png) | 复核浏览成员进入资料页与普通 FormPage。返回后的来源列表现场复原证据待补。 |

### Form Field

| 规格 | 浏览器证据与结论 |
|---|---|
| F01 [text](independent-playground-evidence/directory/390-zh-light/field-text.png) | 直接 Input 与实际校验；焦点后仍能看完整文本。长 URL 与服务端错误参考 R03/R05。 |
| F02 [textarea](independent-playground-evidence/directory/390-zh-light/field-textarea.png) | 打开 Sheet、确认再修改、取消及外层提交。摘要修复沿用 Widget 路径。 |
| F03 [password](independent-playground-evidence/directory/390-zh-light/field-password.png) | 直接遮罩输入与独立眼睛，已有密码权限测试。双字段光标与 IME 组合待设备验证。 |
| F04 [number](independent-playground-evidence/directory/390-zh-light/field-number.png) | 增加原生数字输入 badInput 校验，并保留空值、0 和数字 payload。 |
| F05 [stepper](independent-playground-evidence/directory/390-zh-light/field-stepper.png) | 连点只改 Form 草稿，浏览器操作原生按钮上下限。未失焦提交另需更多输入法采证。 |
| F06 [switch](independent-playground-evidence/directory/390-zh-light/field-switch.png) | 直接 Switch，保存由外层按钮负责。回归开关、禁用及只读。 |
| F07 [checkbox](independent-playground-evidence/directory/390-zh-light/field-checkbox.png) | 外层 Cell 点击改草稿，只有 Form 保存写入。浏览器回归键盘与禁用。 |
| F08 [radio-group](independent-playground-evidence/directory/390-zh-light/field-radio-group.png) | 同 W16 卡片选项，核对取消、禁用和用户确认后才写草稿。 |
| F09 [checkbox-group](independent-playground-evidence/directory/390-zh-light/field-checkbox-group.png) | 同 W17，空选、已有选项、不可选项与确认路径已操作。 |
| F10 [picker](independent-playground-evidence/directory/390-zh-light/field-picker.png) | 支持多列、空、取消和旧值变更；失效值共用 W19 改动。 |
| F11 [cascader](independent-playground-evidence/directory/390-zh-light/field-cascader.png) | 操作合法路径与退回；选项异步失效场景需专项。 |
| F12 [tree-select](independent-playground-evidence/directory/390-zh-light/field-tree-select.png) | 提交前验证真实路径；树浏览和入稿已操作。 |
| F13 [calendar](independent-playground-evidence/directory/390-zh-light/field-calendar.png) | 实际操作滚轮与日期日历；日期边界时区组合待补。 |
| F14 [date-range](independent-playground-evidence/directory/390-zh-light/field-date-range.png) | 实际操作日期范围与取消；只选起点的外层错误轨迹待补。 |
| F15 [date-picker](independent-playground-evidence/directory/390-zh-light/field-date-picker.png) | 日期滚轮、取消和范围，闰日前后完整外层提交待补。 |
| F16 [time-picker](independent-playground-evidence/directory/390-zh-light/field-time-picker.png) | 时间滚轮、取消；最小步长和超界证据待补。 |
| F17 [datetime-picker](independent-playground-evidence/directory/390-zh-light/field-datetime-picker.png) | 日期时间滚轮与外层草稿；跨午夜完整外层失败恢复待补。 |
| F18 [color-picker](independent-playground-evidence/directory/390-zh-light/field-color-picker.png) | 色板改色并取消；颜色值经确认留在外层草稿。 |
| F19 [slider](independent-playground-evidence/directory/390-zh-light/field-slider.png) | 修复轨道被摘要挤窄，浏览器验证 0/100 轨道宽一致。 |
| F20 [range-slider](independent-playground-evidence/directory/390-zh-light/field-range-slider.png) | 复用 W24 的共享端点算法，验证有序数字数组和独立草稿。 |
| F21 [rate](independent-playground-evidence/directory/390-zh-light/field-rate.png) | 半星与整星使用与 Widget 相同的原生 Rate 事件，外层提交数值。 |
| F22 segmented | 按决策撤出业务字段目录。旧配置暂兼容；标量转换与对应产品用例待补证据。 |
| F23 [upload](independent-playground-evidence/directory/390-zh-light/field-upload.png) | 核对本地文件选择、删除、错误和提交，成功项去重专项待补。 |
| F24 [readonly](independent-playground-evidence/directory/390-zh-light/field-readonly.png) | 只读值显示，键盘不编辑。实际使用方负责确定只读字段 payload 合同。 |

### 页面场景

| 规格 | 浏览器证据与结论 |
|---|---|
| P01  | R02 与配置版 Dialog 实操无说明／带说明、键盘还焦、校验拒绝、保稿重试。 |
| P02  | R05 实操创建按钮 busy、首错、外层失败还稿。配置 Form 对照覆盖提交与错误。 |
| P03  | R06 回归普通页与 Form Sheet 的确认、取消与返回，配置 Widget/Form 首非空行一致。 |
| P04  | 原生 Segmented、独立 Search、多个 List 和分页去重继续运行。空、无结果及无权限文字的全部交叉组合待补。 |
| P05  | R09 复核独立页确认、搜索选择保留与取消。没有将尚未逐项验证的跨页状态算通过。 |
| P06  | R10 浏览、辅助命令与危险确认，快捷键可达；配置键盘页的动态来源问题详见待补缺陷。 |
| P07  | 配置表单加顶层拦截。浏览器返回先关闭 Picker、还焦、保留草稿，Navbar 返回再询问。 |
| P08  | R04 及配置表单轨道全宽，0/100 轨道等宽，短长值与边界键盘实操；带错误组合待补。 |

### 目录的页面模板与通用场景

| 入口 | 浏览器操作与观察 |
|---|---|
| Navbar | 操作无、文字、图标、禁用及等待样例。核对标题、按键可达和回退到目录。 |
| List | 检查静态、分组、远程、搜索、自动与手动分页。真实滚动、下拉刷新、失败重试、首批不能滚动与列表恢复均运行。 |
| Cell Layout | 查看图标、说明、头像、长文本、右值组合及原生 Card。大字模式的通用词中折行列入评审。 |
| Editing & Binding | 操作配置 Switch、Text、只读与禁用行，检查写入与遮罩边界。 |
| Focus & Keyboard | 操作复制、文本 Dialog、选择器和键盘侧滑入口。配置侧滑等价页来源列入待补项。 |
| Skeleton | 浏览器比较六种原生 Skeleton 与最终 Cell 占位，复核请求完成后真实内容替代占位。 |
| Operation Feedback | 操作等待、拒绝、重试及成功，检查禁用范围与 Toast。 |
| Theme & Locale | 从应用设置切换语言和预览主题，验证目录标题、控件和按钮继续本地化。 |

### 十个参考场景

| 场景 | 复验路径 |
|---|---|
| R01 账户资料 | 整行复制、写入次数、撤权和头像回退。 |
| R02 修改昵称 | 两种说明、空值、失焦、键盘焦点、取消、服务失败重试。 |
| R03 注册资料 | 昵称、密码、人数上限、IME、0 与输入错误、长值、字段提示。 |
| R04 音量预设 | 单端和双端键盘、拖动、重合锁定、取消、纵向滚动、失败恢复。 |
| R05 创建房间 | Loading、首错、服务端字段错误、网络拒绝、返回和成功。 |
| R06 房间简介 | 即时和外层草稿、Sheet 尺寸、关闭、失败保留与重试。 |
| R07 通知设置 | 六组十行、真实原生命中、两项独立等待、失败回滚、禁用和只读。 |
| R08 提醒偏好 | ActionSheet 即时选择对照 Picker 确认，值和失败回显。 |
| R09 选择对象 | Checkbox、RadioCell、查询时保留选择、确认、取消及键盘。 |
| R10 成员管理 | 浏览型 SwipeCell、危险确认、撤权收起、键盘动作和返回。 |

[流程交互原图与四种视口](independent-playground-evidence/README.md)

## 待补的明确缺陷和证据

- W07 超宽标签仍换行。SPEC 明确要求收起超出项并保留剩余数。详情入口有待下表的产品决策。
- W46–W48、W51 的配置键盘动作页部分由 Playground 重新组装，未使用全部来源动作的实时状态。手势和键盘仍需共用来源动作及相同权限。在明确来源体验后补回归，记录身份、权限变化和原列表归位。
- F22 旧字段入口已从可见目录移除。旧配置仍可运行，缺少等价单选配置的标量迁移证据。普通页面的具体消费者不在本轮迁移范围。
- 两种目录视口遍历证明可到达及稳态几何。状态台账的 953 项适用状态中，80 项已经链接断言，873 项还缺逐状态证据。系统返回在 Chromium SPA 验证，实体设备的系统返回手势、软键盘、安全区和读屏保留待验证。

## 集中产品评审决策

| 问题 | 本轮观察和需要确认的决策 |
|---|---|
| 窄屏与放大字体的摘要策略 | 320px 英文暗色 200% 多个两列 Cell 仍在词中折行，R01/R03/R07/R09 也有截略。需要确定哪些标题允许换至第二行、哪些业务摘要优先保留整词、是否允许在高倍率用标题上/值下。请对照暗色缩略图及原图。 |
| W07 标签完整信息 | 已确认超宽数量摘要。需确认超过宽度时使用现有成员详情、单独的展开操作，或非交互附加内容。选项还要保留已有 Cell 主动作。 |
| W08/W36 头像预览权限 | 编辑弹层可预览自己选择的临时图。只读行的原头像预览需明确独立权限来源及点击入口。 |
| W48/W51 等价动作页 | 浏览与命令已在目录分别可达。需确认键盘入口用原详情命令页还是无歧义的上下文菜单，以及返回后恢复哪些选择和滚动位置。 |

## 验证与评审状态

| 验证 | 结果 |
|---|---|
| `npm run cdp:e2e -- --workers=5` | 最新 main 基线 151/151，本轮候选 156/156。原独立 Reference 用例继续通过。92 个目录目的地在两种视口均无最近原生 Card 容器的结构或几何异常。 |
| `npm run cdp:test` | 460 通过。CDP 覆盖率门槛保持原值，语句 91.83%，分支 85.70%，函数 93.80%，行 94.79%。 |
| `npm run test:unit -- --run` | 应用总计 763 通过。 |
| `npm run cdp:check`、`npm run cdp:docs:check`、`npm run build` | 架构规则、生成目录、类型检查和构建通过。构建保留既有大 chunk 提示。产物检查未发现独立 Reference 服务器或测试挂载入口。 |
| 聚合验收 | 本轮重跑 CDP 和普通设置相关用例。聚合状态验收仍有证据缺口，未登记为通过。 |

运行应用可使用 `npm run dev`，由应用内设置进入 `/setting/debug/widgets`。评审后再决定视觉基准。本轮停在集中评审。
