# Matrix Capability Registry 维护约定

- 先阅读 [MCR 操作手册](../../scripts/mcr/README.md) 和[开发与验收报告](../../docs/mcr-acceptance.md)。
- 变更 source、capability、Surface 和 operation 时保留稳定 ID。为试点每个新 ID 分别写处置及依据。审核项采用具体 ID。
- 使用 `npm run mcr:generate` 维护 `generated/`。生成产物由本地锁定的 SDK 声明与版本控制数据生成，保持可复现。
- 审核基线仅在对照 SDK、发现配置、试点范围和产品策略变更后独立更新并记录原因。macOS 本地验收使用只读基线。
- 核心与消费入口保持框架无关。TypeScript 编译器、Node 模块、整份 SDK Base 和 SDK 运行时归于构建或后续业务适配层。
- 值、当前状态读取、创建 draft、独立动作与状态更新分别建模。高风险写入使用专用契约及权限确认。Surface 隐藏、未知权限、未知服务器支持等情形拒绝操作。
- Mock 证据可标记 descriptor 或 mock-contract。需要真实 homeserver 集成证据才能将 Matrix 操作标记为 implemented 或 live-integration。真实 Service 必须处理服务器授权与竞态。
- 为每次有行为影响的调整补齐相关验收用例。交付前使用 `npm run mcr:accept` 连续复验两次并保留实际报告。

- 房间和空间的生产 UI 消费者遵循 [MCR UI 维护约定](../mcr-ui/AGENTS.md)。修改消费契约时同时复核四个 Surface 的矩阵及 Mock wire 往返。
