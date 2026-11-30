# Recovery Service 开发与集成指引

## 职责与状态

- 公开入口 [index.ts](index.ts)，类型契约 [types.ts](types.ts)。新集成用 `createRecoveryServiceV2`；`createRecoveryService` 保留 v1 历史兼容及回归用途。
- 本模块只封装已经取得并验证的 Matrix 当前默认 Secret Storage（4S）原始 32 字节密钥。登录认证与恢复 Passkey 独立。无 Pocket ID、SDK、Pinia、UI 或新增后端依赖；密码登录用户也能使用恢复。
- 维护 [README](README.md)、[INTEGRATION](INTEGRATION.md) 及 [v2 功能报告](../../../docs/recovery-service-v2-report.md)。原 SPEC 和验收是 v1 历史材料，不能视作 v2 已通过。
- SDK 接线须实现真实 AccountDataPort<RecoveryEnvelope>、MatrixRecoveryPort、SessionGuard；使用原生 PasskeyPort 和浏览器 RpDiscoveryPort。模块外负责会话、4S 初始化及回调、Cross-Signing、Key Backup、消息恢复、状态管理、导航和 UI。

## 安全与协议

- 可信会话提供 MXID、实际页面 canonical origin、默认客户端 hostname RP ID、稳定的反向域名 Account Data event type。守卫与端口须绑定同一认证会话和 homeserver；不要从未验证的存储字段构造可信上下文。顶层安全页面；默认完整 hostname。Homeserver 候选来自已登录 MXID 的 Server Name，剥离端口，不使用委托 API URL。可选父域必须由可信配置/当前 PSL 验证，普通用户不选择域名层级。
- ROR 发现是无交互提示：只请求候选 RP 的 HTTPS /.well-known/webauthn，精确匹配 origin，不发送 token、账户标识、秘密或 cookie，不跟随重定向。网络/CORS/格式不可判断为 unknown；仅 direct/authorized 作为新绑定选项，最终由 WebAuthn 校验。恢复已有绑定按原 RP ID 请求，由浏览器实际授权，不因 CORS 自动切换 RP。候选外 RP 不进行凭据操作；保留手动恢复。
- v2 每个绑定单独保存 RP ID；HKDF/AAD 绑定版本、event type、MXID、RP ID、4S key ID、credential ID、算法和盐，不绑定创建时的 origin。运行时仍校验实际 origin、challenge、RP hash、UP/UV。v1 保持原密码学、严格 origin 绑定；不改写版本或 AAD 冒充迁移。
- 继续使用 32 字节原生 PRF、HKDF-SHA-256、AES-256-GCM、独立随机盐/IV、不可导出单用途 AES key、严格 codec、默认 key 验证、写前读回及写后确认。新 binding 两次独立 PRF 求值。所有明文和 PRF 限于内存并尽可能清零，不进入持久化、Pinia、日志、遥测或公开结果。
- 迁移必须由用户显式触发，以有效旧 Passkey 或手动密钥证明持有当前 4S key，新建并验证目标 Passkey，再提交完整记录。不得先删除旧绑定；retainOld 可选。v1 升级需明确处理旧绑定（多绑定须明确同意全部替换）；取消/失败保留旧记录，写后不确定先读回。历史密文不能被当前列表删除动作吊销。
- Account Data 不可信，拒绝损坏、未知版本、账户不符或 stale key 静默覆盖；无跨设备 CAS 或防回滚保证。删除最后一个绑定须走停用；停用不删除 Matrix 标准备份。禁止自动重置 4S 或弱化为非 PRF 方案。

## 未来 UI 契约

- 生成/取得已验证 Recovery Key 时，提供可选 setup；用户跳过完全合法。登录后同步就绪，getStatus 发现活动且非 stale 备份时显示可选 recover；无备份保持标准流程，失败允许手动输入或其他可信设备验证。
- discoverRpIds 只提供可用候选：未授权/不支持时默认当前客户端；发现 Homeserver 授权时展示客户端/我的 Homeserver 两个主要选项。高级父域选项仅在可信配置通过 PSL 验证时提供。显示实际 RP ID；恢复时不重新选择 RP。
- 管理页面使用 getStatus 的版本和每绑定 RP ID、addPasskey、removePasskey、migratePasskey、disable。多绑定显式选择。允许从客户端迁往 Homeserver 或反向；旧凭证可选保留。帮助外链应指向未来正式发布的用户帮助页（本仓库 [Help 源稿](../../../docs/passkey-recovery-help.md)），解释安全范围、CORS、迁移和备用手动密钥。不得在组件中实现 WebAuthn 或加密。
- 取消、账号切换、掉线、ACK 丢失、冲突均须按 Result 语义显示；不能把已发出的操作解释为可撤销。密钥生命周期由模块外可信 Service 负责，UI 只持有状态和错误码。

## 回归门禁

1. 使用项目锁定 Node/npm，`npm ci`、`npx playwright install chromium --only-shell`、`npm run test:recovery`。保留历史 G0–G6/U/I/B 用例及反向验证；运行新增 V201–V213 与 B07。
2. 保留原类型、lint、边界、全部生产文件覆盖率门禁（行/语句/函数 95%、分支 90%），不降低阈值或跳过浏览器。v2 新增受限公开 ROR 读取是唯一网络例外。实际 ROR + PRF 跨 origin 浏览器验证及物理设备同步须单独记录，不以模拟代替。
3. 真实 SDK/UI 集成后按 INTEGRATION 指南另行完成新旧账户、真实 4S/Cross-Signing/Key Backup、历史加密消息及多端恢复验收。未经实测不得标注 PASS 或生产就绪。
