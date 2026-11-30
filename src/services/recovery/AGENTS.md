# Recovery Service 开发指引

## 职责与封存状态

本模块用原生 WebAuthn PRF 保护已经取得的 Matrix 默认 Secret Storage（4S）密钥。它负责绑定和恢复该密钥、查询状态、管理多个 Passkey 及停用绑定。2026-11-30 的独立验收通过 G0–G6，模块现已封存，等待 WeMatrix 正式接入 Matrix JS SDK 及明确的集成任务。

公开入口为 [index.ts](index.ts)，以 [types.ts](types.ts) 为契约。核心仅依赖 Web Crypto 及注入的 `AccountDataPort`、`MatrixRecoveryPort`、`SessionGuard`、`PasskeyPort`。浏览器使用 [原生 Passkey 适配器](browser-passkey.ts)，测试替身集中在 [tests/recovery](../../../tests/recovery/)。Matrix 登录、SDK、4S 初始化、Cross-Signing、Key Backup、消息解密、Service 层、Pinia、UI 和 Pocket ID 集成均由未来项目任务负责。集成优先在模块外实现真实 Adapter，保留现有核心和公开接口。

## 安全约束

- 仅从可信会话和部署配置构造 `TrustedContext`。同一实例的 Matrix、Account Data 和 guard 绑定同一账户及会话代次。使用顶层 HTTPS 页面，RP ID 必须精确等于应用 origin 的 hostname。
- 保持 v1 格式和上下文绑定，使用 32 字节原生 PRF、HKDF-SHA-256、AES-256-GCM、独立随机盐和 IV、不可导出的单用途 AES key。保留严格 codec、用户验证、4S key 校验和写入确认。修改协议必须有显式版本与迁移方案。
- 明文 4S 密钥和 PRF 仅在限定的内存范围内流转。遵守缓冲区所有权和清零约定。禁止持久化或记录明文、PRF、派生 key、认证凭据或原始平台异常。禁止弱化为非 PRF 方案或在生产中使用测试替身。
- Account Data 视为不可信。保留未知版本、损坏记录及不匹配的上下文。禁止静默覆盖、自动重置 4S、假设跨设备写入原子化，或把删除绑定视为历史密文吊销。

## 回归与阅读顺序

1. 修改前阅读 [README.md](README.md)、[INTEGRATION.md](INTEGRATION.md)、[原始 SPEC](../../../docs/WeMatrix-Recovery-Service-SPEC.md) 和 [历史验收报告](../../../docs/recovery-service-acceptance.md)，并对照 [公开类型](types.ts) 与 [测试](../../../tests/recovery/)。
2. 从仓库根目录执行 `npm run test:recovery`。Chromium 若按 README 安装在工作区内，执行 `PLAYWRIGHT_BROWSERS_PATH=0 npm run test:recovery`。必须实际完成类型、lint、边界、单元、集成、原生 Chromium 和覆盖率检查。
3. 保留原 SPEC 的 G0–G6、U01–U12、I01–I23、B01–B06 与反向验证要求。行、语句、函数覆盖率至少 95%，分支至少 90%。禁止跳过真实浏览器、缩小覆盖范围或放宽断言来达标。真实 Matrix 集成还必须通过集成指南中的实机门禁。
