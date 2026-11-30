# AGENTS.md

## Recovery Service

- 模块位于 [src/services/recovery/](src/services/recovery/)。v1 已有独立历史验收；v2 为本次功能迭代，须重新通过独立门禁后才能声明验收完成。
- 涉及 Matrix E2EE、4S、Recovery Key、Key Backup 或 Passkey 恢复时，先阅读 [模块 AGENTS](src/services/recovery/AGENTS.md)、[README](src/services/recovery/README.md)、[集成指南](src/services/recovery/INTEGRATION.md)、[v2 功能报告](docs/recovery-service-v2-report.md)。
- 新集成优先使用 `createRecoveryServiceV2` 和既有端口，禁止重复开发密码学或绕过安全检查。身份认证和恢复专用 Passkey 完全独立；不依赖 Pocket ID，不新增恢复后端。
- SDK 与 UI 不属于 v2 独立迭代范围。待明确授权且真实 Matrix Service 就绪后，才在模块外接入 SDK、Pinia、UI；保留用户自行保管和手动恢复的路径。不得把历史 v1 测试结果当作 v2 验收证据。
