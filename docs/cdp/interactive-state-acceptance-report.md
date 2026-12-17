# CDP 交互状态覆盖验收报告

> Historical reference. The [unified CDP UI Composition and Playground Demo SPEC](CDP-UI-Composition-and-Playground-Demo-SPEC.md) governs current composition and Playground acceptance. The original material is retained below.


专项验收结果为 `CDP_INTERACTIVE_STATE_ACCEPTANCE_PASS`。

实施基线为 `054d141b96256b848dde244bfa9e722be16cef27`。开发直接在 `main` 进行。首次检查时远端 `main` 与基线一致，工作树干净。验收运行前后输入指纹一致，为 `c6ce0e28e4b09171370bfe176e0831086d880b129dfddd35d8116fb121e98050`。 [基线调查](interactive-state-baseline.md) · [发布 SHA 与远端核对回执](../../artifacts/cdp/interactive-state/publish-receipt.json)

## 阶段结果

| 阶段 | 状态 | 证据 |
|---|---|---|
| R0 基线 | 通过 | 7 类、32 家族、51 个 Widget、24 个 FormField 均已逐项盘点。基线单测 357 项通过。头像相对 Cell 中心偏 3 px，超过原验收的 1 px。 |
| R1 状态契约 | 通过 | 独立的 Widget 和 FormField 适用性记录与家族演示定义，通过类型检查和归属单测。Calendar 未选值约定经用户批准，记录于专项 SPEC v1.0.1。 |
| R2 生产行为 | 通过专项验证 | 组件和 Chromium 断言覆盖真实等待、重复拦截、错误后同草稿重试、旧绑定中止、表单约束、Calendar 空态和禁用日期、上传约束和坏图回退。 |
| R3 演示 | 通过专项验证 | 家族控制器、表单分组、动作、选择与边界场景通过真实 Registry 路径。Chromium 操作已有家族及全部注册类型。 |
| R4 矩阵 | 通过 | 810 个适用配对均有演示及断言引用。严格矩阵检查通过。 |
| R5 回归及 Git | 通过 | 最终工作树完成整套验收，CDP G0–G5 全部通过。 |

## 覆盖

独立矩阵记录 810 个适用配对、810 个演示导航引用、810 个自动断言引用、810 个生产路径引用和 3348 个带理由的 N/A。逐家族和 FormField 分组记录见生成矩阵。Duration 的选项合同没有禁用属性，单文件上传和头像上传的原生选择器只允许选择一个文件，三项均在矩阵给出 N/A 理由。 [逐状态矩阵](playground-coverage.md#interactive-state-coverage)

## 实施和证据

- 原生 Cell 连接真实操作 pending，显示 Loading 并提供 `aria-busy`。旧绑定的延迟结果无法写入同 ID 的新绑定。Text 和 Textarea 保留失败前的草稿，错误可关联到具体字段。
- Avatar 修正了已复现的居中偏差。图片失败使用已配置的文本，真实图片请求可在加载期间显示原生 Loading。锁定版 TDesign 的原生 Calendar 会自动预选日期，适配器隐藏默认选中，并在用户选出有效日期或完整日期段之前锁定确认。纯时间仍以 00:00–23:59 自然边界验收。
- 家族演示通过已注册的 ActionSheet、Switch 和 Action 控制器切换实际配置或释放本地延迟 Promise。FormField 分组可切换可用性。截图沿用现有捕获路径。生产 Registry 和公开类型保留原有种类，设置与 MCR 源码保持基线范围。
- 键盘验证覆盖 Calendar 日期与组选择、取消恢复入口焦点、全部五个 SwipeCell 的等价菜单，以及 Slider 键盘与拖动。不可用操作测试覆盖点击和 Enter，禁用日期可被辅助技术识别。
- 本地模拟弹窗可预设拒绝下一次操作，失败后在原弹窗内保留草稿并直接重试。表单分组独立提供真实字段校验和提交控制，数值字段按配置校验边界，表单滑杆按可用宽度渲染。
- Form 保留复合初值的引用，避免初始数组和日期区间被错误判定为未保存草稿。后台提交锁定真实 FormItem，失败后的重试使用原草稿。
- MCR IA 和 MCR Widget 采集完整 diff 时明确使用 16 MiB 缓冲区。已有基线 diff 为 1,095,024 字节，超出 Node 的默认 1 MiB，首轮 IA01 报出 `spawnSync git ENOBUFS`。此修复限于证据采集。

## 命令结果

| 命令 | 结果 |
|---|---|
| `npm run cdp:check`、`npm run cdp:test`、`npm run cdp:docs:check`（基线） | 通过，357 项 CDP 单测。 |
| 基线 Chromium 头像专项 | 失败，实测 3 px。 |
| `npm run cdp:check`、`npm run cdp:test`（开发验证） | 通过，410 项 CDP 单测。 |
| Chromium 针对 Form 选择器、Swipe 手势、Calendar 未选、弹窗写入、Upload 和 Form 提交 | 6 项通过。 |
| 首轮 `npm run cdp:accept` | 62 项 Playground、7 项 Settings、713 项应用单测、应用 E2E、MCR 单测和 MCR UI 单测及 E2E 通过。MCR IA 因 `ENOBUFS` 中断，两个子验收未运行。 |
| 后续 `npm run cdp:test` | 458 项通过。 |
| 第二轮 `npm run cdp:accept` | G0–G4 通过，MCR UI 浏览器回归通过。MCR 子验收完整采集证据后报告仓库级 CDP `oxlint` 错误。相关断言和规则保留，写法已修正。 |
| 临时验证副本 | 461 项单测和 81 项 Playground、Settings Chromium 通过，之后的字段、原生边界、上传和 SwipeCell 补测通过。 |
| `npm run cdp:docs:check -- --require-interactive` | 严格矩阵检查通过。 |
| 最终候选静态检查 | CDP 架构、Oxlint、Prettier 通过。ESLint 记录 0 错误、132 条警告。 |
| 日期时间 Chromium 稳定性复验 | Widget 和 FormField 两组边界场景分别运行四轮，共 8 项通过。 |
| 应用语音 Chromium 复验 | 一轮完整应用套件中 114 项通过，现有语音用例因两次录音共用字节计数而提前结束第二次录音。测试改为仅等待本轮原生 MediaRecorder 数据，并明确还原键盘焦点。相机、录音、通话串行专项 3 轮通过。 |
| 最终 `WEMATRIX_E2E_PORT=5200 npm run cdp:accept` | `CDP_ACCEPTANCE_PASS`。461 项 CDP 单测、764 项应用单测、83 项 Playground、7 项 Settings、115 项应用 Chromium 通过。MCR 单测 73 项、MCR UI 单测 154 项、MCR UI E2E 与 IA、Widget、UI 三个子验收全部通过。 |

CDP 语句、分支、函数和行覆盖率依次为 91.74%、86.29%、94.81% 和 94.29%。最终回归于 2026-12-17 09:37:43 至 10:06:35（北京时间）运行。 [完整命令结果与附件目录](../../artifacts/cdp/acceptance/2026-12-17T01-37-43.983Z-PsqHvZ/report.json)

[基线实测日志](../../artifacts/cdp/interactive-state/baseline) · [开发验证和 Chromium 附件](../../artifacts/cdp/interactive-state/development)
