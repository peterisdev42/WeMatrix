# Recovery Service 集成指南

## v2 集成优先规则

本轮仅独立模块功能迭代，未接入 SDK/UI。先阅读 [v2 报告](../../../docs/recovery-service-v2-report.md)、[模块 AGENTS](AGENTS.md) 及 README 的 v2 章节。以下历史 v1 指南的会话、安全、真实 Matrix 验收仍适用；v2 的 RP、格式和 API 以新章节为准。

- 新生产实例使用 createRecoveryServiceV2 和 AccountDataPort<RecoveryEnvelope>，其他真实端口契约不变。context 来自当前认证会话，默认 RP 为客户端完整 hostname；同一稳定 event type 支持跨客户端恢复。仅生产浏览器使用原生 Passkey 和 ROR discovery adapter。
- 在用户主动备份时 discoverRpIds，默认客户端，只有可用的 Homeserver 授权时显示普通两选项；可信 PSL 配置的父域为可选高级能力。选择 RP 传给 setup/add/migrate。现有凭证恢复按保存 RP，不把 CORS 发现当作最终授权。浏览器负责 WebAuthn 强制授权。
- 登录后在同步及 crypto 就绪时 getStatus，活动且有效 key 才显示恢复选项。多个 binding 需显式选择 credentialId，显示各自 RP。recover 返回 keyId，密钥由真实 Matrix port 交付；UI 不处理秘密。传统手动恢复始终保留。
- 用户管理域名：migratePasskey 需要已验证的恢复密钥或旧凭证 proof，新绑定验证两次再提交，允许保留旧 v2 binding，v1 多绑定替换须显式同意；不得先 remove/disable 再 setup。失败或不确定先刷新状态。域名变更不修改 Matrix 4S、Cross-Signing 或 Key Backup。
- 用户 Help 源稿见 [passkey-recovery-help.md](../../../docs/passkey-recovery-help.md)；未来 UI 链接正式发布的页面。v2 原生 ROR + PRF 跨 origin、真实认证器同步、真实 Matrix SDK 与 UI 门禁仍待执行。

## 恢复开发的入口

Recovery Service 已封存。它用恢复专用 Passkey 封装和取回 Matrix **当前默认 Secret Storage（4S）密钥的原始 32 字节**，让未来的 Matrix 集成层能继续解锁 4S、恢复可用的 Cross-Signing 秘密和 Key Backup。用户先通过 WeMatrix 的正常流程建立 Matrix 会话，再选择是否使用 Passkey 恢复。

独立验收结论为 **PASS — isolated module**。已验证严格 v1 codec、真实 Web Crypto、密钥校验与交付、单账户并发与写入确认、多个 Passkey、停用和错误路径。浏览器层使用真实 Chromium WebAuthn PRF 与 CDP 虚拟认证器，Matrix 端口由测试替身提供。真实 Matrix 环境集成仍待验收，届时必须用真实账户数据验证密钥恢复、历史消息解密和实际设备间的 Passkey 同步。

WeMatrix 正式接入 Matrix JS SDK 且集成任务明确授权后，从 `feature/recovery-service` 的封存提交和届时应用基线开始评估。先重跑 [README 中的独立回归](README.md)，再按下文顺序实现模块外 Adapter。开始前检查项目实际锁定的 SDK 版本、crypto 实现及类型声明，重新核对届时的 Matrix 官方规范和相应版本 SDK 文档。指南中的接线步骤是待实现的要求，具体 SDK API、事件和回调以该次核对为准。

## 当前依赖和接线点

| 依赖                   | 已有实现                                                                                                        | 集成任务                                           |
| ---------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 密钥派生、加密和随机数 | 原生 Web Crypto，核心默认使用 `globalThis.crypto`，也可注入 `Crypto`                                            | 生产走原生浏览器实现                               |
| `PasskeyPort`          | `createBrowserPasskeyPort()` 使用原生 WebAuthn。Node 集成测试使用 `HmacAuthenticator`，适配器单测模拟浏览器对象 | 优先复用浏览器适配器，完成实机兼容性验证           |
| `AccountDataPort`      | `FakeAccountData` 模拟持久化、读取失败、写入不确定和竞争                                                        | 为当前 Matrix 账户实现 Global Account Data Adapter |
| `MatrixRecoveryPort`   | `FakeMatrix` 验证指定 key ID 和字节，记录测试中的密钥交付                                                       | 实现真实默认 4S key 查询、验证及 SDK 密钥交付      |
| `SessionGuard`         | `FakeSession` 模拟当前会话及失效                                                                                | 绑定真实客户端实例、账户、homeserver 和会话代次    |

集成只通过 [公开入口](index.ts) 创建实例。构造输入见 [RecoveryDependencies](types.ts)，包括 `context`、`accountData`、`matrix`、`passkeys`、`session` 和可选 `crypto`。浏览器适配器使用浏览器自身的 Web Crypto。SDK、同步、导航和状态管理留在模块外。将测试替身限定在 [tests/recovery](../../../tests/recovery/)。

## Matrix SDK Adapter 契约

| 现有端口                                                                           | 实现要求                                                                                                                                              |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AccountDataPort.read(): Promise<unknown>`                                         | 返回当前账户、指定事件类型的 payload。仅在可靠确认缺失时返回 `null`。读取、认证或同步失败抛出异常。保留格式异常和未知版本的原始 payload 供核心判断    |
| `AccountDataPort.write(envelope: EnvelopeV1): Promise<void>`                       | 按可信配置将完整 envelope 写入同一个账户及事件类型。等待真实写入结果，保留超时、掉线和 ACK 丢失等异常，让核心判断写入结果                             |
| `MatrixRecoveryPort.currentDefaultKey(): Promise<SecretStorageDescriptor \| null>` | 用可信 Matrix crypto 状态查询当前默认 4S key，返回 `{ keyId }`。确认未设置时返回 `null`，状态未就绪或查询失败时抛出异常                               |
| `MatrixRecoveryPort.verifyKey(keyId, key): Promise<boolean>`                       | 使用所选 SDK 的 4S key 校验机制，对照指定 key ID 的真实描述验证字节。确定不匹配返回 `false`。描述无法读取、缺少足够的验证信息或验证无法完成时抛出异常 |
| `MatrixRecoveryPort.acceptRecoveredKey(keyId, key): Promise<void>`                 | 在同一仍有效的 SDK 会话中把验证后的 key 提供给 4S 消费方。用届时受支持的密钥回调或等价机制，按请求的 key ID 匹配，完成实际交付后结算 Promise          |
| `SessionGuard.assertCurrent(): void`                                               | 同步核对实例所属会话。退出、替换客户端、切换账户或 homeserver 后永久拒绝旧实例，包括重新登录同一账户                                                  |

核心在 `verifyKey` 和 `acceptRecoveredKey` 完成或抛出后清零借出的副本。Adapter 如需跨该调用持有密钥，必须自行复制，限定用途及生命周期，并在消费、取消、失败和退出时清理。用同一会话代次隔离正在等待的 SDK 密钥请求。设计接线时确认 handoff 可以解除原有请求的等待，避免 SDK 回调等待 `recover()`，而 handoff 同时等待该回调返回的循环。不要把未知 SDK 异常正文、token 或密钥送入应用状态或遥测。公开 `recover()` 成功值只有 `{ keyId }`。

## Account Data 读写与同步

- 每个 Matrix 用户使用一个受控命名空间内的 Global Account Data 事件。由部署配置提供稳定的反向域名事件类型。确认命名空间归属并避开保留的 `m.`。测试 event type `com.example.wematrix.recovery.passkey` 仅用于测试。
- 以 [types.ts](types.ts) 和 [envelope.ts](envelope.ts) 为准。v1 使用 `active` 或 `disabled`，活动记录含 1–8 条绑定，停用记录列表为空。保留 canonical base64url、稳定 ASCII 排序、严格字段集合和 32 KiB 上限。SDK 事件对象若含元数据，仅把事件内容交给核心。event type 由可信上下文提供并参与 HKDF/AAD，虽不写入 envelope 字段，变更后仍会影响解封。
- 使用所部署的 SDK 和 homeserver 验证首次同步、网络读取、写后读回以及另一个设备写入后的可见性。若 SDK 提供本地 Account Data 缓存或乐观写入事件，须区分已同步或经服务器确认的数据与本地预测。为前置读取和读回提供能够反映真实服务器状态的实现，按该版本的接口与同步语义选用服务器读取或经确认的同步屏障。加载中、离线、权限错误及暂时不可见都应与确认不存在分开。
- 核心比较写前读回与原快照，写入后比较目标快照，且读回目标后再次核对 4S key。ACK 丢失但读回目标可成功。ACK 丢失且只读到旧记录返回 `WRITE_FAILED`，ACK 成功但仍读到旧记录或无法确认返回 `WRITE_UNCERTAIN`，读到不同的有效记录返回 `CONFLICT`。可确认写入后 key 已变化时可能返回 `STALE_SECRET_STORAGE_KEY`。无论提示为何，失去确认时先刷新可信状态并让用户决定是否继续。
- 合法停用记录仍是 v1 事件。空对象、未知版本、损坏记录和其他 origin 或账户的记录不得改写成未绑定。同步事件可触发只读刷新，避免把同步监听变成自动写入。核心锁只覆盖当前 JS 运行环境中相同账户的秘密操作。多标签页、多设备或其他客户端仍可能覆盖结果，revision 仅标识写入和辅助比较。

## 4S、Cross-Signing 与 Key Backup

1. 先确认 SDK 的 crypto 初始化、当前用户、默认 4S key 描述和会话守卫已就绪。用真实 key 描述验证原始密钥，再交付给 SDK。传统恢复字符串的输入或解码属于 SDK 集成层。不可把格式检查或解密 envelope 成功当成 4S key 真实有效。
2. SDK 接收密钥后，按实际版本支持的流程读取并解密已有 Secret Storage 内容。针对 Cross-Signing，验证已有秘密能被正确导入和使用，并检查相应设备信任状态。设备验证和签名仍按 Matrix 的规则执行；恢复密码学材料时保留原公开身份和签名关系。
3. 对 Key Backup，核对可信备份版本、算法和相应密钥，再通过 SDK 恢复已有房间密钥。用真实加密事件验证解密。分别报告 4S 解锁、Cross-Signing、Key Backup 密钥及历史消息可用性。没有备份的会话、缺失的房间密钥或不受信任的备份要作为独立结果处理。
4. 账户首次初始化、轮换或重置的账号影响由 Matrix 集成独立评估并由用户确认。回调不得自行新建或覆盖 4S、Cross-Signing 或 Key Backup 以掩盖恢复错误。

## 用户流程

### 新账户和已有账户

| 场景                           | 流程                                                                                                                                                  |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 新账户，未初始化 4S            | 在 SDK 支持的账户初始化流程中建立和验证 4S，并完成正常的恢复密钥备份。用户主动选择 Passkey 恢复后，把可验证的默认 key 原始字节交给 `setup`            |
| 已有账户，有默认 4S 或已有备份 | 识别并保留现有 4S、Cross-Signing 及 Key Backup。通过用户提供的恢复凭据或现有受支持的安全来源取得当前默认 key。用同一个 `setup` 绑定，保留传统恢复方式 |
| 任何账户，未绑定或已停用       | `getStatus` 区分两种状态。取得并核实当前默认 key 后才允许显式 `setup`。若无法取得有效 key，继续提供原有恢复路径                                       |
| 绑定后在新设备恢复             | 正常登录并确认同步状态后读取配置。单绑定可省略 ID，多绑定显式选择。由用户触发 `recover`，完成原生 UV 和 PRF，再交给 SDK 解锁 4S，按上节恢复后续密钥   |

首次绑定会产生一次创建操作和两次 PRF assertion。第二次 assertion 验证同一绑定实际能解封，完成读回后才提示绑定成功。创建后取消或后续失败可能留下认证器凭据，需要用户在密码管理器中管理。

### 多 Passkey、停用和轮换

- `addPasskey` 需要现有绑定或手动 key 作为证明，新增凭据须通过两次 PRF 验证并写后确认。当前最多八条，重复凭据 ID 被拒绝。v1 没有自定义名称或密码管理器元数据字段。
- `removePasskey` 用将保留的凭据或手动 key 证明，最后一条绑定应走 `disable`。解除绑定仅影响当前 Account Data 列表，认证器凭据及历史密文需另行考虑。
- `disable` 需要当前有效的默认 4S 手动密钥，写入空列表停用记录。已有合法停用记录时幂等成功。停用仍可通过传统方式恢复。
- 如果计划轮换，优先在旧 key 仍是默认项时确认备份并验证传统恢复路径，经用户同意停用旧绑定。再用 SDK 完成轮换并验证新默认 key，随后可用新 key 显式 `setup`。若外部已轮换且留下活动记录，核心报告 `stale` 或在操作中拒绝。当前 v1 无重包裹或覆盖陈旧活动记录的入口，保留数据和传统恢复路径，另行设计经审核的处理方案。

## 会话、并发、取消与错误

- 由应用账户层持有单一实例和会话代次。切换或退出时先使旧 guard 失效并触发活动操作的 `AbortController`，随后释放 SDK 回调及订阅。旧请求的结果不得更新新会话。端口始终使用它所绑定的客户端，禁止从可变的全局当前客户端重新取引用。
- 仅在显式用户动作中调用需要密钥或 Passkey 的操作。状态读取、页面挂载及同步处理可运行 `getStatus` 并监听退出或路由离开。多次动作遇到 `BUSY` 时等待并刷新。`isSupported` 返回的 `unknown` 表示无法探测，还可由用户主动尝试。
- 以 [README 的错误语义](README.md#错误和副作用) 和 [公开类型](types.ts) 为准。对取消、缺失凭据或 PRF 不可用保留传统路径。对损坏、版本不支持、上下文不匹配或过期状态停止写入。退避仅用于必要且安全的读取。`retryable` 表示调用方可考虑重试，写入及 handoff 已发出时仍存在副作用，重试前应刷新状态并确认操作意图。
- Pinia 只保存必要的能力、配置、当前进度和稳定错误码。组件渲染状态、发起明确动作并可提供传统恢复入口。由模块外 Service 负责 SDK 回调、会话、同步、取消及可信上下文。密钥、PRF 或 SDK 认证对象不得进入 Pinia、组件状态、浏览器持久存储、日志或遥测。Passkey 恢复与 Pocket ID 登录保持独立。

## Origin、RP ID 与实机兼容

上线前确定受组织控制、长期稳定的顶层 HTTPS 应用 origin。使用与实际浏览器 `location.origin` 完全一致的 canonical origin，RP ID 取 `new URL(origin).hostname`，包含非默认端口的 origin 仍不把端口放入 RP ID。应用部署、预览域、反向代理和环境隔离均需与此约定一致。禁止从密文或未经验证的请求指定 origin 或 RP ID。切换域名、scheme、端口、RP 或 event type 会使原记录无法在新上下文直接解封，要另行规划迁移和传统恢复。

能力探测只提供提示。验收按目标浏览器、操作系统、设备与密码管理器的组合实际创建、求值、复用及同步同一个 Passkey。检查 UV 启用、缺失 PRF、用户拒绝、凭据消失，以及同步后一台不同物理设备是否能产生用于同一记录的 PRF 并实际解开 4S。分别记录同设备可用、跨设备可用及回退结果。虚拟认证器用于独立回归。实机、不同设备池和密码管理器的结论必须来自实测。禁止用 credential ID、普通签名、固定值或缓存结果代替 PRF。

## 安全边界及未来迁移

- v1 保护每条密文及绑定到 HKDF/AAD 的上下文，要求可信应用代码、浏览器、认证器和 SDK 接线。Account Data 可能被服务器替换、回滚或删除，列表、状态及 revision 无防回滚保证。退出、跨设备覆盖、写入响应丢失和手工摘除凭据都要在 UX 中反映其实际效果。
- 浏览器侧验证服务于本地密钥解封。不得用于 Matrix 登录、服务器认证或设备信任判断。保留用户可用的传统恢复材料。停用或离线导致的 Account Data 不可用不能触发危险的密钥重置。
- 如 Matrix 后续提供官方恢复方案，先重新核对官方协议、SDK 支持及迁移授权。在两种方案可同时验证的条件下保留现有 v1 数据，使用能通过真实 4S 校验的密钥产生新的注册或封装。优先采用可恢复的并行部署和用户确认。验证新方案在其他设备恢复、旧版客户端行为、失败回退和保留期限后，才评估退役。禁止把旧 envelope 直接重命名、改变版本字段或复制到新受信上下文冒充迁移。

## 分阶段实施及验收门禁

| 阶段        | 交付及进入下一阶段的条件                                                                                                          |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 0. 恢复开发 | 查阅封存版本和原始 SPEC，验证独立回归。确认锁定 SDK、crypto 路径、规范、部署 origin/RP 和事件命名空间                             |
| 1. Adapter  | 模块外实现端口和会话生命周期。用真实测试 homeserver 验证 Account Data 的读写与同步。验证 SDK 接收的是当前默认 4S key              |
| 2. 加密链路 | 在隔离测试账户走通新账户、既有账户及新设备的 4S 解锁。验证已有 Cross-Signing 秘密及 Key Backup 的恢复，解密预先选定的历史加密事件 |
| 3. 应用接线 | 明确用户动作、取消、处理错误、传统回退和可见状态。连通 Service、Pinia 和 UI 后验证切换账号和页面生命周期                          |
| 4. 发布准备 | 完成实际设备兼容矩阵、失败及并发场景、风险审查与回滚演练。按部署环境保存验收证据，再评估上线                                      |

### 集成检查清单

- [ ] 记录实际 SDK、crypto 后端及 homeserver 版本和查阅的规范。复跑已有自动化门禁。
- [ ] 使用真实 Matrix 会话，分别验证首次同步缺失、同步延迟、账号切换、损坏、未知版本和写入不确定。模拟跨客户端写入与读回竞争，检查不会盲目重试或覆盖。
- [ ] 用新账户和已存在 4S/Cross-Signing/Key Backup 的真实测试账户验证绑定和恢复。核对正确及错误 4S key、当前默认 key ID 和 handoff 消费行为。
- [ ] 在新设备恢复可信的 Cross-Signing 和真实 Key Backup，读取之前产生的加密消息，记录成功解密的样本以及缺失备份或保留期导致的缺口。
- [ ] 在两台不同物理设备上验证目标密码管理器实际同步 Passkey 之后可原生求值 PRF 并恢复。测试各受支持的浏览器及系统组合、UV、PRF 不可用、取消和传统恢复路径。
- [ ] 覆盖多个绑定、删除、停用、轮换、会话跨越、并发和丢失 ACK。验证写入及发送交付后的真实副作用，不把取消解释为撤销。
- [ ] 审查浏览器、存储、状态层、日志和遥测，只允许必要的非秘密信息流转。确认没有静默重置、旧记录覆盖或跨账户污染。
- [ ] 保存可复现的真实环境记录，注明失败和未覆盖的组合。处理完回退方案、支持矩阵和发布审查后，再记录各真实环境门禁的结果。

## 封存证据与历史资料

| 资料                                                                                      | 版本                                                                                                             |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| [原始 SPEC v1.0](../../../docs/WeMatrix-Recovery-Service-SPEC.md)                         | 2026-11-30 的原始附件，按字节归档。SHA-256 为 `eb14d61ae47f5650907d9c7a1da6aed1fa1cdf722bbe942e4ce1474f12c81014` |
| [原独立验收报告](../../../docs/recovery-service-acceptance.md)                            | 归档于 `c4426bffaa779635c544dd3f56e8b9ea29329473`，对应验收代码 `2f4993a074c9365fcb9df37f5d0d9ab8a4396931`       |
| [模块 README](README.md)、[模块 AGENTS.md](AGENTS.md)、[根 AGENTS.md](../../../AGENTS.md) | 封存用法和维护约束。原 README 可从验收代码提交查阅                                                               |
| [独立测试](../../../tests/recovery/)                                                      | 原验收提交中的单元、集成及原生 Chromium 用例和测试替身                                                           |
