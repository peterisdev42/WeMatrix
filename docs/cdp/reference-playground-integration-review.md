# CDP Playground 集成审查记录

评审入口为 WeMatrix **设置 → 调试 → 控件展示**（`/setting/debug/widgets`）。在仓库执行 `npm ci` 和 `npm run dev`，使用正常应用会话进入。基线为本地与远端都已核对的 `main d9ffd69201b2317a7b3a2d55da864e9d5e00fb7c`。TDesign Mobile Vue 使用锁定的 1.17.2。

- [执行规格](WeMatrix-CDP-Reference-Playground-Integration-SPEC.md)
- [能力与路径](reference-integration-evidence/coverage.md)
- [候选图、原图与本轮测量](reference-integration-evidence/README.md)
- [历史测试迁移映射](reference-integration-evidence/migrated-tests.md)

## 实现与责任边界

- 原设置入口、路由名、访问检查和调试通知场景沿用 SPA。十条工作流程由同一目录的业务标题进入。分类仍在目录内展开。弹层和选择页通过现有路由的查询状态保留编辑实例。List 示例继续使用独立返回层级。
- `src/cdp/components` 增加可独立挂载的 Navbar Action、Navbar View、TextField、AccessibleDialog、SwitchRow、SliderRow 和 SegmentedBar。样例适配器持有各自草稿、模拟结果与取消信号。配置类型继续接受已有记录，旧 Segmented 字段书签进入成员状态浏览详情。
- 独立 Reference 的入口、路由、Vite 配置和测试服务器已退役。原生对照使用正式 CDP Playwright 配置，同一 Vite 服务内经测试拦截挂载。源码中的控制器连接仅由 CDP Playwright 的 `cdp-test` 开发模式开启。
- 既有配置渲染路径继续使用 `CdpFieldInput`、`CdpTextDialog`、`CdpDirectControl` 和 `CdpSwipeCell`。既有 Navbar 接入共享提交按钮，单行和多行编辑接入同一键盘焦点提示。其他渲染路径的对接由后续设计评审决定。

## B01–B06

| 验收项 | 证据和判定 |
|---|---|
| B01 | R05 创建按钮在提交前后沿用原生 Button。检测文案可见性、单个 Loading、按钮矩形和标题中心，重复触摸、点击和键盘只派发一笔。失败后恢复草稿，服务端字段错误、业务拒绝与成功分开复验。 |
| B02–B04 | R02 自动聚焦、R03 昵称／密码／数字、R09 Search 与 R06 Sheet 分别验证了触摸和键盘反馈。Tab 用字段容器提示。R03/R05 比较实际占位字体和跨行校验，清空后还焦。 |
| B05 | 390×844 中文浅色与 320×568 英文暗色 200% 从实际目录遍历，每次检查业务 Cell 最近的原生 Card。R01–R10 另外覆盖筛选、临时编辑、详情、滑动、成功结果及已有弹层用例。P04 核对分页错误后追加的业务行。遮挡、按压和全部 Teleport 组合的逐状态几何证据仍有缺口。 |
| B06 | 原 36 条用例迁入正式 CDP Playwright。替换旧输入本体固定轮廓断言，添加负样本覆盖并排 Loading 文案、通栏、输入蓝框和缺失键盘焦点，保留旧逻辑与尺寸回归。 |

## 开放式复查

| 观察 | 修正与复核 |
|---|---|
| 320 英文暗色 200% 的控件详情顶部仅看见 Reset examples，当前控件标题消失。 | 常规示例的重置使用原生 Navbar 右侧图标，保留原有动作名称。对照初次审查图与重采后的同一控件。 |
| 首次目录采集进入部分异步流程后，截图仍是正在退场的目录。 | 等待当前流程根节点及业务行，确认目录已退场，随后采集。成员状态等待真实设备列表加载，Skeleton 单独保留。 |
| 独立审读发现同一应用切换语言后，新进入的流程仍沿用首次懒加载时的翻译。 | 翻译标签延迟读取，具体选项和示例初值随流程创建。 |
| 320 英文 200% 下成员 Segmented 选项被裁切，原生条目也缺少键盘入口。 | 保留原生 Segmented，添加可访问的 Tab 语义、方向键和横向滚动。在分页用例中验证筛选按视图隔离。 |
| 单字段 Dialog 去掉重复字段名后，原生 Cell 同时省略 Description，随后用实拍发现说明和输入仍挤在同一行。 | 在单字段输入区域保留独立说明，使用纵向布局。复核可访问名称、宽度、位置与原生 Card 包裹。 |
| 聚合门禁的构建移除了原生对照隐式生成的 Radio 类型，导致工作树暂时出现生成差异。 | 测试挂载显式导入 Radio。浏览器对照与正式构建复验后，生成类型可保持一致。 |
| 构建产物扫描发现旧 Copy 样例仍直接读测试控制器，并尝试写系统剪贴板。 | 从样例移除全局测试引用与剪贴板副作用。虚构 ID 经会话内模拟适配器记录完整值和结果。 |

## 待集中产品评审

目录、稳态截图和现有交互回归已经形成候选。生成的[覆盖报告](playground-coverage.md)继续区分可到达、已链接断言和待证据状态。目前历史模型列出 953 项适用状态，其中 71 项有对应断言，882 项待证据。页面到达和截图只证明渲染，不能代表每项组合均已交互验收。

本轮仍需补齐 W13 连点合并及离页处理、W15 独立 Widget 详情的整行命中与 Form 对照、W48/W51 语义拆分的独立回归，以及 B05 全部弹层、按压、裁切和分隔线的可追溯证据。320 英文 200% 下个别长摘要仍有折字，需要在集中设计评审中核对截断和内容可读性。实体设备的软键盘、系统返回、安全区与读屏未实测。候选图供集中评审，视觉基准待评审决策。

## 验证命令与门禁结果

| 命令 | 结果 |
|---|---|
| `npm ci`、`npm run cdp:docs`、`npm run cdp:docs:check`、`npm run cdp:check` | 退出码 0。架构规则、锁定依赖与目录生成检查通过。 |
| `npm run cdp:test` | 457 项通过，含共享控件独立宿主测试。同一 CDP 覆盖率命令在原始基线和本轮最终单测分别通过，最终语句 90.81%、分支 85.05%、函数 92.7%、行 93.65%。 |
| `npm run cdp:e2e -- --list` | 发现 151 项。原独立应用 36 项全部发现并通过。 |
| `npm run cdp:e2e -- --workers=6` | 最终同一轮执行 151 项，151 项通过。包含紧凑 Form 同一字段的长短标题几何比较。保存了[逐用例浏览器结果](reference-integration-evidence/browser-run.json)。 |
| `npm run test:unit -- --run` | 全应用回归 760 项通过，退出码 0。 |
| `npm run type-check`、`npm run build` | 正常构建通过。在产物中扫描不到独立应用地址、测试控制器、原生对照挂载标记。构建保留原有大 chunk 提示。 |
| `npm run cdp:accept` | 在集成提交 `3f42eabd7f2a088bb6d4c0a41e5c6af0ecee7fd2` 上复跑。退出码 1，`CDP_ACCEPTANCE_NOT_RUN`。G0–G4 通过，G5 未通过。单测覆盖率、普通应用回归和既有 MCR 浏览器子项均通过。状态断言仍缺 882 项。MCR IA 子项捕获二进制 diff 时触发 16 MiB 缓冲区上限，退出码 2。原始基线的同一 diff 已有 19,213,341 字节。参见[聚合门禁记录](reference-integration-evidence/acceptance-gates.json)。 |
| `npm run build:release` | 退出码 1。许可证检查和类型检查通过。公开发行配置缺少 `WEMATRIX_SOURCE_URL` 和 `WEMATRIX_RELEASE_APPROVAL`，发布态构建图未验证。 |
| `git diff --check` | 无空白错误。 |
