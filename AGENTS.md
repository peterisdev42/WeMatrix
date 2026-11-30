# AGENTS.md

## Recovery Service

- 模块位于 [`src/services/recovery/`](src/services/recovery/)，已完成独立开发和自动化验收，目前封存待集成。
- 涉及 Matrix E2EE、Secret Storage、Recovery Key、Key Backup 或 Passkey 恢复时，必须先阅读模块的 [AGENTS.md](src/services/recovery/AGENTS.md)、[README.md](src/services/recovery/README.md) 和 [INTEGRATION.md](src/services/recovery/INTEGRATION.md)。
- 优先复用现有实现，禁止无必要的重复开发。仅在任务明确授权且 WeMatrix 正式接入 Matrix JS SDK 后，才启动与现有业务的集成。
