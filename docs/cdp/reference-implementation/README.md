# WeMatrix CDP 第三阶段参考实现审查

> 历史阶段存档。文中的独立入口、服务器命令和实现路径对应本报告记录的提交。当前评审入口为 WeMatrix 设置 → 调试 → 控件展示。参阅 [集成审查记录](../reference-playground-integration-review.md)。

独立设计审查待进行。本文中的图片是完成修正后的候选证据，冻结基准和配置模型提取待审查通过后再启动。

## 入口与复现

- [参考实现目录](http://127.0.0.1:5186/cdp-reference/) 同时提供十个目标样本和十个原生对照，各自可直接访问。
- 默认中文浅色。英文暗色示例可用 [独立链接](http://127.0.0.1:5186/cdp-reference/?lang=en&theme=dark#/r05)。200% 文字由浏览器测试放大 TDesign 字号、行高 Token，再测布局。
- 独立入口以 Vue Router 管理样本及弹层历史。每个样本拥有自己的草稿、提交和权限逻辑。通用代码限于本地适配器、公共导航、原生字段反馈和几个有明确职责的组合。示例请求只作用于本地虚构数据。复制样本在浏览器内使用剪贴板，测试经可控适配器核对传值。

```sh
npm ci
node node_modules/vite/bin/vite.js --config vite.cdp-reference.config.ts
```

```sh
node node_modules/vue-tsc/bin/vue-tsc.js -p cdp-reference/tsconfig.json --noEmit
node node_modules/@playwright/test/cli.js test --config cdp-reference/tests/playwright.config.ts
```

测试支持自动启动本机服务。证据默认写入 `artifacts/cdp-reference/evidence`。本审查包包含已采集的候选图及对应 JSON。测试保留失败 trace，成功图按视口、语言和主题组织。

## 基线与原生证据

工作树起点为干净的 `main`。远端 `refs/heads/main` 与参考任务书中的 `e8726118e6c97333d1d1670ae04ebdd1474095d1` 相同，差异为空。锁文件与重新安装的依赖都为 TDesign Mobile Vue `1.17.2`。Node `26.15.1`、npm `11.21.3`、Playwright `1.65.1`、Chromium `159.0.8154.6`。安装锁文件 SHA-256 为 `881bcb81c5b2c3a847c6b01df991fe5237541466f0f6c1e6a5a43e8eebdaf0b9`。 [WeMatrix 基线](https://github.com/peterisdev42/WeMatrix/commit/e8726118e6c97333d1d1670ae04ebdd1474095d1)

逐文件读取附件指定的 Demo 实际源码，并与 `1.17.2` 发布提交比对本次使用的 27 个演示文件，内容一致。另核对安装包的类型、props、运行时代码和 CSS。原生对照将 Demo 缩减至相关控件，使用本项目加载的同一 TDesign 包、字体和主题、同一视口及匹配的数据，保留用于对照的原生布局和事件。图像用本地虚构头像。 [附件上游快照](https://github.com/Tencent/tdesign-mobile-vue/tree/bac6d8fe1e401434279e20a3b624b702a11042ae) · [1.17.2 发布提交](https://github.com/Tencent/tdesign-mobile-vue/tree/0b4f11a87117ef032ccb38fde29fcc96b9002d95) · [原生对照组件](../../../cdp-reference/NativeComparison.vue)

| 样本 | 已读取的官方 Demo 路径，均相对于 `src/` | 实际用法 |
|---|---|---|
| R01 | `cell/demos/group.vue`、`avatar/demos/image-avatar.vue` | 原生 Card 留白、箭头语义和 Avatar 属性 |
| R02 | `dialog/demos/input.vue`、`input/demos/base.vue`、`form/demos/base.vue`、`form/demos/rules.vue` | 双按钮 Dialog、无标签 Input、原生 FormItem 反馈 |
| R03 | `input/demos/base.vue`、`input/demos/special.vue`、`input/demos/align.vue`、`form/demos/base.vue` | 原生横向 Input 及失焦、无显隐权限的遮罩 |
| R04 | `slider/demos/range.vue` | 单端与双端原生轨道及 change，再核对锁定版 dragstart、dragend |
| R05 | `navbar/demos/base.vue`、`form/demos/base.vue`、`form/demos/rules.vue`、`button/demos/base.vue`、`picker/demos/base.vue` | Navbar 公共 right、FormItem 反馈、原生提交按钮、子级滚轮 |
| R06 | `textarea/demos/autosize.vue`、`popup/demos/base.vue`、`form/demos/base.vue` | Popup 底部定位、Textarea 自动增高、两层稿值隔离 |
| R07 | `switch/demos/base.vue`、`switch/demos/status.vue` | Switch 双态、等待和禁用样式，目标改用公共 rightIcon 属性 |
| R08 | `action-sheet/demos/list.vue`、`picker/demos/base.vue` | 列表点选与滚轮确认两种生效点 |
| R09 | `checkbox/demos/base.vue`、`checkbox/demos/right.vue`、`checkbox/demos/type.vue`、`radio/demos/base.vue`、`search/demos/base.vue`、`empty/demos/base.vue` | 方形多选、圆形单选、独立搜索及空结果 |
| R10 | `swipe-cell/demos/right.vue`、`swipe-cell/demos/left.vue`、`avatar/demos/image-avatar.vue` | 上游按滑动方向命名，目标向左滑露右侧，实际对照 `left.vue` 的 right 属性 |
| 共用 | `list/demos/base.vue`、`toast/demos/base.vue` | 主 List 与单次简短反馈 |

## 十个样本的操作与结果

表中的写入均为对应测试内本地适配器调用。每项的自动化断言、操作次序、尺寸和反馈事件可从 JSON 及 [样本测试](../../../cdp-reference/tests/samples.spec.ts) 对照。所有样本的独立审查状态均为待审查。

| 样本 | 入口 | 390×844 中文浅色候选证据 | 操作与期望 |
|---|---|---|---|
| R01 Cell · W01/W04/W08 | [进入](http://127.0.0.1:5186/cdp-reference/#/r01) | [原生](evidence/R01/390-zh-light/native.png) · [目标](evidence/R01/390-zh-light/target.png) · [撤权](evidence/R01/390-zh-light/target-revoked.png) · [头像回退](evidence/R01/390-zh-light/target-avatar-fallback.png) · [测量与事件](evidence/R01/390-zh-light/measurements.json) | 点标题、值、图标及 Enter 各一次，Space 发起的第 5 次请求撤权中止。完整 ID 传入适配器，拒绝一次反馈，撤权与空值移除相应节点。 |
| R02 Dialog · W09/P01 | [进入](http://127.0.0.1:5186/cdp-reference/#/r02) | [原生](evidence/R02/390-zh-light/native.png) · [目标](evidence/R02/390-zh-light/target.png) · [有说明](evidence/R02/390-zh-light/target-help.png) · [长错误](evidence/R02/390-zh-light/target-long-error.png) · [拒绝](evidence/R02/390-zh-light/target-failure.png) · [测量与事件](evidence/R02/390-zh-light/measurements.json) | 可见标题一处。改空后失焦出错，修正清除。组合输入 Enter 和取消零写入，失败与重试各一笔。另测请求中 Back 受阻和撤权中止。 |
| R03 Input · F01/F03/F04 | [进入](http://127.0.0.1:5186/cdp-reference/#/r03) | [原生](evidence/R03/390-zh-light/native.png) · [目标](evidence/R03/390-zh-light/target.png) · [长错误](evidence/R03/390-zh-light/target-long-error.png) · [测量与事件](evidence/R03/390-zh-light/measurements.json) | 粘贴长 URL、移到末尾、清空和修正。数字输入保留 0，拒绝小数。密码默认遮罩、无显隐目标。零写入。 |
| R04 Slider · W23/W24/F19/F20/P08 | [进入](http://127.0.0.1:5186/cdp-reference/#/r04) | [原生](evidence/R04/390-zh-light/native.png) · [目标](evidence/R04/390-zh-light/target.png) · [100%](evidence/R04/390-zh-light/target-100.png) · [回滚](evidence/R04/390-zh-light/target-rollback.png) · [范围错误](evidence/R04/390-zh-light/target-range-error.png) · [测量与事件](evidence/R04/390-zh-light/measurements.json) | 拖 20→80，移动中零写入，释放一笔，拒绝回 20。触摸取消、垂直滚动零写入，键盘与触屏端点分别验证。预设稿内改变数值零写入，错误时保存零写入，修正后外层保存一笔。 |
| R05 Form · P02/P07 | [进入](http://127.0.0.1:5186/cdp-reference/#/r05) | [原生](evidence/R05/390-zh-light/native.png) · [目标](evidence/R05/390-zh-light/target.png) · [必填](evidence/R05/390-zh-light/target-required.png) · [等待](evidence/R05/390-zh-light/target-loading.png) · [网络](evidence/R05/390-zh-light/target-network.png) · [业务](evidence/R05/390-zh-light/target-business.png) · [成功](evidence/R05/390-zh-light/target-created.png) · [测量与事件](evidence/R05/390-zh-light/measurements.json) | 必填零写入并定位首错。重名、网络、需说明的业务拒绝、成功各调用一次。等待中按钮自身 Loading，重复点未增请求。拒绝保稿，成功仅导航一次。先返回关 Picker，再返回询问是否放弃草稿。 |
| R06 Textarea · W10/F02/P03 | [进入](http://127.0.0.1:5186/cdp-reference/#/r06) | [原生](evidence/R06/390-zh-light/native.png) · [摘要](evidence/R06/390-zh-light/target-summary.png) · [编辑](evidence/R06/390-zh-light/target.png) · [长错误](evidence/R06/390-zh-light/target-long-error.png) · [测量与事件](evidence/R06/390-zh-light/measurements.json) | 两段换行保留，Enter 换行。简介直接提交失败与重试各一笔。表单确认 B，编辑 C 后取消，外层失败后重试，两次 payload 均为 B。浏览器 Back 只关闭当前 Sheet 并还焦。 |
| R07 Switch · W14/F06 | [进入](http://127.0.0.1:5186/cdp-reference/#/r07) | [原生](evidence/R07/390-zh-light/native.png) · [目标](evidence/R07/390-zh-light/target.png) · [失败与重试](evidence/R07/390-zh-light/target-retry.png) · [测量与事件](evidence/R07/390-zh-light/measurements.json) | 六组十行，两笔真实未决同步。点说明零写入，未决时再次点击零新增，失败仅回滚当前行。最后一组试两次，先失败后成功。R05 的 Form Switch 只进入外层 payload。 |
| R08 Picker · W18/W19/F10 | [进入](http://127.0.0.1:5186/cdp-reference/#/r08) | [原生](evidence/R08/390-zh-light/native.png) · [目标](evidence/R08/390-zh-light/target.png) · [ActionSheet](evidence/R08/390-zh-light/target-action-sheet.png) · [滚轮](evidence/R08/390-zh-light/target-picker.png) · [测量与事件](evidence/R08/390-zh-light/measurements.json) | ActionSheet 取消和禁用零写入，有效项即生效，失败回滚。Picker 触摸暂选后取消零写入，使用键盘选择并确认后写一笔。插入选项仍定位稳定 ID，移除选中项时禁止静默确认。表单组合见 R05。 |
| R09 Checkbox · W15/F07/P05 | [进入](http://127.0.0.1:5186/cdp-reference/#/r09) | [原生](evidence/R09/390-zh-light/native.png) · [目标](evidence/R09/390-zh-light/target.png) · [多选](evidence/R09/390-zh-light/target-multiple.png) · [圆形单选](evidence/R09/390-zh-light/target-single.png) · [测量与事件](evidence/R09/390-zh-light/measurements.json) | 点标题、说明、图形和 Space，各一笔，false 保留。跨搜索保持多选临时值，Back 不写并还焦。重复选中单选保持该值，多选首次确认失败保留选项，重试成功。单选右上确认一笔。 |
| R10 SwipeCell · W45/P06 | [进入](http://127.0.0.1:5186/cdp-reference/#/r10) | [原生](evidence/R10/390-zh-light/native.png) · [目标](evidence/R10/390-zh-light/target.png) · [滑开](evidence/R10/390-zh-light/target-open.png) · [危险确认](evidence/R10/390-zh-light/target-confirm.png) · [测量与事件](evidence/R10/390-zh-light/measurements.json) · [真实浏览器触屏滚动](evidence/R10/390-zh-scroll/measurements.json) | 两行左滑一次只打开一行，滚动收起，滑动不导航。点浏览行进入详情，键盘可走同等操作。取消零写入，失败保留记录，未决撤权中止，最后确认才移除本地记录。 |

## 三项回归的测量

- **标题与留白，D10/D11/D45。** Dialog 只渲染一个可见 heading，输入命名为“昵称”。锁定版 Input 在没有 label 时仍渲染空前缀，目标移除其布局占用，保持 Dialog 原生内容边界。390 宽时无说明错误文本与输入都从 x=63.5 开始。查看 [320 长错误](evidence/R02/320-zh-light/target.png) 和 [430 长错误](evidence/R02/430-zh-light/target.png)。
- **错误和恢复，D13/D14/D15/D28/D29。** 页面、Dialog、Sheet 原生 FormItem 错误均为 12px、`rgb(213, 73, 65)` 和正常行高。390 宽时错误起点与本字段编辑区分别对齐在页面 x≈178.39、Dialog x=63.5、Sheet x=32。原生 Form 基础 Demo 错误距原生 Input 底部 4px，目标在 Cell 底部保留单次原生 Cell 留白，再接 FormItem 原生 4px 间距。R05 的按钮等待、失败、焦点与请求序列可在 JSON 中逐条检查。查看 [320 页面错误](evidence/R05/320-zh-light/target.png)、[430 页面错误](evidence/R05/430-zh-light/target.png) 和 [320 Sheet 错误](evidence/R06/320-zh-light/target.png)。
- **轨道几何，D33/D45。** 320、390、430 宽的整行 Cell 内容区与 Slider 容器两侧对齐，左右偏差均为 0 CSS px。容器宽度依次为 256、326、366 px，绘制轨道依次为 224、294、334 px，保留与同宽原生 Slider 一致的两端各 16 px 内缩。9%、100% 和双端说明的行内测量覆盖 320、430，390 补测拖动、回滚和表单错误。查看 [320 测量](evidence/R04/320-zh-light/measurements.json)、[390 测量](evidence/R04/390-zh-light/measurements.json)、[触摸端点](evidence/R04/390-zh-touch/measurements.json) 和 [430 测量](evidence/R04/430-zh-light/measurements.json)。

## Props、Slot 与实测差异

| 决策 | 实现与证据 | 影响和替换条件 |
|---|---|---|
| D06/D11/D14/D45 | CellGroup.title/theme 与 Cell.title/description/note/arrow/rightIcon 优先。Cell note 公共属性传原生 Input、Avatar，Switch 用 rightIcon，Navbar right 传原生 Button。Form 与 Cell 默认子内容保留原生组合。 | 原生 Form 样式会给底层 Cell `padding: 0`，隔离样本恢复 Cell Token 和原生同组分隔。锁定版 FormItem 的自动 blur/change 会清掉外部写入的错误，提交规则隔离该覆盖，显示仍由原生 FormItem。升级后若内层 Cell 和外部错误有公共支持，可删对应覆盖。 |
| D11/D12/D24/D45 | R03 无显隐权的密码字段使用原生 HTML password 输入，人数上限用原生文本输入加 `inputmode=numeric`。两者只在 Cell 的默认子区组合。 | TDesign `type=password` 会强制添加眼睛，换用原生输入避免短暂泄露能力。使用文本输入可先保留负号或小数等编辑态，再由 FormItem 校验，避免浏览器将非法数字折叠为空值。待公开属性能锁定显隐能力及保留编辑态后复核。 |
| D02/D33/D45 | Slider 保留 title 和 note 属性。Cell description 具名 Slot 只承载说明与整宽轨道，CSS Grid 让描述/轨道跨全行。 | 锁定版无法用文案属性组合提供独立轨道行。原生 Slider 的 `dragend` 同时接收 touchend 和 touchcancel，按实际事件类型回滚。横纵向判定只给浏览器保留滚动，位置、步长和端点仍由原生 Slider 计算。键盘和读屏值补在真实原生 thumb 上。版本提供对应的公开布局和键盘语义后移除适配。 |
| D15/D21/D23/D45 | 顶部 Sheet 按钮只在 Popup 默认子区，Picker 保留原生 toolbar，无重复确认条。Navbar 在大字时按两侧内容给原生标题留位。 | Picker 1.17.2 滚轮点选靠 touch 事件，确认取消在 DOM 为 div，补可聚焦及键盘激活。Picker 确认公共属性仅支持布尔或字符串，未决时隐藏确认并显示原生等待。升级后优先用原生字符串本地化、原生键盘和加载能力。 |
| D24/D37/D45 | SwipeCell.right 用公开 TNode 承载一颗原生危险操作 Button，默认内容用 content 属性。Checkbox 和 Radio 图形通过 rightIcon 进入 Cell，整行承载唯一语义。 | 原生 SwipeCell 数组操作渲染 div，采用 Button 保留键盘交互。撤权直接退回普通 Cell。Checkbox/Radio 本身在行内只负责绘制，禁用、只读、选择权限由外行承载。 |
| D08/D39/D46/D47 | 构建完全隔离的演示入口与可控测试依赖，使用 Vue Router 和原生浏览器 history 复现返回。 | 现有生产规则仍保留旧 Dialog 字段标题、Switch slot 和 Slider 组合。第三阶段单独验证新方案，生产规则、注册、目录、路由和现有快照均保持原状。 |

## 门禁和剩余审查

| 命令 | 退出码与结果 |
|---|---|
| `npm ci --offline --no-audit --no-fund` | 0，按锁文件安装 |
| `npm run type-check`、参考实现独立 vue-tsc | 0 |
| `npm run build` | 0，Vite 仍报告应用主 chunk 超过 500 kB |
| `npm run build-only -- --sourcemap` | 0，检索 dist 的 HTML、JS、source map，均无参考入口、样本源码或测试适配器标识 |
| `npm run cdp:check` | 0，生产边界和导入门禁通过 |
| `npm run cdp:test` | 0，447/447 |
| `npm run cdp:docs:check` | 0，生产目录和覆盖文档校验通过 |
| `npm run cdp:e2e -- --workers=4` | 0，110/110。默认沙箱禁用本机端口，允许监听后复跑通过 |
| 参考实现专用 Playwright | 0，17/17，最终采集 9.0 秒 |
| `npm run build:release` | 1，项目发布门禁需要维护者提供 `WEMATRIX_SOURCE_URL` 和 `WEMATRIX_RELEASE_APPROVAL`，并要求干净提交。正式 release 排除检查待发布证据与提交具备后执行。上方生产构建 source map 核对已完成。 |

- Chromium 覆盖 320×568、390×844、430×932、英文暗色和 200% Token 放大。英文大字 Navbar 标题在空间不足时省略，右侧操作保持可操作，完整名称仍在 DOM。 [英文大字 R05](evidence/R05/390-en-dark-200/target.png)
- 实际设备上的触摸手感、系统返回键、软键盘、安全区、物理输入法及读屏播报待独立审查。已验证的是 Chromium 触摸事件、真实浏览器滚动、浏览器历史、键盘输入、可访问名称和合成组合事件。Sheet 使用原生 Popup 支持的取消、遮罩与历史返回，锁定版 Popup 无原生下滑关闭接口。
- 审查时复做 R02 有说明和长错误、R04 滑动中和触摸取消、R05 从未决到拒绝和重试、R06 外层草稿、R08 的两种生效时机，以及 R10 的滚动收起与撤权。保留不同视口的候选图，审查者确认后再选基准。
