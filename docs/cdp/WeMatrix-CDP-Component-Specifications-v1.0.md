# WeMatrix CDP · 控件组合与交互规格 v1.0

2026-12-23 · 第二阶段 · 与同包 WeMatrix-CDP-Design-System-v1.0.md 配套使用

**本文件定义预期结果。** W01–W51、F01–F24 覆盖历史注册项。P01–P08 补足跨控件组合。编号只进入规格、测试和证据，不显示给用户。下文给出的样例数据、测试容差与实现顺序是工程建议。布局、交互、权限与保存语义遵循设计系统。尚未建立实测视觉基准。

目录、分隔线、Skeleton 及 Navbar 示例以[第五轮整改 SPEC](WeMatrix-CDP-Product-Review-Round-5-SPEC.md)为准。其余规则继续遵循[第四轮整改 SPEC](WeMatrix-CDP-Product-Review-Round-4-SPEC.md)和仍有效的[第三轮整改规则](WeMatrix-CDP-Product-Review-Round-3-SPEC.md)为准。

## 1. 固定依据与变更边界

- WeMatrix [main 快照](https://github.com/peterisdev42/WeMatrix/commit/e8726118e6c97333d1d1670ae04ebdd1474095d1)。比对 [Widget](https://github.com/peterisdev42/WeMatrix/blob/e8726118e6c97333d1d1670ae04ebdd1474095d1/src/cdp/widget/registry.ts)、[FormField](https://github.com/peterisdev42/WeMatrix/blob/e8726118e6c97333d1d1670ae04ebdd1474095d1/src/cdp/form/catalog.ts)、[派生目录](https://github.com/peterisdev42/WeMatrix/blob/e8726118e6c97333d1d1670ae04ebdd1474095d1/docs/cdp/widget-catalog.md)、[设置配置](https://github.com/peterisdev42/WeMatrix/blob/e8726118e6c97333d1d1670ae04ebdd1474095d1/src/cdp/pages/settings/config.ts)。开始实现时重新比对，不得覆盖新增能力。
- [项目依赖锁](https://github.com/peterisdev42/WeMatrix/blob/e8726118e6c97333d1d1670ae04ebdd1474095d1/package-lock.json) 使用 tdesign-mobile-vue 1.17.2。[官方移动 Demo](https://tdesign.tencent.com/mobile-vue/mobile.html#/) 对应研究入口为 [上游 develop 快照](https://github.com/Tencent/tdesign-mobile-vue/tree/bac6d8fe1e401434279e20a3b624b702a11042ae)，该提交发布 1.17.3。文中源码链接用固定提交。线上部署版本未核实。组件签名与事件必须在项目实际安装版本核对。
- 旧 [WidgetRow](https://github.com/peterisdev42/WeMatrix/blob/e8726118e6c97333d1d1670ae04ebdd1474095d1/src/cdp/widget/CdpWidgetRow.vue) 和 [FormField](https://github.com/peterisdev42/WeMatrix/blob/e8726118e6c97333d1d1670ae04ebdd1474095d1/src/cdp/form/CdpFormField.vue) 对 description、note 和摘要分别决策。参考样本应在同一视口检查两条路径。旧 [DirectControl](https://github.com/peterisdev42/WeMatrix/blob/e8726118e6c97333d1d1670ae04ebdd1474095d1/src/cdp/widget/CdpDirectControl.vue) 自行计算半星并访问 Slider 内部节点，基准从原生手势开始，不继承这些补丁。[旧示例](https://github.com/peterisdev42/WeMatrix/blob/e8726118e6c97333d1d1670ae04ebdd1474095d1/src/cdp/pages/playground/control-showcases.ts) 里的测试提交入口不作为产品布局依据。
- 不为历史 kind 数量保留错误语义。下表“保留”指保留能力，内部结构可重写。旧字段列表仅供迁移核对，禁止把它复制成第二份生产注册表。若旧 AGENTS 或 SPEC 与本设计冲突，列出对应条款，隔离参考实现，不在本阶段改生产约束或削弱门禁。

## 2. 组合规则

### 2.1 容器与宽度 · D01–D15、D40–D45

页面为 Navbar、可选 Search、可选顶部 Segmented、主 List。Navbar 与 Search 共用全宽容器。所有业务行都在原生 theme="card" CellGroup 内，普通 Cell 或浏览场景的 SwipeCell 包 Cell。标题优先使用 CellGroup.title。Dialog 与 Sheet 编辑行在本层有自己的 Card。已有原生操作栏、滚轮和系统选择器不再套重复容器。

**每个区域只有一个布局负责人。** CellGroup 管组间距和边界，Cell 管行内左右留白，FormItem 管校验，Input 管文字和光标。采用原生属性默认值，空数据不渲染空节点。真实内容只在一个位置声明。避免 FormItem 与 Cell 同时给输入加一层水平内边距。用同主题、同视口、同字号的原生行对照测量，不能只看 CSS 声明。

| 模式 | 左区 | 右区 | 下方区域 | 不合法组合 |
|---|---|---|---|---|
| 信息 | 标题及可选说明 | 值、状态或 Avatar | 按需长文 | 假箭头、假点击 |
| 入口 | 标题及说明 | 摘要和单个箭头或操作图标 | 错误归 FormItem | 图标和箭头并存，标题重复 |
| 就地 | 标题及说明 | 完整控件 | 需要时字段错误 | 父行与子控件重复操作 |
| 双行调节 | 首行标题 | 首行实时数值 | 说明、全宽轨道 | note 跨行占宽，外置第二个 Cell |
| 表单单行 | 唯一可见 Label | 可收缩的无边框编辑区 | 说明与错误各一份 | 因 URL 长而改纵排 |
| 弹层单字段 | 无重复标题和空标签栏 | 编辑区独占可用宽度 | 说明、错误按需 | Dialog 标题、Cell 标题、Input.label 同义重复 |

分隔线只区分相邻的可见业务行。折叠面板展开时保留 header 与内容的内部边界，面板末端仅在后面还有业务行时显示 inset 分隔。Skeleton 初载和加载后的 Card 均遵循此规则。

左标题与右内容之间保留原生标题和值的间距。先预留固定控件和操作图标，再分配文本宽度。文本区允许收缩，标题与摘要单行省略，说明和错误完整换行。输入聚焦时水平滚动，失焦仅缩略展示。无障碍名称保留完整语义。组内危险操作独立靠后。无字段时整组消失。

[Cell 属性](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cell/props.ts) 和 [Navbar 属性](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/navbar/props.ts) 提供属性优先的检查入口。先省略多余属性，再用 title、description、note、arrow 等，必要时用公开函数型内容属性承载真实控件。函数不对业务开放。例外 slot 需证明属性无法满足，记录缺口和同宽间距对照。Navbar 右侧禁止 slot。禁止通过返回任意大段 DOM 的函数规避审查。

### 2.2 全部条目继承的状态与验收 · D17–D39

| 情况 | 必须观察的行为 |
|---|---|
| 隐藏、禁用、只读 | 隐藏不占位。禁用可解释。只读保留可读值。移除不可兑现的箭头、操作图标、手势与焦点。复制、预览、辅助操作独立判权 |
| 加载 | 远程读使用对应控件 Card 内的 Skeleton，加载完成在原位显示真实 Cell。刷新保留旧值。写入仅锁定相关操作。切页后迟到响应不得改新实例 |
| 直接修改 | 记录已保存值 S 和预览 V。有效操作即时显示 V，完成后一笔写入，成功更新 S，失败恢复 S。V 等于 S 时零请求。确认型编辑失败保留可修正草稿 |
| 弹层 | 打开复制当前值。暂选不写。遮罩、允许的下滑、取消、系统返回只关闭最上层并还焦。确认期间防重入。危险操作不乐观执行 |
| 表单 | 本地草稿 D 和弹层副本 T 独立。子确认 T→D，外层提交 D→业务。取消不污染原始值。外层未改直接返回，有改动询问放弃。独立选择页返回直接丢弃临时值 |
| 空值 | 按需“请选择”“请输入”。可选非交互内容可留空。false、0 和空集合分开处理。日期空值按契约 |
| 反馈 | 字段错误只在 FormItem。网络或普通失败单次 Toast。需要详细解释或用户决定的业务错误 Dialog。已有 Dialog 时按设计系统在本层解释，保留输入。成功默认静默，复制例外 |
| 触屏与键盘 | 点标题、说明、控件和图标分别计数。Tab 顺序正确，Enter 或空格触发符合语义的一次操作。滚动不误触。放大文字不遮盖操作区 |

每个可编辑样本都需验证正常、无变化、权限限制、失败恢复和重复操作。只读展示不构造保存异常。按动作实际能力选取状态，不生成无意义笛卡尔积。下列每个编号均继承本节，条目中的专项断言额外执行。

## 3. Widget 逐项规格

### 信息与浏览

#### W01 · readonly · 账户 ID

保留。官方参考 [cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cell/demos/group.vue)。原值类型 string，原提交点 none。

- **组合**　标题左、短值右，无箭头。可选空值留白，不把 0 显示为空。
- **验证**　切换短值、空值和 80 字符 ID，检查缩略与完整无障碍名称。点击无导航。

#### W02 · readonly-multiline · 房间公告

保留。官方参考 [cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cell/demos/group.vue)。原值类型 string，原提交点 none。

- **组合**　标题下方全宽正文，保留段落，说明与正文各出现一次。
- **验证**　两段中文和连续英文 URL 可换行，不横滚。篇幅需折叠时使用下一种组合。

#### W03 · readonly-collapse · 查看完整规则

保留。官方参考 [collapse](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/collapse/demos/base.vue)。原值类型 CollapseValue，原提交点 none。

- **组合**　原生 CollapsePanel 的标题 Cell 作为唯一开合入口。卡片内展开全文，无第二个标题或导航箭头。
- **验证**　初始收起，开合两次，键盘可操作，展开不写业务，不改变 SPA 历史。

#### W04 · copy-text · Matrix ID

保留。官方参考 [cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cell/demos/group.vue)。原值类型 string，原提交点 action。

- **组合**　右侧摘要与复制图标，整行只有一个复制动作。无能力时只留可读值。
- **验证**　分别点标题、摘要、图标，各复制一次完整原值。拒绝访问仅一次 Toast，无复制权限时零调用。

#### W05 · secret · 敏感标识

保留。官方参考 [cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cell/demos/group.vue)。原值类型 string，原提交点 toggle-view。

- **组合**　默认遮罩，眼睛只在允许时存在，点击图标切换本地可见性，原行无操作。
- **验证**　点标题不泄露。撤权、离开及重置立即遮罩。用虚构值，隐藏态的可读名称不含明文。

#### W06 · status · 设备在线状态

保留。官方参考 [badge](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/badge/demos/base.vue)。原值类型 StatusValue，原提交点 none。

- **组合**　文字和 Badge 同源，可在标题旁或右侧，不能两处同时出现。
- **验证**　在线、离线、未知均有文字。切换状态不残留旧点，未知不能伪装成离线。

#### W07 · tag · 成员角色

保留。官方参考 [tag](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/tag/demos/type.vue)。原值类型 TagValue 或 readonly TagValue[]，原提交点 none。

- **组合**　短角色紧随标题或尾部，普通值保持文本。多项超宽显示可容纳项及剩余数，完整信息在详情。
- **验证**　无标签不留缝。测试长名称加三个角色，数目正确、不遮盖可用操作。

#### W08 · avatar · 账户头像

保留。官方参考 [avatar](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/avatar/demos/image-avatar.vue)。原值类型 AvatarValue，原提交点 none。

- **组合**　成员头像在左。已有左图标时移右。状态 Badge 附着头像。纯展示无箭头。
- **验证**　有效图、加载失败、无图、带状态四例。仅配置预览能力时头像可点，失败用稳定占位。

### 文本编辑

#### W09 · text · 修改昵称

保留。官方参考 [input](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/input/demos/base.vue) · [dialog](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/dialog/demos/input.vue) · [form](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/form/demos/base.vue)。原值类型 string，原提交点 confirm。

- **组合**　设置摘要整行进入单字段 Dialog，标题唯一，输入全宽。有说明与无说明各一例。
- **验证**　空串必填失败，中文组合输入不中途确认，修正后错误消失，取消不变。确认网络失败保留输入。

#### W10 · textarea · 房间简介

保留。官方参考 [textarea](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/textarea/demos/autosize.vue) · [popup](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/popup/demos/base.vue) · [form](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/form/demos/base.vue)。原值类型 string，原提交点 confirm。

- **组合**　入口只显示单行摘要。Sheet 顶部取消、标题、确定，内容区无标题 Cell，文本保留换行。
- **验证**　首行为空时取首个非空行作摘要，完整值不裁剪。换行不提交，超长提示，取消丢弃副本，失败不关闭。

#### W11 · password · 修改密码

保留。官方参考 [input](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/input/demos/base.vue) · [dialog](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/dialog/demos/input.vue)。原值类型 string，原提交点 confirm。

- **组合**　摘要不展示密码或长度。Dialog 输入默认遮罩。可编辑字段允许揭示，显式禁止时移除眼睛。
- **验证**　无权限时眼睛完全消失。切换显隐保留光标，关闭重开无旧明文。若原生强制显示眼睛，先复现再做最小适配。

#### W12 · number · 人数上限

保留。官方参考 [input](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/input/demos/base.vue) · [dialog](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/dialog/demos/input.vue)。原值类型 number 或 null，原提交点 confirm。

- **组合**　摘要本地化，编辑传原始数值。允许输入过程出现负号或小数点，按约束校验。
- **验证**　空值与 0 分离，测试上下界、超界、粘贴非法字符和小数精度。提交不得产生 NaN。

### 直接操作

#### W13 · stepper · 预览行数

调整。官方参考 [stepper](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/stepper/demos/base.vue)。原值类型 number，原提交点 change。

- **组合**　右侧原生 Stepper，保留按钮完整宽度。连续操作实时显示，合并为最终提交。
- **验证**　从 3 连点至 6 只写 6，退回 3 不写。上下限按钮正确禁用，失败恢复 3。离页不得静默丢失待提交值。

#### W14 · switch · 消息提醒

保留。官方参考 [switch](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/switch/demos/base.vue)。原值类型 boolean，原提交点 change。

- **组合**　右侧原生 Switch 优先 rightIcon 属性。仅开关响应。标题不随开关值改变。
- **验证**　同时展示开关两态、带说明、真等待开关两态、禁用两态、只读两态、失败重试，共六组十行。失败回滚且兄弟行不变。

#### W15 · checkbox · 同时通知其他设备

调整。官方参考 [checkbox](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/checkbox/demos/base.vue)。原值类型 boolean，原提交点 change。

- **组合**　方形原生 Checkbox，点击整行切换，外层和控件不得各切换一次。
- **验证**　分别点图形、标题、说明并按空格。每次只变一次。禁用和只读零写入。

### 选项与视图

#### W16 · radio-group · 选择默认设备

收窄。官方参考 [radio](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/radio/demos/base.vue)。原值类型 scalar，原提交点 confirm。

- **组合**　需要展示当前选项并在确认后保存时使用 RadioGroup。ActionSheet 用于即时生效的单项或命令。每个 RadioCell 一行，共卡。
- **验证**　点行互斥，重复点当前项不清空。弹层取消还原，页内直接更新。独立页须右上确认。

#### W17 · checkbox-group · 通知事件类型

保留。官方参考 [checkbox](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/checkbox/demos/base.vue)。原值类型 scalar[]，原提交点 confirm。

- **组合**　同组 CheckboxCell 整行多选。弹层用确认和取消，页内直接更新。
- **验证**　空集、选两项、取消一项、已有禁用项，数组无重复。搜索后先前选择仍在。

#### W18 · action-sheet · 通知级别

首选。官方参考 [action-sheet](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/action-sheet/demos/list.vue)。原值类型 scalar，原提交点 select。

- **组合**　短且清晰的互斥项。入口行显示当前名称和箭头，点选即生效，无二次确定。
- **验证**　当前项、其他项、禁用项、取消。选同值不写，拒绝回滚。输入是稳定 ID，摘要是名称。

#### W19 · picker · 提醒间隔

保留。官方参考 [picker](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/picker/demos/base.vue)。原值类型 scalar[]，原提交点 confirm。

- **组合**　较多有序值用底部滚轮，原生操作栏。打开定位当前值，支持既有多列。
- **验证**　滚动只改预览，取消不写，确认一次。选项刷新按稳定值重定位，失效值禁止静默选择首项。

#### W20 · cascader · 选择地区

保留。官方参考 [cascader](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cascader/demos/base.vue)。原值类型 scalar[]，原提交点 confirm。

- **组合**　多级联动路径。入口显示本地化路径，完成合法末级才生效。
- **验证**　已选路径回显，父项切换清除旧子项，半路径退出零写入，延迟请求不得覆盖新分支。

#### W21 · tree-select · 选择空间节点

保留。官方参考 [tree-select](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/tree-select/demos/base.vue)。原值类型 scalar[]，原提交点 confirm。

- **组合**　保留树的分支浏览。弹层底部明确确认，展开与选中分离。
- **验证**　只展开不提交。禁用节点、可选父节点、叶节点按数据约束验证，确认回传稳定路径。

#### W22 · segmented · 成员状态

移出字段。官方参考 [segmented](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/segmented/demos/block.vue)。原值类型 scalar，原提交点 change。

- **组合**　在 Navbar 与可选 Search 下方切换页面视图，再进入 Card List。颜色 Sheet 中可切换编辑模式。Widget 和 FormField 的旧 kind 由公共校验拒绝。用 RadioGroup 保留标量和原始配置语义。Form 内确认仅更新草稿。
- **验证**　切换刷新相应列表，无保存、无新历史。切回恢复必要状态，旧请求不能覆盖新页签。

### 数值与颜色

#### W23 · slider · 媒体音量

调整。官方参考 [slider](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/slider/demos/range.vue)。原值类型 number，原提交点 drag-end。

- **组合**　第一行标题与实时百分比，说明可选，下行全宽。只在轨道区域操作。
- **验证**　0、9、100 三值及长说明测量两端。拖动预览，松手一次，触摸取消回原值，纵向滚动不误写。

#### W24 · range-slider · 提醒范围

调整。官方参考 [slider](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/slider/demos/range.vue)。原值类型 [number, number]，原提交点 drag-end。

- **组合**　双端共享下行整宽，首行摘要显示有序端点及单位，读屏区分两端。
- **验证**　拖两端，触边、相等或最小间隔按约束处理。取消还原两个值，确认数组为新副本，数值位数不改变宽度。

#### W25 · rate · 体验评分

保留。官方参考 [rate](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/rate/demos/base.vue)。原值类型 number，原提交点 change。

- **组合**　右侧原生星级，不另加分数。保留整星、允许半星时的原生行为。
- **验证**　整星、半星、最大星、滑过列表。一次完成只提交最终值，禁止自行计算星星坐标和阻断纵向滚动。

#### W26 · color-picker · 强调色

保留。官方参考 [color-picker](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/color-picker/demos/use-popup.vue)。原值类型 color string，原提交点 confirm。

- **组合**　入口色块配可读颜色值，底部呈现完整调色板、数值与 HEX 三种视图和同一组确认按钮。固定色使用可选色块的 RadioGroup。
- **验证**　改色取消回原值，确认合法格式。明暗模式中色块边界可辨，无效输入阻止提交。

### 日期时间

#### W27 · calendar · 日历选日

保留。官方参考 [calendar](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/calendar/demos/base.vue)。原值类型 YYYY-MM-DD，原提交点 confirm。

- **组合**　单日 Calendar，未选为空字符串。默认以原生月份导航浏览，入口按本地日期显示。
- **验证**　最早、最晚、不可选日及空初值，取消不写。日期往返不因时区偏一天。

#### W28 · date-range · 起止日期

保留。官方参考 [calendar](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/calendar/demos/base.vue)。原值类型 DateRange，原提交点 confirm。

- **组合**　范围 Calendar，两个空端点表示未选。右侧摘要可缩略。
- **验证**　仅选起点不得提交。跨月、反向选择、边界、重开回显，结果必须完整有序。

#### W29 · date-picker · 选择日期

保留。官方参考 [date-time-picker](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/date-time-picker/demos/year-month-date.vue)。原值类型 YYYY-MM-DD，原提交点 confirm。

- **组合**　日期滚轮显示年月日，确认才同步，保留日历日期语义。
- **验证**　闰日、月末换月、边界及取消。校验提交日期有效并可原样回显。

#### W30 · time-picker · 免打扰开始时间

保留。官方参考 [date-time-picker](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/date-time-picker/demos/year-month-date.vue)。原值类型 HH:mm，原提交点 confirm。

- **组合**　只选时间，入口和滚轮精度一致，不引入日期字段。
- **验证**　零点、末端时间、步长边界和前导零。确认后重开定位正确。

#### W31 · datetime-picker · 定时提醒

保留。官方参考 [date-time-picker](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/date-time-picker/demos/year-month-date.vue)。原值类型 YYYY-MM-DD HH:mm，原提交点 confirm。

- **组合**　日期和时间组合滚轮。依据原业务时区约定展示，禁止隐式转 UTC。
- **验证**　跨午夜、月底、闰日及既有时区转换，显示与回传值可逆，取消不改原值。

#### W32 · duration · 静音时长

保留。官方参考 [picker](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/picker/demos/base.vue)。原值类型 milliseconds 或 null，原提交点 confirm。

- **组合**　数量和单位两列，业务值沿用毫秒或 null，展示本地化单位。
- **验证**　30 分钟与 1 小时换算，空值和零分开，禁止超范围和重复换算。

### 文件媒体

#### W33 · file-picker · 选择本地文件

保留。官方参考 [cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cell/demos/group.vue)。原值类型 File 或 null，原提交点 choose-file。

- **组合**　整行触发系统文件选择，摘要为文件名。系统 input 为内部实现，不能弹两次。
- **验证**　取消保留旧文件，同文件再次选择可处理。仅选取不上传，类型不符保留合法值。

#### W34 · file-upload · 上传附件

保留。官方参考 [upload](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/upload/demos/base.vue)。原值类型 File[0..1]，原提交点 confirm。

- **组合**　单文件从整行打开系统选择器。多文件从整行打开 Sheet，原生 Upload 在 Card Cell 内维护队列，确认后提交。
- **验证**　替换、移除、大小和类型拒绝、取消、失败重试。确认前无业务上传。

#### W35 · image-upload · 上传图片

保留。官方参考 [upload](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/upload/demos/base.vue) · [image-viewer](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/image-viewer/demos/base.vue)。原值类型 File[]，原提交点 confirm。

- **组合**　入口显示数量。单图通过系统选择器提交有效图片。多图 Sheet 内缩略图、预览与移除分开，确认后提交。
- **验证**　上限、超限、删除中间图、预览返回只关预览、失败保留队列。卸载释放预览 URL。

#### W36 · avatar-upload · 修改头像

保留。官方参考 [upload](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/upload/demos/base.vue) · [avatar](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/avatar/demos/image-avatar.vue)。原值类型 File 或 null，原提交点 confirm。

- **组合**　整行触发单图系统选择器。上传成功后更新头像，取消或失败保留旧头像。
- **验证**　拒绝非法图、取消、确认失败、成功回显。无编辑权隐藏箭头，单独授权时才可预览。

### 导航与命令

#### W37 · navigation · 账户设置

保留。官方参考 [cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cell/demos/group.vue)。原值类型 target，原提交点 action。

- **组合**　标题与可选摘要加箭头，整行进入 SPA 目标。账户入口可含头像。
- **验证**　双击只入栈一次。返回恢复位置，无权限移除导航暗示。

#### W38 · external-link · 查看项目主页

保留。官方参考 [cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cell/demos/group.vue)。原值类型 HTTP(S) URL，原提交点 action。

- **组合**　右侧外链图标，合法地址整行打开一次，不同时显示内部箭头。
- **验证**　仅允许已校验的 HTTP(S)。非法地址拒绝，不可用无图标，禁止嵌套可点击元素。

#### W39 · action · 刷新设备

保留。官方参考 [cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cell/demos/group.vue)。原值类型 action ID，原提交点 action。

- **组合**　动词表明直接命令，无导航箭头。仅该行忙态。
- **验证**　连点一次请求，成功更新原处，普通失败 Toast 后可重试。

#### W40 · action-menu · 更多管理操作

保留。官方参考 [action-sheet](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/action-sheet/demos/list.vue)。原值类型 actions，原提交点 select。

- **组合**　入口打开命令列表，无当前值。与保存单选值的 ActionSheet 分开。
- **验证**　取消不执行，禁用项不派发，危险项先收起菜单再确认。

#### W41 · confirm-action · 退出登录

保留。官方参考 [dialog](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/dialog/demos/input.vue)。原值类型 action ID，原提交点 confirm。

- **组合**　整行打开确认 Dialog，说明影响，按钮使用具体动词。
- **验证**　取消、返回零请求。确认一次，失败保留可恢复上下文。

#### W42 · danger-action · 删除记录

保留。官方参考 [dialog](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/dialog/demos/input.vue)。原值类型 action ID，原提交点 confirm。

- **组合**　靠后独立成组，危险语义与文案并用。严重不可逆操作进加强确认页。
- **验证**　点行和滑动均不能直接删除。取消无副作用，重复确认只执行一次，不做乐观删除。

#### W43 · download · 下载附件

保留。官方参考 [cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cell/demos/group.vue)。原值类型 action ID，原提交点 action。

- **组合**　整行下载，右侧下载图标，不额外叠加箭头。
- **验证**　不可用无图标。失败恢复可点击，防止重复下载，清理临时 URL。

#### W44 · share · 分享邀请

保留。官方参考 [cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cell/demos/group.vue)。原值类型 action ID，原提交点 action。

- **组合**　整行触发系统分享，能力和数据可用时显示图标。
- **验证**　用户取消静默。无系统能力时仅使用已定义回退，禁止隐式复制敏感值。

### 滑动行

#### W45 · swipe-navigation · 设备列表

限制复用。官方参考 [swipe-cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/swipe-cell/demos/right.vue)。原值类型 target + actions，原提交点 action。

- **组合**　仅浏览型设备行可滑，主行进入详情，辅助命令露在右侧。
- **验证**　滑动不导航，收起后点主体进入一次。无可用操作退回普通 Cell。

#### W46 · swipe-avatar · 成员列表

限制复用。官方参考 [swipe-cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/swipe-cell/demos/right.vue) · [avatar](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/avatar/demos/image-avatar.vue)。原值类型 avatar + target + actions，原提交点 action。

- **组合**　头像、姓名、说明为浏览内容，点击详情，辅助管理需独立权限。
- **验证**　滑开第二行时第一行关闭，移除成员先确认，头像不产生第二次导航。

#### W47 · swipe-status · 邀请记录

限制复用。官方参考 [swipe-cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/swipe-cell/demos/right.vue) · [badge](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/badge/demos/base.vue)。原值类型 StatusValue + actions，原提交点 action。

- **组合**　状态文字与 Badge 为浏览内容，允许独立撤销命令。
- **验证**　失去权限立即收起并撤销命中区。失败仍保留原状态。

#### W48 · swipe-action · 记录操作

按语义拆分。官方参考 [swipe-cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/swipe-cell/demos/right.vue)。原值类型 action ID + actions，原提交点 action。

- **组合**　浏览记录可保留侧滑快捷操作。若主要任务是执行命令则改普通 Action Cell。
- **验证**　分别构造两种来源，确认命令型无侧滑，浏览型侧键不触发主行。

### 复合表单

#### W49 · form-dialog · 表单 Sheet 兼容入口

收窄。官方参考 [dialog](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/dialog/demos/input.vue) · [form](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/form/demos/base.vue)。原值类型 FormConfig，原提交点 form-submit。

- **组合**　旧配置打开默认半屏的 Form Sheet。拖动手柄或使用键盘在半屏和全屏之间切换。字段与独立表单页共用 FormItem 和原生 Card Cell。单字段使用专用编辑器。
- **验证**　首错定位、取消清稿、拒绝保稿、重复提交去重，不连续套业务弹窗。

#### W50 · form-page · 创建房间

保留。官方参考 [navbar](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/navbar/demos/base.vue) · [form](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/form/demos/base.vue)。原值类型 FormConfig + target，原提交点 form-submit。

- **组合**　入口整行导航。独立页按语义分卡，右上创建或保存。
- **验证**　未改返回，修改后放弃确认，服务端字段错误定位，网络失败恢复按钮，成功只导航一次。

#### W51 · swipe-form-page · 成员资料

按语义拆分。官方参考 [swipe-cell](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/swipe-cell/demos/right.vue) · [form](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/form/demos/base.vue)。原值类型 FormConfig + actions，原提交点 form-submit。

- **组合**　仅当主行是浏览记录时允许滑动并打开管理页。纯编辑入口改 form-page。
- **验证**　滑动命令不打开表单，点击主行进入一次，返回恢复滚动和列表状态。

## 4. FormField 逐项差异

每一项统一采用真实 Form → 卡片组 → FormItem → Cell → 控件或选择入口。弹层编辑区单独成组，不嵌套 HTML form。与同名 W 条目共享布局、选项和交互，下面的草稿规则覆盖独立 Widget 的业务提交。每项独立验证确认、取消、重置、外层失败后再提交，以及序列化结果。F22 为负向迁移用例。

| 编号与旧字段 | 参照 | 表单组合 | 必测结果 |
|---|---|---|---|
| F01 · text | W09 | 左标题右 Input，含说明和无说明。不得再开编辑 Dialog | 粘贴长 URL，失焦缩略后重聚焦仍可编辑末尾。空串必填、超长、服务端重名均只在本字段报错 |
| F02 · textarea | W10 | 单行摘要入口 → Sheet 内独立临时值，外层不嵌套 HTML form | 依次确认 B、编辑 C 后取消、外层提交，最终只收到 B。未打开 Sheet 时外层校验仍能定位入口 |
| F03 · password | W11 | 直接遮罩输入，默认提供可访问的显隐按钮，显式禁止时移除 | 同一表单两密码字段分别切换，光标稳定。两次不一致只在确认字段提示，退出清稿 |
| F04 · number | W12 | 右侧数字输入，键盘类型跟随精度 | 测试空转必填错误，0 保留，非法值不可提交，最终 payload 为 number |
| F05 · stepper | W13 | 右侧步进，初值来自表单 | 连续增减只改本地数字。输入未失焦就点保存仍提交最后合法值 |
| F06 · switch | W14 | 右侧原生开关，只点开关 | 初始开与关、禁用、只读。提交过程中由外层 Button Loading，不给全部开关注入 loading |
| F07 · checkbox | W15 | 方形勾选，整行切换 | false 是合法布尔值。仅“必须同意”这类规则要求 true，不将 false 统一视为未填写 |
| F08 · radio-group | W16 | 需比较时原地或弹层展示圆形单选行 | 选 B 再取消保留 A，确认 B 只改稿。简单互斥值优先由 ActionSheet 编辑同一标量 |
| F09 · checkbox-group | W17 | 方形多选，初值复制为独立数组 | 勾选后取消无引用泄漏，清空可选集合提交空数组。必选集合为空定位本组 |
| F10 · picker | W19 | 有序值摘要 → 原生滚轮 | 变动列后取消不改稿。确认后数组保留标量类型，重开定位，不以标签或索引代替值 |
| F11 · cascader | W20 | 联动末级完成后写路径 | 切换父级过程中保存不可提交残缺路径。取消还原，重置清理派生选项 |
| F12 · tree-select | W21 | 浏览树与确认分离 | 展开无修改标记。确认有效路径才标脏，重开定位已选节点 |
| F13 · calendar | W27 | 单日入口与弹层 | 清空还原空字符串，日期上下限校验归对应字段。提交不加时分秒 |
| F14 · date-range | W28 | 范围入口，起止在同一字段 | 初值双空，只有起点不写，完整区间提交 start 和 end，重置无共享引用 |
| F15 · date-picker | W29 | 日期滚轮 | 测试月份天数变化，保存 YYYY-MM-DD。取消不产生自动修正 |
| F16 · time-picker | W30 | 时间滚轮 | 00:00 不能丢失，结果为 HH:mm，取消无脏标记 |
| F17 · datetime-picker | W31 | 日期时间滚轮 | 跨日后确认结果 YYYY-MM-DD HH:mm，外层失败保留显示 |
| F18 · color-picker | W26 | 颜色摘要与预览 | 弹层暂选不改变原始主题。取消还原，确认后只提交约定字符串 |
| F19 · slider | W23 | 上方标题值，下方全宽轨道 | 拖动实时预览，结束只改草稿。提交时取最终值，重置恢复轨道与文本 |
| F20 · range-slider | W24 | 独立双端预览 | 预览数组不与初值共享，取消恢复两个端点，最终有序且类型为数字 |
| F21 · rate | W25 | 右侧原生评分 | 试半星、整星与禁用，资格由控件约束决定。保存单一数值，不附加展示文本 |
| F22 · segmented | W22 | 历史编号。将业务标量显式迁移到 RadioGroup，视图切换移到页面顶部。保留旧地址的原地替换 | 检查原标量值和校验不丢失。视图切换不出现在 payload，不能将旧标量误改为数组 |
| F23 · upload | W34 | Cell 内原生 Upload，autoUpload=false，文件列表归草稿 | 数量、大小、类型拒绝，删除重选与预览释放。仅外层确认触发上传，失败允许重试且不重复成功项 |
| F24 · readonly | W01 | 表单中的只读值，标题左值右 | 键盘不可改，不生成伪修改。序列化遵循原业务契约，不能信任客户端改写的只读值 |

行内密码使用原生 Card 轨道。常规单行与同组文本输入对齐，眼睛图标 24px，独立原生 Button 命中区至少 44×44px 且完整位于本行。字号、说明和校验按内容增高。Dialog 保持单字段留白。

## 5. 跨控件场景

| 编号 | 组合与操作 | 通过条件 |
|---|---|---|
| P01 | 修改昵称 Dialog，有说明和无说明各一例。输入空值、修正、模拟拒绝、重试 | 一个可见标题，零重复 Label，输入有可读名称，错误只一处，失败保留稿值 |
| P02 | 创建页横向 Input + 数字 + Switch + 右上创建 | 初始无错，输入变化防抖校验，失焦立即校验，提交定位首错，最新结果通过后清除。有效提交 Button Loading，失败恢复可点击且不导航 |
| P03 | Sheet 编辑简介，普通页与 Form 各一例 | 普通页确认一次写入。表单仅外层保存才写。取消、遮罩、系统返回只丢当前副本 |
| P04 | 顶部 Segmented + 独立 Search + 多个 List 块 | 查询隔离，延迟响应不串页，分页触底不重复。刷新失败在块首重试并保留数据，分页失败在块尾使用原游标。当前结果耗尽且所有可见块为空时显示唯一全页 Empty。混合列表使用紧凑状态 |
| P05 | 独立单选和多选页面，Navbar 确认 | RadioCell 或 CheckboxCell 整行选中。跨页筛选不丢已选。即使单选也不自动返回。取消零写入 |
| P06 | 成员 SwipeCell → 快捷操作或更多 ActionSheet → 危险确认 | 仅浏览行允许滑动，命令不冒泡，操作撤权立即生效，确认只执行一次。键盘可到达等价操作 |
| P07 | 表单中打开选择器再系统返回，随后页面返回 | 首次仅关顶层，二次仅在外层已改时询问。Navbar 与系统返回共用已有 SPA 栈 |
| P08 | 原生 Card 与 CDP 对照，Slider 与 RangeSlider 切换短长数值、加说明、带错误 | 轨道容器独占内容宽度，端点保留原生安全区，错误在下方。改变右值宽度不改变轨道几何 |

## 6. 官方参考索引与采用边界

下列均为研究过的示例路径。示例用于核对控件结构与事件，项目约束额外规定 Card、数据所有权及验收。部分业务组合没有同名官方 Demo，引用最接近的原生基础组件。

| 组件 | 源码 | 采用边界 |
|---|---|---|
| cell | [src/cell/demos/group.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cell/demos/group.vue) | 原生 Card 分组与属性 |
| switch | [src/switch/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/switch/demos/base.vue) | 右侧原生开关，先验属性 |
| slider | [src/slider/demos/range.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/slider/demos/range.vue) | 原生双端滑块与范围值，另验整行宽度 |
| form | [src/form/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/form/demos/base.vue) | 表单规则与提交，消除重复标签 |
| input | [src/input/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/input/demos/base.vue) | 原生输入，字段名只归一处 |
| textarea | [src/textarea/demos/autosize.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/textarea/demos/autosize.vue) | 自动增高，限制在 Sheet 可用区 |
| rate | [src/rate/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/rate/demos/base.vue) | 原生星级手势，保留右区 |
| picker | [src/picker/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/picker/demos/base.vue) | 原生滚轮与取消确认 |
| radio | [src/radio/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/radio/demos/base.vue) | 互斥关系，行级激活去重 |
| checkbox | [src/checkbox/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/checkbox/demos/base.vue) | 复选组值，方形勾选 |
| stepper | [src/stepper/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/stepper/demos/base.vue) | 数值步进，提交合并由适配器承担 |
| calendar | [src/calendar/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/calendar/demos/base.vue) | 单日和范围以契约为准 |
| date-time-picker | [src/date-time-picker/demos/year-month-date.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/date-time-picker/demos/year-month-date.vue) | 日期滚轮，时间格式按业务 |
| cascader | [src/cascader/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/cascader/demos/base.vue) | 层级完成事件 |
| tree-select | [src/tree-select/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/tree-select/demos/base.vue) | 树分支和选中分离 |
| action-sheet | [src/action-sheet/demos/list.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/action-sheet/demos/list.vue) | 采用列表式命令或简单单选 |
| color-picker | [src/color-picker/demos/use-popup.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/color-picker/demos/use-popup.vue) | 弹层预览，仅确认落值 |
| upload | [src/upload/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/upload/demos/base.vue) | 本地选择与文件列表，禁真实上传 |
| swipe-cell | [src/swipe-cell/demos/right.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/swipe-cell/demos/right.vue) | 右侧操作区域与手势 |
| dialog | [src/dialog/demos/input.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/dialog/demos/input.vue) | 单字段输入，标题不重复 |
| popup | [src/popup/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/popup/demos/base.vue) | 弹层开关，编辑 Sheet 加确认语义 |
| collapse | [src/collapse/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/collapse/demos/base.vue) | 原生面板标题，不重复包 Cell |
| avatar | [src/avatar/demos/image-avatar.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/avatar/demos/image-avatar.vue) | 图片与回退 |
| tag | [src/tag/demos/type.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/tag/demos/type.vue) | 角色标签 |
| badge | [src/badge/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/badge/demos/base.vue) | 数量与状态 |
| button | [src/button/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/button/demos/base.vue) | 确认按钮和等待状态 |
| navbar | [src/navbar/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/navbar/demos/base.vue) | 原生导航，右侧禁 slot |
| segmented | [src/segmented/demos/block.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/segmented/demos/block.vue) | 只切换页面视图 |
| list | [src/list/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/list/demos/base.vue) | 列表追加与重试 |
| skeleton | [src/skeleton/demos/cell-group.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/skeleton/demos/cell-group.vue) | 按真实行结构占位 |
| search | [src/search/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/search/demos/base.vue) | 独立搜索 |
| empty | [src/empty/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/empty/demos/base.vue) | 空结果呈现 |
| toast | [src/toast/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/toast/demos/base.vue) | 短时反馈 |
| message | [src/message/demos/theme.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/message/demos/theme.vue) | 持续状态提示 |
| image-viewer | [src/image-viewer/demos/base.vue](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/image-viewer/demos/base.vue) | 预览返回只关顶层 |

进一步核对 [Slider 事件](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/slider/props.ts)、[FormItem](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/form/form-item-props.ts)、[Switch 等待状态](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/switch/demos/status.vue) 和 [表单校验](https://github.com/Tencent/tdesign-mobile-vue/blob/bac6d8fe1e401434279e20a3b624b702a11042ae/src/form/demos/rules.vue)。若锁定版本与上游有差异，以安装包演示和实际 DOM 为准。

## 7. 逐项交付记录

每个合法组合至少保留一条可复验记录。记录编号、上下文、数据、官方对照链接、实际组件树、每个 Label 的归属、props 和 slot 例外、点击与键盘目标、请求次数、草稿前后值、各区域尺寸、截图路径、测试名、结果、未验证项和审查人。记录状态使用待实现、通过、失败、阻塞、不适用并附原因。不得将本规格的条目数当通过数。首批范围见参考实现任务书。
