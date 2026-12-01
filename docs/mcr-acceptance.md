# Matrix Capability Registry 开发与验收报告

- [验收总览](#acceptance-overview)
- [开发报告](#development)
- [第 1 次完整验收](#acceptance-run-1)
- [第 2 次完整验收](#acceptance-run-2)
- [第 3 次完整验收](#acceptance-run-3)
- [第 4 次完整验收](#acceptance-run-4)
- [用例与变异执行证据](#test-evidence)
- [全局待审核来源](#global-pending)

<a name="acceptance-overview"></a>

## 验收总览

在独立分支 `feat/matrix-capability-registry` 基于 `44787fc` 实施。本地环境为 macOS arm64、Node v26.14.0、npm 11.21.3、TypeScript 6.0.3，使用锁定的 `matrix-js-sdk 45.2.0` 声明。比对锁文件确认已有依赖版本与实施前一致。新增锁定开发依赖为 Vitest V8 覆盖率提供器和 CI 静态检查所需的 YAML 解析器。

### 无人值守验收

初次验收连续通过两次。归档时发现三条 SDK 命名空间记录含工作区绝对路径，规范化命名后使用同一入口连续复验两次。时间为 Asia/Shanghai。

| 次数 | 开始 | 完成 | 结果与退出码 | 门禁 | 本次报告 |
| --- | --- | --- | --- | --- | --- |
| 1 | 2026-12-01T14:46:04+08:00 | 2026-12-01T14:46:44+08:00 | PASS / 0 | 15/15 | [第 1 次验收报告](#acceptance-run-1) |
| 2 | 2026-12-01T14:47:12+08:00 | 2026-12-01T14:47:55+08:00 | PASS / 0 | 15/15 | [第 2 次验收报告](#acceptance-run-2) |
| 3 | 2026-12-01T17:26:22+08:00 | 2026-12-01T17:27:03+08:00 | PASS / 0 | 15/15 | [第 3 次验收报告](#acceptance-run-3) |
| 4 | 2026-12-01T17:27:03+08:00 | 2026-12-01T17:27:44+08:00 | PASS / 0 | 15/15 | [第 4 次验收报告](#acceptance-run-4) |

最终两次的生成产物、审核基线、锁文件、测试和待审清单一致。每次验收都比较两个独立目录的生成结果，并核对受保护输入。原始报告保留在本地 `artifacts/mcr/`。

| 最终 SHA-256 | 值 |
| --- | --- |
| generated | `7f1327d6d1a3c369e3f35e09634714c60e39da3392dd91448ef83cd211885277` |
| lockfile | `50d9cde24b0c9a58868ce5f45a3dd0ebd70302979e20a71091790ded3f0099da` |
| reviewedBaseline | `e808234b79a34c97687db41543b134729e60788b5db430264d3a0bc4d3fbf562` |

- 每次 MCR 测试 65 项通过，0 失败，0 跳过。覆盖 EX/RG/RT/MUT 共 54 个必测 ID，实际记录 20 条变异执行证据。
- 每次现有应用回归 135 项通过。类型检查、生产构建、全仓 Oxlint、ESLint、Prettier、运行时依赖边界和工作流静态检查均通过。
- 最终自有关键路径覆盖率为行 99.04%、语句 99.25%、函数 100%、分支 97.01%。
- 另执行 `npm run check:licensing` 与 `node --test scripts/licensing.test.mts`，许可证检查及 3 项测试通过。全部用例及变异结果见 [测试证据](#test-evidence)。

### 交付与范围

- SDK 自动发现、规范化 Base、声明证据、诊断、精简运行时索引、审核差异、来源处置和版本化协议补充。
- 通用 Registry、黑白名单、明确 Surface 选择、当前状态读取与创建、更新、独立操作的描述符、权限与版本规则、Room/Space 离线 Mock 契约。
- `room.create`、`room.detail`、`space.create`、`space.detail` 的语义清单。试点来源已处置 246/246，最小语义能力已映射 32/32。
- 本地与 CI 共用验收入口。PR 和 main 更新触发 Linux 工作流，并上传验收证据。远端工作流尚未运行。
- 现有许可证组件仅调整 SFC 区块顺序，模板、脚本和样式内容与实施前逐块比对相同。自动导入插件的声明输出移到 `node_modules/.tmp/`，以稳定通过全仓格式检查。现有页面沿用原实现，真实 Matrix Service 与页面消费接入属于后续阶段。

### 待审核和延期

SDK 库存 1420 项，另有 10 项固定的协议补充。全局待审核 1184 项，其中公开 API 450 项、类型 587 项、枚举值 90 项、事件 55 项、字段 2 项。逐项 ID、原因和来源定位见 [全局待审核来源](#global-pending)。试点待审 0 项，基线结构差异 0 项。

延期操作为媒体上传、第三方邀请、消息保留、消息置顶和房间举报。复杂类型的 opaque 记录、全局类型诊断和可选 SDK 入口的解析说明见 [生成诊断](../src/mcr/generated/sdk-diagnostics.json)。试点覆盖率对应离线描述符与契约范围。未通过的本地验收项目为 0。

维护和接入说明见 [操作手册](../scripts/mcr/README.md)、[运行时 AGENTS.md](../src/mcr/AGENTS.md) 与 [工具链 AGENTS.md](../scripts/mcr/AGENTS.md)。

实现和调试记录见 [开发报告](#development)。每次验收的原始 JSON 和日志保留在本地 `artifacts/mcr/`。

<a name="development"></a>

## 开发报告

MCR 在 `feat/matrix-capability-registry` 分支从 `44787fc` 开始开发。交付范围为基于现有 SDK 声明的能力库存、Room/Space 四场景和离线 Mock 契约。真实 Matrix Service 和页面接入属于后续阶段。

### 实现

| 模块 | 已交付内容 |
| --- | --- |
| SDK 声明发现 | 按应用的 TypeScript 解析配置读取已安装的 `matrix-js-sdk 45.2.0`。索引公开导出、类型、字段、枚举、事件和方法重载，记录来源、结构指纹及诊断 |
| Registry | 建立来源与稳定语义能力的多对多映射，校验来源处置、产品策略、Surface、枚举选项、国际化和操作契约 |
| Room/Space | 提供 `room.create`、`room.detail`、`space.create`、`space.detail` 的 headless 描述符，区分创建 draft、读取、更新、独立动作和空间关系后置意图 |
| 运行时防护 | 使用显式房间版本表、服务器能力、成员状态、权限和确认信息，隔离未知选项和未审核能力。Mock 操作无外部状态写入 |
| 审计与 CI | 比较确定性产物和独立审核基线，执行试点严格门禁和全局待审报告。本地与 CI 共用 `npm run mcr:accept` |
| 维护 | 提供扩展领域、更新基线、复现失败、解释证据和接入真实 Service 的维护约定 |

### 调试记录

| 发现的问题 | 处理与复核 |
| --- | --- |
| TypeScript 将开放联合中的已知字面量折叠为基础类型 | 结合声明节点与 TypeChecker 结果保留可验证的已知字面量和开放属性。使用 `EX-04` 验证 |
| 独立 SDK 对照引入了应用解析配置之外的 Node 环境符号 | 独立对照加载实际应用的模块与类型配置，重新比较创建字段、状态事件、枚举与公开方法。使用 `EX-02` 验证 |
| 许可证组件的 SFC 区块顺序触发既有 ESLint 规则 | 按仓库规则重排区块，并对原有模板、脚本及样式逐块比对。全仓 ESLint、应用回归及许可证测试通过 |
| 自动导入插件持续写出无法通过现有 Prettier 检查的根目录声明 | 将缓存声明输出迁至 `node_modules/.tmp/`，应用 TypeScript 配置包含新路径。全仓格式检查、应用类型检查和生产构建通过 |
| SDK 存在复杂类型、不可验证的全局声明和可选入口 | 将对应信息保留在 [生成诊断](../src/mcr/generated/sdk-diagnostics.json)。按实际发布路径解析加密入口，并保留未知事件类别 |
| SDK 命名空间符号在归档时暴露本机绝对路径 | 提取器为模块符号记录包内相对名称，补充真实 SDK 检查和双目录命名空间夹具。显式审查确认只影响三个全局来源指纹，形状、稳定 ID 和试点策略一致。随后连续执行两次完整复验 |

### 依赖与评审决策

- 已有依赖的锁定版本均与开发前一致。增加锁定的 Vitest V8 覆盖率提供器和 YAML 解析器，用于覆盖率门禁和工作流静态检查。
- 协议补充固定到 Matrix v1.16。支持受房间版本、服务器能力和用户确认限制的选项。
- 审核基线通过独立命令建立，后续验收比较基线、锁文件和生成产物指纹。
- 试点产品展示与执行状态分别记录。媒体上传、第三方邀请、消息保留、消息置顶和房间举报的执行延期。其余全局未审核来源见 [逐项清单](#global-pending)。

### 交付导航

- [验收总览](#acceptance-overview)
- [用例与变异执行证据](#test-evidence)
- [操作手册](../scripts/mcr/README.md)
- [工具链维护约定](../scripts/mcr/AGENTS.md) · [运行时维护约定](../src/mcr/AGENTS.md)

<a name="acceptance-run-1"></a>

## 第 1 次完整验收

结果 **PASS**，进程退出码 **0**。验收入口为 `npm run mcr:accept`。

- 开始与完成时间为 2026-12-01T14:46:04+08:00 至 2026-12-01T14:46:44+08:00。
- 环境为 darwin/arm64、Node v26.14.0、npm 11.21.3、TypeScript 6.0.3、matrix-js-sdk 45.2.0。
- 范围为 `mcr-core-and-room-space-headless-pilot`。
- 记录阶段为初次验收，早于命名空间路径规范化。
- 当次原始记录目录为 `artifacts/mcr/2026-12-01T06-46-04.926Z/`，包含 JSON、日志和 V8 覆盖率。下表中的工作区路径采用相对路径。

### 门禁

| 门禁 | 命令或检查 | 状态 | 退出码 | 耗时（毫秒） |
| --- | --- | --- | --- | --- |
| `preflight` | `node scripts/mcr/cli.mjs preflight` | PASS | 0 | 574 |
| `generate-check` | `node scripts/mcr/cli.mjs check` | PASS | 0 | 1621 |
| `diff-gate` | `node scripts/mcr/cli.mjs diff --strict` | PASS | 0 | 552 |
| `registry-audit` | `node scripts/mcr/cli.mjs audit` | PASS | 0 | 552 |
| `mcr-typecheck` | `node node_modules/typescript/bin/tsc -p scripts/mcr/tsconfig.json` | PASS | 0 | 330 |
| `lint-oxlint` | `./node_modules/.bin/oxlint .` | PASS | 0 | 55 |
| `lint-eslint` | `./node_modules/.bin/eslint .` | PASS | 0 | 1329 |
| `format-check` | `npm run format:check` | PASS | 0 | 1406 |
| `runtime-boundary` | `node scripts/mcr/cli.mjs boundary` | PASS | 0 | 175 |
| `workflow-check` | `node scripts/mcr/cli.mjs workflow` | PASS | 0 | 161 |
| `mcr-tests` | `npm run mcr:test -- --reporter=json --outputFile artifacts/mcr/2026-12-01T06-46-04.926Z/mcr-tests.json --coverage.reportsDirectory artifacts/mcr/2026-12-01T06-46-04.926Z/coverage` | PASS | 0 | 26092 |
| `application-tests` | `npm run test:unit -- --run --reporter=json --outputFile artifacts/mcr/2026-12-01T06-46-04.926Z/application-tests.json` | PASS | 0 | 2289 |
| `application-build` | `npm run build` | PASS | 0 | 3972 |
| `test-evidence` | `Validate Vitest JSON, required IDs and coverage/mutation artifacts` | PASS | 0 | 0 |
| `file-integrity` | `Compare input file fingerprints before and after acceptance` | PASS | 0 | 0 |

### 输入指纹

| 项目 | SHA-256 |
| --- | --- |
| generated | `23b05af751d20bf3dd4a6b9596017b2ae0d045f2476a7e1213eebfc269c20d48` |
| lockfile | `50d9cde24b0c9a58868ce5f45a3dd0ebd70302979e20a71091790ded3f0099da` |
| reviewedBaseline | `2027fcaaceb0cde3a07bcc4285c26c1c155ef1e3a53ab888d907ef65b564dc49` |

### 覆盖率和用例

| 统计对象 | 行 | 语句 | 函数 | 分支 |
| --- | --- | --- | --- | --- |
| `total` | 99.04% (311/314) | 99.25% (402/405) | 100% (94/94) | 97.01% (422/435) |
| `scripts/mcr/audit.mjs` | 98.33% (59/60) | 98.55% (68/69) | 100% (21/21) | 93.1% (54/58) |
| `scripts/mcr/diff.mjs` | 100% (49/49) | 100% (62/62) | 100% (15/15) | 96.55% (56/58) |
| `src/mcr/core/registry.ts` | 98.9% (181/183) | 99.17% (239/241) | 100% (50/50) | 97.79% (266/272) |
| `src/mcr/core/runtime.ts` | 100% (22/22) | 100% (33/33) | 100% (8/8) | 97.87% (46/47) |

- MCR 测试 65 通过、0 失败、0 跳过。强制场景 54 项。
- 现有应用测试 135 通过、0 失败、0 跳过。
- 变异执行 20 条。测试结果和诊断见 [用例与变异证据](#test-evidence)。

### 审计结果

| 库存类别 | 数量 |
| --- | --- |
| protocol | 10 |
| sdk-api | 486 |
| sdk-enum-value | 159 |
| sdk-event | 75 |
| sdk-field | 112 |
| sdk-type | 588 |

- 试点来源已处置 246/246，最小语义能力已映射 32/32。
- 试点待审 0 项，全局待审 [1184 项](#global-pending)，基线差异 0 项，当次验收诊断 0 项。

| Surface | 候选 | 常规 | 高级 | 隐藏 | 可编辑 | 动作 | 只读模式 | 延期 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| room.create | 33 | 12 | 8 | 13 | 17 | 3 | 13 | 3 |
| room.detail | 33 | 25 | 4 | 4 | 16 | 9 | 8 | 5 |
| space.create | 33 | 11 | 7 | 15 | 13 | 5 | 15 | 2 |
| space.detail | 33 | 24 | 2 | 7 | 11 | 11 | 11 | 3 |

只读模式列按 Surface 条目模式统计，包含以只读模式存储的隐藏项。

验收证据来自离线 headless 描述符和 Mock 契约。真实 Matrix Service、页面接入及远端 Linux CI 留待后续验证。

<a name="acceptance-run-2"></a>

## 第 2 次完整验收

结果 **PASS**，进程退出码 **0**。验收入口为 `npm run mcr:accept`。

- 开始与完成时间为 2026-12-01T14:47:12+08:00 至 2026-12-01T14:47:55+08:00。
- 环境为 darwin/arm64、Node v26.14.0、npm 11.21.3、TypeScript 6.0.3、matrix-js-sdk 45.2.0。
- 范围为 `mcr-core-and-room-space-headless-pilot`。
- 记录阶段为初次验收，早于命名空间路径规范化。
- 当次原始记录目录为 `artifacts/mcr/2026-12-01T06-47-12.506Z/`，包含 JSON、日志和 V8 覆盖率。下表中的工作区路径采用相对路径。

### 门禁

| 门禁 | 命令或检查 | 状态 | 退出码 | 耗时（毫秒） |
| --- | --- | --- | --- | --- |
| `preflight` | `node scripts/mcr/cli.mjs preflight` | PASS | 0 | 581 |
| `generate-check` | `node scripts/mcr/cli.mjs check` | PASS | 0 | 1602 |
| `diff-gate` | `node scripts/mcr/cli.mjs diff --strict` | PASS | 0 | 566 |
| `registry-audit` | `node scripts/mcr/cli.mjs audit` | PASS | 0 | 562 |
| `mcr-typecheck` | `node node_modules/typescript/bin/tsc -p scripts/mcr/tsconfig.json` | PASS | 0 | 364 |
| `lint-oxlint` | `./node_modules/.bin/oxlint .` | PASS | 0 | 36 |
| `lint-eslint` | `./node_modules/.bin/eslint .` | PASS | 0 | 984 |
| `format-check` | `npm run format:check` | PASS | 0 | 1437 |
| `runtime-boundary` | `node scripts/mcr/cli.mjs boundary` | PASS | 0 | 177 |
| `workflow-check` | `node scripts/mcr/cli.mjs workflow` | PASS | 0 | 162 |
| `mcr-tests` | `npm run mcr:test -- --reporter=json --outputFile artifacts/mcr/2026-12-01T06-47-12.506Z/mcr-tests.json --coverage.reportsDirectory artifacts/mcr/2026-12-01T06-47-12.506Z/coverage` | PASS | 0 | 29924 |
| `application-tests` | `npm run test:unit -- --run --reporter=json --outputFile artifacts/mcr/2026-12-01T06-47-12.506Z/application-tests.json` | PASS | 0 | 2587 |
| `application-build` | `npm run build` | PASS | 0 | 4249 |
| `test-evidence` | `Validate Vitest JSON, required IDs and coverage/mutation artifacts` | PASS | 0 | 0 |
| `file-integrity` | `Compare input file fingerprints before and after acceptance` | PASS | 0 | 0 |

### 输入指纹

| 项目 | SHA-256 |
| --- | --- |
| generated | `23b05af751d20bf3dd4a6b9596017b2ae0d045f2476a7e1213eebfc269c20d48` |
| lockfile | `50d9cde24b0c9a58868ce5f45a3dd0ebd70302979e20a71091790ded3f0099da` |
| reviewedBaseline | `2027fcaaceb0cde3a07bcc4285c26c1c155ef1e3a53ab888d907ef65b564dc49` |

### 覆盖率和用例

| 统计对象 | 行 | 语句 | 函数 | 分支 |
| --- | --- | --- | --- | --- |
| `total` | 99.04% (311/314) | 99.25% (402/405) | 100% (94/94) | 97.01% (422/435) |
| `scripts/mcr/audit.mjs` | 98.33% (59/60) | 98.55% (68/69) | 100% (21/21) | 93.1% (54/58) |
| `scripts/mcr/diff.mjs` | 100% (49/49) | 100% (62/62) | 100% (15/15) | 96.55% (56/58) |
| `src/mcr/core/registry.ts` | 98.9% (181/183) | 99.17% (239/241) | 100% (50/50) | 97.79% (266/272) |
| `src/mcr/core/runtime.ts` | 100% (22/22) | 100% (33/33) | 100% (8/8) | 97.87% (46/47) |

- MCR 测试 65 通过、0 失败、0 跳过。强制场景 54 项。
- 现有应用测试 135 通过、0 失败、0 跳过。
- 变异执行 20 条。测试结果和诊断见 [用例与变异证据](#test-evidence)。

### 审计结果

| 库存类别 | 数量 |
| --- | --- |
| protocol | 10 |
| sdk-api | 486 |
| sdk-enum-value | 159 |
| sdk-event | 75 |
| sdk-field | 112 |
| sdk-type | 588 |

- 试点来源已处置 246/246，最小语义能力已映射 32/32。
- 试点待审 0 项，全局待审 [1184 项](#global-pending)，基线差异 0 项，当次验收诊断 0 项。

| Surface | 候选 | 常规 | 高级 | 隐藏 | 可编辑 | 动作 | 只读模式 | 延期 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| room.create | 33 | 12 | 8 | 13 | 17 | 3 | 13 | 3 |
| room.detail | 33 | 25 | 4 | 4 | 16 | 9 | 8 | 5 |
| space.create | 33 | 11 | 7 | 15 | 13 | 5 | 15 | 2 |
| space.detail | 33 | 24 | 2 | 7 | 11 | 11 | 11 | 3 |

只读模式列按 Surface 条目模式统计，包含以只读模式存储的隐藏项。

验收证据来自离线 headless 描述符和 Mock 契约。真实 Matrix Service、页面接入及远端 Linux CI 留待后续验证。

<a name="acceptance-run-3"></a>

## 第 3 次完整验收

结果 **PASS**，进程退出码 **0**。验收入口为 `npm run mcr:accept`。

- 开始与完成时间为 2026-12-01T17:26:22+08:00 至 2026-12-01T17:27:03+08:00。
- 环境为 darwin/arm64、Node v26.14.0、npm 11.21.3、TypeScript 6.0.3、matrix-js-sdk 45.2.0。
- 范围为 `mcr-core-and-room-space-headless-pilot`。
- 记录阶段为命名空间路径规范化后的最终复验。
- 当次原始记录目录为 `artifacts/mcr/2026-12-01T09-26-22.636Z/`，包含 JSON、日志和 V8 覆盖率。下表中的工作区路径采用相对路径。

### 门禁

| 门禁 | 命令或检查 | 状态 | 退出码 | 耗时（毫秒） |
| --- | --- | --- | --- | --- |
| `preflight` | `node scripts/mcr/cli.mjs preflight` | PASS | 0 | 599 |
| `generate-check` | `node scripts/mcr/cli.mjs check` | PASS | 0 | 1677 |
| `diff-gate` | `node scripts/mcr/cli.mjs diff --strict` | PASS | 0 | 581 |
| `registry-audit` | `node scripts/mcr/cli.mjs audit` | PASS | 0 | 612 |
| `mcr-typecheck` | `node node_modules/typescript/bin/tsc -p scripts/mcr/tsconfig.json` | PASS | 0 | 430 |
| `lint-oxlint` | `./node_modules/.bin/oxlint .` | PASS | 0 | 75 |
| `lint-eslint` | `./node_modules/.bin/eslint .` | PASS | 0 | 1640 |
| `format-check` | `npm run format:check` | PASS | 0 | 1591 |
| `runtime-boundary` | `node scripts/mcr/cli.mjs boundary` | PASS | 0 | 243 |
| `workflow-check` | `node scripts/mcr/cli.mjs workflow` | PASS | 0 | 191 |
| `mcr-tests` | `npm run mcr:test -- --reporter=json --outputFile artifacts/mcr/2026-12-01T09-26-22.636Z/mcr-tests.json --coverage.reportsDirectory artifacts/mcr/2026-12-01T09-26-22.636Z/coverage` | PASS | 0 | 26317 |
| `application-tests` | `npm run test:unit -- --run --reporter=json --outputFile artifacts/mcr/2026-12-01T09-26-22.636Z/application-tests.json` | PASS | 0 | 2484 |
| `application-build` | `npm run build` | PASS | 0 | 4346 |
| `test-evidence` | `Validate Vitest JSON, required IDs and coverage/mutation artifacts` | PASS | 0 | 0 |
| `file-integrity` | `Compare input file fingerprints before and after acceptance` | PASS | 0 | 0 |

### 输入指纹

| 项目 | SHA-256 |
| --- | --- |
| generated | `7f1327d6d1a3c369e3f35e09634714c60e39da3392dd91448ef83cd211885277` |
| lockfile | `50d9cde24b0c9a58868ce5f45a3dd0ebd70302979e20a71091790ded3f0099da` |
| reviewedBaseline | `e808234b79a34c97687db41543b134729e60788b5db430264d3a0bc4d3fbf562` |

### 覆盖率和用例

| 统计对象 | 行 | 语句 | 函数 | 分支 |
| --- | --- | --- | --- | --- |
| `total` | 99.04% (311/314) | 99.25% (402/405) | 100% (94/94) | 97.01% (422/435) |
| `scripts/mcr/audit.mjs` | 98.33% (59/60) | 98.55% (68/69) | 100% (21/21) | 93.1% (54/58) |
| `scripts/mcr/diff.mjs` | 100% (49/49) | 100% (62/62) | 100% (15/15) | 96.55% (56/58) |
| `src/mcr/core/registry.ts` | 98.9% (181/183) | 99.17% (239/241) | 100% (50/50) | 97.79% (266/272) |
| `src/mcr/core/runtime.ts` | 100% (22/22) | 100% (33/33) | 100% (8/8) | 97.87% (46/47) |

- MCR 测试 65 通过、0 失败、0 跳过。强制场景 54 项。
- 现有应用测试 135 通过、0 失败、0 跳过。
- 变异执行 20 条。测试结果和诊断见 [用例与变异证据](#test-evidence)。

### 审计结果

| 库存类别 | 数量 |
| --- | --- |
| protocol | 10 |
| sdk-api | 486 |
| sdk-enum-value | 159 |
| sdk-event | 75 |
| sdk-field | 112 |
| sdk-type | 588 |

- 试点来源已处置 246/246，最小语义能力已映射 32/32。
- 试点待审 0 项，全局待审 [1184 项](#global-pending)，基线差异 0 项，当次验收诊断 0 项。

| Surface | 候选 | 常规 | 高级 | 隐藏 | 可编辑 | 动作 | 只读模式 | 延期 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| room.create | 33 | 12 | 8 | 13 | 17 | 3 | 13 | 3 |
| room.detail | 33 | 25 | 4 | 4 | 16 | 9 | 8 | 5 |
| space.create | 33 | 11 | 7 | 15 | 13 | 5 | 15 | 2 |
| space.detail | 33 | 24 | 2 | 7 | 11 | 11 | 11 | 3 |

只读模式列按 Surface 条目模式统计，包含以只读模式存储的隐藏项。

验收证据来自离线 headless 描述符和 Mock 契约。真实 Matrix Service、页面接入及远端 Linux CI 留待后续验证。

<a name="acceptance-run-4"></a>

## 第 4 次完整验收

结果 **PASS**，进程退出码 **0**。验收入口为 `npm run mcr:accept`。

- 开始与完成时间为 2026-12-01T17:27:03+08:00 至 2026-12-01T17:27:44+08:00。
- 环境为 darwin/arm64、Node v26.14.0、npm 11.21.3、TypeScript 6.0.3、matrix-js-sdk 45.2.0。
- 范围为 `mcr-core-and-room-space-headless-pilot`。
- 记录阶段为命名空间路径规范化后的最终复验。
- 当次原始记录目录为 `artifacts/mcr/2026-12-01T09-27-03.580Z/`，包含 JSON、日志和 V8 覆盖率。下表中的工作区路径采用相对路径。

### 门禁

| 门禁 | 命令或检查 | 状态 | 退出码 | 耗时（毫秒） |
| --- | --- | --- | --- | --- |
| `preflight` | `node scripts/mcr/cli.mjs preflight` | PASS | 0 | 624 |
| `generate-check` | `node scripts/mcr/cli.mjs check` | PASS | 0 | 1662 |
| `diff-gate` | `node scripts/mcr/cli.mjs diff --strict` | PASS | 0 | 571 |
| `registry-audit` | `node scripts/mcr/cli.mjs audit` | PASS | 0 | 573 |
| `mcr-typecheck` | `node node_modules/typescript/bin/tsc -p scripts/mcr/tsconfig.json` | PASS | 0 | 371 |
| `lint-oxlint` | `./node_modules/.bin/oxlint .` | PASS | 0 | 63 |
| `lint-eslint` | `./node_modules/.bin/eslint .` | PASS | 0 | 1397 |
| `format-check` | `npm run format:check` | PASS | 0 | 1464 |
| `runtime-boundary` | `node scripts/mcr/cli.mjs boundary` | PASS | 0 | 183 |
| `workflow-check` | `node scripts/mcr/cli.mjs workflow` | PASS | 0 | 171 |
| `mcr-tests` | `npm run mcr:test -- --reporter=json --outputFile artifacts/mcr/2026-12-01T09-27-03.580Z/mcr-tests.json --coverage.reportsDirectory artifacts/mcr/2026-12-01T09-27-03.580Z/coverage` | PASS | 0 | 26516 |
| `application-tests` | `npm run test:unit -- --run --reporter=json --outputFile artifacts/mcr/2026-12-01T09-27-03.580Z/application-tests.json` | PASS | 0 | 2309 |
| `application-build` | `npm run build` | PASS | 0 | 4848 |
| `test-evidence` | `Validate Vitest JSON, required IDs and coverage/mutation artifacts` | PASS | 0 | 0 |
| `file-integrity` | `Compare input file fingerprints before and after acceptance` | PASS | 0 | 0 |

### 输入指纹

| 项目 | SHA-256 |
| --- | --- |
| generated | `7f1327d6d1a3c369e3f35e09634714c60e39da3392dd91448ef83cd211885277` |
| lockfile | `50d9cde24b0c9a58868ce5f45a3dd0ebd70302979e20a71091790ded3f0099da` |
| reviewedBaseline | `e808234b79a34c97687db41543b134729e60788b5db430264d3a0bc4d3fbf562` |

### 覆盖率和用例

| 统计对象 | 行 | 语句 | 函数 | 分支 |
| --- | --- | --- | --- | --- |
| `total` | 99.04% (311/314) | 99.25% (402/405) | 100% (94/94) | 97.01% (422/435) |
| `scripts/mcr/audit.mjs` | 98.33% (59/60) | 98.55% (68/69) | 100% (21/21) | 93.1% (54/58) |
| `scripts/mcr/diff.mjs` | 100% (49/49) | 100% (62/62) | 100% (15/15) | 96.55% (56/58) |
| `src/mcr/core/registry.ts` | 98.9% (181/183) | 99.17% (239/241) | 100% (50/50) | 97.79% (266/272) |
| `src/mcr/core/runtime.ts` | 100% (22/22) | 100% (33/33) | 100% (8/8) | 97.87% (46/47) |

- MCR 测试 65 通过、0 失败、0 跳过。强制场景 54 项。
- 现有应用测试 135 通过、0 失败、0 跳过。
- 变异执行 20 条。测试结果和诊断见 [用例与变异证据](#test-evidence)。

### 审计结果

| 库存类别 | 数量 |
| --- | --- |
| protocol | 10 |
| sdk-api | 486 |
| sdk-enum-value | 159 |
| sdk-event | 75 |
| sdk-field | 112 |
| sdk-type | 588 |

- 试点来源已处置 246/246，最小语义能力已映射 32/32。
- 试点待审 0 项，全局待审 [1184 项](#global-pending)，基线差异 0 项，当次验收诊断 0 项。

| Surface | 候选 | 常规 | 高级 | 隐藏 | 可编辑 | 动作 | 只读模式 | 延期 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| room.create | 33 | 12 | 8 | 13 | 17 | 3 | 13 | 3 |
| room.detail | 33 | 25 | 4 | 4 | 16 | 9 | 8 | 5 |
| space.create | 33 | 11 | 7 | 15 | 13 | 5 | 15 | 2 |
| space.detail | 33 | 24 | 2 | 7 | 11 | 11 | 11 | 3 |

只读模式列按 Surface 条目模式统计，包含以只读模式存储的隐藏项。

验收证据来自离线 headless 描述符和 Mock 契约。真实 Matrix Service、页面接入及远端 Linux CI 留待后续验证。

<a name="test-evidence"></a>

## 用例与变异执行证据

从四次验收的 Vitest JSON 和变异记录归档。状态来自实际执行。

### MCR 自动化用例

| 测试文件 | 用例 | 第 1 至第 4 次 |
| --- | --- | --- |
| `scripts/mcr/tests/diff.test.mjs` | diff distinguishes unreferenced global additions and previously governed changes | passed |
| `scripts/mcr/tests/diff.test.mjs` | diff prevents scope shrink even for the last historical pilot event | passed |
| `scripts/mcr/tests/diff.test.mjs` | diff reports deprecation with the same signature shape and keeps enum provenance | passed |
| `scripts/mcr/tests/diff.test.mjs` | diff never emits a semantic change for a version-only upgrade | passed |
| `scripts/mcr/tests/extractor.test.mjs` | Published SDK EX-01 resolves installed types and reports required roots | passed |
| `scripts/mcr/tests/extractor.test.mjs` | Published SDK EX-02 independent compiler oracle checks required top-level keys and public instance methods | passed |
| `scripts/mcr/tests/extractor.test.mjs` | Published declaration fixture EX-03 follows re-export aliases and inherited properties without duplicated IDs | passed |
| `scripts/mcr/tests/extractor.test.mjs` | Published declaration fixture EX-04 distinguishes literals, null, undefined, finite enums and open strings | passed |
| `scripts/mcr/tests/extractor.test.mjs` | Published declaration fixture EX-05 captures readonly optional tuples, record indexes and intersections | passed |
| `scripts/mcr/tests/extractor.test.mjs` | Published declaration fixture EX-06 retains recursive, external and opaque callable generic shapes | passed |
| `scripts/mcr/tests/extractor.test.mjs` | Published declaration fixture EX-07 recognizes public instance methods and canonicalizes reordered overloads | passed |
| `scripts/mcr/tests/extractor.test.mjs` | Published declaration fixture EX-08 semantic hashes ignore machine path, line movement and property order | passed |
| `scripts/mcr/tests/extractor.test.mjs` | Published declaration fixture EX-09 records repeated wire keys and SDK callbacks without conflating them | passed |
| `scripts/mcr/tests/extractor.test.mjs` | Published declaration fixture EX-10 fails CLI for missing SDK, required root and lock version drift | passed |
| `scripts/mcr/tests/extractor.test.mjs` | Published declaration fixture EX-11 budget overflow is diagnosed and blocks healthy pilot certification | passed |
| `scripts/mcr/tests/extractor.test.mjs` | Published declaration fixture EX-12 check compares generated bytes without changing tampered files | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-01 a new create field is pending and blocks acceptance | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-02 an added state field enters strict event coverage | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-03 new finite enum values appear in drift and option audit | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-04 deletion creates a diff and a dangling semantic reference | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-05 optional/type changes and an overload change are structural drift | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-06 new unrelated global export warns and stays unexposed while strict gate passes | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-07 each invalid policy, missing reason and missing translation blocks the gate | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-08 stale generated artifact fails without repairing itself or the baseline | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-09 acceptance fails with a report on exceptions, timeouts and missing prerequisites | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-10 explicit reviewed fix restores strict CLI acceptance | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-11 position and unordered property movement cause zero semantic drift | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-12 wildcard disposal and scope shrink each fail | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-13 dropping a global item referenced by an included capability is blocking | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates MUT-14 illegal CLI input, missing contracts and unknown runtime targets fail closed | passed |
| `scripts/mcr/tests/mutations.test.mjs` | Independent SDK declaration changes through CLI extraction and strict gates baseline structure and version/config cases are explicit | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-01 links many sources and capabilities in both directions | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-02 rejects duplicate IDs and references to missing sources/rules/contracts | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-03 rejects a conflict and rejects runtime execution | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-04 isolates unreviewed and unknown capabilities and reports global pending | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-05 global deny wins even for an explicitly chosen Surface entry | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-06 included capabilities only appear on explicit surfaces | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-07 each Surface meets the pinned minimal manifest with stable order and hidden reasons | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-08 name and invite share capability IDs with create/detail operation contracts | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-09 validates custom widgets, action modes and read-only protections | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-10 maps finite enums, requires i18n, isolates unknown wire values | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-11 new account domain and Surface compile with unchanged core | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-12 versioned supplements and independent extension namespace | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-13 protects internal data against mutations to inputs and read results | passed |
| `scripts/mcr/tests/registry.test.mjs` | Registry and product controls RG-14 counts strict source coverage and rejects wildcard and reasonless decisions | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-01 creation can evaluate both targets without membership or room ID | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-02 permission evaluates yes/no/unknown independently | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-03 required server support distinguishes yes, no and unknown | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-04 feature table guards old, v12 and unknown versions | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-05 permits confirmed enable-only encryption and fails closed on unknown state | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-06 version, federation and type are read-only on details; upgrade is separate | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-07 joined, banned, left, invited, knocking and missing membership are distinct | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-08 live and unimplemented operations cannot execute | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-09 presentation is independent and failure reasons retain deterministic priority | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-10 creation keeps preset, visibility, initial state and name/topic precedence separate | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-11 Space relations carry the correct state key, scope and post-create permission | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-12 notifications and directory have distinct non-state receipt scopes | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-13 custom power and ACL writes require validated input, permissions and confirmation | passed |
| `scripts/mcr/tests/registry.test.mjs` | Room and Space offline contracts RT-14 runtime remains separate from existing application source entry points | passed |
| `scripts/mcr/tests/registry.test.mjs` | Additional validation paths checks origin evidence, cyclic parents, description keys, surfaces and operation output | passed |
| `scripts/mcr/tests/registry.test.mjs` | Additional validation paths operation contract phases and widget kinds are validated in their real context | passed |
| `scripts/mcr/tests/registry.test.mjs` | Additional validation paths structured rules reject invalid map values and handle room-feature tri-states | passed |
| `scripts/mcr/tests/registry.test.mjs` | Additional validation paths checks unordered lookups, copy isolation and missing options | passed |
| `scripts/mcr/tests/registry.test.mjs` | Additional validation paths audit detects incomplete semantics and unavailable denominators | passed |
| `scripts/mcr/tests/registry.test.mjs` | Additional validation paths declared extension reference retains deterministic version fingerprint | passed |

### 现有应用回归用例

| 测试文件 | 用例 | 第 1 至第 4 次 |
| --- | --- | --- |
| `src/__tests__/App.spec.ts` | WeMatrix demo accepts @demo, a bare username or a full Matrix ID with a valid Homeserver | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo requires a domain name in the Homeserver URL and returns field-specific errors | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo shows exactly one outgoing and one incoming example for every timeline message kind | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo projects relationship events into the visible messages and supplies summaries | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo updates the joined room and preview locally, and clears changes on logout | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo stores notification content preferences locally for each signed-in account | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo defines independent debug controls with explicit selection presentations | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo formats Toast text "操作未完成。" | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo formats Toast text "Could not save. Try again. " | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo formats Toast text "正在等待…" | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo formats Toast text "Loading..." | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo applies local Matrix relations to sample messages and preserves forwarded media | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo consumes facade pushes and unsubscribes when Pinia is disposed | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo uses SDK event fields for media and polls and clears session resources on logout | passed |
| `src/__tests__/App.spec.ts` | WeMatrix demo uses a MatrixRTC room slot and updates local and peer membership independently | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 1 'account' 'normal' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 2 'account' 'initializing' → 'draft-only' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 3 'account' 'device-verified' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 4 'account' 'device-unknown' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 5 'account' 'backup-query-failed' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 6 'account' 'server-unpinned' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 7 'account' 'server-redacted' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 8 'account' 'server-notice' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 9 'account' 'device-unverified' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 10 'account' 'cross-signing' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 11 'account' 'storage-missing' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 12 'account' 'storage-incomplete' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 13 'account' 'backup-missing' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 14 'account' 'backup-inactive' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 15 'account' 'backup-untrusted' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 16 'account' 'backup-key-missing' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 17 'account' 'own-identity-changed' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 18 'account' 'server-limit' → 'draft-only' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 19 'account' 'multiple' → 'draft-only' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 20 'direct' 'normal' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 21 'direct' 'identity-unknown' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 22 'direct' 'identity-verified' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 23 'direct' 'identity-unverified' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 24 'direct' 'ignored' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 25 'direct' 'peer-invited' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 26 'direct' 'peer-left' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 27 'direct' 'identity-changed' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 28 'direct' 'unencrypted' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 29 'direct' 'verification-lost' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 30 'direct' 'unsupported-algorithm' → 'hidden' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 31 'group' 'normal' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 32 'group' 'public-unencrypted' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 33 'group' 'upgraded' → 'hidden' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 34 'group' 'read-only' → 'hidden' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 35 'group' 'left' → 'hidden' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 36 'group' 'invited' → 'hidden' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 37 'group' 'knock' → 'hidden' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 38 'group' 'unencrypted' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 39 'group' 'kicked' → 'hidden' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 40 'group' 'banned' → 'hidden' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 41 'group' 'unsupported-algorithm' → 'hidden' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C02 42 'group' 'members-changed' → 'ready' | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C22–C25: account own-identity-changed only blocks with a separate outbound fact | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C22–C25: direct identity-changed only blocks with a separate outbound fact | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C22–C25: direct verification-lost only blocks with a separate outbound fact | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C22–C25: group members-changed only blocks with a separate outbound fact | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C03–C05, C20: hides missing membership and retains an editor while joined state loads | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C06–C08: uses membership instead of the join request or leave reason | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C10–C12, C17–C21, C27–C32, C46: resolves independent causes in precedence order | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C13–C16: projects SDK event authorization, including a v12 creator outside the users map | passed |
| `src/__tests__/composer.spec.ts` | composer decisions on the existing demo facts C26: dismissal does not affect readiness | passed |
| `src/__tests__/composer.spec.ts` | final send guard and in-memory drafts C34, C36–C40: blocks direct sends, edits, forwards and deferred media before service dispatch | passed |
| `src/__tests__/composer.spec.ts` | final send guard and in-memory drafts C38, C42: discards a prepared message when login generation changes before dispatch | passed |
| `src/__tests__/composer.spec.ts` | final send guard and in-memory drafts C11, C41, C44–C45: unmounts the room composer on revocation and restores its local draft | passed |
| `src/__tests__/composer.spec.ts` | final send guard and in-memory drafts C41: only clears the exact submitted draft revision | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 1 'account' 'normal' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 2 'account' 'initializing' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 3 'account' 'device-verified' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 4 'account' 'device-unknown' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 5 'account' 'backup-query-failed' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 6 'account' 'server-unpinned' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 7 'account' 'server-redacted' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 8 'account' 'server-notice' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 9 'account' 'device-unverified' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 10 'account' 'cross-signing' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 11 'account' 'storage-missing' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 12 'account' 'storage-incomplete' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 13 'account' 'backup-missing' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 14 'account' 'backup-inactive' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 15 'account' 'backup-untrusted' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 16 'account' 'backup-key-missing' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 17 'account' 'own-identity-changed' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 18 'account' 'server-limit' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 19 'account' 'multiple' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 20 'direct' 'normal' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 21 'direct' 'identity-unknown' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 22 'direct' 'identity-verified' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 23 'direct' 'identity-unverified' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 24 'direct' 'ignored' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 25 'direct' 'peer-invited' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 26 'direct' 'peer-left' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 27 'direct' 'identity-changed' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 28 'direct' 'unencrypted' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 29 'direct' 'verification-lost' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 30 'direct' 'unsupported-algorithm' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 31 'group' 'normal' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 32 'group' 'public-unencrypted' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 33 'group' 'upgraded' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 34 'group' 'read-only' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 35 'group' 'left' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 36 'group' 'invited' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 37 'group' 'knock' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 38 'group' 'unencrypted' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 39 'group' 'kicked' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 40 'group' 'banned' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 41 'group' 'unsupported-algorithm' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 42 'group' 'members-changed' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 43 'group' 'group-identity-changed' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 44 'group' 'single-verification-lost' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 45 'group' 'membership-unknown' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 46 'account' 'capacity-warning' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 47 'account' 'capacity-and-identity' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 48 'group' 'invite-revoked' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures 49 'group' 'knock-rejected' | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures has messages for every rule and demo in each locale（每次执行两个同名用例） | passed |
| `src/__tests__/notices.spec.ts` | T01: notice demo fixtures formats aggregate counts and pluralizes using the active locale | passed |
| `src/__tests__/notices.spec.ts` | fact transitions and selectors T02–T03: waits during startup and distinguishes missing device status from an unverified device | passed |
| `src/__tests__/notices.spec.ts` | fact transitions and selectors T04–T05, T39: debounces failures, keeps confirmed risks and separates absence from failed reads | passed |
| `src/__tests__/notices.spec.ts` | fact transitions and selectors T06–T09: maps real SDK trust flags in their specified order | passed |
| `src/__tests__/notices.spec.ts` | fact transitions and selectors T10–T13, T38: aggregates only current joined members and reveals the next independent issue | passed |
| `src/__tests__/notices.spec.ts` | fact transitions and selectors T14–T15: separates loading, unsupported encryption and spaces | passed |
| `src/__tests__/notices.spec.ts` | fact transitions and selectors T16: persists a public dismissal through a reload and expires it on confirmed change | passed |
| `src/__tests__/notices.spec.ts` | fact transitions and selectors T17, T22: dismisses each announcement within its login, while Member Errors stay in Room | passed |
| `src/__tests__/notices.spec.ts` | fact transitions and selectors validates server notice event scope, pins, tag, shape and redaction | passed |
| `src/__tests__/notices.spec.ts` | fact transitions and selectors T18–T24: keeps independent account candidates and propagates only room-relevant issues | passed |
| `src/__tests__/notices.spec.ts` | fact transitions and selectors T25–T29: filters by membership, migration and definite peer participation | passed |
| `src/__tests__/notices.spec.ts` | fact transitions and selectors T30: returns a stable order and candidate identity across repeated snapshots | passed |
| `src/__tests__/notices.spec.ts` | fact transitions and selectors T31–T32: serializes operations and rejects stale notices after relogin | passed |
| `src/__tests__/notices.spec.ts` | fact transitions and selectors T33: a message operation failure stays local | passed |

### 变异场景

诊断列保留实际触发且与注入故障相关的诊断，临时文件路径以相对名称表示。模拟预检中断产生的后续门禁缺证据诊断记录在当次原始 JSON。

| 场景 | 预期 | 第 1 至第 4 次退出码 | 恢复结果 | 诊断 |
| --- | --- | --- | --- | --- |
| MUT-01 | FAIL | 1 | — | `SOURCE_CHANGED` `sdk:type:ICreateRoomOpts`（pilot source changed; review disposition, mappings and options）<br>`SOURCE_ADDED` `sdk:type:ICreateRoomOpts/field/new_field`（pilot source added; review disposition, mappings and options）<br>`SOURCE_ADDED` `sdk:type:ICreateRoomOpts/field/new_field/value/false`（pilot source added; review disposition, mappings and options）<br>`SOURCE_ADDED` `sdk:type:ICreateRoomOpts/field/new_field/value/true`（pilot source added; review disposition, mappings and options）<br>`PILOT_PENDING` `sdk:type:ICreateRoomOpts/field/new_field`（No reviewed disposition）<br>`PILOT_PENDING` `sdk:type:ICreateRoomOpts/field/new_field/value/false`（No reviewed disposition）<br>`PILOT_PENDING` `sdk:type:ICreateRoomOpts/field/new_field/value/true`（No reviewed disposition） |
| MUT-02 | FAIL | 1 | — | `SOURCE_CHANGED` `sdk:event:state/m.room.name`（pilot source changed; review disposition, mappings and options）<br>`SOURCE_ADDED` `sdk:event:state/m.room.name/field/format`（pilot source added; review disposition, mappings and options）<br>`PILOT_PENDING` `sdk:event:state/m.room.name/field/format`（No reviewed disposition） |
| MUT-03 | FAIL | 1 | — | `REGISTRY_REVIEW_DRIFT` `registry`（Policy, explicit dispositions, Surface descriptors or contracts changed）<br>`SOURCE_ADDED` `sdk:enum:Visibility/Limited`（pilot source added; review disposition, mappings and options）<br>`SOURCE_CHANGED` `sdk:type:ICreateRoomOpts`（pilot source changed; review disposition, mappings and options）<br>`SOURCE_CHANGED` `sdk:type:ICreateRoomOpts/field/choice`（pilot source changed; review disposition, mappings and options）<br>`SOURCE_ADDED` `sdk:type:ICreateRoomOpts/field/choice/value/%22limited%22`（pilot source added; review disposition, mappings and options）<br>`SOURCE_CHANGED` `sdk:type:Visibility`（global source changed; review disposition, mappings and options）<br>`ENUM_OPTIONS` `text-input`（text）<br>`PILOT_PENDING` `sdk:enum:Visibility/Limited`（No reviewed disposition）<br>`PILOT_PENDING` `sdk:type:ICreateRoomOpts/field/choice/value/%22limited%22`（No reviewed disposition） |
| MUT-04 | FAIL | 1 | — | `SOURCE_CHANGED` `sdk:type:ICreateRoomOpts`（pilot source changed; review disposition, mappings and options）<br>`SOURCE_REMOVED` `sdk:type:ICreateRoomOpts/field/name`（pilot source removed; review disposition, mappings and options）<br>`UNKNOWN_DISPOSITION_SOURCE` `sdk:type:ICreateRoomOpts/field/name`（Expected a concrete source ID）<br>`CAPABILITY_SOURCE` `room.name`（sdk:type:ICreateRoomOpts/field/name） |
| MUT-05 | FAIL | 1 | — | `SOURCE_CHANGED` `sdk:api:MatrixClient/invite`（pilot source changed; review disposition, mappings and options）<br>`SOURCE_CHANGED` `sdk:type:ICreateRoomOpts`（pilot source changed; review disposition, mappings and options）<br>`SOURCE_CHANGED` `sdk:type:ICreateRoomOpts/field/name`（pilot source changed; review disposition, mappings and options） |
| MUT-06 | PASS | 0 | — | `SOURCE_ADDED` `sdk:type:GlobalTwo`（global source added; review disposition, mappings and options） |
| MUT-07/allow-reason | FAIL | 1 | — | `REGISTRY_REVIEW_DRIFT` `registry`（Policy, explicit dispositions, Surface descriptors or contracts changed）<br>`MISSING_ALLOW_REASON` `room.name`（Global inclusion requires a reason） |
| MUT-07/conflict | FAIL | 1 | — | `REGISTRY_REVIEW_DRIFT` `registry`（Policy, explicit dispositions, Surface descriptors or contracts changed）<br>`POLICY_CONFLICT` `room.name`（Both explicitly included and excluded）<br>`PILOT_CAPABILITY` `room.name`（Required semantic capability and sources/policy missing） |
| MUT-07/deny-reason | FAIL | 1 | — | `REGISTRY_REVIEW_DRIFT` `registry`（Policy, explicit dispositions, Surface descriptors or contracts changed）<br>`MISSING_DENY_REASON` `room.name`（Global exclusion requires a reason）<br>`PILOT_CAPABILITY` `room.name`（Required semantic capability and sources/policy missing） |
| MUT-07/i18n | FAIL | 1 | — | `I18N_KEY` `text-input`（label） |
| MUT-08 | FAIL | 1 | — | `STALE_GENERATED` `sdk-metadata.json`（Run explicit mcr:generate and review the resulting diff） |
| MUT-09/missing-sdk | BLOCKED | 1 | — | `SDK_MISSING` `generate`（Cannot resolve declarations for matrix-js-sdk） |
| MUT-09/spawn-exception | FAIL | 1 | — | `COMMAND_EXCEPTION` `preflight`（spawn <临时目录>/unavailable ENOENT） |
| MUT-09/timeout | FAIL | 1 | — | `COMMAND_TIMEOUT` `preflight`（node scripts/mcr/cli.mjs preflight） |
| MUT-10 | FAIL | 1 | 恢复通过 | `SOURCE_ADDED` `sdk:enum:Visibility/Limited`（pilot source added; review disposition, mappings and options）<br>`SOURCE_CHANGED` `sdk:type:ICreateRoomOpts`（pilot source changed; review disposition, mappings and options）<br>`SOURCE_CHANGED` `sdk:type:ICreateRoomOpts/field/choice`（pilot source changed; review disposition, mappings and options）<br>`SOURCE_ADDED` `sdk:type:ICreateRoomOpts/field/choice/value/%22limited%22`（pilot source added; review disposition, mappings and options）<br>`SOURCE_CHANGED` `sdk:type:Visibility`（global source changed; review disposition, mappings and options）<br>`PILOT_PENDING` `sdk:enum:Visibility/Limited`（No reviewed disposition）<br>`PILOT_PENDING` `sdk:type:ICreateRoomOpts/field/choice/value/%22limited%22`（No reviewed disposition） |
| MUT-11 | PASS | 0 | — | 无 |
| MUT-12/scope | FAIL | 1 | — | `DISCOVERY_CONFIG_DRIFT` `matrix-js-sdk`（Discovery or resolved entry configuration changed）<br>`PILOT_SCOPE_DRIFT` `scope`（Reviewed scope changed）<br>`REGISTRY_REVIEW_DRIFT` `registry`（Policy, explicit dispositions, Surface descriptors or contracts changed）<br>`SOURCE_REMOVED` `sdk:event:state/m.room.name/field/name`（pilot source removed; review disposition, mappings and options）<br>`SOURCE_CHANGED` `sdk:type:ICreateRoomOpts`（pilot source changed; review disposition, mappings and options）<br>`SOURCE_ADDED` `sdk:type:ICreateRoomOpts/field/new_field`（pilot source added; review disposition, mappings and options）<br>`SOURCE_ADDED` `sdk:type:ICreateRoomOpts/field/new_field/value/false`（pilot source added; review disposition, mappings and options）<br>`SOURCE_ADDED` `sdk:type:ICreateRoomOpts/field/new_field/value/true`（pilot source added; review disposition, mappings and options）<br>`UNKNOWN_DISPOSITION_SOURCE` `sdk:event:state/m.room.name/field/name`（Expected a concrete source ID）<br>`UNKNOWN_DISPOSITION_SOURCE` `sdk:type:ICreateRoomOpts/*`（Expected a concrete source ID）<br>`PILOT_PENDING` `sdk:type:ICreateRoomOpts/field/new_field`（No reviewed disposition）<br>`PILOT_PENDING` `sdk:type:ICreateRoomOpts/field/new_field/value/false`（No reviewed disposition）<br>`PILOT_PENDING` `sdk:type:ICreateRoomOpts/field/new_field/value/true`（No reviewed disposition） |
| MUT-12/wildcard | FAIL | 1 | — | `REGISTRY_REVIEW_DRIFT` `registry`（Policy, explicit dispositions, Surface descriptors or contracts changed）<br>`SOURCE_CHANGED` `sdk:type:ICreateRoomOpts`（pilot source changed; review disposition, mappings and options）<br>`SOURCE_ADDED` `sdk:type:ICreateRoomOpts/field/new_field`（pilot source added; review disposition, mappings and options）<br>`SOURCE_ADDED` `sdk:type:ICreateRoomOpts/field/new_field/value/false`（pilot source added; review disposition, mappings and options）<br>`SOURCE_ADDED` `sdk:type:ICreateRoomOpts/field/new_field/value/true`（pilot source added; review disposition, mappings and options）<br>`UNKNOWN_DISPOSITION_SOURCE` `sdk:type:ICreateRoomOpts/*`（Expected a concrete source ID）<br>`PILOT_PENDING` `sdk:type:ICreateRoomOpts/field/new_field`（No reviewed disposition）<br>`PILOT_PENDING` `sdk:type:ICreateRoomOpts/field/new_field/value/false`（No reviewed disposition）<br>`PILOT_PENDING` `sdk:type:ICreateRoomOpts/field/new_field/value/true`（No reviewed disposition） |
| MUT-13 | FAIL | 1 | — | `SOURCE_REMOVED` `sdk:type:GlobalOne`（product source removed; review disposition, mappings and options）<br>`UNKNOWN_DISPOSITION_SOURCE` `sdk:type:GlobalOne`（Expected a concrete source ID）<br>`CAPABILITY_SOURCE` `room.name`（sdk:type:GlobalOne） |
| MUT-14 | FAIL | 1 | — | `OPERATION_CONTRACT` `room.name`（safe-operation）<br>`DESCRIPTOR_OPERATION` `text-input`（safe-operation）<br>`SURFACE_OPERATION` `room.create/room.name`（(missing)） |

### 额外许可证回归

- `npm run check:licensing` 通过。
- `node --test scripts/licensing.test.mts` 执行 3 项，全部通过。

<a name="global-pending"></a>

## 全局待审核来源

本清单取自路径规范化后两次完整验收的 `globalPending`。两次共有 1,184 项，ID、处置理由和来源证据一致。

这些来源的产品处置状态为 pending。试点待审为 0。

### 公开 API（450）

| 来源 ID | SDK 声明位置与符号 | 待审理由 |
| --- | --- | --- |
| `sdk:api:MatrixClient/_unstable_cancelScheduledDelayedEvent` | `lib/client.d.ts` · `_unstable_cancelScheduledDelayedEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/_unstable_delegateDelayedLeave` | `lib/client.d.ts` · `_unstable_delegateDelayedLeave` | No reviewed disposition |
| `sdk:api:MatrixClient/_unstable_getDelayedEvent` | `lib/client.d.ts` · `_unstable_getDelayedEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/_unstable_getDelayedEvents` | `lib/client.d.ts` · `_unstable_getDelayedEvents` | No reviewed disposition |
| `sdk:api:MatrixClient/_unstable_getLivekitToken` | `lib/client.d.ts` · `_unstable_getLivekitToken` | No reviewed disposition |
| `sdk:api:MatrixClient/_unstable_getRTCTransports` | `lib/client.d.ts` · `_unstable_getRTCTransports` | No reviewed disposition |
| `sdk:api:MatrixClient/_unstable_restartScheduledDelayedEvent` | `lib/client.d.ts` · `_unstable_restartScheduledDelayedEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/_unstable_sendDelayedEvent` | `lib/client.d.ts` · `_unstable_sendDelayedEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/_unstable_sendDelayedStateEvent` | `lib/client.d.ts` · `_unstable_sendDelayedStateEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/_unstable_sendScheduledDelayedEvent` | `lib/client.d.ts` · `_unstable_sendScheduledDelayedEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/_unstable_sendStickyDelayedEvent` | `lib/client.d.ts` · `_unstable_sendStickyDelayedEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/_unstable_sendStickyEvent` | `lib/client.d.ts` · `_unstable_sendStickyEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/_unstable_updateDelayedEvent` | `lib/client.d.ts` · `_unstable_updateDelayedEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/addListener` | `lib/models/typed-event-emitter.d.ts` · `addListener` | No reviewed disposition |
| `sdk:api:MatrixClient/addPushRule` | `lib/client.d.ts` · `addPushRule` | No reviewed disposition |
| `sdk:api:MatrixClient/addThreePidOnly` | `lib/client.d.ts` · `addThreePidOnly` | No reviewed disposition |
| `sdk:api:MatrixClient/agreeToTerms` | `lib/client.d.ts` · `agreeToTerms` | No reviewed disposition |
| `sdk:api:MatrixClient/backPaginateRoomEventsSearch` | `lib/client.d.ts` · `backPaginateRoomEventsSearch` | No reviewed disposition |
| `sdk:api:MatrixClient/bindThreePid` | `lib/client.d.ts` · `bindThreePid` | No reviewed disposition |
| `sdk:api:MatrixClient/bulkLookupThreePids` | `lib/client.d.ts` · `bulkLookupThreePids` | No reviewed disposition |
| `sdk:api:MatrixClient/cancelPendingEvent` | `lib/client.d.ts` · `cancelPendingEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/cancelUpload` | `lib/client.d.ts` · `cancelUpload` | No reviewed disposition |
| `sdk:api:MatrixClient/checkTurnServers` | `lib/client.d.ts` · `checkTurnServers` | No reviewed disposition |
| `sdk:api:MatrixClient/claimOneTimeKeys` | `lib/client.d.ts` · `claimOneTimeKeys` | No reviewed disposition |
| `sdk:api:MatrixClient/clearStores` | `lib/client.d.ts` · `clearStores` | No reviewed disposition |
| `sdk:api:MatrixClient/createCall` | `lib/client.d.ts` · `createCall` | No reviewed disposition |
| `sdk:api:MatrixClient/createFilter` | `lib/client.d.ts` · `createFilter` | No reviewed disposition |
| `sdk:api:MatrixClient/createGroupCall` | `lib/client.d.ts` · `createGroupCall` | No reviewed disposition |
| `sdk:api:MatrixClient/createMessagesRequest` | `lib/client.d.ts` · `createMessagesRequest` | No reviewed disposition |
| `sdk:api:MatrixClient/createThreadListMessagesRequest` | `lib/client.d.ts` · `createThreadListMessagesRequest` | No reviewed disposition |
| `sdk:api:MatrixClient/deactivateAccount` | `lib/client.d.ts` · `deactivateAccount` | No reviewed disposition |
| `sdk:api:MatrixClient/deactivateSynapseUser` | `lib/client.d.ts` · `deactivateSynapseUser` | No reviewed disposition |
| `sdk:api:MatrixClient/decryptEventIfNeeded` | `lib/client.d.ts` · `decryptEventIfNeeded` | No reviewed disposition |
| `sdk:api:MatrixClient/delegateDelayedLeave` | `lib/client.d.ts` · `delegateDelayedLeave` | No reviewed disposition |
| `sdk:api:MatrixClient/deleteAccountData` | `lib/client.d.ts` · `deleteAccountData` | No reviewed disposition |
| `sdk:api:MatrixClient/deleteDevice` | `lib/client.d.ts` · `deleteDevice` | No reviewed disposition |
| `sdk:api:MatrixClient/deleteExtendedProfileProperty` | `lib/client.d.ts` · `deleteExtendedProfileProperty` | No reviewed disposition |
| `sdk:api:MatrixClient/deleteKeysFromBackup` | `lib/client.d.ts` · `deleteKeysFromBackup` | No reviewed disposition |
| `sdk:api:MatrixClient/deleteMultipleDevices` | `lib/client.d.ts` · `deleteMultipleDevices` | No reviewed disposition |
| `sdk:api:MatrixClient/deletePushRule` | `lib/client.d.ts` · `deletePushRule` | No reviewed disposition |
| `sdk:api:MatrixClient/deleteRoomTag` | `lib/client.d.ts` · `deleteRoomTag` | No reviewed disposition |
| `sdk:api:MatrixClient/deleteThreePid` | `lib/client.d.ts` · `deleteThreePid` | No reviewed disposition |
| `sdk:api:MatrixClient/doesServerForceEncryptionForPreset` | `lib/client.d.ts` · `doesServerForceEncryptionForPreset` | No reviewed disposition |
| `sdk:api:MatrixClient/doesServerSupportExtendedProfiles` | `lib/client.d.ts` · `doesServerSupportExtendedProfiles` | No reviewed disposition |
| `sdk:api:MatrixClient/doesServerSupportMutualRooms` | `lib/client.d.ts` · `doesServerSupportMutualRooms` | No reviewed disposition |
| `sdk:api:MatrixClient/doesServerSupportThread` | `lib/client.d.ts` · `doesServerSupportThread` | No reviewed disposition |
| `sdk:api:MatrixClient/doesServerSupportUnstableFeature` | `lib/client.d.ts` · `doesServerSupportUnstableFeature` | No reviewed disposition |
| `sdk:api:MatrixClient/downloadKeysForUsers` | `lib/client.d.ts` · `downloadKeysForUsers` | No reviewed disposition |
| `sdk:api:MatrixClient/emit` | `lib/models/typed-event-emitter.d.ts` · `emit` | No reviewed disposition |
| `sdk:api:MatrixClient/emitPromised` | `lib/models/typed-event-emitter.d.ts` · `emitPromised` | No reviewed disposition |
| `sdk:api:MatrixClient/encryptAndSendToDevice` | `lib/client.d.ts` · `encryptAndSendToDevice` | No reviewed disposition |
| `sdk:api:MatrixClient/eventNames` | `lib/client.d.ts` · `MatrixClient/eventNames`<br>`@types/events/index.d.ts` · `eventNames` | No reviewed disposition |
| `sdk:api:MatrixClient/fetchCapabilities` | `lib/client.d.ts` · `fetchCapabilities` | No reviewed disposition |
| `sdk:api:MatrixClient/fetchRelations` | `lib/client.d.ts` · `fetchRelations` | No reviewed disposition |
| `sdk:api:MatrixClient/fetchRoomEvent` | `lib/client.d.ts` · `fetchRoomEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/forget` | `lib/client.d.ts` · `forget` | No reviewed disposition |
| `sdk:api:MatrixClient/generateClientSecret` | `lib/client.d.ts` · `generateClientSecret` | No reviewed disposition |
| `sdk:api:MatrixClient/getAccessToken` | `lib/client.d.ts` · `getAccessToken` | No reviewed disposition |
| `sdk:api:MatrixClient/getAccountDataFromServer` | `lib/client.d.ts` · `getAccountDataFromServer` | No reviewed disposition |
| `sdk:api:MatrixClient/getAuthMetadata` | `lib/client.d.ts` · `getAuthMetadata` | No reviewed disposition |
| `sdk:api:MatrixClient/getCachedCapabilities` | `lib/client.d.ts` · `getCachedCapabilities` | No reviewed disposition |
| `sdk:api:MatrixClient/getCanResetTimelineCallback` | `lib/client.d.ts` · `getCanResetTimelineCallback` | No reviewed disposition |
| `sdk:api:MatrixClient/getCasLoginUrl` | `lib/client.d.ts` · `getCasLoginUrl` | No reviewed disposition |
| `sdk:api:MatrixClient/getClientWellKnown` | `lib/client.d.ts` · `getClientWellKnown` | No reviewed disposition |
| `sdk:api:MatrixClient/getCrypto` | `lib/client.d.ts` · `getCrypto` | No reviewed disposition |
| `sdk:api:MatrixClient/getCurrentUploads` | `lib/client.d.ts` · `getCurrentUploads` | No reviewed disposition |
| `sdk:api:MatrixClient/getDevice` | `lib/client.d.ts` · `getDevice` | No reviewed disposition |
| `sdk:api:MatrixClient/getDeviceId` | `lib/client.d.ts` · `getDeviceId` | No reviewed disposition |
| `sdk:api:MatrixClient/getDevices` | `lib/client.d.ts` · `getDevices` | No reviewed disposition |
| `sdk:api:MatrixClient/getDomain` | `lib/client.d.ts` · `getDomain` | No reviewed disposition |
| `sdk:api:MatrixClient/getEventMapper` | `lib/client.d.ts` · `getEventMapper` | No reviewed disposition |
| `sdk:api:MatrixClient/getEventTimeline` | `lib/client.d.ts` · `getEventTimeline` | No reviewed disposition |
| `sdk:api:MatrixClient/getExtendedProfile` | `lib/client.d.ts` · `getExtendedProfile` | No reviewed disposition |
| `sdk:api:MatrixClient/getExtendedProfileProperty` | `lib/client.d.ts` · `getExtendedProfileProperty` | No reviewed disposition |
| `sdk:api:MatrixClient/getFallbackAuthUrl` | `lib/client.d.ts` · `getFallbackAuthUrl` | No reviewed disposition |
| `sdk:api:MatrixClient/getFilter` | `lib/client.d.ts` · `getFilter` | No reviewed disposition |
| `sdk:api:MatrixClient/getGroupCallForRoom` | `lib/client.d.ts` · `getGroupCallForRoom` | No reviewed disposition |
| `sdk:api:MatrixClient/getHomeserverUrl` | `lib/client.d.ts` · `getHomeserverUrl` | No reviewed disposition |
| `sdk:api:MatrixClient/getIdentityAccount` | `lib/client.d.ts` · `getIdentityAccount` | No reviewed disposition |
| `sdk:api:MatrixClient/getIdentityHashDetails` | `lib/client.d.ts` · `getIdentityHashDetails` | No reviewed disposition |
| `sdk:api:MatrixClient/getIdentityServerUrl` | `lib/client.d.ts` · `getIdentityServerUrl` | No reviewed disposition |
| `sdk:api:MatrixClient/getIgnoredUsers` | `lib/client.d.ts` · `getIgnoredUsers` | No reviewed disposition |
| `sdk:api:MatrixClient/getJoinedRoomMembers` | `lib/client.d.ts` · `getJoinedRoomMembers` | No reviewed disposition |
| `sdk:api:MatrixClient/getJoinedRooms` | `lib/client.d.ts` · `getJoinedRooms` | No reviewed disposition |
| `sdk:api:MatrixClient/getKeyChanges` | `lib/client.d.ts` · `getKeyChanges` | No reviewed disposition |
| `sdk:api:MatrixClient/getLatestTimeline` | `lib/client.d.ts` · `getLatestTimeline` | No reviewed disposition |
| `sdk:api:MatrixClient/getLivekitServiceURL` | `lib/client.d.ts` · `getLivekitServiceURL` | No reviewed disposition |
| `sdk:api:MatrixClient/getLivekitToken` | `lib/client.d.ts` · `getLivekitToken` | No reviewed disposition |
| `sdk:api:MatrixClient/getLocalAliases` | `lib/client.d.ts` · `getLocalAliases` | No reviewed disposition |
| `sdk:api:MatrixClient/getMaxListeners` | `lib/client.d.ts` · `MatrixClient/getMaxListeners`<br>`@types/events/index.d.ts` · `getMaxListeners` | No reviewed disposition |
| `sdk:api:MatrixClient/getMediaConfig` | `lib/client.d.ts` · `getMediaConfig` | No reviewed disposition |
| `sdk:api:MatrixClient/getMediaHandler` | `lib/client.d.ts` · `getMediaHandler` | No reviewed disposition |
| `sdk:api:MatrixClient/getMutualRooms` | `lib/client.d.ts` · `getMutualRooms` | No reviewed disposition |
| `sdk:api:MatrixClient/getNotifTimelineSet` | `lib/client.d.ts` · `getNotifTimelineSet` | No reviewed disposition |
| `sdk:api:MatrixClient/getOpenIdToken` | `lib/client.d.ts` · `getOpenIdToken` | No reviewed disposition |
| `sdk:api:MatrixClient/getOrCreateFilter` | `lib/client.d.ts` · `getOrCreateFilter` | No reviewed disposition |
| `sdk:api:MatrixClient/getPresence` | `lib/client.d.ts` · `getPresence` | No reviewed disposition |
| `sdk:api:MatrixClient/getProfileInfo` | `lib/client.d.ts` · `getProfileInfo` | No reviewed disposition |
| `sdk:api:MatrixClient/getPushActionsForEvent` | `lib/client.d.ts` · `getPushActionsForEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/getPushDetailsForEvent` | `lib/client.d.ts` · `getPushDetailsForEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/getPushRules` | `lib/client.d.ts` · `getPushRules` | No reviewed disposition |
| `sdk:api:MatrixClient/getPushers` | `lib/client.d.ts` · `getPushers` | No reviewed disposition |
| `sdk:api:MatrixClient/getRTCTransports` | `lib/client.d.ts` · `getRTCTransports` | No reviewed disposition |
| `sdk:api:MatrixClient/getRefreshToken` | `lib/client.d.ts` · `getRefreshToken` | No reviewed disposition |
| `sdk:api:MatrixClient/getRoom` | `lib/client.d.ts` · `getRoom` | No reviewed disposition |
| `sdk:api:MatrixClient/getRoomSummary` | `lib/client.d.ts` · `getRoomSummary` | No reviewed disposition |
| `sdk:api:MatrixClient/getRoomTags` | `lib/client.d.ts` · `getRoomTags` | No reviewed disposition |
| `sdk:api:MatrixClient/getRoomUpgradeHistory` | `lib/client.d.ts` · `getRoomUpgradeHistory` | No reviewed disposition |
| `sdk:api:MatrixClient/getRooms` | `lib/client.d.ts` · `getRooms` | No reviewed disposition |
| `sdk:api:MatrixClient/getSafeUserId` | `lib/client.d.ts` · `getSafeUserId` | No reviewed disposition |
| `sdk:api:MatrixClient/getScheduler` | `lib/client.d.ts` · `getScheduler` | No reviewed disposition |
| `sdk:api:MatrixClient/getSessionId` | `lib/client.d.ts` · `getSessionId` | No reviewed disposition |
| `sdk:api:MatrixClient/getSsoLoginUrl` | `lib/client.d.ts` · `getSsoLoginUrl` | No reviewed disposition |
| `sdk:api:MatrixClient/getSyncState` | `lib/client.d.ts` · `getSyncState` | No reviewed disposition |
| `sdk:api:MatrixClient/getSyncStateData` | `lib/client.d.ts` · `getSyncStateData` | No reviewed disposition |
| `sdk:api:MatrixClient/getTerms` | `lib/client.d.ts` · `getTerms` | No reviewed disposition |
| `sdk:api:MatrixClient/getThirdpartyLocation` | `lib/client.d.ts` · `getThirdpartyLocation` | No reviewed disposition |
| `sdk:api:MatrixClient/getThirdpartyProtocols` | `lib/client.d.ts` · `getThirdpartyProtocols` | No reviewed disposition |
| `sdk:api:MatrixClient/getThirdpartyUser` | `lib/client.d.ts` · `getThirdpartyUser` | No reviewed disposition |
| `sdk:api:MatrixClient/getThreadTimeline` | `lib/client.d.ts` · `getThreadTimeline` | No reviewed disposition |
| `sdk:api:MatrixClient/getThreePids` | `lib/client.d.ts` · `getThreePids` | No reviewed disposition |
| `sdk:api:MatrixClient/getTurnServers` | `lib/client.d.ts` · `getTurnServers` | No reviewed disposition |
| `sdk:api:MatrixClient/getTurnServersExpiry` | `lib/client.d.ts` · `getTurnServersExpiry` | No reviewed disposition |
| `sdk:api:MatrixClient/getUrlPreview` | `lib/client.d.ts` · `getUrlPreview` | No reviewed disposition |
| `sdk:api:MatrixClient/getUseE2eForGroupCall` | `lib/client.d.ts` · `getUseE2eForGroupCall` | No reviewed disposition |
| `sdk:api:MatrixClient/getUser` | `lib/client.d.ts` · `getUser` | No reviewed disposition |
| `sdk:api:MatrixClient/getUserId` | `lib/client.d.ts` · `getUserId` | No reviewed disposition |
| `sdk:api:MatrixClient/getUserIdLocalpart` | `lib/client.d.ts` · `getUserIdLocalpart` | No reviewed disposition |
| `sdk:api:MatrixClient/getUsers` | `lib/client.d.ts` · `getUsers` | No reviewed disposition |
| `sdk:api:MatrixClient/getVersions` | `lib/client.d.ts` · `getVersions` | No reviewed disposition |
| `sdk:api:MatrixClient/getVisibleRooms` | `lib/client.d.ts` · `getVisibleRooms` | No reviewed disposition |
| `sdk:api:MatrixClient/hasEncryptedRooms` | `lib/client.d.ts` · `hasEncryptedRooms` | No reviewed disposition |
| `sdk:api:MatrixClient/hasLazyLoadMembersEnabled` | `lib/client.d.ts` · `hasLazyLoadMembersEnabled` | No reviewed disposition |
| `sdk:api:MatrixClient/identityHashedLookup` | `lib/client.d.ts` · `identityHashedLookup` | No reviewed disposition |
| `sdk:api:MatrixClient/initRustCrypto` | `lib/client.d.ts` · `initRustCrypto` | No reviewed disposition |
| `sdk:api:MatrixClient/inviteByEmail` | `lib/client.d.ts` · `inviteByEmail` | No reviewed disposition |
| `sdk:api:MatrixClient/isFallbackICEServerAllowed` | `lib/client.d.ts` · `isFallbackICEServerAllowed` | No reviewed disposition |
| `sdk:api:MatrixClient/isGuest` | `lib/client.d.ts` · `isGuest` | No reviewed disposition |
| `sdk:api:MatrixClient/isInitialSyncComplete` | `lib/client.d.ts` · `isInitialSyncComplete` | No reviewed disposition |
| `sdk:api:MatrixClient/isKeyBackupKeyStored` | `lib/client.d.ts` · `isKeyBackupKeyStored` | No reviewed disposition |
| `sdk:api:MatrixClient/isLoggedIn` | `lib/client.d.ts` · `isLoggedIn` | No reviewed disposition |
| `sdk:api:MatrixClient/isRoomEncrypted` | `lib/client.d.ts` · `isRoomEncrypted` | No reviewed disposition |
| `sdk:api:MatrixClient/isSynapseAdministrator` | `lib/client.d.ts` · `isSynapseAdministrator` | No reviewed disposition |
| `sdk:api:MatrixClient/isUserIgnored` | `lib/client.d.ts` · `isUserIgnored` | No reviewed disposition |
| `sdk:api:MatrixClient/isUsernameAvailable` | `lib/client.d.ts` · `isUsernameAvailable` | No reviewed disposition |
| `sdk:api:MatrixClient/isVersionSupported` | `lib/client.d.ts` · `isVersionSupported` | No reviewed disposition |
| `sdk:api:MatrixClient/joinRoom` | `lib/client.d.ts` · `joinRoom` | No reviewed disposition |
| `sdk:api:MatrixClient/knockRoom` | `lib/client.d.ts` · `knockRoom` | No reviewed disposition |
| `sdk:api:MatrixClient/leaveRoomChain` | `lib/client.d.ts` · `leaveRoomChain` | No reviewed disposition |
| `sdk:api:MatrixClient/listenerCount` | `lib/models/typed-event-emitter.d.ts` · `listenerCount` | No reviewed disposition |
| `sdk:api:MatrixClient/listeners` | `lib/models/typed-event-emitter.d.ts` · `listeners` | No reviewed disposition |
| `sdk:api:MatrixClient/login` | `lib/client.d.ts` · `login` | No reviewed disposition |
| `sdk:api:MatrixClient/loginFlows` | `lib/client.d.ts` · `loginFlows` | No reviewed disposition |
| `sdk:api:MatrixClient/loginRequest` | `lib/client.d.ts` · `loginRequest` | No reviewed disposition |
| `sdk:api:MatrixClient/loginWithPassword` | `lib/client.d.ts` · `loginWithPassword` | No reviewed disposition |
| `sdk:api:MatrixClient/loginWithToken` | `lib/client.d.ts` · `loginWithToken` | No reviewed disposition |
| `sdk:api:MatrixClient/logout` | `lib/client.d.ts` · `logout` | No reviewed disposition |
| `sdk:api:MatrixClient/lookupThreePid` | `lib/client.d.ts` · `lookupThreePid` | No reviewed disposition |
| `sdk:api:MatrixClient/makeTxnId` | `lib/client.d.ts` · `makeTxnId` | No reviewed disposition |
| `sdk:api:MatrixClient/members` | `lib/client.d.ts` · `members` | No reviewed disposition |
| `sdk:api:MatrixClient/mxcUrlToHttp` | `lib/client.d.ts` · `mxcUrlToHttp` | No reviewed disposition |
| `sdk:api:MatrixClient/off` | `lib/models/typed-event-emitter.d.ts` · `off` | No reviewed disposition |
| `sdk:api:MatrixClient/on` | `lib/models/typed-event-emitter.d.ts` · `on` | No reviewed disposition |
| `sdk:api:MatrixClient/once` | `lib/models/typed-event-emitter.d.ts` · `once` | No reviewed disposition |
| `sdk:api:MatrixClient/paginateEventTimeline` | `lib/client.d.ts` · `paginateEventTimeline` | No reviewed disposition |
| `sdk:api:MatrixClient/patchExtendedProfile` | `lib/client.d.ts` · `patchExtendedProfile` | No reviewed disposition |
| `sdk:api:MatrixClient/peekInRoom` | `lib/client.d.ts` · `peekInRoom` | No reviewed disposition |
| `sdk:api:MatrixClient/prependListener` | `lib/models/typed-event-emitter.d.ts` · `prependListener` | No reviewed disposition |
| `sdk:api:MatrixClient/prependOnceListener` | `lib/models/typed-event-emitter.d.ts` · `prependOnceListener` | No reviewed disposition |
| `sdk:api:MatrixClient/processAggregatedTimelineEvents` | `lib/client.d.ts` · `processAggregatedTimelineEvents` | No reviewed disposition |
| `sdk:api:MatrixClient/processBeaconEvents` | `lib/client.d.ts` · `processBeaconEvents` | No reviewed disposition |
| `sdk:api:MatrixClient/processRoomEventsSearch` | `lib/client.d.ts` · `processRoomEventsSearch` | No reviewed disposition |
| `sdk:api:MatrixClient/processThreadEvents` | `lib/client.d.ts` · `processThreadEvents` | No reviewed disposition |
| `sdk:api:MatrixClient/processThreadRoots` | `lib/client.d.ts` · `processThreadRoots` | No reviewed disposition |
| `sdk:api:MatrixClient/publicRooms` | `lib/client.d.ts` · `publicRooms` | No reviewed disposition |
| `sdk:api:MatrixClient/queueToDevice` | `lib/client.d.ts` · `queueToDevice` | No reviewed disposition |
| `sdk:api:MatrixClient/rawListeners` | `lib/models/typed-event-emitter.d.ts` · `rawListeners` | No reviewed disposition |
| `sdk:api:MatrixClient/redactEvent` | `lib/client.d.ts` · `redactEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/refreshToken` | `lib/client.d.ts` · `refreshToken` | No reviewed disposition |
| `sdk:api:MatrixClient/register` | `lib/client.d.ts` · `register` | No reviewed disposition |
| `sdk:api:MatrixClient/registerGuest` | `lib/client.d.ts` · `registerGuest` | No reviewed disposition |
| `sdk:api:MatrixClient/registerRequest` | `lib/client.d.ts` · `registerRequest` | No reviewed disposition |
| `sdk:api:MatrixClient/registerWithIdentityServer` | `lib/client.d.ts` · `registerWithIdentityServer` | No reviewed disposition |
| `sdk:api:MatrixClient/relations` | `lib/client.d.ts` · `relations` | No reviewed disposition |
| `sdk:api:MatrixClient/removeAllListeners` | `lib/models/typed-event-emitter.d.ts` · `removeAllListeners` | No reviewed disposition |
| `sdk:api:MatrixClient/removeListener` | `lib/models/typed-event-emitter.d.ts` · `removeListener` | No reviewed disposition |
| `sdk:api:MatrixClient/removePusher` | `lib/client.d.ts` · `removePusher` | No reviewed disposition |
| `sdk:api:MatrixClient/reportEvent` | `lib/client.d.ts` · `reportEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/requestAdd3pidEmailToken` | `lib/client.d.ts` · `requestAdd3pidEmailToken` | No reviewed disposition |
| `sdk:api:MatrixClient/requestAdd3pidMsisdnToken` | `lib/client.d.ts` · `requestAdd3pidMsisdnToken` | No reviewed disposition |
| `sdk:api:MatrixClient/requestEmailToken` | `lib/client.d.ts` · `requestEmailToken` | No reviewed disposition |
| `sdk:api:MatrixClient/requestLoginToken` | `lib/client.d.ts` · `requestLoginToken` | No reviewed disposition |
| `sdk:api:MatrixClient/requestMsisdnToken` | `lib/client.d.ts` · `requestMsisdnToken` | No reviewed disposition |
| `sdk:api:MatrixClient/requestPasswordEmailToken` | `lib/client.d.ts` · `requestPasswordEmailToken` | No reviewed disposition |
| `sdk:api:MatrixClient/requestPasswordMsisdnToken` | `lib/client.d.ts` · `requestPasswordMsisdnToken` | No reviewed disposition |
| `sdk:api:MatrixClient/requestRegisterEmailToken` | `lib/client.d.ts` · `requestRegisterEmailToken` | No reviewed disposition |
| `sdk:api:MatrixClient/requestRegisterMsisdnToken` | `lib/client.d.ts` · `requestRegisterMsisdnToken` | No reviewed disposition |
| `sdk:api:MatrixClient/resendEvent` | `lib/client.d.ts` · `resendEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/resetNotifTimelineSet` | `lib/client.d.ts` · `resetNotifTimelineSet` | No reviewed disposition |
| `sdk:api:MatrixClient/retryImmediately` | `lib/client.d.ts` · `retryImmediately` | No reviewed disposition |
| `sdk:api:MatrixClient/roomInitialSync` | `lib/client.d.ts` · `roomInitialSync` | No reviewed disposition |
| `sdk:api:MatrixClient/roomState` | `lib/client.d.ts` · `roomState` | No reviewed disposition |
| `sdk:api:MatrixClient/scrollback` | `lib/client.d.ts` · `scrollback` | No reviewed disposition |
| `sdk:api:MatrixClient/search` | `lib/client.d.ts` · `search` | No reviewed disposition |
| `sdk:api:MatrixClient/searchMessageText` | `lib/client.d.ts` · `searchMessageText` | No reviewed disposition |
| `sdk:api:MatrixClient/searchRoomEvents` | `lib/client.d.ts` · `searchRoomEvents` | No reviewed disposition |
| `sdk:api:MatrixClient/searchUserDirectory` | `lib/client.d.ts` · `searchUserDirectory` | No reviewed disposition |
| `sdk:api:MatrixClient/sendEmoteMessage` | `lib/client.d.ts` · `sendEmoteMessage` | No reviewed disposition |
| `sdk:api:MatrixClient/sendEvent` | `lib/client.d.ts` · `sendEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/sendHtmlEmote` | `lib/client.d.ts` · `sendHtmlEmote` | No reviewed disposition |
| `sdk:api:MatrixClient/sendHtmlMessage` | `lib/client.d.ts` · `sendHtmlMessage` | No reviewed disposition |
| `sdk:api:MatrixClient/sendHtmlNotice` | `lib/client.d.ts` · `sendHtmlNotice` | No reviewed disposition |
| `sdk:api:MatrixClient/sendImageMessage` | `lib/client.d.ts` · `sendImageMessage` | No reviewed disposition |
| `sdk:api:MatrixClient/sendMessage` | `lib/client.d.ts` · `sendMessage` | No reviewed disposition |
| `sdk:api:MatrixClient/sendNotice` | `lib/client.d.ts` · `sendNotice` | No reviewed disposition |
| `sdk:api:MatrixClient/sendReadReceipt` | `lib/client.d.ts` · `sendReadReceipt` | No reviewed disposition |
| `sdk:api:MatrixClient/sendReceipt` | `lib/client.d.ts` · `sendReceipt` | No reviewed disposition |
| `sdk:api:MatrixClient/sendRtcDecline` | `lib/client.d.ts` · `sendRtcDecline` | No reviewed disposition |
| `sdk:api:MatrixClient/sendStickerMessage` | `lib/client.d.ts` · `sendStickerMessage` | No reviewed disposition |
| `sdk:api:MatrixClient/sendTextMessage` | `lib/client.d.ts` · `sendTextMessage` | No reviewed disposition |
| `sdk:api:MatrixClient/sendToDevice` | `lib/client.d.ts` · `sendToDevice` | No reviewed disposition |
| `sdk:api:MatrixClient/sendTyping` | `lib/client.d.ts` · `sendTyping` | No reviewed disposition |
| `sdk:api:MatrixClient/setAccessToken` | `lib/client.d.ts` · `setAccessToken` | No reviewed disposition |
| `sdk:api:MatrixClient/setAccountDataRaw` | `lib/client.d.ts` · `setAccountDataRaw` | No reviewed disposition |
| `sdk:api:MatrixClient/setAvatarUrl` | `lib/client.d.ts` · `setAvatarUrl` | No reviewed disposition |
| `sdk:api:MatrixClient/setCanResetTimelineCallback` | `lib/client.d.ts` · `setCanResetTimelineCallback` | No reviewed disposition |
| `sdk:api:MatrixClient/setDeviceDetails` | `lib/client.d.ts` · `setDeviceDetails` | No reviewed disposition |
| `sdk:api:MatrixClient/setDisplayName` | `lib/client.d.ts` · `setDisplayName` | No reviewed disposition |
| `sdk:api:MatrixClient/setExtendedProfile` | `lib/client.d.ts` · `setExtendedProfile` | No reviewed disposition |
| `sdk:api:MatrixClient/setExtendedProfileProperty` | `lib/client.d.ts` · `setExtendedProfileProperty` | No reviewed disposition |
| `sdk:api:MatrixClient/setFallbackICEServerAllowed` | `lib/client.d.ts` · `setFallbackICEServerAllowed` | No reviewed disposition |
| `sdk:api:MatrixClient/setForceTURN` | `lib/client.d.ts` · `setForceTURN` | No reviewed disposition |
| `sdk:api:MatrixClient/setGuest` | `lib/client.d.ts` · `setGuest` | No reviewed disposition |
| `sdk:api:MatrixClient/setGuestAccess` | `lib/client.d.ts` · `setGuestAccess` | No reviewed disposition |
| `sdk:api:MatrixClient/setIdentityServerUrl` | `lib/client.d.ts` · `setIdentityServerUrl` | No reviewed disposition |
| `sdk:api:MatrixClient/setIgnoredUsers` | `lib/client.d.ts` · `setIgnoredUsers` | No reviewed disposition |
| `sdk:api:MatrixClient/setLivekitServiceURL` | `lib/client.d.ts` · `setLivekitServiceURL` | No reviewed disposition |
| `sdk:api:MatrixClient/setLocalNotificationSettings` | `lib/client.d.ts` · `setLocalNotificationSettings` | No reviewed disposition |
| `sdk:api:MatrixClient/setMaxListeners` | `lib/client.d.ts` · `MatrixClient/setMaxListeners`<br>`@types/events/index.d.ts` · `setMaxListeners` | No reviewed disposition |
| `sdk:api:MatrixClient/setNotifTimelineSet` | `lib/client.d.ts` · `setNotifTimelineSet` | No reviewed disposition |
| `sdk:api:MatrixClient/setPassword` | `lib/client.d.ts` · `setPassword` | No reviewed disposition |
| `sdk:api:MatrixClient/setPowerLevel` | `lib/client.d.ts` · `setPowerLevel` | No reviewed disposition |
| `sdk:api:MatrixClient/setPresence` | `lib/client.d.ts` · `setPresence` | No reviewed disposition |
| `sdk:api:MatrixClient/setProfileInfo` | `lib/client.d.ts` · `setProfileInfo` | No reviewed disposition |
| `sdk:api:MatrixClient/setPushRuleActions` | `lib/client.d.ts` · `setPushRuleActions` | No reviewed disposition |
| `sdk:api:MatrixClient/setPushRuleEnabled` | `lib/client.d.ts` · `setPushRuleEnabled` | No reviewed disposition |
| `sdk:api:MatrixClient/setPushRules` | `lib/client.d.ts` · `setPushRules` | No reviewed disposition |
| `sdk:api:MatrixClient/setPusher` | `lib/client.d.ts` · `setPusher` | No reviewed disposition |
| `sdk:api:MatrixClient/setRoomAccountData` | `lib/client.d.ts` · `setRoomAccountData` | No reviewed disposition |
| `sdk:api:MatrixClient/setRoomReadMarkers` | `lib/client.d.ts` · `setRoomReadMarkers` | No reviewed disposition |
| `sdk:api:MatrixClient/setRoomReadMarkersHttpRequest` | `lib/client.d.ts` · `setRoomReadMarkersHttpRequest` | No reviewed disposition |
| `sdk:api:MatrixClient/setRoomTag` | `lib/client.d.ts` · `setRoomTag` | No reviewed disposition |
| `sdk:api:MatrixClient/setSupportsCallTransfer` | `lib/client.d.ts` · `setSupportsCallTransfer` | No reviewed disposition |
| `sdk:api:MatrixClient/setSyncPresence` | `lib/client.d.ts` · `setSyncPresence` | No reviewed disposition |
| `sdk:api:MatrixClient/slidingSync` | `lib/client.d.ts` · `slidingSync` | No reviewed disposition |
| `sdk:api:MatrixClient/startClient` | `lib/client.d.ts` · `startClient` | No reviewed disposition |
| `sdk:api:MatrixClient/stopClient` | `lib/client.d.ts` · `stopClient` | No reviewed disposition |
| `sdk:api:MatrixClient/stopPeeking` | `lib/client.d.ts` · `stopPeeking` | No reviewed disposition |
| `sdk:api:MatrixClient/storeClientOptions` | `lib/client.d.ts` · `storeClientOptions` | No reviewed disposition |
| `sdk:api:MatrixClient/submitMsisdnToken` | `lib/client.d.ts` · `submitMsisdnToken` | No reviewed disposition |
| `sdk:api:MatrixClient/submitMsisdnTokenOtherUrl` | `lib/client.d.ts` · `submitMsisdnTokenOtherUrl` | No reviewed disposition |
| `sdk:api:MatrixClient/supportsIntentionalMentions` | `lib/client.d.ts` · `supportsIntentionalMentions` | No reviewed disposition |
| `sdk:api:MatrixClient/supportsThreads` | `lib/client.d.ts` · `supportsThreads` | No reviewed disposition |
| `sdk:api:MatrixClient/supportsVoip` | `lib/client.d.ts` · `supportsVoip` | No reviewed disposition |
| `sdk:api:MatrixClient/syncLeftRooms` | `lib/client.d.ts` · `syncLeftRooms` | No reviewed disposition |
| `sdk:api:MatrixClient/timestampToEvent` | `lib/client.d.ts` · `timestampToEvent` | No reviewed disposition |
| `sdk:api:MatrixClient/turnServer` | `lib/client.d.ts` · `turnServer` | No reviewed disposition |
| `sdk:api:MatrixClient/unbindThreePid` | `lib/client.d.ts` · `unbindThreePid` | No reviewed disposition |
| `sdk:api:MatrixClient/unstableCreateFileTree` | `lib/client.d.ts` · `unstableCreateFileTree` | No reviewed disposition |
| `sdk:api:MatrixClient/unstableGetFileTreeSpace` | `lib/client.d.ts` · `unstableGetFileTreeSpace` | No reviewed disposition |
| `sdk:api:MatrixClient/unstable_createLiveBeacon` | `lib/client.d.ts` · `unstable_createLiveBeacon` | No reviewed disposition |
| `sdk:api:MatrixClient/unstable_setLiveBeacon` | `lib/client.d.ts` · `unstable_setLiveBeacon` | No reviewed disposition |
| `sdk:api:MatrixClient/uploadDeviceSigningKeys` | `lib/client.d.ts` · `uploadDeviceSigningKeys` | No reviewed disposition |
| `sdk:api:MatrixClient/uploadKeySignatures` | `lib/client.d.ts` · `uploadKeySignatures` | No reviewed disposition |
| `sdk:api:MatrixClient/uploadKeysRequest` | `lib/client.d.ts` · `uploadKeysRequest` | No reviewed disposition |
| `sdk:api:MatrixClient/waitForClientWellKnown` | `lib/client.d.ts` · `waitForClientWellKnown` | No reviewed disposition |
| `sdk:api:MatrixClient/waitUntilRoomReadyForGroupCalls` | `lib/client.d.ts` · `waitUntilRoomReadyForGroupCalls` | No reviewed disposition |
| `sdk:api:MatrixClient/whoami` | `lib/client.d.ts` · `whoami` | No reviewed disposition |
| `sdk:api:MatrixClient/whoisSynapseUser` | `lib/client.d.ts` · `whoisSynapseUser` | No reviewed disposition |
| `sdk:api:Room/_unstable_addStickyEvents` | `lib/models/room.d.ts` · `_unstable_addStickyEvents` | No reviewed disposition |
| `sdk:api:Room/_unstable_getKeyedStickyEvent` | `lib/models/room.d.ts` · `_unstable_getKeyedStickyEvent` | No reviewed disposition |
| `sdk:api:Room/_unstable_getStickyEvents` | `lib/models/room.d.ts` · `_unstable_getStickyEvents` | No reviewed disposition |
| `sdk:api:Room/_unstable_getUnkeyedStickyEvent` | `lib/models/room.d.ts` · `_unstable_getUnkeyedStickyEvent` | No reviewed disposition |
| `sdk:api:Room/addAccountData` | `lib/models/room.d.ts` · `addAccountData` | No reviewed disposition |
| `sdk:api:Room/addEphemeralEvents` | `lib/models/room.d.ts` · `addEphemeralEvents` | No reviewed disposition |
| `sdk:api:Room/addEventsToTimeline` | `lib/models/room.d.ts` · `addEventsToTimeline` | No reviewed disposition |
| `sdk:api:Room/addListener` | `lib/models/typed-event-emitter.d.ts` · `addListener` | No reviewed disposition |
| `sdk:api:Room/addLiveEvents` | `lib/models/room.d.ts` · `addLiveEvents` | No reviewed disposition |
| `sdk:api:Room/addLocalEchoReceipt` | `lib/models/read-receipt.d.ts` · `addLocalEchoReceipt` | No reviewed disposition |
| `sdk:api:Room/addPendingEvent` | `lib/models/room.d.ts` · `addPendingEvent` | No reviewed disposition |
| `sdk:api:Room/addReceipt` | `lib/models/room.d.ts` · `addReceipt` | No reviewed disposition |
| `sdk:api:Room/addReceiptToStructure` | `lib/models/read-receipt.d.ts` · `addReceiptToStructure` | No reviewed disposition |
| `sdk:api:Room/addTags` | `lib/models/room.d.ts` · `addTags` | No reviewed disposition |
| `sdk:api:Room/addTimeline` | `lib/models/room.d.ts` · `addTimeline` | No reviewed disposition |
| `sdk:api:Room/canInvite` | `lib/models/room.d.ts` · `canInvite` | No reviewed disposition |
| `sdk:api:Room/clearLoadedMembersIfNeeded` | `lib/models/room.d.ts` · `clearLoadedMembersIfNeeded` | No reviewed disposition |
| `sdk:api:Room/compareEventOrdering` | `lib/models/room.d.ts` · `compareEventOrdering` | No reviewed disposition |
| `sdk:api:Room/createThread` | `lib/models/room.d.ts` · `createThread` | No reviewed disposition |
| `sdk:api:Room/createThreadsTimelineSets` | `lib/models/room.d.ts` · `createThreadsTimelineSets` | No reviewed disposition |
| `sdk:api:Room/decryptAllEvents` | `lib/models/room.d.ts` · `decryptAllEvents` | No reviewed disposition |
| `sdk:api:Room/decryptCriticalEvents` | `lib/models/room.d.ts` · `decryptCriticalEvents` | No reviewed disposition |
| `sdk:api:Room/dispose` | `lib/models/room.d.ts` · `dispose` | No reviewed disposition |
| `sdk:api:Room/emit` | `lib/models/typed-event-emitter.d.ts` · `emit` | No reviewed disposition |
| `sdk:api:Room/emitPromised` | `lib/models/typed-event-emitter.d.ts` · `emitPromised` | No reviewed disposition |
| `sdk:api:Room/eventNames` | `lib/models/room.d.ts` · `Room/eventNames`<br>`@types/events/index.d.ts` · `eventNames` | No reviewed disposition |
| `sdk:api:Room/eventShouldLiveIn` | `lib/models/room.d.ts` · `eventShouldLiveIn` | No reviewed disposition |
| `sdk:api:Room/fetchRoomThreads` | `lib/models/room.d.ts` · `fetchRoomThreads` | No reviewed disposition |
| `sdk:api:Room/findEventById` | `lib/models/room.d.ts` · `findEventById` | No reviewed disposition |
| `sdk:api:Room/findPredecessor` | `lib/models/room.d.ts` · `findPredecessor` | No reviewed disposition |
| `sdk:api:Room/findThreadForEvent` | `lib/models/room.d.ts` · `findThreadForEvent` | No reviewed disposition |
| `sdk:api:Room/fixupNotifications` | `lib/models/room.d.ts` · `fixupNotifications` | No reviewed disposition |
| `sdk:api:Room/getAccountData` | `lib/models/room.d.ts` · `getAccountData` | No reviewed disposition |
| `sdk:api:Room/getAltAliases` | `lib/models/room.d.ts` · `getAltAliases` | No reviewed disposition |
| `sdk:api:Room/getAvatarFallbackMember` | `lib/models/room.d.ts` · `getAvatarFallbackMember` | No reviewed disposition |
| `sdk:api:Room/getAvatarUrl` | `lib/models/room.d.ts` · `getAvatarUrl` | No reviewed disposition |
| `sdk:api:Room/getBlacklistUnverifiedDevices` | `lib/models/room.d.ts` · `getBlacklistUnverifiedDevices` | No reviewed disposition |
| `sdk:api:Room/getBumpStamp` | `lib/models/room.d.ts` · `getBumpStamp` | No reviewed disposition |
| `sdk:api:Room/getCanonicalAlias` | `lib/models/room.d.ts` · `getCanonicalAlias` | No reviewed disposition |
| `sdk:api:Room/getCreator` | `lib/models/room.d.ts` · `getCreator` | No reviewed disposition |
| `sdk:api:Room/getDMInviter` | `lib/models/room.d.ts` · `getDMInviter` | No reviewed disposition |
| `sdk:api:Room/getDefaultRoomName` | `lib/models/room.d.ts` · `getDefaultRoomName` | No reviewed disposition |
| `sdk:api:Room/getEncryptionTargetMembers` | `lib/models/room.d.ts` · `getEncryptionTargetMembers` | No reviewed disposition |
| `sdk:api:Room/getEventForTxnId` | `lib/models/room.d.ts` · `getEventForTxnId` | No reviewed disposition |
| `sdk:api:Room/getEventReadUpTo` | `lib/models/read-receipt.d.ts` · `getEventReadUpTo` | No reviewed disposition |
| `sdk:api:Room/getGuestAccess` | `lib/models/room.d.ts` · `getGuestAccess` | No reviewed disposition |
| `sdk:api:Room/getHistoryVisibility` | `lib/models/room.d.ts` · `getHistoryVisibility` | No reviewed disposition |
| `sdk:api:Room/getInvitedAndJoinedMemberCount` | `lib/models/room.d.ts` · `getInvitedAndJoinedMemberCount` | No reviewed disposition |
| `sdk:api:Room/getInvitedMemberCount` | `lib/models/room.d.ts` · `getInvitedMemberCount` | No reviewed disposition |
| `sdk:api:Room/getJoinedMemberCount` | `lib/models/room.d.ts` · `getJoinedMemberCount` | No reviewed disposition |
| `sdk:api:Room/getJoinedMembers` | `lib/models/room.d.ts` · `getJoinedMembers` | No reviewed disposition |
| `sdk:api:Room/getLastActiveTimestamp` | `lib/models/room.d.ts` · `getLastActiveTimestamp` | No reviewed disposition |
| `sdk:api:Room/getLastLiveEvent` | `lib/models/room.d.ts` · `getLastLiveEvent` | No reviewed disposition |
| `sdk:api:Room/getLastThread` | `lib/models/room.d.ts` · `getLastThread` | No reviewed disposition |
| `sdk:api:Room/getLastUnthreadedReceiptFor` | `lib/models/room.d.ts` · `getLastUnthreadedReceiptFor` | No reviewed disposition |
| `sdk:api:Room/getLiveTimeline` | `lib/models/room.d.ts` · `getLiveTimeline` | No reviewed disposition |
| `sdk:api:Room/getMaxListeners` | `lib/models/room.d.ts` · `Room/getMaxListeners`<br>`@types/events/index.d.ts` · `getMaxListeners` | No reviewed disposition |
| `sdk:api:Room/getMember` | `lib/models/room.d.ts` · `getMember` | No reviewed disposition |
| `sdk:api:Room/getMembersWithMembership` | `lib/models/room.d.ts` · `getMembersWithMembership` | No reviewed disposition |
| `sdk:api:Room/getMxcAvatarUrl` | `lib/models/room.d.ts` · `getMxcAvatarUrl` | No reviewed disposition |
| `sdk:api:Room/getOldestThreadedReceiptTs` | `lib/models/room.d.ts` · `getOldestThreadedReceiptTs` | No reviewed disposition |
| `sdk:api:Room/getOrCreateFilteredTimelineSet` | `lib/models/room.d.ts` · `getOrCreateFilteredTimelineSet` | No reviewed disposition |
| `sdk:api:Room/getPendingEvent` | `lib/models/room.d.ts` · `getPendingEvent` | No reviewed disposition |
| `sdk:api:Room/getPendingEvents` | `lib/models/room.d.ts` · `getPendingEvents` | No reviewed disposition |
| `sdk:api:Room/getReadReceiptForUserId` | `lib/models/read-receipt.d.ts` · `getReadReceiptForUserId` | No reviewed disposition |
| `sdk:api:Room/getReceiptsForEvent` | `lib/models/read-receipt.d.ts` · `getReceiptsForEvent` | No reviewed disposition |
| `sdk:api:Room/getRecommendedVersion` | `lib/models/room.d.ts` · `getRecommendedVersion` | No reviewed disposition |
| `sdk:api:Room/getRoomUnreadNotificationCount` | `lib/models/room.d.ts` · `getRoomUnreadNotificationCount` | No reviewed disposition |
| `sdk:api:Room/getThread` | `lib/models/room.d.ts` · `getThread` | No reviewed disposition |
| `sdk:api:Room/getThreadUnreadNotificationCount` | `lib/models/room.d.ts` · `getThreadUnreadNotificationCount` | No reviewed disposition |
| `sdk:api:Room/getThreads` | `lib/models/room.d.ts` · `getThreads` | No reviewed disposition |
| `sdk:api:Room/getTimelineForEvent` | `lib/models/room.d.ts` · `getTimelineForEvent` | No reviewed disposition |
| `sdk:api:Room/getTimelineNeedsRefresh` | `lib/models/room.d.ts` · `getTimelineNeedsRefresh` | No reviewed disposition |
| `sdk:api:Room/getTimelineSets` | `lib/models/room.d.ts` · `getTimelineSets` | No reviewed disposition |
| `sdk:api:Room/getUnfilteredTimelineSet` | `lib/models/room.d.ts` · `getUnfilteredTimelineSet` | No reviewed disposition |
| `sdk:api:Room/getUnreadCountForEventContext` | `lib/models/room.d.ts` · `getUnreadCountForEventContext` | No reviewed disposition |
| `sdk:api:Room/getUnreadNotificationCount` | `lib/models/room.d.ts` · `getUnreadNotificationCount` | No reviewed disposition |
| `sdk:api:Room/getUsersReadUpTo` | `lib/models/read-receipt.d.ts` · `getUsersReadUpTo` | No reviewed disposition |
| `sdk:api:Room/guessDMUserId` | `lib/models/room.d.ts` · `guessDMUserId` | No reviewed disposition |
| `sdk:api:Room/handleRemoteEcho` | `lib/models/room.d.ts` · `handleRemoteEcho` | No reviewed disposition |
| `sdk:api:Room/hasEncryptionStateEvent` | `lib/models/room.d.ts` · `hasEncryptionStateEvent` | No reviewed disposition |
| `sdk:api:Room/hasMembershipState` | `lib/models/room.d.ts` · `hasMembershipState` | No reviewed disposition |
| `sdk:api:Room/hasPendingEvent` | `lib/models/room.d.ts` · `hasPendingEvent` | No reviewed disposition |
| `sdk:api:Room/hasThreadUnreadNotification` | `lib/models/room.d.ts` · `hasThreadUnreadNotification` | No reviewed disposition |
| `sdk:api:Room/hasUserReadEvent` | `lib/models/room.d.ts` · `hasUserReadEvent` | No reviewed disposition |
| `sdk:api:Room/isCallRoom` | `lib/models/room.d.ts` · `isCallRoom` | No reviewed disposition |
| `sdk:api:Room/isElementVideoRoom` | `lib/models/room.d.ts` · `isElementVideoRoom` | No reviewed disposition |
| `sdk:api:Room/listenerCount` | `lib/models/typed-event-emitter.d.ts` · `listenerCount` | No reviewed disposition |
| `sdk:api:Room/listeners` | `lib/models/typed-event-emitter.d.ts` · `listeners` | No reviewed disposition |
| `sdk:api:Room/loadMembersIfNeeded` | `lib/models/room.d.ts` · `loadMembersIfNeeded` | No reviewed disposition |
| `sdk:api:Room/maySendMessage` | `lib/models/room.d.ts` · `maySendMessage` | No reviewed disposition |
| `sdk:api:Room/membersLoaded` | `lib/models/room.d.ts` · `membersLoaded` | No reviewed disposition |
| `sdk:api:Room/off` | `lib/models/typed-event-emitter.d.ts` · `off` | No reviewed disposition |
| `sdk:api:Room/on` | `lib/models/typed-event-emitter.d.ts` · `on` | No reviewed disposition |
| `sdk:api:Room/once` | `lib/models/typed-event-emitter.d.ts` · `once` | No reviewed disposition |
| `sdk:api:Room/partitionThreadedEvents` | `lib/models/room.d.ts` · `partitionThreadedEvents` | No reviewed disposition |
| `sdk:api:Room/prependListener` | `lib/models/typed-event-emitter.d.ts` · `prependListener` | No reviewed disposition |
| `sdk:api:Room/prependOnceListener` | `lib/models/typed-event-emitter.d.ts` · `prependOnceListener` | No reviewed disposition |
| `sdk:api:Room/processPollEvents` | `lib/models/room.d.ts` · `processPollEvents` | No reviewed disposition |
| `sdk:api:Room/processThreadRoots` | `lib/models/room.d.ts` · `processThreadRoots` | No reviewed disposition |
| `sdk:api:Room/processThreadedEvents` | `lib/models/room.d.ts` · `processThreadedEvents` | No reviewed disposition |
| `sdk:api:Room/rawListeners` | `lib/models/typed-event-emitter.d.ts` · `rawListeners` | No reviewed disposition |
| `sdk:api:Room/recalculate` | `lib/models/room.d.ts` · `recalculate` | No reviewed disposition |
| `sdk:api:Room/refreshLiveTimeline` | `lib/models/room.d.ts` · `refreshLiveTimeline` | No reviewed disposition |
| `sdk:api:Room/removeAllListeners` | `lib/models/typed-event-emitter.d.ts` · `removeAllListeners` | No reviewed disposition |
| `sdk:api:Room/removeEvent` | `lib/models/room.d.ts` · `removeEvent` | No reviewed disposition |
| `sdk:api:Room/removeEvents` | `lib/models/room.d.ts` · `removeEvents` | No reviewed disposition |
| `sdk:api:Room/removeFilteredTimelineSet` | `lib/models/room.d.ts` · `removeFilteredTimelineSet` | No reviewed disposition |
| `sdk:api:Room/removeListener` | `lib/models/typed-event-emitter.d.ts` · `removeListener` | No reviewed disposition |
| `sdk:api:Room/removePendingEvent` | `lib/models/room.d.ts` · `removePendingEvent` | No reviewed disposition |
| `sdk:api:Room/resetLiveTimeline` | `lib/models/room.d.ts` · `resetLiveTimeline` | No reviewed disposition |
| `sdk:api:Room/resetThreadUnreadNotificationCountFromSync` | `lib/models/room.d.ts` · `resetThreadUnreadNotificationCountFromSync` | No reviewed disposition |
| `sdk:api:Room/setBlacklistUnverifiedDevices` | `lib/models/room.d.ts` · `setBlacklistUnverifiedDevices` | No reviewed disposition |
| `sdk:api:Room/setBumpStamp` | `lib/models/room.d.ts` · `setBumpStamp` | No reviewed disposition |
| `sdk:api:Room/setMSC4186SummaryData` | `lib/models/room.d.ts` · `setMSC4186SummaryData` | No reviewed disposition |
| `sdk:api:Room/setMaxListeners` | `lib/models/room.d.ts` · `Room/setMaxListeners`<br>`@types/events/index.d.ts` · `setMaxListeners` | No reviewed disposition |
| `sdk:api:Room/setSummary` | `lib/models/room.d.ts` · `setSummary` | No reviewed disposition |
| `sdk:api:Room/setThreadUnreadNotificationCount` | `lib/models/room.d.ts` · `setThreadUnreadNotificationCount` | No reviewed disposition |
| `sdk:api:Room/setTimelineNeedsRefresh` | `lib/models/room.d.ts` · `setTimelineNeedsRefresh` | No reviewed disposition |
| `sdk:api:Room/setUnread` | `lib/models/room.d.ts` · `setUnread` | No reviewed disposition |
| `sdk:api:Room/setUnreadNotificationCount` | `lib/models/room.d.ts` · `setUnreadNotificationCount` | No reviewed disposition |
| `sdk:api:Room/shouldEncryptForInvitedMembers` | `lib/models/room.d.ts` · `shouldEncryptForInvitedMembers` | No reviewed disposition |
| `sdk:api:Room/updateMyMembership` | `lib/models/room.d.ts` · `updateMyMembership` | No reviewed disposition |
| `sdk:api:Room/updatePendingEvent` | `lib/models/room.d.ts` · `updatePendingEvent` | No reviewed disposition |
| `sdk:api:Room/userMayUpgradeRoom` | `lib/models/room.d.ts` · `userMayUpgradeRoom` | No reviewed disposition |
| `sdk:api:RoomState/addListener` | `lib/models/typed-event-emitter.d.ts` · `addListener` | No reviewed disposition |
| `sdk:api:RoomState/clearOutOfBandMembers` | `lib/models/room-state.d.ts` · `clearOutOfBandMembers` | No reviewed disposition |
| `sdk:api:RoomState/clone` | `lib/models/room-state.d.ts` · `clone` | No reviewed disposition |
| `sdk:api:RoomState/emit` | `lib/models/typed-event-emitter.d.ts` · `emit` | No reviewed disposition |
| `sdk:api:RoomState/emitPromised` | `lib/models/typed-event-emitter.d.ts` · `emitPromised` | No reviewed disposition |
| `sdk:api:RoomState/eventNames` | `lib/models/room-state.d.ts` · `RoomState/eventNames`<br>`@types/events/index.d.ts` · `eventNames` | No reviewed disposition |
| `sdk:api:RoomState/findPredecessor` | `lib/models/room-state.d.ts` · `findPredecessor` | No reviewed disposition |
| `sdk:api:RoomState/getGuestAccess` | `lib/models/room-state.d.ts` · `getGuestAccess` | No reviewed disposition |
| `sdk:api:RoomState/getHistoryVisibility` | `lib/models/room-state.d.ts` · `getHistoryVisibility` | No reviewed disposition |
| `sdk:api:RoomState/getInviteForThreePidToken` | `lib/models/room-state.d.ts` · `getInviteForThreePidToken` | No reviewed disposition |
| `sdk:api:RoomState/getInvitedMemberCount` | `lib/models/room-state.d.ts` · `getInvitedMemberCount` | No reviewed disposition |
| `sdk:api:RoomState/getJoinedMemberCount` | `lib/models/room-state.d.ts` · `getJoinedMemberCount` | No reviewed disposition |
| `sdk:api:RoomState/getLastModifiedTime` | `lib/models/room-state.d.ts` · `getLastModifiedTime` | No reviewed disposition |
| `sdk:api:RoomState/getMaxListeners` | `lib/models/room-state.d.ts` · `RoomState/getMaxListeners`<br>`@types/events/index.d.ts` · `getMaxListeners` | No reviewed disposition |
| `sdk:api:RoomState/getMember` | `lib/models/room-state.d.ts` · `getMember` | No reviewed disposition |
| `sdk:api:RoomState/getMembersExcept` | `lib/models/room-state.d.ts` · `getMembersExcept` | No reviewed disposition |
| `sdk:api:RoomState/getRoomVersion` | `lib/models/room-state.d.ts` · `getRoomVersion` | No reviewed disposition |
| `sdk:api:RoomState/getSentinelMember` | `lib/models/room-state.d.ts` · `getSentinelMember` | No reviewed disposition |
| `sdk:api:RoomState/getUserIdsWithDisplayName` | `lib/models/room-state.d.ts` · `getUserIdsWithDisplayName` | No reviewed disposition |
| `sdk:api:RoomState/hasSufficientPowerLevelFor` | `lib/models/room-state.d.ts` · `hasSufficientPowerLevelFor` | No reviewed disposition |
| `sdk:api:RoomState/listenerCount` | `lib/models/typed-event-emitter.d.ts` · `listenerCount` | No reviewed disposition |
| `sdk:api:RoomState/listeners` | `lib/models/typed-event-emitter.d.ts` · `listeners` | No reviewed disposition |
| `sdk:api:RoomState/markOutOfBandMembersFailed` | `lib/models/room-state.d.ts` · `markOutOfBandMembersFailed` | No reviewed disposition |
| `sdk:api:RoomState/markOutOfBandMembersStarted` | `lib/models/room-state.d.ts` · `markOutOfBandMembersStarted` | No reviewed disposition |
| `sdk:api:RoomState/mayClientSendStateEvent` | `lib/models/room-state.d.ts` · `mayClientSendStateEvent` | No reviewed disposition |
| `sdk:api:RoomState/maySendMessage` | `lib/models/room-state.d.ts` · `maySendMessage` | No reviewed disposition |
| `sdk:api:RoomState/maySendRedactionForEvent` | `lib/models/room-state.d.ts` · `maySendRedactionForEvent` | No reviewed disposition |
| `sdk:api:RoomState/mayTriggerNotifOfType` | `lib/models/room-state.d.ts` · `mayTriggerNotifOfType` | No reviewed disposition |
| `sdk:api:RoomState/needsOutOfBandMembers` | `lib/models/room-state.d.ts` · `needsOutOfBandMembers` | No reviewed disposition |
| `sdk:api:RoomState/off` | `lib/models/typed-event-emitter.d.ts` · `off` | No reviewed disposition |
| `sdk:api:RoomState/on` | `lib/models/typed-event-emitter.d.ts` · `on` | No reviewed disposition |
| `sdk:api:RoomState/once` | `lib/models/typed-event-emitter.d.ts` · `once` | No reviewed disposition |
| `sdk:api:RoomState/outOfBandMembersReady` | `lib/models/room-state.d.ts` · `outOfBandMembersReady` | No reviewed disposition |
| `sdk:api:RoomState/prependListener` | `lib/models/typed-event-emitter.d.ts` · `prependListener` | No reviewed disposition |
| `sdk:api:RoomState/prependOnceListener` | `lib/models/typed-event-emitter.d.ts` · `prependOnceListener` | No reviewed disposition |
| `sdk:api:RoomState/processBeaconEvents` | `lib/models/room-state.d.ts` · `processBeaconEvents` | No reviewed disposition |
| `sdk:api:RoomState/rawListeners` | `lib/models/typed-event-emitter.d.ts` · `rawListeners` | No reviewed disposition |
| `sdk:api:RoomState/removeAllListeners` | `lib/models/typed-event-emitter.d.ts` · `removeAllListeners` | No reviewed disposition |
| `sdk:api:RoomState/removeListener` | `lib/models/typed-event-emitter.d.ts` · `removeListener` | No reviewed disposition |
| `sdk:api:RoomState/setInvitedMemberCount` | `lib/models/room-state.d.ts` · `setInvitedMemberCount` | No reviewed disposition |
| `sdk:api:RoomState/setJoinedMemberCount` | `lib/models/room-state.d.ts` · `setJoinedMemberCount` | No reviewed disposition |
| `sdk:api:RoomState/setMaxListeners` | `lib/models/room-state.d.ts` · `RoomState/setMaxListeners`<br>`@types/events/index.d.ts` · `setMaxListeners` | No reviewed disposition |
| `sdk:api:RoomState/setOutOfBandMembers` | `lib/models/room-state.d.ts` · `setOutOfBandMembers` | No reviewed disposition |
| `sdk:api:RoomState/setStateEvents` | `lib/models/room-state.d.ts` · `setStateEvents` | No reviewed disposition |
| `sdk:api:RoomState/setTypingEvent` | `lib/models/room-state.d.ts` · `setTypingEvent` | No reviewed disposition |
| `sdk:api:RoomState/setUnknownStateEvents` | `lib/models/room-state.d.ts` · `setUnknownStateEvents` | No reviewed disposition |

### 枚举值（90）

| 来源 ID | SDK 声明位置与符号 | 待审理由 |
| --- | --- | --- |
| `sdk:enum:ClientEvent/AccountData` | `lib/client.d.ts` · `AccountData` | No reviewed disposition |
| `sdk:enum:ClientEvent/ClientWellKnown` | `lib/client.d.ts` · `ClientWellKnown` | No reviewed disposition |
| `sdk:enum:ClientEvent/DeleteRoom` | `lib/client.d.ts` · `DeleteRoom` | No reviewed disposition |
| `sdk:enum:ClientEvent/Event` | `lib/client.d.ts` · `Event` | No reviewed disposition |
| `sdk:enum:ClientEvent/ReceivedToDeviceMessage` | `lib/client.d.ts` · `ReceivedToDeviceMessage` | No reviewed disposition |
| `sdk:enum:ClientEvent/ReceivedVoipEvent` | `lib/client.d.ts` · `ReceivedVoipEvent` | No reviewed disposition |
| `sdk:enum:ClientEvent/Room` | `lib/client.d.ts` · `Room` | No reviewed disposition |
| `sdk:enum:ClientEvent/RtcTransportsUpdated` | `lib/client.d.ts` · `RtcTransportsUpdated` | No reviewed disposition |
| `sdk:enum:ClientEvent/Sync` | `lib/client.d.ts` · `Sync` | No reviewed disposition |
| `sdk:enum:ClientEvent/SyncUnexpectedError` | `lib/client.d.ts` · `SyncUnexpectedError` | No reviewed disposition |
| `sdk:enum:ClientEvent/ToDeviceEvent` | `lib/client.d.ts` · `ToDeviceEvent` | No reviewed disposition |
| `sdk:enum:ClientEvent/TurnServers` | `lib/client.d.ts` · `TurnServers` | No reviewed disposition |
| `sdk:enum:ClientEvent/TurnServersError` | `lib/client.d.ts` · `TurnServersError` | No reviewed disposition |
| `sdk:enum:ClientEvent/UserProfileUpdate` | `lib/client.d.ts` · `UserProfileUpdate` | No reviewed disposition |
| `sdk:enum:EventType/CallAnswer` | `lib/@types/event.d.ts` · `CallAnswer` | No reviewed disposition |
| `sdk:enum:EventType/CallAssertedIdentity` | `lib/@types/event.d.ts` · `CallAssertedIdentity` | No reviewed disposition |
| `sdk:enum:EventType/CallAssertedIdentityPrefix` | `lib/@types/event.d.ts` · `CallAssertedIdentityPrefix` | No reviewed disposition |
| `sdk:enum:EventType/CallCandidates` | `lib/@types/event.d.ts` · `CallCandidates` | No reviewed disposition |
| `sdk:enum:EventType/CallEncryptionKeysPrefix` | `lib/@types/event.d.ts` · `CallEncryptionKeysPrefix` | No reviewed disposition |
| `sdk:enum:EventType/CallHangup` | `lib/@types/event.d.ts` · `CallHangup` | No reviewed disposition |
| `sdk:enum:EventType/CallInvite` | `lib/@types/event.d.ts` · `CallInvite` | No reviewed disposition |
| `sdk:enum:EventType/CallNegotiate` | `lib/@types/event.d.ts` · `CallNegotiate` | No reviewed disposition |
| `sdk:enum:EventType/CallNotify` | `lib/@types/event.d.ts` · `CallNotify` | No reviewed disposition |
| `sdk:enum:EventType/CallReject` | `lib/@types/event.d.ts` · `CallReject` | No reviewed disposition |
| `sdk:enum:EventType/CallReplaces` | `lib/@types/event.d.ts` · `CallReplaces` | No reviewed disposition |
| `sdk:enum:EventType/CallSDPStreamMetadataChanged` | `lib/@types/event.d.ts` · `CallSDPStreamMetadataChanged` | No reviewed disposition |
| `sdk:enum:EventType/CallSDPStreamMetadataChangedPrefix` | `lib/@types/event.d.ts` · `CallSDPStreamMetadataChangedPrefix` | No reviewed disposition |
| `sdk:enum:EventType/CallSelectAnswer` | `lib/@types/event.d.ts` · `CallSelectAnswer` | No reviewed disposition |
| `sdk:enum:EventType/Direct` | `lib/@types/event.d.ts` · `Direct` | No reviewed disposition |
| `sdk:enum:EventType/Dummy` | `lib/@types/event.d.ts` · `Dummy` | No reviewed disposition |
| `sdk:enum:EventType/ForwardedRoomKey` | `lib/@types/event.d.ts` · `ForwardedRoomKey` | No reviewed disposition |
| `sdk:enum:EventType/FullyRead` | `lib/@types/event.d.ts` · `FullyRead` | No reviewed disposition |
| `sdk:enum:EventType/GroupCallMemberPrefix` | `lib/@types/event.d.ts` · `GroupCallMemberPrefix` | No reviewed disposition |
| `sdk:enum:EventType/GroupCallPrefix` | `lib/@types/event.d.ts` · `GroupCallPrefix` | No reviewed disposition |
| `sdk:enum:EventType/IgnoredUserList` | `lib/@types/event.d.ts` · `IgnoredUserList` | No reviewed disposition |
| `sdk:enum:EventType/InvitePermissionConfig` | `lib/@types/event.d.ts` · `InvitePermissionConfig` | No reviewed disposition |
| `sdk:enum:EventType/KeyVerificationAccept` | `lib/@types/event.d.ts` · `KeyVerificationAccept` | No reviewed disposition |
| `sdk:enum:EventType/KeyVerificationCancel` | `lib/@types/event.d.ts` · `KeyVerificationCancel` | No reviewed disposition |
| `sdk:enum:EventType/KeyVerificationDone` | `lib/@types/event.d.ts` · `KeyVerificationDone` | No reviewed disposition |
| `sdk:enum:EventType/KeyVerificationKey` | `lib/@types/event.d.ts` · `KeyVerificationKey` | No reviewed disposition |
| `sdk:enum:EventType/KeyVerificationMac` | `lib/@types/event.d.ts` · `KeyVerificationMac` | No reviewed disposition |
| `sdk:enum:EventType/KeyVerificationReady` | `lib/@types/event.d.ts` · `KeyVerificationReady` | No reviewed disposition |
| `sdk:enum:EventType/KeyVerificationRequest` | `lib/@types/event.d.ts` · `KeyVerificationRequest` | No reviewed disposition |
| `sdk:enum:EventType/KeyVerificationStart` | `lib/@types/event.d.ts` · `KeyVerificationStart` | No reviewed disposition |
| `sdk:enum:EventType/MarkedUnread` | `lib/@types/event.d.ts` · `MarkedUnread` | No reviewed disposition |
| `sdk:enum:EventType/PolicyRuleRoom` | `lib/@types/event.d.ts` · `PolicyRuleRoom` | No reviewed disposition |
| `sdk:enum:EventType/PolicyRuleServer` | `lib/@types/event.d.ts` · `PolicyRuleServer` | No reviewed disposition |
| `sdk:enum:EventType/PolicyRuleUser` | `lib/@types/event.d.ts` · `PolicyRuleUser` | No reviewed disposition |
| `sdk:enum:EventType/PollStart` | `lib/@types/event.d.ts` · `PollStart` | No reviewed disposition |
| `sdk:enum:EventType/Presence` | `lib/@types/event.d.ts` · `Presence` | No reviewed disposition |
| `sdk:enum:EventType/PushRules` | `lib/@types/event.d.ts` · `PushRules` | No reviewed disposition |
| `sdk:enum:EventType/RTCDecline` | `lib/@types/event.d.ts` · `RTCDecline` | No reviewed disposition |
| `sdk:enum:EventType/RTCMembership` | `lib/@types/event.d.ts` · `RTCMembership` | No reviewed disposition |
| `sdk:enum:EventType/RTCNotification` | `lib/@types/event.d.ts` · `RTCNotification` | No reviewed disposition |
| `sdk:enum:EventType/RTCSlot` | `lib/@types/event.d.ts` · `RTCSlot` | No reviewed disposition |
| `sdk:enum:EventType/Reaction` | `lib/@types/event.d.ts` · `Reaction` | No reviewed disposition |
| `sdk:enum:EventType/Receipt` | `lib/@types/event.d.ts` · `Receipt` | No reviewed disposition |
| `sdk:enum:EventType/RetentionPolicy` | `lib/@types/event.d.ts` · `RetentionPolicy` | No reviewed disposition |
| `sdk:enum:EventType/RetentionPolicyUnstable` | `lib/@types/event.d.ts` · `RetentionPolicyUnstable` | No reviewed disposition |
| `sdk:enum:EventType/RoomAvatar` | `lib/@types/event.d.ts` · `RoomAvatar` | No reviewed disposition |
| `sdk:enum:EventType/RoomCanonicalAlias` | `lib/@types/event.d.ts` · `RoomCanonicalAlias` | No reviewed disposition |
| `sdk:enum:EventType/RoomCreate` | `lib/@types/event.d.ts` · `RoomCreate` | No reviewed disposition |
| `sdk:enum:EventType/RoomEncryption` | `lib/@types/event.d.ts` · `RoomEncryption` | No reviewed disposition |
| `sdk:enum:EventType/RoomGuestAccess` | `lib/@types/event.d.ts` · `RoomGuestAccess` | No reviewed disposition |
| `sdk:enum:EventType/RoomHistoryVisibility` | `lib/@types/event.d.ts` · `RoomHistoryVisibility` | No reviewed disposition |
| `sdk:enum:EventType/RoomJoinRules` | `lib/@types/event.d.ts` · `RoomJoinRules` | No reviewed disposition |
| `sdk:enum:EventType/RoomKey` | `lib/@types/event.d.ts` · `RoomKey` | No reviewed disposition |
| `sdk:enum:EventType/RoomKeyRequest` | `lib/@types/event.d.ts` · `RoomKeyRequest` | No reviewed disposition |
| `sdk:enum:EventType/RoomMember` | `lib/@types/event.d.ts` · `RoomMember` | No reviewed disposition |
| `sdk:enum:EventType/RoomMessage` | `lib/@types/event.d.ts` · `RoomMessage` | No reviewed disposition |
| `sdk:enum:EventType/RoomMessageEncrypted` | `lib/@types/event.d.ts` · `RoomMessageEncrypted` | No reviewed disposition |
| `sdk:enum:EventType/RoomMessageFeedback` | `lib/@types/event.d.ts` · `RoomMessageFeedback` | No reviewed disposition |
| `sdk:enum:EventType/RoomName` | `lib/@types/event.d.ts` · `RoomName` | No reviewed disposition |
| `sdk:enum:EventType/RoomPinnedEvents` | `lib/@types/event.d.ts` · `RoomPinnedEvents` | No reviewed disposition |
| `sdk:enum:EventType/RoomPolicy` | `lib/@types/event.d.ts` · `RoomPolicy` | No reviewed disposition |
| `sdk:enum:EventType/RoomPowerLevels` | `lib/@types/event.d.ts` · `RoomPowerLevels` | No reviewed disposition |
| `sdk:enum:EventType/RoomPredecessor` | `lib/@types/event.d.ts` · `RoomPredecessor` | No reviewed disposition |
| `sdk:enum:EventType/RoomRedaction` | `lib/@types/event.d.ts` · `RoomRedaction` | No reviewed disposition |
| `sdk:enum:EventType/RoomServerAcl` | `lib/@types/event.d.ts` · `RoomServerAcl` | No reviewed disposition |
| `sdk:enum:EventType/RoomThirdPartyInvite` | `lib/@types/event.d.ts` · `RoomThirdPartyInvite` | No reviewed disposition |
| `sdk:enum:EventType/RoomTombstone` | `lib/@types/event.d.ts` · `RoomTombstone` | No reviewed disposition |
| `sdk:enum:EventType/RoomTopic` | `lib/@types/event.d.ts` · `RoomTopic` | No reviewed disposition |
| `sdk:enum:EventType/SecretRequest` | `lib/@types/event.d.ts` · `SecretRequest` | No reviewed disposition |
| `sdk:enum:EventType/SecretSend` | `lib/@types/event.d.ts` · `SecretSend` | No reviewed disposition |
| `sdk:enum:EventType/SpaceChild` | `lib/@types/event.d.ts` · `SpaceChild` | No reviewed disposition |
| `sdk:enum:EventType/SpaceOrder` | `lib/@types/event.d.ts` · `SpaceOrder` | No reviewed disposition |
| `sdk:enum:EventType/SpaceParent` | `lib/@types/event.d.ts` · `SpaceParent` | No reviewed disposition |
| `sdk:enum:EventType/Sticker` | `lib/@types/event.d.ts` · `Sticker` | No reviewed disposition |
| `sdk:enum:EventType/Tag` | `lib/@types/event.d.ts` · `Tag` | No reviewed disposition |
| `sdk:enum:EventType/Typing` | `lib/@types/event.d.ts` · `Typing` | No reviewed disposition |

### 事件（55）

| 来源 ID | SDK 声明位置与符号 | 待审理由 |
| --- | --- | --- |
| `sdk:event:account-data/m.cross_signing.master` | `lib/@types/event.d.ts` · `m.cross_signing.master` | No reviewed disposition |
| `sdk:event:account-data/m.cross_signing.self_signing` | `lib/@types/event.d.ts` · `m.cross_signing.self_signing` | No reviewed disposition |
| `sdk:event:account-data/m.cross_signing.user_signing` | `lib/@types/event.d.ts` · `m.cross_signing.user_signing` | No reviewed disposition |
| `sdk:event:account-data/m.identity_server` | `lib/@types/event.d.ts` · `m.identity_server` | No reviewed disposition |
| `sdk:event:account-data/m.ignored_user_list` | `lib/@types/event.d.ts` · `m.ignored_user_list` | No reviewed disposition |
| `sdk:event:account-data/m.invite_permission_config` | `lib/@types/event.d.ts` · `m.invite_permission_config` | No reviewed disposition |
| `sdk:event:account-data/m.key_backup` | `lib/@types/event.d.ts` · `m.key_backup` | No reviewed disposition |
| `sdk:event:account-data/m.megolm_backup.v1` | `lib/@types/event.d.ts` · `m.megolm_backup.v1` | No reviewed disposition |
| `sdk:event:account-data/m.org.matrix.custom.backup_disabled` | `lib/@types/event.d.ts` · `m.org.matrix.custom.backup_disabled` | No reviewed disposition |
| `sdk:event:account-data/m.policies` | `lib/@types/event.d.ts` · `m.policies` | No reviewed disposition |
| `sdk:event:account-data/m.push_rules` | `lib/@types/event.d.ts` · `m.push_rules` | No reviewed disposition |
| `sdk:event:account-data/m.recent_emoji` | `lib/@types/event.d.ts` · `m.recent_emoji` | No reviewed disposition |
| `sdk:event:account-data/m.secret_storage.default_key` | `lib/@types/event.d.ts` · `m.secret_storage.default_key` | No reviewed disposition |
| `sdk:event:account-data/org.matrix.msc3814` | `lib/@types/event.d.ts` · `org.matrix.msc3814` | No reviewed disposition |
| `sdk:event:account-data/org.matrix.msc3847.policies` | `lib/@types/event.d.ts` · `org.matrix.msc3847.policies` | No reviewed disposition |
| `sdk:event:room-account-data/m.cross_signing.master` | `lib/@types/event.d.ts` · `m.cross_signing.master` | No reviewed disposition |
| `sdk:event:room-account-data/m.cross_signing.self_signing` | `lib/@types/event.d.ts` · `m.cross_signing.self_signing` | No reviewed disposition |
| `sdk:event:room-account-data/m.cross_signing.user_signing` | `lib/@types/event.d.ts` · `m.cross_signing.user_signing` | No reviewed disposition |
| `sdk:event:room-account-data/m.fully_read` | `lib/@types/event.d.ts` · `m.fully_read` | No reviewed disposition |
| `sdk:event:room-account-data/m.marked_unread` | `lib/@types/event.d.ts` · `m.marked_unread` | No reviewed disposition |
| `sdk:event:room-account-data/m.megolm_backup.v1` | `lib/@types/event.d.ts` · `m.megolm_backup.v1` | No reviewed disposition |
| `sdk:event:room-account-data/m.tag` | `lib/@types/event.d.ts` · `m.tag` | No reviewed disposition |
| `sdk:event:room-account-data/org.matrix.msc3230.space_order` | `lib/@types/event.d.ts` · `org.matrix.msc3230.space_order` | No reviewed disposition |
| `sdk:event:room-account-data/org.matrix.msc3814` | `lib/@types/event.d.ts` · `org.matrix.msc3814` | No reviewed disposition |
| `sdk:event:state/m.policy.rule.room` | `lib/@types/event.d.ts` · `m.policy.rule.room` | No reviewed disposition |
| `sdk:event:state/m.policy.rule.server` | `lib/@types/event.d.ts` · `m.policy.rule.server` | No reviewed disposition |
| `sdk:event:state/m.policy.rule.user` | `lib/@types/event.d.ts` · `m.policy.rule.user` | No reviewed disposition |
| `sdk:event:state/org.matrix.msc3089.branch` | `lib/@types/event.d.ts` · `org.matrix.msc3089.branch` | No reviewed disposition |
| `sdk:event:state/org.matrix.msc3401.call` | `lib/@types/event.d.ts` · `org.matrix.msc3401.call` | No reviewed disposition |
| `sdk:event:state/org.matrix.msc3401.call.member` | `lib/@types/event.d.ts` · `org.matrix.msc3401.call.member` | No reviewed disposition |
| `sdk:event:state/org.matrix.msc3672.beacon_info` | `lib/@types/event.d.ts` · `org.matrix.msc3672.beacon_info` | No reviewed disposition |
| `sdk:event:state/org.matrix.msc4143.rtc.member` | `lib/@types/event.d.ts` · `org.matrix.msc4143.rtc.member` | No reviewed disposition |
| `sdk:event:state/org.matrix.msc4143.rtc.slot` | `lib/@types/event.d.ts` · `org.matrix.msc4143.rtc.slot` | No reviewed disposition |
| `sdk:event:state/org.matrix.msc4284.policy` | `lib/@types/event.d.ts` · `org.matrix.msc4284.policy` | No reviewed disposition |
| `sdk:event:timeline/io.element.call.encryption_keys` | `lib/@types/event.d.ts` · `io.element.call.encryption_keys` | No reviewed disposition |
| `sdk:event:timeline/m.call.answer` | `lib/@types/event.d.ts` · `m.call.answer` | No reviewed disposition |
| `sdk:event:timeline/m.call.candidates` | `lib/@types/event.d.ts` · `m.call.candidates` | No reviewed disposition |
| `sdk:event:timeline/m.call.hangup` | `lib/@types/event.d.ts` · `m.call.hangup` | No reviewed disposition |
| `sdk:event:timeline/m.call.invite` | `lib/@types/event.d.ts` · `m.call.invite` | No reviewed disposition |
| `sdk:event:timeline/m.call.negotiate` | `lib/@types/event.d.ts` · `m.call.negotiate` | No reviewed disposition |
| `sdk:event:timeline/m.call.reject` | `lib/@types/event.d.ts` · `m.call.reject` | No reviewed disposition |
| `sdk:event:timeline/m.call.replaces` | `lib/@types/event.d.ts` · `m.call.replaces` | No reviewed disposition |
| `sdk:event:timeline/m.call.sdp_stream_metadata_changed` | `lib/@types/event.d.ts` · `m.call.sdp_stream_metadata_changed` | No reviewed disposition |
| `sdk:event:timeline/m.call.select_answer` | `lib/@types/event.d.ts` · `m.call.select_answer` | No reviewed disposition |
| `sdk:event:timeline/m.reaction` | `lib/@types/event.d.ts` · `m.reaction` | No reviewed disposition |
| `sdk:event:timeline/m.room.message` | `lib/@types/event.d.ts` · `m.room.message` | No reviewed disposition |
| `sdk:event:timeline/m.sticker` | `lib/@types/event.d.ts` · `m.sticker` | No reviewed disposition |
| `sdk:event:timeline/org.matrix.call.sdp_stream_metadata_changed` | `lib/@types/event.d.ts` · `org.matrix.call.sdp_stream_metadata_changed` | No reviewed disposition |
| `sdk:event:timeline/org.matrix.msc3381.poll.end` | `lib/@types/event.d.ts` · `org.matrix.msc3381.poll.end` | No reviewed disposition |
| `sdk:event:timeline/org.matrix.msc3381.poll.start` | `lib/@types/event.d.ts` · `org.matrix.msc3381.poll.start` | No reviewed disposition |
| `sdk:event:timeline/org.matrix.msc3672.beacon` | `lib/@types/event.d.ts` · `org.matrix.msc3672.beacon` | No reviewed disposition |
| `sdk:event:timeline/org.matrix.msc4075.call.notify` | `lib/@types/event.d.ts` · `org.matrix.msc4075.call.notify` | No reviewed disposition |
| `sdk:event:timeline/org.matrix.msc4075.rtc.notification` | `lib/@types/event.d.ts` · `org.matrix.msc4075.rtc.notification` | No reviewed disposition |
| `sdk:event:timeline/org.matrix.msc4143.rtc.member` | `lib/@types/event.d.ts` · `org.matrix.msc4143.rtc.member` | No reviewed disposition |
| `sdk:event:timeline/org.matrix.msc4310.rtc.decline` | `lib/@types/event.d.ts` · `org.matrix.msc4310.rtc.decline` | No reviewed disposition |

### 字段（2）

| 来源 ID | SDK 声明位置与符号 | 待审理由 |
| --- | --- | --- |
| `sdk:type:AccountDataEvents/pattern/%60m.secret_storage.key.%24%7Bstring%7D%60` | `lib/@types/event.d.ts` · `AccountDataEvents` | No reviewed disposition |
| `sdk:type:AccountDataEvents/pattern/%60org.matrix.msc3890.local_notification_settings.%24%7Bstring%7D%60` | `lib/@types/event.d.ts` · `AccountDataEvents` | No reviewed disposition |

### 类型（587）

| 来源 ID | SDK 声明位置与符号 | 待审理由 |
| --- | --- | --- |
| `sdk:type:AccessTokens` | `lib/http-api/interface.d.ts` · `AccessTokens` | No reviewed disposition |
| `sdk:type:AccountDataEvents` | `lib/@types/event.d.ts` · `AccountDataEvents` | No reviewed disposition |
| `sdk:type:ActualRoomNameState` | `lib/models/room.d.ts` · `ActualRoomNameState` | No reviewed disposition |
| `sdk:type:AnyMemberCountCondition` | `lib/@types/PushRules.d.ts` · `AnyMemberCountCondition` | No reviewed disposition |
| `sdk:type:AnyRelation` | `lib/@types/extensible_events.d.ts` · `AnyRelation` | No reviewed disposition |
| `sdk:type:AuthDict` | `lib/interactive-auth.d.ts` · `AuthDict` | No reviewed disposition |
| `sdk:type:AuthType` | `lib/interactive-auth.d.ts` · `AuthType` | No reviewed disposition |
| `sdk:type:AutoDiscovery` | `lib/autodiscovery.d.ts` · `AutoDiscovery` | No reviewed disposition |
| `sdk:type:AutoDiscoveryAction` | `lib/autodiscovery.d.ts` · `AutoDiscoveryAction` | No reviewed disposition |
| `sdk:type:AutoDiscoveryError` | `lib/autodiscovery.d.ts` · `AutoDiscoveryError` | No reviewed disposition |
| `sdk:type:BaseRequestOpts` | `lib/http-api/interface.d.ts` · `BaseRequestOpts` | No reviewed disposition |
| `sdk:type:Beacon` | `lib/models/beacon.d.ts` · `Beacon` | No reviewed disposition |
| `sdk:type:BeaconEvent` | `lib/models/beacon.d.ts` · `BeaconEvent` | No reviewed disposition |
| `sdk:type:BeaconEventHandlerMap` | `lib/models/beacon.d.ts` · `BeaconEventHandlerMap` | No reviewed disposition |
| `sdk:type:BeaconIdentifier` | `lib/models/beacon.d.ts` · `BeaconIdentifier` | No reviewed disposition |
| `sdk:type:BearerTokenResponse` | `lib/oauth/authorize.d.ts` · `BearerTokenResponse` | No reviewed disposition |
| `sdk:type:Body` | `lib/http-api/interface.d.ts` · `Body` | No reviewed disposition |
| `sdk:type:CachedReceipt` | `lib/@types/read_receipts.d.ts` · `CachedReceipt` | No reviewed disposition |
| `sdk:type:CachedReceiptStructure` | `lib/@types/read_receipts.d.ts` · `CachedReceiptStructure` | No reviewed disposition |
| `sdk:type:CallEvent` | `lib/webrtc/call.d.ts` · `CallEvent` | No reviewed disposition |
| `sdk:type:CallFeedEvent` | `lib/webrtc/callFeed.d.ts` · `CallFeedEvent` | No reviewed disposition |
| `sdk:type:Capabilities` | `lib/serverCapabilities.d.ts` · `Capabilities` | No reviewed disposition |
| `sdk:type:Category` | `lib/sync-accumulator.d.ts` · `Category` | No reviewed disposition |
| `sdk:type:ClientConfig` | `lib/autodiscovery.d.ts` · `ClientConfig` | No reviewed disposition |
| `sdk:type:ClientEvent` | `lib/client.d.ts` · `ClientEvent` | No reviewed disposition |
| `sdk:type:ClientEventHandlerMap` | `lib/client.d.ts` · `ClientEventHandlerMap` | No reviewed disposition |
| `sdk:type:ClientPrefix` | `lib/http-api/prefix.d.ts` · `ClientPrefix` | No reviewed disposition |
| `sdk:type:ClientStoppedError` | `lib/errors.d.ts` · `ClientStoppedError` | No reviewed disposition |
| `sdk:type:ConditionKind` | `lib/@types/PushRules.d.ts` · `ConditionKind` | No reviewed disposition |
| `sdk:type:ConditionOperator` | `lib/@types/PushRules.d.ts` · `ConditionOperator` | No reviewed disposition |
| `sdk:type:ConnectionError` | `lib/http-api/errors.d.ts` · `ConnectionError` | No reviewed disposition |
| `sdk:type:ContentHelpers` | `lib/content-helpers.d.ts` · `module:lib/content-helpers.d.ts` | No reviewed disposition |
| `sdk:type:CrossSigningKeys` | `lib/crypto-api/index.d.ts` · `CrossSigningKeys` | No reviewed disposition |
| `sdk:type:DMMemberCountCondition` | `lib/@types/PushRules.d.ts` · `DMMemberCountCondition` | No reviewed disposition |
| `sdk:type:DebugLogger` | `lib/logger.d.ts` · `DebugLogger` | No reviewed disposition |
| `sdk:type:DefaultNever` | `lib/@types/extensible_events.d.ts` · `DefaultNever` | No reviewed disposition |
| `sdk:type:DelayedEventInfo` | `lib/@types/requests.d.ts` · `DelayedEventInfo` | No reviewed disposition |
| `sdk:type:DelayedEventInfoItem` | `lib/@types/requests.d.ts` · `DelayedEventInfoItem` | No reviewed disposition |
| `sdk:type:Device` | `lib/models/device.d.ts` · `Device` | No reviewed disposition |
| `sdk:type:DeviceAccessTokenError` | `lib/oauth/authorize.d.ts` · `DeviceAccessTokenError` | No reviewed disposition |
| `sdk:type:DeviceAccessTokenResponse` | `lib/oauth/authorize.d.ts` · `DeviceAccessTokenResponse` | No reviewed disposition |
| `sdk:type:DeviceAuthorizationResponse` | `lib/oauth/authorize.d.ts` · `DeviceAuthorizationResponse` | No reviewed disposition |
| `sdk:type:DeviceKeys` | `lib/client.d.ts` · `DeviceKeys` | No reviewed disposition |
| `sdk:type:DeviceMap` | `lib/models/device.d.ts` · `DeviceMap` | No reviewed disposition |
| `sdk:type:DeviceVerification` | `lib/models/device.d.ts` · `DeviceVerification` | No reviewed disposition |
| `sdk:type:Direction` | `lib/models/event-timeline.d.ts` · `Direction` | No reviewed disposition |
| `sdk:type:DuplicateStrategy` | `lib/models/event-timeline-set.d.ts` · `DuplicateStrategy` | No reviewed disposition |
| `sdk:type:EVENT_VISIBILITY_CHANGE_TYPE` | `lib/@types/event.d.ts` · `EVENT_VISIBILITY_CHANGE_TYPE` | No reviewed disposition |
| `sdk:type:EmittedEvents` | `lib/client.d.ts` · `EmittedEvents` | No reviewed disposition |
| `sdk:type:EmptyObject` | `lib/@types/common.d.ts` · `EmptyObject` | No reviewed disposition |
| `sdk:type:EmptyRoomNameState` | `lib/models/room.d.ts` · `EmptyRoomNameState` | No reviewed disposition |
| `sdk:type:EventEmitterEvents` | `lib/models/typed-event-emitter.d.ts` · `EventEmitterEvents` | No reviewed disposition |
| `sdk:type:EventHandlerMap` | `lib/embedded.d.ts` · `EventHandlerMap` | No reviewed disposition |
| `sdk:type:EventStatus` | `lib/models/event-status.d.ts` · `EventStatus` | No reviewed disposition |
| `sdk:type:EventTimeline` | `lib/models/event-timeline.d.ts` · `EventTimeline` | No reviewed disposition |
| `sdk:type:EventTimelineSet` | `lib/models/event-timeline-set.d.ts` · `EventTimelineSet` | No reviewed disposition |
| `sdk:type:EventTimelineSetHandlerMap` | `lib/models/event-timeline-set.d.ts` · `EventTimelineSetHandlerMap` | No reviewed disposition |
| `sdk:type:EventType` | `lib/@types/event.d.ts` · `EventType` | No reviewed disposition |
| `sdk:type:ExtensibleAnyMessageEventContent` | `lib/@types/extensible_events.d.ts` · `ExtensibleAnyMessageEventContent` | No reviewed disposition |
| `sdk:type:ExtensibleEventType` | `lib/@types/extensible_events.d.ts` · `ExtensibleEventType` | No reviewed disposition |
| `sdk:type:ExtensibleMessageEventContent` | `lib/@types/extensible_events.d.ts` · `ExtensibleMessageEventContent` | No reviewed disposition |
| `sdk:type:FILTER_RELATED_BY_REL_TYPES` | `lib/models/thread.d.ts` · `FILTER_RELATED_BY_REL_TYPES` | No reviewed disposition |
| `sdk:type:FILTER_RELATED_BY_SENDERS` | `lib/models/thread.d.ts` · `FILTER_RELATED_BY_SENDERS` | No reviewed disposition |
| `sdk:type:FeatureSupport` | `lib/models/thread.d.ts` · `FeatureSupport` | No reviewed disposition |
| `sdk:type:FileType` | `lib/http-api/interface.d.ts` · `FileType` | No reviewed disposition |
| `sdk:type:Filter` | `lib/filter.d.ts` · `Filter` | No reviewed disposition |
| `sdk:type:GET_LOGIN_TOKEN_CAPABILITY` | `lib/client.d.ts` · `GET_LOGIN_TOKEN_CAPABILITY` | No reviewed disposition |
| `sdk:type:GeneratedRoomNameState` | `lib/models/room.d.ts` · `GeneratedRoomNameState` | No reviewed disposition |
| `sdk:type:GroupCall` | `lib/webrtc/groupCall.d.ts` · `GroupCall` | No reviewed disposition |
| `sdk:type:GroupCallEvent` | `lib/webrtc/groupCall.d.ts` · `GroupCallEvent` | No reviewed disposition |
| `sdk:type:GroupCallIntent` | `lib/webrtc/groupCall.d.ts` · `GroupCallIntent` | No reviewed disposition |
| `sdk:type:GroupCallState` | `lib/webrtc/groupCall.d.ts` · `GroupCallState` | No reviewed disposition |
| `sdk:type:GroupCallStatsReportEvent` | `lib/webrtc/groupCall.d.ts` · `GroupCallStatsReportEvent` | No reviewed disposition |
| `sdk:type:GroupCallType` | `lib/webrtc/groupCall.d.ts` · `GroupCallType` | No reviewed disposition |
| `sdk:type:GuestAccess` | `lib/@types/partials.d.ts` · `GuestAccess` | No reviewed disposition |
| `sdk:type:HTTPError` | `lib/http-api/errors.d.ts` · `HTTPError` | No reviewed disposition |
| `sdk:type:Hero` | `lib/models/room-summary.d.ts` · `Hero` | No reviewed disposition |
| `sdk:type:HierarchyRelation` | `lib/@types/spaces.d.ts` · `IHierarchyRelation` | No reviewed disposition |
| `sdk:type:HierarchyRoom` | `lib/@types/spaces.d.ts` · `IHierarchyRoom` | No reviewed disposition |
| `sdk:type:HistoryVisibility` | `lib/@types/partials.d.ts` · `HistoryVisibility` | No reviewed disposition |
| `sdk:type:HtmlEventContent` | `lib/@types/extensible_events.d.ts` · `HtmlEventContent` | No reviewed disposition |
| `sdk:type:HttpApiEvent` | `lib/http-api/interface.d.ts` · `HttpApiEvent` | No reviewed disposition |
| `sdk:type:HttpApiEventHandlerMap` | `lib/http-api/interface.d.ts` · `HttpApiEventHandlerMap` | No reviewed disposition |
| `sdk:type:IAddEventOptions` | `lib/models/event-timeline.d.ts` · `IAddEventOptions` | No reviewed disposition |
| `sdk:type:IAddEventToTimelineOptions` | `lib/models/event-timeline-set.d.ts` · `IAddEventToTimelineOptions` | No reviewed disposition |
| `sdk:type:IAddLiveEventOptions` | `lib/models/event-timeline-set.d.ts` · `IAddLiveEventOptions` | No reviewed disposition |
| `sdk:type:IAddThreePidOnlyBody` | `lib/@types/requests.d.ts` · `IAddThreePidOnlyBody` | No reviewed disposition |
| `sdk:type:IAggregatedRelation` | `lib/models/event.d.ts` · `IAggregatedRelation` | No reviewed disposition |
| `sdk:type:IAnnotatedPushRule` | `lib/@types/PushRules.d.ts` · `IAnnotatedPushRule` | No reviewed disposition |
| `sdk:type:IAuthData` | `lib/interactive-auth.d.ts` · `IAuthData` | No reviewed disposition |
| `sdk:type:IBindThreePidBody` | `lib/@types/requests.d.ts` · `IBindThreePidBody` | No reviewed disposition |
| `sdk:type:ICallStartedCondition` | `lib/@types/PushRules.d.ts` · `ICallStartedCondition` | No reviewed disposition |
| `sdk:type:ICallStartedPrefixCondition` | `lib/@types/PushRules.d.ts` · `ICallStartedPrefixCondition` | No reviewed disposition |
| `sdk:type:ICapabilities` | `lib/embedded.d.ts` · `ICapabilities` | No reviewed disposition |
| `sdk:type:ICapability` | `lib/serverCapabilities.d.ts` · `ICapability` | No reviewed disposition |
| `sdk:type:IChangePasswordCapability` | `lib/serverCapabilities.d.ts` · `IChangePasswordCapability` | No reviewed disposition |
| `sdk:type:IClaimKeysRequest` | `lib/client.d.ts` · `IClaimKeysRequest` | No reviewed disposition |
| `sdk:type:IClaimOTKsResult` | `lib/client.d.ts` · `IClaimOTKsResult` | No reviewed disposition |
| `sdk:type:IClearEvent` | `lib/models/event.d.ts` · `IClearEvent` | No reviewed disposition |
| `sdk:type:IClientWellKnown` | `lib/client.d.ts` · `IClientWellKnown` | No reviewed disposition |
| `sdk:type:IContainsDisplayNameCondition` | `lib/@types/PushRules.d.ts` · `IContainsDisplayNameCondition` | No reviewed disposition |
| `sdk:type:IContent` | `lib/models/event.d.ts` · `IContent` | No reviewed disposition |
| `sdk:type:IContextResponse` | `lib/@types/requests.d.ts` · `IContextResponse` | No reviewed disposition |
| `sdk:type:ICreateClientOpts` | `lib/client.d.ts` · `ICreateClientOpts` | No reviewed disposition |
| `sdk:type:ICreateFilterOpts` | `lib/models/room.d.ts` · `ICreateFilterOpts` | No reviewed disposition |
| `sdk:type:ICreateRoomStateEvent` | `lib/@types/requests.d.ts` · `ICreateRoomStateEvent` | No reviewed disposition |
| `sdk:type:IDecryptOptions` | `lib/models/event.d.ts` · `IDecryptOptions` | No reviewed disposition |
| `sdk:type:IDelayedEventsCapability` | `lib/serverCapabilities.d.ts` · `IDelayedEventsCapability` | No reviewed disposition |
| `sdk:type:IDeviceKeys` | `lib/@types/crypto.d.ts` · `IDeviceKeys` | No reviewed disposition |
| `sdk:type:IDeviceLists` | `lib/sync-accumulator.d.ts` · `IDeviceLists` | No reviewed disposition |
| `sdk:type:IDownloadKeyResult` | `lib/client.d.ts` · `IDownloadKeyResult` | No reviewed disposition |
| `sdk:type:IEphemeral` | `lib/sync-accumulator.d.ts` · `IEphemeral` | No reviewed disposition |
| `sdk:type:IEvent` | `lib/models/event.d.ts` · `IEvent` | No reviewed disposition |
| `sdk:type:IEventDecryptionResult` | `lib/@types/crypto.d.ts` · `IEventDecryptionResult` | No reviewed disposition |
| `sdk:type:IEventMatchCondition` | `lib/@types/PushRules.d.ts` · `IEventMatchCondition` | No reviewed disposition |
| `sdk:type:IEventPropertyContainsCondition` | `lib/@types/PushRules.d.ts` · `IEventPropertyContainsCondition` | No reviewed disposition |
| `sdk:type:IEventPropertyIsCondition` | `lib/@types/PushRules.d.ts` · `IEventPropertyIsCondition` | No reviewed disposition |
| `sdk:type:IEventRelation` | `lib/models/event.d.ts` · `IEventRelation` | No reviewed disposition |
| `sdk:type:IEventSearchOpts` | `lib/@types/requests.d.ts` · `IEventSearchOpts` | No reviewed disposition |
| `sdk:type:IEventWithRoomId` | `lib/@types/search.d.ts` · `IEventWithRoomId` | No reviewed disposition |
| `sdk:type:IEventsResponse` | `lib/@types/requests.d.ts` · `IEventsResponse` | No reviewed disposition |
| `sdk:type:IFieldType` | `lib/client.d.ts` · `IFieldType` | No reviewed disposition |
| `sdk:type:IFilterDefinition` | `lib/filter.d.ts` · `IFilterDefinition` | No reviewed disposition |
| `sdk:type:IFilterResponse` | `lib/@types/requests.d.ts` · `IFilterResponse` | No reviewed disposition |
| `sdk:type:IGetLoginTokenCapability` | `lib/serverCapabilities.d.ts` · `IGetLoginTokenCapability` | No reviewed disposition |
| `sdk:type:IGuestAccessOpts` | `lib/@types/requests.d.ts` · `IGuestAccessOpts` | No reviewed disposition |
| `sdk:type:IHttpOpts` | `lib/http-api/interface.d.ts` · `IHttpOpts` | No reviewed disposition |
| `sdk:type:IIdentityProvider` | `lib/@types/auth.d.ts` · `IIdentityProvider` | No reviewed disposition |
| `sdk:type:IIdentityServerProvider` | `lib/@types/IIdentityServerProvider.d.ts` · `IIdentityServerProvider` | No reviewed disposition |
| `sdk:type:IInitialiseStateOptions` | `lib/models/event-timeline.d.ts` · `IInitialiseStateOptions` | No reviewed disposition |
| `sdk:type:IInputs` | `lib/interactive-auth.d.ts` · `IInputs` | No reviewed disposition |
| `sdk:type:IInstance` | `lib/client.d.ts` · `IInstance` | No reviewed disposition |
| `sdk:type:IInvite3PID` | `lib/@types/requests.d.ts` · `IInvite3PID` | No reviewed disposition |
| `sdk:type:IInviteState` | `lib/sync-accumulator.d.ts` · `IInviteState` | No reviewed disposition |
| `sdk:type:IInvitedRoom` | `lib/sync-accumulator.d.ts` · `IInvitedRoom` | No reviewed disposition |
| `sdk:type:IJoinRoomOpts` | `lib/@types/requests.d.ts` · `IJoinRoomOpts` | No reviewed disposition |
| `sdk:type:IJoinedRoom` | `lib/sync-accumulator.d.ts` · `IJoinedRoom` | No reviewed disposition |
| `sdk:type:IKeysUploadResponse` | `lib/client.d.ts` · `IKeysUploadResponse` | No reviewed disposition |
| `sdk:type:IKnockState` | `lib/sync-accumulator.d.ts` · `IKnockState` | No reviewed disposition |
| `sdk:type:IKnockedRoom` | `lib/sync-accumulator.d.ts` · `IKnockedRoom` | No reviewed disposition |
| `sdk:type:ILeftRoom` | `lib/sync-accumulator.d.ts` · `ILeftRoom` | No reviewed disposition |
| `sdk:type:ILocationContent` | `lib/@types/location.d.ts` · `ILocationContent` | No reviewed disposition |
| `sdk:type:ILoginFlow` | `lib/@types/auth.d.ts` · `ILoginFlow` | No reviewed disposition |
| `sdk:type:ILoginFlowsResponse` | `lib/@types/auth.d.ts` · `ILoginFlowsResponse` | No reviewed disposition |
| `sdk:type:ILoginParams` | `lib/@types/auth.d.ts` · `ILoginParams` | No reviewed disposition |
| `sdk:type:IMarkedUnreadEvent` | `lib/models/event.d.ts` · `IMarkedUnreadEvent` | No reviewed disposition |
| `sdk:type:IMarkerFoundOptions` | `lib/models/room-state.d.ts` · `IMarkerFoundOptions` | No reviewed disposition |
| `sdk:type:IMatrixClientCreateOpts` | `lib/client.d.ts` · `IMatrixClientCreateOpts` | No reviewed disposition |
| `sdk:type:IMatrixProfile` | `lib/@types/search.d.ts` · `IMatrixProfile` | No reviewed disposition |
| `sdk:type:IMegolmSessionData` | `lib/@types/crypto.d.ts` · `IMegolmSessionData` | No reviewed disposition |
| `sdk:type:IMentions` | `lib/models/event.d.ts` · `IMentions` | No reviewed disposition |
| `sdk:type:IMessageRendering` | `lib/@types/extensible_events.d.ts` · `IMessageRendering` | No reviewed disposition |
| `sdk:type:IMessageVisibilityHidden` | `lib/models/event.d.ts` · `IMessageVisibilityHidden` | No reviewed disposition |
| `sdk:type:IMessageVisibilityVisible` | `lib/models/event.d.ts` · `IMessageVisibilityVisible` | No reviewed disposition |
| `sdk:type:IMinimalEvent` | `lib/sync-accumulator.d.ts` · `IMinimalEvent` | No reviewed disposition |
| `sdk:type:IMyDevice` | `lib/client.d.ts` · `IMyDevice` | No reviewed disposition |
| `sdk:type:INotification` | `lib/@types/requests.d.ts` · `INotification` | No reviewed disposition |
| `sdk:type:INotificationsResponse` | `lib/@types/requests.d.ts` · `INotificationsResponse` | No reviewed disposition |
| `sdk:type:IOneTimeKey` | `lib/@types/crypto.d.ts` · `IOneTimeKey` | No reviewed disposition |
| `sdk:type:IOpenIDToken` | `lib/client.d.ts` · `IOpenIDToken` | No reviewed disposition |
| `sdk:type:IOpts` | `lib/store/memory.d.ts` · `IOpts` | No reviewed disposition |
| `sdk:type:IPaginateOpts` | `lib/@types/requests.d.ts` · `IPaginateOpts` | No reviewed disposition |
| `sdk:type:IPartialEvent` | `lib/@types/extensible_events.d.ts` · `IPartialEvent` | No reviewed disposition |
| `sdk:type:IPasswordFlow` | `lib/@types/auth.d.ts` · `IPasswordFlow` | No reviewed disposition |
| `sdk:type:IPowerLevelsContent` | `lib/models/room-state.d.ts` · `IPowerLevelsContent` | No reviewed disposition |
| `sdk:type:IPresenceOpts` | `lib/@types/requests.d.ts` · `IPresenceOpts` | No reviewed disposition |
| `sdk:type:IPreviewUrlResponse` | `lib/client.d.ts` · `IPreviewUrlResponse` | No reviewed disposition |
| `sdk:type:IProfileFieldsCapability` | `lib/serverCapabilities.d.ts` · `IProfileFieldsCapability` | No reviewed disposition |
| `sdk:type:IProtocol` | `lib/client.d.ts` · `IProtocol` | No reviewed disposition |
| `sdk:type:IPublicRoomsChunkRoom` | `lib/client.d.ts` · `IPublicRoomsChunkRoom` | No reviewed disposition |
| `sdk:type:IPushRule` | `lib/@types/PushRules.d.ts` · `IPushRule` | No reviewed disposition |
| `sdk:type:IPushRuleCondition` | `lib/@types/PushRules.d.ts` · `IPushRuleCondition` | No reviewed disposition |
| `sdk:type:IPushRules` | `lib/@types/PushRules.d.ts` · `IPushRules` | No reviewed disposition |
| `sdk:type:IPusher` | `lib/@types/PushRules.d.ts` · `IPusher` | No reviewed disposition |
| `sdk:type:IPusherRequest` | `lib/@types/PushRules.d.ts` · `IPusherRequest` | No reviewed disposition |
| `sdk:type:IQueryKeysRequest` | `lib/client.d.ts` · `IQueryKeysRequest` | No reviewed disposition |
| `sdk:type:IRecommendedVersion` | `lib/models/room.d.ts` · `IRecommendedVersion` | No reviewed disposition |
| `sdk:type:IRedactOpts` | `lib/@types/requests.d.ts` · `IRedactOpts` | No reviewed disposition |
| `sdk:type:IRefreshTokenResponse` | `lib/@types/auth.d.ts` · `IRefreshTokenResponse` | No reviewed disposition |
| `sdk:type:IRegisterRequestParams` | `lib/client.d.ts` · `IRegisterRequestParams` | No reviewed disposition |
| `sdk:type:IRelationsRequestOpts` | `lib/@types/requests.d.ts` · `IRelationsRequestOpts` | No reviewed disposition |
| `sdk:type:IRelationsResponse` | `lib/@types/requests.d.ts` · `IRelationsResponse` | No reviewed disposition |
| `sdk:type:IRequestMsisdnTokenResponse` | `lib/client.d.ts` · `IRequestMsisdnTokenResponse` | No reviewed disposition |
| `sdk:type:IRequestOpts` | `lib/http-api/interface.d.ts` · `IRequestOpts` | No reviewed disposition |
| `sdk:type:IRequestTokenResponse` | `lib/client.d.ts` · `IRequestTokenResponse` | No reviewed disposition |
| `sdk:type:IResultContext` | `lib/@types/search.d.ts` · `IResultContext` | No reviewed disposition |
| `sdk:type:IResultRoomEvents` | `lib/@types/search.d.ts` · `IResultRoomEvents` | No reviewed disposition |
| `sdk:type:IRoomDirectoryOptions` | `lib/@types/requests.d.ts` · `IRoomDirectoryOptions` | No reviewed disposition |
| `sdk:type:IRoomEvent` | `lib/sync-accumulator.d.ts` · `IRoomEvent` | No reviewed disposition |
| `sdk:type:IRoomEventFilter` | `lib/filter.d.ts` · `IRoomEventFilter` | No reviewed disposition |
| `sdk:type:IRoomMemberCountCondition` | `lib/@types/PushRules.d.ts` · `IRoomMemberCountCondition` | No reviewed disposition |
| `sdk:type:IRoomSummary` | `lib/models/room-summary.d.ts` · `IRoomSummary` | No reviewed disposition |
| `sdk:type:IRoomTimelineData` | `lib/models/event-timeline-set.d.ts` · `IRoomTimelineData` | No reviewed disposition |
| `sdk:type:IRoomVersionsCapability` | `lib/serverCapabilities.d.ts` · `IRoomVersionsCapability` | No reviewed disposition |
| `sdk:type:IRooms` | `lib/sync-accumulator.d.ts` · `IRooms` | No reviewed disposition |
| `sdk:type:ISSOFlow` | `lib/@types/auth.d.ts` · `ISSOFlow` | No reviewed disposition |
| `sdk:type:ISearchOpts` | `lib/@types/requests.d.ts` · `ISearchOpts` | No reviewed disposition |
| `sdk:type:ISearchRequestBody` | `lib/@types/search.d.ts` · `ISearchRequestBody` | No reviewed disposition |
| `sdk:type:ISearchResponse` | `lib/@types/search.d.ts` · `ISearchResponse` | No reviewed disposition |
| `sdk:type:ISearchResult` | `lib/@types/search.d.ts` · `ISearchResult` | No reviewed disposition |
| `sdk:type:ISearchResults` | `lib/@types/search.d.ts` · `ISearchResults` | No reviewed disposition |
| `sdk:type:ISendEventResponse` | `lib/@types/requests.d.ts` · `ISendEventResponse` | No reviewed disposition |
| `sdk:type:ISenderNotificationPermissionCondition` | `lib/@types/PushRules.d.ts` · `ISenderNotificationPermissionCondition` | No reviewed disposition |
| `sdk:type:IServerVersions` | `lib/client.d.ts` · `IServerVersions` | No reviewed disposition |
| `sdk:type:ISetAvatarUrlCapability` | `lib/serverCapabilities.d.ts` · `ISetAvatarUrlCapability` | No reviewed disposition |
| `sdk:type:ISetDisplayNameCapability` | `lib/serverCapabilities.d.ts` · `ISetDisplayNameCapability` | No reviewed disposition |
| `sdk:type:ISignedKey` | `lib/client.d.ts` · `ISignedKey` | No reviewed disposition |
| `sdk:type:IStageStatus` | `lib/interactive-auth.d.ts` · `IStageStatus` | No reviewed disposition |
| `sdk:type:IStartClientOpts` | `lib/client.d.ts` · `IStartClientOpts` | No reviewed disposition |
| `sdk:type:IStateEvent` | `lib/sync-accumulator.d.ts` · `IStateEvent` | No reviewed disposition |
| `sdk:type:IStateEventWithRoomId` | `lib/@types/search.d.ts` · `IStateEventWithRoomId` | No reviewed disposition |
| `sdk:type:IStatusResponse` | `lib/@types/requests.d.ts` · `IStatusResponse` | No reviewed disposition |
| `sdk:type:ISticky` | `lib/sync-accumulator.d.ts` · `ISticky` | No reviewed disposition |
| `sdk:type:IStickyEvent` | `lib/sync-accumulator.d.ts` · `IStickyEvent` | No reviewed disposition |
| `sdk:type:IStickyStateEvent` | `lib/sync-accumulator.d.ts` · `IStickyStateEvent` | No reviewed disposition |
| `sdk:type:IStoredClientOpts` | `lib/client.d.ts` · `IStoredClientOpts` | No reviewed disposition |
| `sdk:type:IStrippedState` | `lib/sync-accumulator.d.ts` · `IStrippedState` | No reviewed disposition |
| `sdk:type:ISyncData` | `lib/sync-accumulator.d.ts` · `ISyncData` | No reviewed disposition |
| `sdk:type:ISyncResponse` | `lib/sync-accumulator.d.ts` · `ISyncResponse` | No reviewed disposition |
| `sdk:type:ITagsResponse` | `lib/@types/requests.d.ts` · `ITagsResponse` | No reviewed disposition |
| `sdk:type:IThreadBundledRelationship` | `lib/models/event.d.ts` · `IThreadBundledRelationship` | No reviewed disposition |
| `sdk:type:IThreadsCapability` | `lib/serverCapabilities.d.ts` · `IThreadsCapability` | No reviewed disposition |
| `sdk:type:IThreepid` | `lib/@types/threepids.d.ts` · `IThreepid` | No reviewed disposition |
| `sdk:type:ITimeline` | `lib/sync-accumulator.d.ts` · `ITimeline` | No reviewed disposition |
| `sdk:type:IToDeviceEvent` | `lib/sync-accumulator.d.ts` · `IToDeviceEvent` | No reviewed disposition |
| `sdk:type:ITurnServer` | `lib/client.d.ts` · `ITurnServer` | No reviewed disposition |
| `sdk:type:ITurnServerResponse` | `lib/client.d.ts` · `ITurnServerResponse` | No reviewed disposition |
| `sdk:type:IUnsigned` | `lib/models/event.d.ts` · `IUnsigned` | No reviewed disposition |
| `sdk:type:IUploadKeySignaturesResponse` | `lib/client.d.ts` · `IUploadKeySignaturesResponse` | No reviewed disposition |
| `sdk:type:IUploadKeysRequest` | `lib/client.d.ts` · `IUploadKeysRequest` | No reviewed disposition |
| `sdk:type:IUsageLimit` | `lib/@types/partials.d.ts` · `IUsageLimit` | No reviewed disposition |
| `sdk:type:IVisibilityChange` | `lib/models/event.d.ts` · `IVisibilityChange` | No reviewed disposition |
| `sdk:type:IWellKnownConfig` | `lib/client.d.ts` · `IWellKnownConfig` | No reviewed disposition |
| `sdk:type:IdServerUnbindResult` | `lib/@types/partials.d.ts` · `IdServerUnbindResult` | No reviewed disposition |
| `sdk:type:IdentityPrefix` | `lib/http-api/prefix.d.ts` · `IdentityPrefix` | No reviewed disposition |
| `sdk:type:IdentityProviderBrand` | `lib/@types/auth.d.ts` · `IdentityProviderBrand` | No reviewed disposition |
| `sdk:type:IndexedDBCryptoStore` | `lib/crypto/store/indexeddb-crypto-store.d.ts` · `IndexedDBCryptoStore` | No reviewed disposition |
| `sdk:type:IndexedDBStore` | `lib/store/indexeddb.d.ts` · `IndexedDBStore` | No reviewed disposition |
| `sdk:type:InteractiveAuth` | `lib/interactive-auth.d.ts` · `InteractiveAuth` | No reviewed disposition |
| `sdk:type:InternationalisedPolicy` | `lib/@types/partials.d.ts` · `InternationalisedPolicy` | No reviewed disposition |
| `sdk:type:InvalidCryptoStoreError` | `lib/errors.d.ts` · `InvalidCryptoStoreError` | No reviewed disposition |
| `sdk:type:InvalidCryptoStoreState` | `lib/errors.d.ts` · `InvalidCryptoStoreState` | No reviewed disposition |
| `sdk:type:InviteOpts` | `lib/@types/requests.d.ts` · `InviteOpts` | No reviewed disposition |
| `sdk:type:JoinRule` | `lib/@types/partials.d.ts` · `JoinRule` | No reviewed disposition |
| `sdk:type:KNOWN_SAFE_ROOM_VERSION` | `lib/models/room.d.ts` · `KNOWN_SAFE_ROOM_VERSION` | No reviewed disposition |
| `sdk:type:KeySignatureUploadError` | `lib/errors.d.ts` · `KeySignatureUploadError` | No reviewed disposition |
| `sdk:type:KeySignatures` | `lib/client.d.ts` · `KeySignatures` | No reviewed disposition |
| `sdk:type:Keys` | `lib/client.d.ts` · `Keys` | No reviewed disposition |
| `sdk:type:KnockRoomOpts` | `lib/@types/requests.d.ts` · `KnockRoomOpts` | No reviewed disposition |
| `sdk:type:KnownMembership` | `lib/@types/membership.d.ts` · `KnownMembership` | No reviewed disposition |
| `sdk:type:KnownPollKind` | `lib/@types/polls.d.ts` · `KnownPollKind` | No reviewed disposition |
| `sdk:type:LOCAL_NOTIFICATION_SETTINGS_PREFIX` | `lib/@types/event.d.ts` · `LOCAL_NOTIFICATION_SETTINGS_PREFIX` | No reviewed disposition |
| `sdk:type:LegacyLocationEventContent` | `lib/@types/location.d.ts` · `LegacyLocationEventContent` | No reviewed disposition |
| `sdk:type:Listener` | `lib/models/typed-event-emitter.d.ts` · `Listener` | No reviewed disposition |
| `sdk:type:ListenerMap` | `lib/models/typed-event-emitter.d.ts` · `ListenerMap` | No reviewed disposition |
| `sdk:type:LocalNotificationSettings` | `lib/@types/local_notifications.d.ts` · `LocalNotificationSettings` | No reviewed disposition |
| `sdk:type:LocalStorageCryptoStore` | `lib/crypto/store/localStorage-crypto-store.d.ts` · `LocalStorageCryptoStore` | No reviewed disposition |
| `sdk:type:LocalStorageErrors` | `lib/store/local-storage-events-emitter.d.ts` · `LocalStorageErrors` | No reviewed disposition |
| `sdk:type:LocationAssetType` | `lib/@types/location.d.ts` · `LocationAssetType` | No reviewed disposition |
| `sdk:type:LocationEventWireContent` | `lib/@types/location.d.ts` · `LocationEventWireContent` | No reviewed disposition |
| `sdk:type:LoginFlow` | `lib/@types/auth.d.ts` · `LoginFlow` | No reviewed disposition |
| `sdk:type:LoginRequest` | `lib/@types/auth.d.ts` · `LoginRequest` | No reviewed disposition |
| `sdk:type:LoginResponse` | `lib/@types/auth.d.ts` · `LoginResponse` | No reviewed disposition |
| `sdk:type:LoginTokenPostResponse` | `lib/@types/auth.d.ts` · `LoginTokenPostResponse` | No reviewed disposition |
| `sdk:type:MAIN_ROOM_TIMELINE` | `lib/@types/read_receipts.d.ts` · `MAIN_ROOM_TIMELINE` | No reviewed disposition |
| `sdk:type:MAXIMUM_MATRIX_VERSION` | `lib/version-support.d.ts` · `MAXIMUM_MATRIX_VERSION` | No reviewed disposition |
| `sdk:type:MAX_STICKY_DURATION_MS` | `lib/models/event.d.ts` · `MAX_STICKY_DURATION_MS` | No reviewed disposition |
| `sdk:type:MAssetContent` | `lib/@types/location.d.ts` · `MAssetContent` | No reviewed disposition |
| `sdk:type:MAssetEvent` | `lib/@types/location.d.ts` · `MAssetEvent` | No reviewed disposition |
| `sdk:type:MBeaconEventContent` | `lib/@types/beacon.d.ts` · `MBeaconEventContent` | No reviewed disposition |
| `sdk:type:MBeaconInfoContent` | `lib/@types/beacon.d.ts` · `MBeaconInfoContent` | No reviewed disposition |
| `sdk:type:MBeaconInfoEventContent` | `lib/@types/beacon.d.ts` · `MBeaconInfoEventContent` | No reviewed disposition |
| `sdk:type:MINIMUM_MATRIX_VERSION` | `lib/version-support.d.ts` · `MINIMUM_MATRIX_VERSION` | No reviewed disposition |
| `sdk:type:MLocationContent` | `lib/@types/location.d.ts` · `MLocationContent` | No reviewed disposition |
| `sdk:type:MLocationEvent` | `lib/@types/location.d.ts` · `MLocationEvent` | No reviewed disposition |
| `sdk:type:MLocationEventContent` | `lib/@types/location.d.ts` · `MLocationEventContent` | No reviewed disposition |
| `sdk:type:MRoomTopicEventContent` | `lib/@types/topic.d.ts` · `MRoomTopicEventContent` | No reviewed disposition |
| `sdk:type:MSC3912_RELATION_BASED_REDACTIONS_PROP` | `lib/@types/event.d.ts` · `MSC3912_RELATION_BASED_REDACTIONS_PROP` | No reviewed disposition |
| `sdk:type:MTextEvent` | `lib/@types/location.d.ts` · `MTextEvent` | No reviewed disposition |
| `sdk:type:MTimestampEvent` | `lib/@types/location.d.ts` · `MTimestampEvent` | No reviewed disposition |
| `sdk:type:MTopicContent` | `lib/@types/topic.d.ts` · `MTopicContent` | No reviewed disposition |
| `sdk:type:MTopicEvent` | `lib/@types/topic.d.ts` · `MTopicEvent` | No reviewed disposition |
| `sdk:type:MXID_PATTERN` | `lib/models/room-member.d.ts` · `MXID_PATTERN` | No reviewed disposition |
| `sdk:type:M_ASSET` | `lib/@types/location.d.ts` · `M_ASSET` | No reviewed disposition |
| `sdk:type:M_BEACON` | `lib/@types/beacon.d.ts` · `M_BEACON` | No reviewed disposition |
| `sdk:type:M_BEACON_INFO` | `lib/@types/beacon.d.ts` · `M_BEACON_INFO` | No reviewed disposition |
| `sdk:type:M_HTML` | `lib/@types/extensible_events.d.ts` · `M_HTML` | No reviewed disposition |
| `sdk:type:M_LOCATION` | `lib/@types/location.d.ts` · `M_LOCATION` | No reviewed disposition |
| `sdk:type:M_MESSAGE` | `lib/@types/extensible_events.d.ts` · `M_MESSAGE` | No reviewed disposition |
| `sdk:type:M_POLL_END` | `lib/@types/polls.d.ts` · `M_POLL_END` | No reviewed disposition |
| `sdk:type:M_POLL_KIND_DISCLOSED` | `lib/@types/polls.d.ts` · `M_POLL_KIND_DISCLOSED` | No reviewed disposition |
| `sdk:type:M_POLL_KIND_UNDISCLOSED` | `lib/@types/polls.d.ts` · `M_POLL_KIND_UNDISCLOSED` | No reviewed disposition |
| `sdk:type:M_POLL_RESPONSE` | `lib/@types/polls.d.ts` · `M_POLL_RESPONSE` | No reviewed disposition |
| `sdk:type:M_POLL_START` | `lib/@types/polls.d.ts` · `M_POLL_START` | No reviewed disposition |
| `sdk:type:M_TEXT` | `lib/@types/extensible_events.d.ts` · `M_TEXT` | No reviewed disposition |
| `sdk:type:M_TIMESTAMP` | `lib/@types/location.d.ts` · `M_TIMESTAMP` | No reviewed disposition |
| `sdk:type:M_TOPIC` | `lib/@types/topic.d.ts` · `M_TOPIC` | No reviewed disposition |
| `sdk:type:MalformedMTopicEvent` | `lib/@types/topic.d.ts` · `MalformedMTopicEvent` | No reviewed disposition |
| `sdk:type:MatrixCall` | `lib/webrtc/call.d.ts` · `MatrixCall` | No reviewed disposition |
| `sdk:type:MatrixClient` | `lib/client.d.ts` · `MatrixClient` | No reviewed disposition |
| `sdk:type:MatrixError` | `lib/http-api/errors.d.ts` · `MatrixError` | No reviewed disposition |
| `sdk:type:MatrixEvent` | `lib/models/event.d.ts` · `MatrixEvent` | No reviewed disposition |
| `sdk:type:MatrixEventEmittedEvents` | `lib/models/event.d.ts` · `MatrixEventEmittedEvents` | No reviewed disposition |
| `sdk:type:MatrixEventEvent` | `lib/models/event.d.ts` · `MatrixEventEvent` | No reviewed disposition |
| `sdk:type:MatrixEventHandlerMap` | `lib/models/event.d.ts` · `MatrixEventHandlerMap` | No reviewed disposition |
| `sdk:type:MatrixHttpApi` | `lib/http-api/index.d.ts` · `MatrixHttpApi` | No reviewed disposition |
| `sdk:type:MatrixSafetyError` | `lib/http-api/errors.d.ts` · `MatrixSafetyError` | No reviewed disposition |
| `sdk:type:MatrixSafetyErrorCode` | `lib/http-api/errors.d.ts` · `MatrixSafetyErrorCode` | No reviewed disposition |
| `sdk:type:MatrixScheduler` | `lib/scheduler.d.ts` · `MatrixScheduler` | No reviewed disposition |
| `sdk:type:MediaHandlerEvent` | `lib/webrtc/mediaHandler.d.ts` · `MediaHandlerEvent` | No reviewed disposition |
| `sdk:type:MediaPrefix` | `lib/http-api/prefix.d.ts` · `MediaPrefix` | No reviewed disposition |
| `sdk:type:MemberCountCondition` | `lib/@types/PushRules.d.ts` · `MemberCountCondition` | No reviewed disposition |
| `sdk:type:Membership` | `lib/@types/membership.d.ts` · `Membership` | No reviewed disposition |
| `sdk:type:MemoryCryptoStore` | `lib/crypto/store/memory-crypto-store.d.ts` · `MemoryCryptoStore` | No reviewed disposition |
| `sdk:type:MemoryStore` | `lib/store/memory.d.ts` · `MemoryStore` | No reviewed disposition |
| `sdk:type:MessageVisibility` | `lib/models/event.d.ts` · `MessageVisibility` | No reviewed disposition |
| `sdk:type:Method` | `lib/http-api/method.d.ts` · `Method` | No reviewed disposition |
| `sdk:type:MsgType` | `lib/@types/event.d.ts` · `MsgType` | No reviewed disposition |
| `sdk:type:NoAuthFlowFoundError` | `lib/interactive-auth.d.ts` · `NoAuthFlowFoundError` | No reviewed disposition |
| `sdk:type:NonEmptyArray` | `lib/@types/common.d.ts` · `NonEmptyArray` | No reviewed disposition |
| `sdk:type:NotificationCount` | `lib/models/room.d.ts` · `NotificationCount` | No reviewed disposition |
| `sdk:type:NotificationCountType` | `lib/models/room.d.ts` · `NotificationCountType` | No reviewed disposition |
| `sdk:type:OAUTH_AWARE_PREFERRED_FLOW_FIELD` | `lib/@types/auth.d.ts` · `OAUTH_AWARE_PREFERRED_FLOW_FIELD` | No reviewed disposition |
| `sdk:type:OAuth2` | `lib/oauth/index.d.ts` · `OAuth2` | No reviewed disposition |
| `sdk:type:OAuth2ClientConfig` | `lib/http-api/interface.d.ts` · `OAuth2ClientConfig` | No reviewed disposition |
| `sdk:type:OAuth2Error` | `lib/oauth/error.d.ts` · `OAuth2Error` | No reviewed disposition |
| `sdk:type:OAuth2ErrorResponse` | `lib/oauth/error.d.ts` · `OAuth2ErrorResponse` | No reviewed disposition |
| `sdk:type:OAuth2HTTPError` | `lib/oauth/error.d.ts` · `OAuth2HTTPError` | No reviewed disposition |
| `sdk:type:OAuth2HttpOptions` | `lib/oauth/index.d.ts` · `OAuth2HttpOptions` | No reviewed disposition |
| `sdk:type:OAuth2RequestOptions` | `lib/oauth/index.d.ts` · `OAuth2RequestOptions` | No reviewed disposition |
| `sdk:type:OAuthGrantType` | `lib/oauth/register.d.ts` · `OAuthGrantType` | No reviewed disposition |
| `sdk:type:OAuthRegistrationRequest` | `lib/oauth/register.d.ts` · `OAuthRegistrationRequest` | No reviewed disposition |
| `sdk:type:OutgoingRoomKeyRequest` | `lib/crypto/store/base.d.ts` · `OutgoingRoomKeyRequest` | No reviewed disposition |
| `sdk:type:PUSHER_DEVICE_ID` | `lib/@types/event.d.ts` · `PUSHER_DEVICE_ID` | No reviewed disposition |
| `sdk:type:PUSHER_ENABLED` | `lib/@types/event.d.ts` · `PUSHER_ENABLED` | No reviewed disposition |
| `sdk:type:PendingEventOrdering` | `lib/client.d.ts` · `PendingEventOrdering` | No reviewed disposition |
| `sdk:type:Policy` | `lib/@types/partials.d.ts` · `Policy` | No reviewed disposition |
| `sdk:type:Poll` | `lib/models/poll.d.ts` · `Poll` | No reviewed disposition |
| `sdk:type:PollAnswer` | `lib/@types/polls.d.ts` · `PollAnswer` | No reviewed disposition |
| `sdk:type:PollEndEvent` | `lib/@types/polls.d.ts` · `PollEndEvent` | No reviewed disposition |
| `sdk:type:PollEndEventContent` | `lib/@types/polls.d.ts` · `PollEndEventContent` | No reviewed disposition |
| `sdk:type:PollEvent` | `lib/models/poll.d.ts` · `PollEvent` | No reviewed disposition |
| `sdk:type:PollEventHandlerMap` | `lib/models/poll.d.ts` · `PollEventHandlerMap` | No reviewed disposition |
| `sdk:type:PollKind` | `lib/@types/polls.d.ts` · `PollKind` | No reviewed disposition |
| `sdk:type:PollResponseEvent` | `lib/@types/polls.d.ts` · `PollResponseEvent` | No reviewed disposition |
| `sdk:type:PollResponseEventContent` | `lib/@types/polls.d.ts` · `PollResponseEventContent` | No reviewed disposition |
| `sdk:type:PollResponseSubtype` | `lib/@types/polls.d.ts` · `PollResponseSubtype` | No reviewed disposition |
| `sdk:type:PollStartEvent` | `lib/@types/polls.d.ts` · `PollStartEvent` | No reviewed disposition |
| `sdk:type:PollStartEventContent` | `lib/@types/polls.d.ts` · `PollStartEventContent` | No reviewed disposition |
| `sdk:type:PollStartSubtype` | `lib/@types/polls.d.ts` · `PollStartSubtype` | No reviewed disposition |
| `sdk:type:Preset` | `lib/@types/partials.d.ts` · `Preset` | No reviewed disposition |
| `sdk:type:ProfileKeyMSC4175Timezone` | `lib/models/profile-keys.d.ts` · `ProfileKeyMSC4175Timezone` | No reviewed disposition |
| `sdk:type:ProfileKeyTimezone` | `lib/models/profile-keys.d.ts` · `ProfileKeyTimezone` | No reviewed disposition |
| `sdk:type:PushDetails` | `lib/models/event.d.ts` · `PushDetails` | No reviewed disposition |
| `sdk:type:PushRuleAction` | `lib/@types/PushRules.d.ts` · `PushRuleAction` | No reviewed disposition |
| `sdk:type:PushRuleActionName` | `lib/@types/PushRules.d.ts` · `PushRuleActionName` | No reviewed disposition |
| `sdk:type:PushRuleCondition` | `lib/@types/PushRules.d.ts` · `PushRuleCondition` | No reviewed disposition |
| `sdk:type:PushRuleKind` | `lib/@types/PushRules.d.ts` · `PushRuleKind` | No reviewed disposition |
| `sdk:type:PushRuleSet` | `lib/@types/PushRules.d.ts` · `PushRuleSet` | No reviewed disposition |
| `sdk:type:REFERENCE_RELATION` | `lib/@types/extensible_events.d.ts` · `REFERENCE_RELATION` | No reviewed disposition |
| `sdk:type:ROOM_RETENTION_TYPE` | `lib/@types/retention.d.ts` · `ROOM_RETENTION_TYPE` | No reviewed disposition |
| `sdk:type:Receipt` | `lib/@types/read_receipts.d.ts` · `Receipt` | No reviewed disposition |
| `sdk:type:ReceiptCache` | `lib/@types/read_receipts.d.ts` · `ReceiptCache` | No reviewed disposition |
| `sdk:type:ReceiptContent` | `lib/@types/read_receipts.d.ts` · `ReceiptContent` | No reviewed disposition |
| `sdk:type:ReceiptType` | `lib/@types/read_receipts.d.ts` · `ReceiptType` | No reviewed disposition |
| `sdk:type:Receipts` | `lib/@types/read_receipts.d.ts` · `Receipts` | No reviewed disposition |
| `sdk:type:ReceivedToDeviceMessage` | `lib/sync-accumulator.d.ts` · `ReceivedToDeviceMessage` | No reviewed disposition |
| `sdk:type:RegisterRequest` | `lib/@types/registration.d.ts` · `RegisterRequest` | No reviewed disposition |
| `sdk:type:RegisterResponse` | `lib/@types/registration.d.ts` · `RegisterResponse` | No reviewed disposition |
| `sdk:type:RelatedRelations` | `lib/models/related-relations.d.ts` · `RelatedRelations` | No reviewed disposition |
| `sdk:type:RelatesToRelationship` | `lib/@types/extensible_events.d.ts` · `RelatesToRelationship` | No reviewed disposition |
| `sdk:type:RelationType` | `lib/@types/event.d.ts` · `RelationType` | No reviewed disposition |
| `sdk:type:Relations` | `lib/models/relations.d.ts` · `Relations` | No reviewed disposition |
| `sdk:type:RelationsEvent` | `lib/models/relations.d.ts` · `RelationsEvent` | No reviewed disposition |
| `sdk:type:ResetTimelineCallback` | `lib/client.d.ts` · `ResetTimelineCallback` | No reviewed disposition |
| `sdk:type:ResizeMethod` | `lib/@types/partials.d.ts` · `ResizeMethod` | No reviewed disposition |
| `sdk:type:RestrictedAllowType` | `lib/@types/partials.d.ts` · `RestrictedAllowType` | No reviewed disposition |
| `sdk:type:Room` | `lib/models/room.d.ts` · `Room` | No reviewed disposition |
| `sdk:type:RoomAccountDataEvents` | `lib/@types/event.d.ts` · `RoomAccountDataEvents` | No reviewed disposition |
| `sdk:type:RoomCreateTypeField` | `lib/@types/event.d.ts` · `RoomCreateTypeField` | No reviewed disposition |
| `sdk:type:RoomEmittedEvents` | `lib/models/room.d.ts` · `RoomEmittedEvents` | No reviewed disposition |
| `sdk:type:RoomEvent` | `lib/models/room.d.ts` · `RoomEvent` | No reviewed disposition |
| `sdk:type:RoomEventHandlerMap` | `lib/models/room.d.ts` · `RoomEventHandlerMap` | No reviewed disposition |
| `sdk:type:RoomMember` | `lib/models/room-member.d.ts` · `RoomMember` | No reviewed disposition |
| `sdk:type:RoomMemberEvent` | `lib/models/room-member.d.ts` · `RoomMemberEvent` | No reviewed disposition |
| `sdk:type:RoomMemberEventHandlerMap` | `lib/models/room-member.d.ts` · `RoomMemberEventHandlerMap` | No reviewed disposition |
| `sdk:type:RoomNameState` | `lib/models/room.d.ts` · `RoomNameState` | No reviewed disposition |
| `sdk:type:RoomNameType` | `lib/models/room.d.ts` · `RoomNameType` | No reviewed disposition |
| `sdk:type:RoomRetentionContent` | `lib/@types/retention.d.ts` · `RoomRetentionContent` | No reviewed disposition |
| `sdk:type:RoomState` | `lib/models/room-state.d.ts` · `RoomState` | No reviewed disposition |
| `sdk:type:RoomStateEvent` | `lib/models/room-state.d.ts` · `RoomStateEvent` | No reviewed disposition |
| `sdk:type:RoomStateEventHandlerMap` | `lib/models/room-state.d.ts` · `RoomStateEventHandlerMap` | No reviewed disposition |
| `sdk:type:RoomStickyEventsEvent` | `lib/models/room-sticky-events.d.ts` · `RoomStickyEventsEvent` | No reviewed disposition |
| `sdk:type:RoomSummary` | `lib/room-summary-api.d.ts` · `RoomSummary` | No reviewed disposition |
| `sdk:type:RoomType` | `lib/@types/event.d.ts` · `RoomType` | No reviewed disposition |
| `sdk:type:RoomVersionStability` | `lib/serverCapabilities.d.ts` · `RoomVersionStability` | No reviewed disposition |
| `sdk:type:RoomWidgetClient` | `lib/embedded.d.ts` · `RoomWidgetClient` | No reviewed disposition |
| `sdk:type:RoomWidgetClientEvent` | `lib/embedded.d.ts` · `RoomWidgetClientEvent` | No reviewed disposition |
| `sdk:type:RuleId` | `lib/@types/PushRules.d.ts` · `RuleId` | No reviewed disposition |
| `sdk:type:SERVICE_TYPES` | `lib/service-types.d.ts` · `SERVICE_TYPES` | No reviewed disposition |
| `sdk:type:SSOAction` | `lib/@types/auth.d.ts` · `SSOAction` | No reviewed disposition |
| `sdk:type:STABLE_MSC2666_QUERY_MUTUAL_ROOMS` | `lib/client.d.ts` · `STABLE_MSC2666_QUERY_MUTUAL_ROOMS` | No reviewed disposition |
| `sdk:type:STABLE_MSC4133_EXTENDED_PROFILES` | `lib/client.d.ts` · `STABLE_MSC4133_EXTENDED_PROFILES` | No reviewed disposition |
| `sdk:type:SUPPORTED_MATRIX_VERSIONS` | `lib/version-support.d.ts` · `SUPPORTED_MATRIX_VERSIONS` | No reviewed disposition |
| `sdk:type:SearchKey` | `lib/@types/search.d.ts` · `SearchKey` | No reviewed disposition |
| `sdk:type:SearchOrderBy` | `lib/@types/search.d.ts` · `SearchOrderBy` | No reviewed disposition |
| `sdk:type:SearchResult` | `lib/models/search-result.d.ts` · `SearchResult` | No reviewed disposition |
| `sdk:type:SecretStorage` | `lib/secret-storage.d.ts` · `module:lib/secret-storage.d.ts` | No reviewed disposition |
| `sdk:type:SecretStorageAccountDataEvents` | `lib/@types/event.d.ts` · `SecretStorageAccountDataEvents` | No reviewed disposition |
| `sdk:type:SendDelayedEventRequestOpts` | `lib/@types/requests.d.ts` · `SendDelayedEventRequestOpts` | No reviewed disposition |
| `sdk:type:SendDelayedEventResponse` | `lib/@types/requests.d.ts` · `SendDelayedEventResponse` | No reviewed disposition |
| `sdk:type:SendToDeviceContentMap` | `lib/client.d.ts` · `SendToDeviceContentMap` | No reviewed disposition |
| `sdk:type:ServerCapabilities` | `lib/serverCapabilities.d.ts` · `ServerCapabilities` | No reviewed disposition |
| `sdk:type:SetPresence` | `lib/sync.d.ts` · `SetPresence` | No reviewed disposition |
| `sdk:type:SigningKeys` | `lib/client.d.ts` · `SigningKeys` | No reviewed disposition |
| `sdk:type:SlidingSyncEvent` | `lib/sliding-sync.d.ts` · `SlidingSyncEvent` | No reviewed disposition |
| `sdk:type:StateEvents` | `lib/@types/event.d.ts` · `StateEvents` | No reviewed disposition |
| `sdk:type:StatsReport` | `lib/webrtc/stats/statsReport.d.ts` · `StatsReport` | No reviewed disposition |
| `sdk:type:StickyMatrixEvent` | `lib/models/room-sticky-events.d.ts` · `StickyMatrixEvent` | No reviewed disposition |
| `sdk:type:Store` | `lib/client.d.ts` · `Store` | No reviewed disposition |
| `sdk:type:SyncAccumulator` | `lib/sync-accumulator.d.ts` · `SyncAccumulator` | No reviewed disposition |
| `sdk:type:SyncState` | `lib/sync.d.ts` · `SyncState` | No reviewed disposition |
| `sdk:type:SyncStateData` | `lib/sync.d.ts` · `ISyncStateData` | No reviewed disposition |
| `sdk:type:SyncUserProfile` | `lib/models/user.d.ts` · `SyncUserProfile` | No reviewed disposition |
| `sdk:type:THREAD_RELATION_TYPE` | `lib/models/thread.d.ts` · `THREAD_RELATION_TYPE` | No reviewed disposition |
| `sdk:type:TSNamespace` | `lib/@types/extensible_events.d.ts` · `TSNamespace` | No reviewed disposition |
| `sdk:type:TSNamespaceValue` | `lib/@types/extensible_events.d.ts` · `TSNamespaceValue` | No reviewed disposition |
| `sdk:type:Terms` | `lib/@types/partials.d.ts` · `Terms` | No reviewed disposition |
| `sdk:type:TextEventContent` | `lib/@types/extensible_events.d.ts` · `TextEventContent` | No reviewed disposition |
| `sdk:type:Thread` | `lib/models/thread.d.ts` · `Thread` | No reviewed disposition |
| `sdk:type:ThreadEmittedEvents` | `lib/models/thread.d.ts` · `ThreadEmittedEvents` | No reviewed disposition |
| `sdk:type:ThreadEvent` | `lib/models/thread.d.ts` · `ThreadEvent` | No reviewed disposition |
| `sdk:type:ThreadEventHandlerMap` | `lib/models/thread.d.ts` · `ThreadEventHandlerMap` | No reviewed disposition |
| `sdk:type:ThreadFilterType` | `lib/models/thread.d.ts` · `ThreadFilterType` | No reviewed disposition |
| `sdk:type:ThreepidMedium` | `lib/@types/threepids.d.ts` · `ThreepidMedium` | No reviewed disposition |
| `sdk:type:TimelineEvents` | `lib/@types/event.d.ts` · `TimelineEvents` | No reviewed disposition |
| `sdk:type:TimelineIndex` | `lib/timeline-window.d.ts` · `TimelineIndex` | No reviewed disposition |
| `sdk:type:TimelineWindow` | `lib/timeline-window.d.ts` · `TimelineWindow` | No reviewed disposition |
| `sdk:type:TimeoutError` | `lib/errors.d.ts` · `TimeoutError` | No reviewed disposition |
| `sdk:type:TimestampToEventResponse` | `lib/client.d.ts` · `TimestampToEventResponse` | No reviewed disposition |
| `sdk:type:ToDeviceMessageId` | `lib/@types/event.d.ts` · `ToDeviceMessageId` | No reviewed disposition |
| `sdk:type:TokenRefreshCallback` | `lib/http-api/interface.d.ts` · `TokenRefreshCallback` | No reviewed disposition |
| `sdk:type:TokenRefreshError` | `lib/http-api/errors.d.ts` · `TokenRefreshError` | No reviewed disposition |
| `sdk:type:TokenRefreshLogoutError` | `lib/http-api/errors.d.ts` · `TokenRefreshLogoutError` | No reviewed disposition |
| `sdk:type:Tweak` | `lib/@types/PushRules.d.ts` · `Tweak` | No reviewed disposition |
| `sdk:type:TweakHighlight` | `lib/@types/PushRules.d.ts` · `TweakHighlight` | No reviewed disposition |
| `sdk:type:TweakName` | `lib/@types/PushRules.d.ts` · `TweakName` | No reviewed disposition |
| `sdk:type:TweakSound` | `lib/@types/PushRules.d.ts` · `TweakSound` | No reviewed disposition |
| `sdk:type:Tweaks` | `lib/@types/PushRules.d.ts` · `Tweaks` | No reviewed disposition |
| `sdk:type:TypedEventEmitter` | `lib/models/typed-event-emitter.d.ts` · `TypedEventEmitter` | No reviewed disposition |
| `sdk:type:UIAFlow` | `lib/interactive-auth.d.ts` · `UIAFlow` | No reviewed disposition |
| `sdk:type:UIARequest` | `lib/@types/uia.d.ts` · `UIARequest` | No reviewed disposition |
| `sdk:type:UIAuthCallback` | `lib/interactive-auth.d.ts` · `UIAuthCallback` | No reviewed disposition |
| `sdk:type:UNSIGNED_MEMBERSHIP_FIELD` | `lib/@types/event.d.ts` · `UNSIGNED_MEMBERSHIP_FIELD` | No reviewed disposition |
| `sdk:type:UNSIGNED_THREAD_ID_FIELD` | `lib/@types/event.d.ts` · `UNSIGNED_THREAD_ID_FIELD` | No reviewed disposition |
| `sdk:type:UNSTABLE_ELEMENT_FUNCTIONAL_USERS` | `lib/@types/event.d.ts` · `UNSTABLE_ELEMENT_FUNCTIONAL_USERS` | No reviewed disposition |
| `sdk:type:UNSTABLE_MSC2666_MUTUAL_ROOMS` | `lib/client.d.ts` · `UNSTABLE_MSC2666_MUTUAL_ROOMS` | No reviewed disposition |
| `sdk:type:UNSTABLE_MSC2666_QUERY_MUTUAL_ROOMS` | `lib/client.d.ts` · `UNSTABLE_MSC2666_QUERY_MUTUAL_ROOMS` | No reviewed disposition |
| `sdk:type:UNSTABLE_MSC2666_SHARED_ROOMS` | `lib/client.d.ts` · `UNSTABLE_MSC2666_SHARED_ROOMS` | No reviewed disposition |
| `sdk:type:UNSTABLE_MSC2716_MARKER` | `lib/@types/event.d.ts` · `UNSTABLE_MSC2716_MARKER` | No reviewed disposition |
| `sdk:type:UNSTABLE_MSC3088_ENABLED` | `lib/@types/event.d.ts` · `UNSTABLE_MSC3088_ENABLED` | No reviewed disposition |
| `sdk:type:UNSTABLE_MSC3088_PURPOSE` | `lib/@types/event.d.ts` · `UNSTABLE_MSC3088_PURPOSE` | No reviewed disposition |
| `sdk:type:UNSTABLE_MSC3089_BRANCH` | `lib/@types/event.d.ts` · `UNSTABLE_MSC3089_BRANCH` | No reviewed disposition |
| `sdk:type:UNSTABLE_MSC3089_LEAF` | `lib/@types/event.d.ts` · `UNSTABLE_MSC3089_LEAF` | No reviewed disposition |
| `sdk:type:UNSTABLE_MSC3089_TREE_SUBTYPE` | `lib/@types/event.d.ts` · `UNSTABLE_MSC3089_TREE_SUBTYPE` | No reviewed disposition |
| `sdk:type:UNSTABLE_MSC4133_EXTENDED_PROFILES` | `lib/client.d.ts` · `UNSTABLE_MSC4133_EXTENDED_PROFILES` | No reviewed disposition |
| `sdk:type:UNSTABLE_MSC4140_DELAYED_EVENTS` | `lib/client.d.ts` · `UNSTABLE_MSC4140_DELAYED_EVENTS` | No reviewed disposition |
| `sdk:type:UNSTABLE_MSC4354_STICKY_EVENTS` | `lib/client.d.ts` · `UNSTABLE_MSC4354_STICKY_EVENTS` | No reviewed disposition |
| `sdk:type:UnsupportedDelayedEventsEndpointError` | `lib/errors.d.ts` · `UnsupportedDelayedEventsEndpointError` | No reviewed disposition |
| `sdk:type:UnsupportedStickyEventsEndpointError` | `lib/errors.d.ts` · `UnsupportedStickyEventsEndpointError` | No reviewed disposition |
| `sdk:type:UpdateDelayedEventAction` | `lib/@types/requests.d.ts` · `UpdateDelayedEventAction` | No reviewed disposition |
| `sdk:type:UpdateDelayedEventRequestOpts` | `lib/@types/requests.d.ts` · `UpdateDelayedEventRequestOpts` | No reviewed disposition |
| `sdk:type:Upload` | `lib/http-api/interface.d.ts` · `Upload` | No reviewed disposition |
| `sdk:type:UploadOpts` | `lib/http-api/interface.d.ts` · `UploadOpts` | No reviewed disposition |
| `sdk:type:UploadProgress` | `lib/http-api/interface.d.ts` · `UploadProgress` | No reviewed disposition |
| `sdk:type:UploadResponse` | `lib/http-api/interface.d.ts` · `UploadResponse` | No reviewed disposition |
| `sdk:type:User` | `lib/models/user.d.ts` · `User` | No reviewed disposition |
| `sdk:type:UserEvent` | `lib/models/user.d.ts` · `UserEvent` | No reviewed disposition |
| `sdk:type:UserEventHandlerMap` | `lib/models/user.d.ts` · `UserEventHandlerMap` | No reviewed disposition |
| `sdk:type:UserIdentifier` | `lib/@types/auth.d.ts` · `UserIdentifier` | No reviewed disposition |
| `sdk:type:UsersUpdate` | `lib/sync-accumulator.d.ts` · `UsersUpdate` | No reviewed disposition |
| `sdk:type:ValidatedAuthMetadata` | `lib/oauth/discover.d.ts` · `ValidatedAuthMetadata` | No reviewed disposition |
| `sdk:type:Visibility` | `lib/@types/partials.d.ts` · `Visibility` | No reviewed disposition |
| `sdk:type:Without` | `lib/@types/common.d.ts` · `Without` | No reviewed disposition |
| `sdk:type:WrappedReceipt` | `lib/@types/read_receipts.d.ts` · `WrappedReceipt` | No reviewed disposition |
| `sdk:type:WritableAccountDataEvents` | `lib/@types/event.d.ts` · `WritableAccountDataEvents` | No reviewed disposition |
| `sdk:type:Writeable` | `lib/@types/common.d.ts` · `Writeable` | No reviewed disposition |
| `sdk:type:XOR` | `lib/@types/common.d.ts` · `XOR` | No reviewed disposition |
| `sdk:type:anySignal` | `lib/http-api/utils.d.ts` · `anySignal` | No reviewed disposition |
| `sdk:type:calculateRetryBackoff` | `lib/http-api/utils.d.ts` · `calculateRetryBackoff` | No reviewed disposition |
| `sdk:type:createClient` | `lib/matrix.d.ts` · `createClient` | No reviewed disposition |
| `sdk:type:createNewMatrixCall` | `lib/webrtc/call.d.ts` · `createNewMatrixCall` | No reviewed disposition |
| `sdk:type:createRoomWidgetClient` | `lib/matrix.d.ts` · `createRoomWidgetClient` | No reviewed disposition |
| `sdk:type:decodeBase64` | `lib/base64.d.ts` · `decodeBase64` | No reviewed disposition |
| `sdk:type:default` | `lib/matrix.d.ts` · `module:lib/matrix.d.ts` | No reviewed disposition |
| `sdk:type:determineFeatureSupport` | `lib/models/thread.d.ts` · `determineFeatureSupport` | No reviewed disposition |
| `sdk:type:encodeBase64` | `lib/base64.d.ts` · `encodeBase64` | No reviewed disposition |
| `sdk:type:encodeUnpaddedBase64` | `lib/base64.d.ts` · `encodeUnpaddedBase64` | No reviewed disposition |
| `sdk:type:encodeUnpaddedBase64Url` | `lib/base64.d.ts` · `encodeUnpaddedBase64Url` | No reviewed disposition |
| `sdk:type:fixNotificationCountOnDecryption` | `lib/client.d.ts` · `fixNotificationCountOnDecryption` | No reviewed disposition |
| `sdk:type:generateScope` | `lib/oauth/authorize.d.ts` · `generateScope` | No reviewed disposition |
| `sdk:type:getBeaconInfoIdentifier` | `lib/models/beacon.d.ts` · `getBeaconInfoIdentifier` | No reviewed disposition |
| `sdk:type:getHttpUriForMxc` | `lib/content-repo.d.ts` · `getHttpUriForMxc` | No reviewed disposition |
| `sdk:type:inMainTimelineForReceipt` | `lib/client.d.ts` · `inMainTimelineForReceipt` | No reviewed disposition |
| `sdk:type:isDmMemberCountCondition` | `lib/@types/PushRules.d.ts` · `isDmMemberCountCondition` | No reviewed disposition |
| `sdk:type:isEventTypeSame` | `lib/@types/extensible_events.d.ts` · `isEventTypeSame` | No reviewed disposition |
| `sdk:type:isMatrixErrorResponse` | `lib/http-api/errors.d.ts` · `isMatrixErrorResponse` | No reviewed disposition |
| `sdk:type:isOAuth2ErrorResponse` | `lib/oauth/error.d.ts` · `isOAuth2ErrorResponse` | No reviewed disposition |
| `sdk:type:isPollEvent` | `lib/models/poll.d.ts` · `isPollEvent` | No reviewed disposition |
| `sdk:type:isSendDelayedEventRequestOpts` | `lib/@types/requests.d.ts` · `isSendDelayedEventRequestOpts` | No reviewed disposition |
| `sdk:type:isTimestampInDuration` | `lib/models/beacon.d.ts` · `isTimestampInDuration` | No reviewed disposition |
| `sdk:type:isValidAuthMetadata` | `lib/oauth/discover.d.ts` · `isValidAuthMetadata` | No reviewed disposition |
| `sdk:type:isValidDeviceAccessTokenResponse` | `lib/oauth/authorize.d.ts` · `isValidDeviceAccessTokenResponse` | No reviewed disposition |
| `sdk:type:isValidStickyDuration` | `lib/models/event.d.ts` · `isValidStickyDuration` | No reviewed disposition |
| `sdk:type:isValidStickyTtl` | `lib/models/event.d.ts` · `isValidStickyTtl` | No reviewed disposition |
| `sdk:type:localStorageErrorsEventsEmitter` | `lib/store/local-storage-events-emitter.d.ts` · `localStorageErrorsEventsEmitter` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23Aes256AuthData` | `lib/crypto-api/keybackup.d.ts` · `Aes256AuthData` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23AllDevicesIsolationMode` | `lib/crypto-api/index.d.ts` · `AllDevicesIsolationMode` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23BackupTrustInfo` | `lib/crypto-api/keybackup.d.ts` · `BackupTrustInfo` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23BootstrapCrossSigningOpts` | `lib/crypto-api/index.d.ts` · `BootstrapCrossSigningOpts` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23CreateSecretStorageOpts` | `lib/crypto-api/index.d.ts` · `CreateSecretStorageOpts` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23CrossSigningKey` | `lib/crypto-api/index.d.ts` · `CrossSigningKey` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23CrossSigningKeyInfo` | `lib/crypto-api/index.d.ts` · `CrossSigningKeyInfo` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23CrossSigningStatus` | `lib/crypto-api/index.d.ts` · `CrossSigningStatus` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23CryptoApi` | `lib/crypto-api/index.d.ts` · `CryptoApi` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23CryptoCallbacks` | `lib/crypto-api/index.d.ts` · `CryptoCallbacks` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23CryptoEvent` | `lib/crypto-api/CryptoEvent.d.ts` · `CryptoEvent` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23CryptoEventHandlerMap` | `lib/crypto-api/CryptoEventHandlerMap.d.ts` · `CryptoEventHandlerMap` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23Curve25519AuthData` | `lib/crypto-api/keybackup.d.ts` · `Curve25519AuthData` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23Curve25519SessionData` | `lib/crypto-api/keybackup.d.ts` · `Curve25519SessionData` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23DecryptionFailureCode` | `lib/crypto-api/index.d.ts` · `DecryptionFailureCode` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23DecryptionKeyDoesNotMatchError` | `lib/crypto-api/index.d.ts` · `DecryptionKeyDoesNotMatchError` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23DeviceIsolationMode` | `lib/crypto-api/index.d.ts` · `DeviceIsolationMode` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23DeviceIsolationModeKind` | `lib/crypto-api/index.d.ts` · `DeviceIsolationModeKind` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23DeviceVerificationStatus` | `lib/crypto-api/index.d.ts` · `DeviceVerificationStatus` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23EmojiMapping` | `lib/crypto-api/verification.d.ts` · `EmojiMapping` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23EventEncryptionInfo` | `lib/crypto-api/index.d.ts` · `EventEncryptionInfo` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23EventShieldColour` | `lib/crypto-api/index.d.ts` · `EventShieldColour` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23EventShieldReason` | `lib/crypto-api/index.d.ts` · `EventShieldReason` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23GeneratedSas` | `lib/crypto-api/verification.d.ts` · `GeneratedSas` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23GeneratedSecretStorageKey` | `lib/crypto-api/index.d.ts` · `GeneratedSecretStorageKey` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23ImportRoomKeyFetchProgress` | `lib/crypto-api/index.d.ts` · `ImportRoomKeyFetchProgress` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23ImportRoomKeyLoadProgress` | `lib/crypto-api/index.d.ts` · `ImportRoomKeyLoadProgress` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23ImportRoomKeyProgressData` | `lib/crypto-api/index.d.ts` · `ImportRoomKeyProgressData` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23ImportRoomKeyStage` | `lib/crypto-api/index.d.ts` · `ImportRoomKeyStage` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23ImportRoomKeysOpts` | `lib/crypto-api/index.d.ts` · `ImportRoomKeysOpts` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23KeyBackupCheck` | `lib/crypto-api/keybackup.d.ts` · `KeyBackupCheck` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23KeyBackupInfo` | `lib/crypto-api/keybackup.d.ts` · `KeyBackupInfo` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23KeyBackupRestoreOpts` | `lib/crypto-api/keybackup.d.ts` · `KeyBackupRestoreOpts` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23KeyBackupRestoreResult` | `lib/crypto-api/keybackup.d.ts` · `KeyBackupRestoreResult` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23KeyBackupRoomSessions` | `lib/crypto-api/keybackup.d.ts` · `KeyBackupRoomSessions` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23KeyBackupSession` | `lib/crypto-api/keybackup.d.ts` · `KeyBackupSession` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23NewKeyBackupInfo` | `lib/crypto-api/keybackup.d.ts` · `NewKeyBackupInfo` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23OlmEncryptionInfo` | `lib/crypto-api/index.d.ts` · `OlmEncryptionInfo` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23OnlySignedDevicesIsolationMode` | `lib/crypto-api/index.d.ts` · `OnlySignedDevicesIsolationMode` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23OwnDeviceKeys` | `lib/crypto-api/index.d.ts` · `OwnDeviceKeys` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23SecretStorageStatus` | `lib/crypto-api/index.d.ts` · `SecretStorageStatus` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23ShowQrCodeCallbacks` | `lib/crypto-api/verification.d.ts` · `ShowQrCodeCallbacks` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23ShowSasCallbacks` | `lib/crypto-api/verification.d.ts` · `ShowSasCallbacks` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23StartDehydrationOpts` | `lib/crypto-api/index.d.ts` · `StartDehydrationOpts` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23UserVerificationStatus` | `lib/crypto-api/index.d.ts` · `UserVerificationStatus` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23VerificationPhase` | `lib/crypto-api/verification.d.ts` · `VerificationPhase` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23VerificationRequest` | `lib/crypto-api/verification.d.ts` · `VerificationRequest` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23VerificationRequestEvent` | `lib/crypto-api/verification.d.ts` · `VerificationRequestEvent` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23VerificationRequestEventHandlerMap` | `lib/crypto-api/verification.d.ts` · `VerificationRequestEventHandlerMap` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23Verifier` | `lib/crypto-api/verification.d.ts` · `Verifier` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23VerifierEvent` | `lib/crypto-api/verification.d.ts` · `VerifierEvent` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23VerifierEventHandlerMap` | `lib/crypto-api/verification.d.ts` · `VerifierEventHandlerMap` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23canAcceptVerificationRequest` | `lib/crypto-api/verification.d.ts` · `canAcceptVerificationRequest` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23decodeRecoveryKey` | `lib/crypto-api/recovery-key.d.ts` · `decodeRecoveryKey` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23deriveRecoveryKeyFromPassphrase` | `lib/crypto-api/key-passphrase.d.ts` · `deriveRecoveryKeyFromPassphrase` | No reviewed disposition |
| `sdk:type:matrix-js-sdk%2Flib%2Fcrypto-api%2Findex.js%23encodeRecoveryKey` | `lib/crypto-api/recovery-key.d.ts` · `encodeRecoveryKey` | No reviewed disposition |
| `sdk:type:normalizeBearerTokenResponseTokenType` | `lib/oauth/authorize.d.ts` · `normalizeBearerTokenResponseTokenType` | No reviewed disposition |
| `sdk:type:parseErrorResponse` | `lib/http-api/utils.d.ts` · `parseErrorResponse` | No reviewed disposition |
| `sdk:type:preloadRustCrypto` | `lib/matrix.d.ts` · `preloadRustCrypto` | No reviewed disposition |
| `sdk:type:retryNetworkOperation` | `lib/http-api/utils.d.ts` · `retryNetworkOperation` | No reviewed disposition |
| `sdk:type:safeGetRetryAfterMs` | `lib/http-api/errors.d.ts` · `safeGetRetryAfterMs` | No reviewed disposition |
| `sdk:type:setCryptoStoreFactory` | `lib/matrix.d.ts` · `setCryptoStoreFactory` | No reviewed disposition |
| `sdk:type:startDeviceAuthorization` | `lib/oauth/authorize.d.ts` · `startDeviceAuthorization` | No reviewed disposition |
| `sdk:type:threadFilterTypeToFilter` | `lib/models/thread.d.ts` · `threadFilterTypeToFilter` | No reviewed disposition |
| `sdk:type:threadIdForReceipt` | `lib/client.d.ts` · `threadIdForReceipt` | No reviewed disposition |
| `sdk:type:timeoutSignal` | `lib/http-api/utils.d.ts` · `timeoutSignal` | No reviewed disposition |
| `sdk:type:urlHasCommonBase` | `lib/oauth/register.d.ts` · `urlHasCommonBase` | No reviewed disposition |
| `sdk:type:validateBearerTokenResponse` | `lib/oauth/authorize.d.ts` · `validateBearerTokenResponse` | No reviewed disposition |
| `sdk:type:validateDeviceAuthorizationResponse` | `lib/oauth/authorize.d.ts` · `validateDeviceAuthorizationResponse` | No reviewed disposition |
| `sdk:type:validateRegistrationResponse` | `lib/oauth/register.d.ts` · `validateRegistrationResponse` | No reviewed disposition |
| `sdk:type:waitForDeviceAuthorization` | `lib/oauth/authorize.d.ts` · `waitForDeviceAuthorization` | No reviewed disposition |
