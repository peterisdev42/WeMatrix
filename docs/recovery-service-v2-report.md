# WeMatrix Recovery Service v2 功能迭代报告

**范围：** feature/recovery-service 独立模块；基线 44bc5b1cd2b2c32836d34dc3ffc7ed0354199a8e。SDK、Pinia、UI、Pocket ID/第三方登录均未开发。状态：**V2_IMPLEMENTED_PENDING_VERIFICATION**，不是验收 PASS。

## 1. 完整模块能力

| 能力 | 实现/入口 |
| --- | --- |
| 独立恢复专用 Passkey，任意 Matrix 登录方式 | 原生 browser-passkey.ts；认证由外部会话提供 |
| PRF 能力探测和实际 32 字节求值 | isSupported、PasskeyPort；必须原生 PRF 与 UV |
| 密钥派生与加密 | HKDF-SHA-256、AES-256-GCM、随机盐和 IV、不可导出 AES key |
| 可选备份 | setup：接收已取得的 4S key，真实端口验证后创建凭证，两次 PRF 验证，写后确认 |
| 无交互查询 | getStatus：未配置、启用、停用、过期、损坏、未知版本、上下文不符；v2 另返回版本和各 RP |
| 恢复 | recover：按 binding 的 RP 进行 PRF，验证真实 4S key 后交付 Matrix port，公开结果只含 keyId |
| ROR 自动发现 | discoverRpIds、浏览器 capability、候选 HTTPS well-known origin 精确匹配、独立 CORS unknown |
| 域名策略 | 默认当前客户端 hostname；Homeserver 使用 authenticated MXID Server Name hostname；父域由可信部署/PSL 校验后选配 |
| 多 Passkey / 多 RP | v2 每 binding 独立 RP，最多八条；addPasskey 可跨 RP，removePasskey 需保留凭证或手动证明 |
| 域名迁移 | migratePasskey：用户 proof、验证当前 key、创建新 RP credential、两次 PRF 验证、完整记录一次确认更新；retainOld 可选 |
| 旧格式 | v1 原算法、原 origin 读/恢复；明确重包裹后升级到 v2，多旧绑定替换需 replaceLegacy:true；不自动改写 |
| 停用 | disable 验证当前标准恢复密钥、写空绑定 tombstone；不触及标准 Matrix Key Backup |
| 错误与副作用 | 稳定 Result、会话 guard、进程内互斥、取消、读写冲突及不确定状态、清理临时秘密 |
| 用户帮助 | docs/passkey-recovery-help.md 源稿；非实际网站或 UI |

## 2. 协议及安全边界

v2 移除 envelope 顶层的创建 origin 和共享 RP ID，将 rpId 存入每条 binding。HKDF info 绑定 v2 label、event type、MXID、RP ID、当前 4S key ID、credential ID 及算法；AAD 附带两种 salt。保留严格 codec、32 KiB 上限、canonical base64url、独立盐和 IV。运行时 origin、WebAuthn challenge、RP hash、UV/UP 仍强制校验。新 origin 必须获浏览器许可，不能通过改变元数据解密。原 v1 与 v2 密文不可直接混存；旧版本读回保持原规则。

公开 ROR 请求仅 GET HTTPS well-known，不发送 cookie/token/密钥/账号，限制体积和时间、不跟随重定向。JS CORS 失败、非 JSON 等为 unknown，不当成已授权。Browser WebAuthn 是最终授权方；已有凭证不依赖 JS 预读成功，但仍限制可信候选 RP。RP_ID_UNAVAILABLE 与 LEGACY_MIGRATION_REQUIRED 为新增错误。父域选项不是自动 PSL 枚举，必须由可信部署/集成层使用现行 PSL 提供。不同 Matrix Server Name/委托 API 不能混淆。IP 型 RP 不作为新 v2 候选。

## 3. 迁移语义

迁移不是更改 Passkey 本身。新 credential 生成、独立 PRF 验证及当前 4S key 检查后才一次写入完整绑定清单。原 v2 其他绑定不变，来源可保留；不改变 4S、Cross-Signing 或 Key Backup。原凭证不可用时可用手动 Recovery Key 证明迁移。已发出的写入可能晚到或被另一设备覆盖，读回不是跨设备 CAS。解除绑定不删除认证器上的 Passkey，也不吊销历史密文。若 v1 有多个旧绑定，显式确认替换全部才可升级；若已迁移到其他 origin 而旧 v1 无法读取，当前实现要求回原 origin 处理或保留标准手动路径。外部轮换导致 stale 活动记录仍不允许静默覆盖，需未来明确的安全重建策略。

## 4. 测试与验收证据

保留既有 v1 单元、集成、浏览器用例及覆盖率阈值。新增 V201–V209（v2 持久化、跨 origin 密码学语义、发现、混合 RP、迁移、失败保留、v1 升级、篡改及取消/写入不确定），V210–V213（候选和浏览器 discovery 适配器），B07（原生 Chromium PRF 同 origin v2 往返）。跨 origin 集成用测试替身，不是原生 ROR 或物理同步证明。

本次通过 GitHub API 读取及提交，执行容器无法连接 GitHub/npm，无法安装仓库依赖或运行仓库锁定工具链；未执行新增及原有测试、lint/Prettier、覆盖率、真实浏览器或实机验证。v1 原 48 项通过和原覆盖率属于历史验收，不是 v2 结果。未降低门禁。提交后需在完整工作区使用项目声明 Node 版本执行：

```sh
npm ci
npx prettier --write src/services/recovery tests/recovery scripts/check-recovery-boundaries.mjs
npx playwright install chromium --only-shell
npm run test:recovery
```

格式化后检查 diff，不改变测试语义或阈值。真实 ROR+PRF 跨 origin、多个系统/密码管理器和真实跨设备同步单独验收。若任何门禁失败，继续修复后复跑，不能声明技术验收通过。

## 5. 未来集成

根及模块 AGENTS.md 已更新。新接线使用 createRecoveryServiceV2、真实 AccountDataPort<RecoveryEnvelope>、MatrixRecoveryPort、SessionGuard；生产命名空间必须稳定且公开兼容说明。UI 只需要可选备份/恢复、域名选择（仅有多个有效对象）、凭证管理/迁移、手动恢复及 Help 外链。无独立恢复后端。真实 4S、Cross-Signing、Key Backup 和历史消息恢复由未来 SDK 集成验收；用户可完全不启用本功能。
