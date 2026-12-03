# Matrix Capability Registry

WeMatrix 的 MCR 将已安装 SDK 的声明库存映射为产品能力。当前试点提供 Room 与 Space 创建及详情的 headless 描述符和离线 Mock 契约。房间和空间的创建及详情通过轻量入口使用这些契约，见 [MCR UI 集成](../../docs/mcr-ui-integration.md)。

## 安装与验收

MCR 以当前 macOS 开发环境为唯一验收平台。使用仓库支持的 Node 版本和 npm，首次安装执行 `npm ci --no-audit`，随后可以断网运行验收。

```sh
npm run mcr:accept
npm run mcr:report
```

| 命令 | 用途 |
| --- | --- |
| `npm run mcr:generate` | 从当前依赖重建 SDK Base、元数据、诊断和运行时精简来源索引 |
| `npm run mcr:check` | 按两个独立临时目录的生成结果检查字节一致性，同时核对仓库产物 |
| `npm run mcr:diff` | 输出 JSON 结构差异。加 `-- --strict` 将阻断差异与审计错误转换成非零退出码 |
| `npm run mcr:audit` | 输出试点分子、分母、待审列表、产品策略和详细校验 |
| `npm run mcr:test` | 执行 Vitest 强制场景及 V8 覆盖率门禁 |
| `npm run mcr:accept` | 执行完整的 macOS 本地验收 |
| `npm run mcr:report` | 读取最新实际结果。缺失报告或结果为 FAIL/BLOCKED 时退出非零 |

验收使用当前已安装的锁定依赖。一般阶段限时 120 秒，MCR 测试和应用构建限时 180 秒。超时会终止进程组。预检失败时，声明提取和审计阶段会说明依赖失败，其他可独立运行的检查继续。应用回归使用仓库的 Vitest/JSDOM 单测及生产构建和类型检查。浏览器 E2E 独立于本期 Node 验收。

当前 14 道必需门禁依次为 `preflight`、`generate-check`、`diff-gate`、`registry-audit`、`mcr-typecheck`、`lint-oxlint`、`lint-eslint`、`format-check`、`runtime-boundary`、`mcr-tests`、`application-tests`、`application-build`、`test-evidence` 和 `file-integrity`。MCR Linux 工作流和 `workflow-check` 已废止。历史开发 SPEC 的远端与跨平台条款由独立审核规约第 2 节覆盖，[开发与验收报告](../../docs/mcr-acceptance.md)保留原始四次执行记录。

每次结果写入 `artifacts/mcr/<UTC 时间>-<唯一后缀>/`。目录包含 JSON、Markdown、命令日志、测试报告、变异证据、覆盖率、真实 SDK 独立差集与试点来源台账（`source-review.json`），以及四 Surface 矩阵（`surface-review.json`）。工具还核对独立挑战的执行 ID 与产物。顶层 `artifacts/mcr/acceptance.json` 和 `acceptance.md` 指向最近一次结果的内容。以进程退出码和同次 JSON 的 `result` 为准。覆盖率的统计对象为 Registry、运行时规则、diff 与 audit 自有逻辑，阈值为行、语句及函数 90%，分支 85%。

## 文件职责

| 文件 | 职责 |
| --- | --- |
| `src/mcr/core/` | 可复用的来源与能力类型、Registry 校验、查询、产品策略和纯规则解析 |
| `src/mcr/domains/pilot.ts` | 显式四场景、策略、规则、读写描述符和值契约 |
| `src/mcr/domains/mapping.json` | 按准确 source ID 记录多对多映射和逐项处置 |
| `src/mcr/domains/{en-US,zh-CN}.json` | 与项目 locale 命名一致的独立平面 key 目录 |
| `src/mcr/contracts/` | Room 创建 payload、Space 关系后置意图和 Mock 操作 |
| `src/mcr/sources/protocol.json` | 固定 Matrix 规范版本与 SDK 来源关联 |
| `src/mcr/generated/` | SDK 原始 Base、元数据和可重现诊断。浏览器入口只引入精简的 `pilot-sources.json` |
| `scripts/mcr/config.mjs` | TypeScript 发现入口和试点事件、枚举及 API 边界 |
| `scripts/mcr/baseline/` | 已审核 SDK 库存和独立的最小能力清单 |
| `scripts/mcr/tests/` | 基于本地已安装 SDK 的独立对照、语义及 CLI 变异测试 |

稳定 ID 使用 URI 编码的路径段。类型、字段和枚举值保持各自 ID。事件按类别和 wire 名登记。事件枚举中的别名保留对应事件关联。API ID 使用所有者及公开实例方法名，同一方法的重载集合按结构排序。声明位置、安装路径及 SDK 版本放在证据与元数据中。结构指纹涵盖选填、只读、有限值、签名及稳定性。递归、复杂类型、类型预算及无法确认的事件分类保留明确记录。

## 审核 SDK 变更

1. 通过项目依赖流程变更 SDK，再运行 `npm run mcr:generate` 和 `npm run mcr:diff`。
2. 阅读 `added`、`changed`、`removed` 项和影响到的能力及 Surface。逐个为新试点 ID 增加处置或映射。必要时更新契约、枚举选项、i18n 和回归用例。
3. 运行 `npm run mcr:audit` 和 `npm run mcr:test`。审计通过并确认差异后，独立执行如下命令，审查基线 diff。
4. 连续执行两次 `npm run mcr:accept`，检查两次的指纹、门禁、测试和待审清单。

```sh
npm run mcr:review-baseline -- --reason "审核新增的具体来源、策略及兼容影响"
```

全局无引用的新来源进入 pending 报告。删除或变更已经纳入产品的来源会阻断验收。生成与验收不会刷新审核基线。

CLI 的 `--workspace`、`--settings`、`--scope`、`--generated`、`--baseline`、`--input`、`--requirements` 与 `--expected-version` 用于临时声明夹具。项目实际验收入口固定使用真实 workspace。变异测试在临时目录重建 SDK A/B 声明，直接检查退出码、诊断和合法修复后的恢复。

## 注册新领域

扩展 `RegistryInput` 的来源、能力、明确处置、策略、规则、翻译、契约与 Surface。通过稳定 source ID 复用已有来源，通过稳定 capability ID 在多个 Surface 复用业务语义。新增审核范围时同步独立最小能力清单和测试。WeMatrix 专用来源使用自己的命名空间、版本及 `extension` 类型。账户领域的契约夹具展示了在不变更核心算法时如何注册新场景。

```ts
import { createPilotRegistry } from './src/mcr/index.ts'

const registry = createPilotRegistry()
const descriptors = registry.resolveSurface('room.create', {
    mode: 'create',
    target: 'room',
    environment: 'mock',
    encryption: 'unknown',
    permissions: { 'create.room': 'yes' },
    serverFeatures: {},
    roomFeatures: {},
})
```

调用方将权限、房间版本、成员状态及服务器能力作为上下文传入。创建走 draft 或 Space 后置意图，详情有独立只读和写契约。父关系契约要求在 `hierarchy.linkParent:<父空间 ID>` 提供与目标绑定的证据。带本地别名的创建状态模拟要求传入 homeserver 名称。真实接入时，由业务 Service 执行并处理服务端授权、并发和失败。逐项取得真实环境证据后再更新实施和验证状态。
