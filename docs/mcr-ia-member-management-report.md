# WM-MCR-IA-MEMBERS-02 本机验收报告

## Git 和运行环境

- 分支 feat/mcr-ui-integration。
- 起始提交及当次 fetch 后的远端分支为 6799e81d0e16cc623f8f8f6d5e426091bc040a1f，远端 main 为 788414e584abfef322880cb7a99a5288dd0bf46f。
- 继续实施时工作区已有分支历史更新。最终验收使用的远端跟踪引用为 feat/mcr-ui-integration 8378d020cf09df8e67eba31d7185d6a3dd186229、main 5f3e41497c2500d9ba827a2e2cb10a953ccc336c。
- 验收实现提交为 3581d9212b418505eb7f080a86c0ee136a538ad6。报告另作本地提交。
- macOS arm64、锁定 Node/npm 和浏览器版本、锁文件及 Git SHA-256 见 [环境清单](../artifacts/mcr-ia/2026-12-09T06-37-46.370Z-b2d3a832/environment.json)与 [浏览器清单](../artifacts/mcr-ia/2026-12-09T06-37-46.370Z-b2d3a832/browser-inventory.stdout.log)。

## 交付

配置说明包含路由图、原测试布局断言对照、逐成员资格和批量契约。IA 归属审计对照 132 个位置。SettingsPage 复用现有页面外壳，McrSurface 渲染通用导航和设置控件，surface-controller.ts 管理编辑、共享创建草稿及事务。详情成员列表和独立成员详情使用相同的逐目标授权投影。 [页面树、固定顺序和全部 33 能力归属](mcr-ia-member-management.md)

详情成员列表使用 TDesign Mobile Vue Segmented，默认已加入，其余依次为已邀请、待审批和已封禁。列表按创建者、可信有效权力、本地化名称和 MXID 排序。缺少可信管理员标签时显示实际有效权力。滑动只揭示动作，键盘与鼠标可通过成员详情进入相同确认流程。创建成员页保存邀请草稿，根页一次提交。

邀请使用原 MXID 列表 intent。批量 kick、ban、unban 各自锁定一个 Room 或 Space 和最多 100 个唯一目标。确认令牌与 generation、revision、动作、目标和原因绑定，消费后失效。Mock 逐项校验后计划全部成员 state 写入，发布一次订阅更新。过期和拒绝用例核对零写入。

## 原门禁和新门禁

**MCR_IA_MEMBER_MANAGEMENT_PASS，退出码 0。** 七个 IA 门禁全部通过。验收前后输入指纹均为 699fb5bcac935a187e6259da25a6913cb485daef8d3b5751377511c4d864e60f。

| 检查 | 退出码 | 结果 |
| --- | --- | --- |
| mcr:check | 0 | 锁文件与生成结果一致 |
| mcr-widget:accept | 0 | 原联合门禁七项通过 |
| 原 Core 连续两次 | 0 / 0 | 每次 14 项门禁和 20 项原核心变异 |
| 原 MCR UI | 0 | 10 个门禁，154 项 Vitest，196 项 Chromium/WebKit 用例，144 条 wire 往返 |
| 原三浏览器应用回归 | 0 | 259 项通过，2 项跳过 |
| 原 Widget Gallery 技术验收 | 0 | 343 项通过，2 项跳过，16 组视口/语言/主题和 20 个原生编辑器截图 |
| 生产 PWA 冒烟 | 0 | 1 项通过 |
| IA 独立审计与成员 Service | 0 | 51 项自动测试，132/132 位置，13 个延期位置，32 个最小 ID |
| IA Chromium/WebKit | 0 | 16 项通过，0 项跳过 |
| IA 隔离变异 | 0 | 15 个变异各退出 1 并由目标断言捕获，恢复后的 Vitest 和 Chromium 退出 0 |

MCR UI 聚合覆盖率为行 99.21%、语句 93.88%、函数 97.16% 和分支 90.05%。
产物清单包含 140 张截图、144 条逐操作 wire 附件、4 份 Room/Space 两浏览器批量成功台账和 2 份过期确认零写入台账。批量成功每次增加一个订阅 revision。截图覆盖四根页、各二级页、四段成员状态、真实触摸、多选及确认失败。

原 Chromium、Firefox、WebKit 回归保留两个既有跳过位置。Firefox 和 WebKit 的本地摄像头、麦克风及 MatrixRTC 场景依赖 Chromium 的假设备。IA 专项中的 Chromium 项实际发送触摸拖动，WebKit 项实际使用键盘进入成员详情和操作确认。

## 原始证据

- [最终门禁原子报告](../artifacts/mcr-ia/2026-12-09T06-37-46.370Z-b2d3a832/result.json)记录命令、退出码、持续时间、前后指纹及子报告。
- [Git diff](../artifacts/mcr-ia/2026-12-09T06-37-46.370Z-b2d3a832/git.diff)、[独立 IA oracle](../artifacts/mcr-ia/2026-12-09T06-37-46.370Z-b2d3a832/ia-oracle.json)和 [权限与批量 Vitest JSON](../artifacts/mcr-ia/2026-12-09T06-37-46.370Z-b2d3a832/ia-unit.json)。
- [Chromium/WebKit 专项 JSON](../artifacts/mcr-ia/2026-12-09T06-37-46.370Z-b2d3a832/ia-browser.json)、[浏览器证据与附件 SHA-256](../artifacts/mcr-ia/2026-12-09T06-37-46.370Z-b2d3a832/browser-evidence.json)、[截图与 wire 产物清单](../artifacts/mcr-ia/2026-12-09T06-37-46.370Z-b2d3a832/manifest.json)。
- [隔离变异及恢复哈希](../artifacts/mcr-ia/2026-12-09T06-37-46.370Z-b2d3a832/mutation-ledger.json)。各变异的原始 stdout/stderr 同目录保留。
- [起始沙箱运行](../artifacts/mcr-ia/baseline/mcr-widget.log)与 [起始 SHA 隔离运行](../artifacts/mcr-ia/baseline/isolated-mcr-widget.log)。第一轮的 Chromium Mach bootstrap 权限受限。隔离检出中原联合门禁退出 1，包含 SDK 路径对照和旧浏览器回归失败。旧报告和历史引用保留。前次 Gallery 目录审计拒绝新增通用组件，最终提交精确登记两个组件。继续验收时工作区的冻结视觉基线缺失，从原采集目录恢复 87 个文件，逐项核对 SHA-256 后按原阈值复跑比对。

- [原联合门禁报告](../artifacts/mcr-widget/2026-12-09T06:37:49.839Z-35kSRA/result.json) · SHA-256 36ae4e884c34dfdac791cf9b61ef0f46bab2dacc624d0288c535277c59b00d73
- [Core 第一次原始报告](../artifacts/mcr/2026-12-09T06-37-53.513Z-yVRu4z/acceptance.json) · SHA-256 c60d2f408872701df5b08afbf336d7025d5e183348d38e763ae645b2670d138d
- [Core 第二次原始报告](../artifacts/mcr/2026-12-09T06-38-49.078Z-2RL5eG/acceptance.json) · SHA-256 930541f9974f58b393f36bda9d2c9a85037c29f86422edc31f12945c44997bd6
- [原 MCR UI 报告](../artifacts/mcr-ui/2026-12-09T06:39:42.238Z-HzY8vb/acceptance.json) · SHA-256 01ba7dc86529fe89fab74e930b1f4fa3e1a9e66e1e4f0dd07a583d018439285d
- [原 MCR UI 浏览器 JSON](../artifacts/mcr-ui/2026-12-09T06:39:42.238Z-HzY8vb/browser.json) · SHA-256 c456a366584d42566955ad60f87567bbd26e57363abb903ba0c07024fa937949
- [原 144 操作 wire 台账](../artifacts/mcr-widget/2026-12-09T06:37:49.839Z-35kSRA/browser-wire-ledger.json) · SHA-256 6b4bec6ede3a90d55ff21bdec5b7aa504201cbd33f953902847f7fd5ea3ebb35
- [逐操作页面、目标和 state_key 索引](../artifacts/mcr-ia/2026-12-09T06-37-46.370Z-b2d3a832/browser-wire-index.json) · SHA-256 5bf2ec5f2c6fd89517d2b55b751a2989c87e0342a6eac38776de1213d6f4ffaf
- [原覆盖率摘要](../artifacts/mcr-ui/2026-12-09T06:39:42.238Z-HzY8vb/coverage/coverage-summary.json) · SHA-256 7e8718e60370c59c3ecb4bc570f26f33b98d6d50e291fc5b88df8d4ca4dff05f
- [生产模块图](../artifacts/mcr-ui/2026-12-09T06:39:42.238Z-HzY8vb/module-graph.json) · SHA-256 e1738801d4ff5a8f1cb932b96fd25ac4329bee41ee8a20313b24b9b62f25fdc7
- [原三浏览器应用回归 JSON](../artifacts/mcr-ui/2026-12-09T06:39:42.238Z-HzY8vb/regression.json) · SHA-256 ae6234ce71d70720b5294da017b39cf97dad59720af8ba9a2edcb35e83924691
- [原 Gallery 报告](../artifacts/widget-system-v2/2026-12-09T06-47-25.820Z/result.json) · SHA-256 a2b4fcd90366f4f61c77e26b3555585a927be9de5529f10b207b9c94d91be98a
- [原 Gallery 浏览器 JSON](../artifacts/widget-system-v2/2026-12-09T06-47-25.820Z/playwright.json) · SHA-256 e0d29f78dc1038156421303d56ac8345d14461b05086706be1c7d666be9b1194
- [完整实现相对 SPEC 起始提交的 diff](../artifacts/mcr-ia/2026-12-09T06-37-46.370Z-b2d3a832/implementation-from-spec-baseline.diff) · SHA-256 f4b2843153ba19b756972cc8f7d616c80cc3e0eea7931b2df3fe0d56a5182c9c
- [原冻结 Gallery 基线恢复记录](../artifacts/mcr-ia/2026-12-09T06-37-46.370Z-b2d3a832/baseline-restoration.json) · SHA-256 66ed7c2cc60605283289170a9cd12c8163f340853c8ce40d1142202c2339d2e0

逐操作索引保留原浏览器附件。升级场景的原附件记录替代房间 ID，四个同一实现快照的补采成功 trace 提供源房间 ID。

## 人工验收

产品人工验收仍待维护者确认。此处记录的是本机 macOS Mock 的自动化验证，真实 Homeserver adapter 的跨请求执行结果和部分成功策略属于后续独立契约。
