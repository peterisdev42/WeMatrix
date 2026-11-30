# WeMatrix Recovery Service — 开发、调试与自动化验收 SPEC

- 文档版本：1.0
- 日期：2026-11-30
- 执行对象：Codex（GPT-6.2 Sol / Medium，由用户在 Codex 中选择）
- 交付范围：独立 TypeScript 模块、浏览器适配器、本地测试替身、自动化测试、可复现的验收报告
- 本阶段目标：**不接入 UI、不调用外部服务、不等待人工操作，即可完整开发和验收 Recovery Service。**
- 规范用语：MUST = 必须；MUST NOT = 禁止；SHOULD = 推荐，偏离须记录理由。

## 0. 给 Codex 的执行指令

本文件是实施任务，不是仅供讨论的架构建议。首先检查当前仓库的 `AGENTS.md`、package.json、lockfile、tsconfig、现有测试设施、Service 层结构和 Git 工作区状态。遵守仓库约定，尽量复用现有工具。实际实施、运行测试、诊断失败并修复、重新运行验收，最后提交可核查的报告；不要仅给出示例代码、实施计划或测试清单。

- 不改变现有 Vue、Pinia、路由、登录、聊天、启动流程；不修改现有业务 Service 的调用关系。新增独立模块可以被测试导入，但不得在应用启动时自动执行。
- 不部署 Pocket ID、MAS、Synapse，不连接任何真实 Homeserver，不访问外部 HTTP 服务，不启动 Docker/K3s，不要求账号、Token、真实 Passkey、用户点击或人工确认。
- 生产模块使用真实 WebAuthn / Web Crypto API；Matrix 交互仅定义 port 和测试替身。**禁止把 Mock PRF 或内存存储当作生产默认实现。**
- 允许本地 Node 进程、无界面 Chromium、CDP、仅内存的页面路由或 loopback 测试服务器（仅测试）。本阶段的「无外部调用」特指无远端服务与现有应用调用，不禁止本机浏览器 API。
- 允许在现有工具链缺少必要测试能力时增加最少的开发依赖，遵循用户现有包管理器；不要引入新的生产依赖。依赖安装/浏览器下载若需要网络，属于可选工具准备，不属于验收过程；离线环境无法准备时记录 BLOCKED，不得用 Mock 冒充浏览器验收。
- 不修改与任务无关的文件，不覆盖用户的未提交工作；不提交、推送、发布，除非外层指令授权。禁止自动进行真实 Matrix 加密重置或账户数据写入。
- 可自行解决文件布局、测试框架等非安全性细节。涉及算法、数据格式、信任边界和验收口径的偏差不得擅自降低，必须在报告中说明。

## 1. 模块定位与范围

### 1.1 产品目标

Recovery Service 为已经登录 Matrix 的用户增加一种 Recovery Key 保护方式。它不关心用户何时注册、采用密码还是 OIDC 登录，也不关心是否使用 Pocket ID。

首次绑定：有效的 Matrix 恢复密钥 → WebAuthn PRF → HKDF → AES-GCM 加密 → Account Data 密文。

恢复：Account Data 密文 → 原 Passkey 的 WebAuthn PRF → HKDF → AES-GCM 解密 → 校验当前 Matrix Secret Storage Key → 将密钥交给未来 Matrix SDK 集成层。

这里的 Recovery Key 指 Matrix 4S（Secret Storage）当前默认密钥的原始 32 字节，不是 Matrix access token、密码、Base58 文本、Megolm 会话密钥或 Key Backup 私钥。该密钥用于解锁 Secret Storage；后续交叉签名、Key Backup 下载及消息解密由 Matrix Crypto 集成层处理。

### 1.2 范围表

| 能力 | 本阶段 |
|---|---|
| 独立 Recovery Service、公开类型、错误模型 | 实现 |
| PRF 创建/读取、能力探测、浏览器异常适配 | 实现，原生浏览器 API |
| HKDF-SHA-256 + AES-256-GCM | 实现，原生 Web Crypto |
| Account Data envelope 编解码、校验、密文读写 | 实现，存储 port + 测试替身 |
| setup、recover、addPasskey、removePasskey、disable、getStatus | 实现 |
| 现有密钥验证、默认 key ID 变化检测 | 实现调用约束，Matrix port 用替身 |
| 跨实例恢复、并发冲突、失败恢复、状态及隐私测试 | 实现 |
| 真实浏览器 + 虚拟认证器自动验收 | 实现 |
| 实际 Matrix SDK / Matrix Homeserver / SSSS / Key Backup 集成 | 不做；仅 port 契约 |
| 生成或重置 Matrix 恢复密钥、重建 cross-signing、修改备份 | 不做，由后续 Matrix Crypto 集成模块负责 |
| UI、Pinia、Mock UI Service、登录、Pocket ID、MAS | 不做 |
| 真实多平台 Passkey 同步、硬件测试、第三方安全审计 | 不做，独立后续门禁 |
| Matrix 官方未来方案的数据迁移 | 不实现未知协议，仅保留版本和替换边界 |

### 1.3 新老用户统一规则

本模块只处理「当前默认 Secret Storage Key 是否存在、是否可以获得其有效原始密钥、是否已有 Passkey 绑定」三类事实。禁止引入 `isNewUser`、`legacyUser` 等分支。

未初始化用户由未来的 Matrix 集成层初始化；已有用户从手动输入、已有可用密钥或无损恢复流程得到密钥后走完全相同的 setup 方法。模块自身不得生成替代 Matrix 密钥，不得假定可信设备一定持有原 4S 密钥。无法获得有效密钥时返回明确错误，无写操作。

## 2. 架构与依赖

```text
本阶段测试调用方（未来才是应用 Service Facade）
                 |
          RecoveryService
          /       |        \
   PasskeyPort  WebCrypto   AccountDataPort
       |         Envelope          |
 Browser adapter  Codec        In-memory fake
       |
 navigator.credentials

 RecoveryService --> MatrixRecoveryPort (in-memory fake)
                  --> TrustedContext + AbortSignal
```

建议布局（按仓库规范调整；不得新增层级架构或改变现有服务）：

```text
src/services/recovery/
  index.ts                  # 唯一公开入口
  types.ts                  # 公共接口、状态、错误
  recovery-service.ts       # 状态编排、写入与失败处理
  envelope.ts               # 严格 schema / base64url / 上下文编码
  crypto.ts                 # 原生 Web Crypto
  ports.ts                  # 存储、Matrix、Passkey 抽象接口
  browser-passkey.ts        # WebAuthn / PRF 真实适配器
  context.ts                # 可信上下文与 RP ID 验证
  README.md                 # 使用方式、安全限制、调试
  tests/                    # 或仓库统一测试目录
    fakes/
    unit/
    integration/
    browser/
    fixtures/
```

不要求一个文件对应一个类；以低耦合、可测试、无副作用为准。生产模块不得依赖 Node crypto、Buffer、测试替身、Vue、Pinia 或 Matrix SDK；Node 测试通过标准 `crypto.webcrypto` 注入。公开入口导入时不得访问 `window`、`navigator` 或创建任何凭据。

## 3. 安全模型（必须遵守）

### 3.1 信任边界

信任：当前未被篡改的 WeMatrix 执行环境、浏览器和认证器、应用提供的可信登录上下文，以及未来 Matrix 集成层提供的密钥验证和授权。

不信任：Account Data 内容、其他 Matrix 客户端的写入、服务端存储、代理、缓存、异常文本。攻击者可能读取、替换、删除、复制、回滚所有 Account Data。

承诺：在 PRF 秘密与 Recovery Key 未泄漏且 AEAD 安全的前提下，单独获得 Account Data、数据库或 access token 不足以解密 Recovery Key；修改经 AEAD 绑定的上下文或密文时必须失败。该承诺不覆盖其他 Matrix 数据、被攻破的客户端或其他已有密钥。

不承诺：服务器数据可用性、恶意回滚防护、跨设备线性一致性、认证器云同步服务的安全性、对 XSS/恶意前端更新/浏览器插件/设备恶意软件的防护，以及物理意义上的内存清除。已复制的旧密文仍可能被旧凭据解开，删除绑定不等于密码学吊销。Passkey 丢失、未同步 PRF 或消息密钥未备份时，仍可能无法恢复历史消息。

本方案是本地密钥解封，不是 WebAuthn 服务端身份认证；不新增 RP 验证后端，也不能将本模块的 WebAuthn assertion 用于任何登录、访问授权或 Matrix 设备信任判断。Matrix 登录与 4S 密钥正确性校验仍是单独的信任要求。

### 3.2 机密数据约束

- 只接受 `Uint8Array` 的原始 32 字节 Recovery Key；Passkey PRF 输出必须恰好 32 字节。
- 不记录或持久化任何明文密钥、PRF 输出、派生密钥、WebAuthn 整体 credential/assertion、access token、完整堆栈或带敏感原文的异常。
- 不使用 localStorage、sessionStorage、IndexedDB、全局变量、Pinia、日志或 telemetry 保存秘密。仅允许受限异步调用期间的内存处理。
- 不调用 `credential.toJSON()`、不将 credential/extension results 传给远端。仅提取所需字段；不要在错误对象附加 DOMException cause 或原始响应。
- 派生 AES CryptoKey 不可导出，usage 最小化；生产路径禁止 exportKey。所有自有秘密字节缓冲在 finally 中 `fill(0)`，包含失败与取消路径；不可控制的 JS/浏览器副本不保证清零。
- caller 持有的输入 buffer 不由模块修改；模块立即复制后管理内部副本。传给 Matrix port 的临时副本由模块负责清理，port 若需保留必须自己复制并遵循后续 SDK 生命周期。
- 不使用 Math.random、手写密码算法、普通 hash 代替 PRF、固定盐、固定 IV、用户密码、凭据 ID 或登录 Token 派生 KEK。测试 fixture 固定值只可出现在测试目录。

## 4. 公共契约

下列 TypeScript 为规范性接口形状，具体命名可遵循仓库惯例，但语义、错误和验收覆盖不得减少。

```ts
type ErrorCode =
  | 'INVALID_INPUT' | 'UNSUPPORTED_ENVIRONMENT' | 'PRF_UNAVAILABLE'
  | 'CREDENTIAL_UNAVAILABLE' | 'USER_CANCELLED_OR_TIMEOUT' | 'ABORTED'
  | 'BUSY' | 'SESSION_CHANGED' | 'NO_SECRET_STORAGE_KEY'
  | 'INVALID_RECOVERY_KEY' | 'STALE_SECRET_STORAGE_KEY'
  | 'NOT_CONFIGURED' | 'ALREADY_CONFIGURED' | 'BINDING_NOT_FOUND'
  | 'DUPLICATE_CREDENTIAL' | 'BINDING_LIMIT' | 'LAST_BINDING'
  | 'CORRUPT_DATA' | 'UNSUPPORTED_VERSION' | 'CONTEXT_MISMATCH'
  | 'DECRYPT_FAILED' | 'READ_FAILED' | 'WRITE_FAILED'
  | 'WRITE_UNCERTAIN' | 'CONFLICT' | 'MATRIX_VALIDATION_FAILED'
  | 'MATRIX_HANDOFF_FAILED' | 'INTERNAL_ERROR';

type Result<T> = { ok: true; value: T }
  | { ok: false; error: { code: ErrorCode; retryable: boolean } };

interface TrustedContext {
  userId: string;       // 由可信 Matrix 会话提供，非 Account Data
  origin: string;       // 可信应用部署 origin
  rpId: string;         // v1 固定为 origin hostname
  eventType: string;    // 可信配置中的反向域名事件类型
}

interface SecretStorageDescriptor { keyId: string; }
interface AccountDataPort {
  read(): Promise<unknown | null>;  // null 仅表示确认不存在；不得用 null 吞异常
  write(envelope: EnvelopeV1): Promise<void>;
}
interface MatrixRecoveryPort {
  currentDefaultKey(): Promise<SecretStorageDescriptor | null>;
  verifyKey(keyId: string, key: Uint8Array): Promise<boolean>;
  acceptRecoveredKey(keyId: string, key: Uint8Array): Promise<void>;
}
interface SessionGuard {
  assertCurrent(): void;  // 当前会话失效/切换时抛出内部标准错误
}
interface PasskeyPort {
  probe(): Promise<'unsupported' | 'unknown' | 'available'>;
  create(input: { context: TrustedContext; excludeIds: string[];
    signal?: AbortSignal }): Promise<{ credentialId: string }>;
  evaluate(input: { context: TrustedContext; credentialId: string;
    prfSalt: Uint8Array; signal?: AbortSignal }): Promise<Uint8Array>;
}
type Capability = 'unsupported' | 'unknown' | 'available';
type ConfigState = 'unconfigured' | 'enabled' | 'disabled' | 'stale'
  | 'corrupt' | 'unsupported-version' | 'context-mismatch';
interface RecoveryStatus {
  capability: Capability;
  configuration: ConfigState;
  secretStorage: 'absent' | 'present';
  bindings: ReadonlyArray<{ credentialId: string }>;
}
interface OperationOptions { signal?: AbortSignal; }
interface SetupInput extends OperationOptions { recoveryKey: Uint8Array; }
type UnlockProof =
  | { kind: 'passkey'; credentialId: string }
  | { kind: 'manual'; recoveryKey: Uint8Array };
interface RecoveryService {
  isSupported(): Promise<Result<Capability>>;
  getStatus(options?: OperationOptions): Promise<Result<RecoveryStatus>>;
  setup(input: SetupInput): Promise<Result<{ credentialId: string }>>;
  recover(input: OperationOptions & { credentialId?: string }): Promise<Result<{ keyId: string }>>;
  addPasskey(input: OperationOptions & { proof: UnlockProof }): Promise<Result<{ credentialId: string }>>;
  removePasskey(input: OperationOptions & { credentialId: string; proof: UnlockProof }): Promise<Result<void>>;
  disable(input: OperationOptions & { manualRecoveryKey: Uint8Array }): Promise<Result<void>>;
}
```

- AccountDataPort、MatrixRecoveryPort、SessionGuard 必须由同一个已认证会话绑定；每个 service 实例只服务一个账户。切换账户创建新实例，旧实例失效。
- `recover()` 只返回 keyId 或成功状态，不能把原始密钥返回到普通调用者；通过 `acceptRecoveredKey()` 交给受信任的 Matrix 集成层。后续 SDK callback 可在该适配器内部用受控生命周期提供 key bytes。
- `verifyKey` 表示校验指定 key ID 对应的现有 4S 密钥描述（未来对应 SDK SecretStorage `checkKey` 等），不能仅检查长度。Mock 必须基于预设有效密钥真实比较，不能恒返回 true。
- `isSupported` 仅探测运行能力，unknown 表示需要真实 PRF 交互才能确认。`getStatus` 不触发 Passkey prompt、不读取明文、不产生写入，存储读取失败必须报错，而非展示 unconfigured。
- `getStatus` 返回 enabled 仅意味着有效格式且 key ID 当前匹配的密文配置存在，并不保证 Passkey 此刻可用，也不表示历史消息已全部备份。
- 所有预期错误用 Result 返回；不得向外泄露原始异常。AbortSignal 可选，写入前检查；已发出写入之后不得声称取消等于回滚，必须完成读回确认或返回 WRITE_UNCERTAIN。
- `migrate()` 暂不实现空壳或假成功。版本分发及 port 允许未来迁移实现；未知 version 只能拒绝并保留原数据。

## 5. Account Data 存储规范 v1

### 5.1 命名和隔离

使用 Global Account Data，事件类型由可信应用配置固定。`com.example.wematrix.recovery.passkey` 是本文件测试命名空间，不声称 WeMatrix 已拥有该域名。实施时检查仓库已有命名空间；若尚未确认实际域名，使用明确标记的测试配置，不把假域名变成正式上线约定。禁止使用保留的 `m.` 前缀。

所有真实写入将在未来由 `matrix-js-sdk.setAccountData()` 适配；本阶段用内存模拟 JSON round-trip、整体覆盖、读取失败、写入失败和结果不确定，不进行网络调用。

### 5.2 数据模型

```ts
interface BindingV1 {
  credentialId: string;  // WebAuthn rawId 的 canonical base64url
  prfSalt: string;       // 32 random bytes
  hkdfSalt: string;      // 32 random bytes
  iv: string;            // 12 random bytes
  ciphertext: string;    // 32 bytes ciphertext + 16 bytes GCM tag
}
interface EnvelopeV1 {
  version: 1;
  state: 'active' | 'disabled';
  userId: string;
  origin: string;
  rpId: string;
  secretStorageKeyId: string;
  algorithm: 'HKDF-SHA-256/AES-256-GCM';
  revision: string;      // 16 random bytes，写操作标识，不是可信计数器
  bindings: BindingV1[];
}
```

- active：1–8 个独立 Passkey，每个保护同一当前 4S key；disabled：空数组。相同 credentialId 不得重复。排序使用 credentialId 的 ASCII 字典序；不依赖 localeCompare。
- 二进制字段统一无 padding 的 RFC 4648 base64url；严查字符、长度、解码后重编码一致性，拒绝宽松解析。credentialId 1–1023 字节；revision 16；盐各 32；IV 12；密文 48。
- 只允许上述字段，未知字段、类型错误、空值、重复 ID、超限数据全部拒绝；未知 version 单独返回 UNSUPPORTED_VERSION。版本号仅为整数 1；空对象不是不存在。
- JSON UTF-8 体积上限 32 KiB；userId、origin、rpId、key ID、eventType 各至多 1024 UTF-8 bytes 且非空，RP hostname、origin 和 eventType 额外按上下文规则验证。验证对象是普通 JSON 对象，禁止原型污染式合并。先校验大小与形状再调用 PRF/crypto。
- revision、state、bindings 列表不是整体 AEAD 认证的对象，服务端可删减、回滚或伪造清单状态；每个 binding 的机密性和上下文完整性由独立 AEAD 保证。不得将 revision 当作防回滚计数器。
- 不存用户真实姓名、Passkey 公钥/签名/私钥、设备 ID 或时间戳。本阶段无昵称编辑。账户与凭据 ID 等元数据仍对 Homeserver 可见。
- 已知损坏/未知版本/跨账户/跨 Origin 数据不得自动覆盖。停用写入 disabled tombstone（空 bindings），不操作 Matrix 官方 Account Data。禁用状态也需严格解析和匹配 context。

### 5.3 并发与持久化

Matrix Account Data 不是事务数据库，标准 PUT 不能提供 CAS。v1 选择单 envelope、同账户单写者的运行约束，避免为过渡特性建设额外后端。

- 所有变更方法在同一进程/同一可信账户范围共享互斥锁；同实例或多实例重叠操作返回 BUSY。可利用模块级无秘密锁表；同源多标签页 Web Locks 可作为增强（不得声称跨设备锁）。
- 读取新鲜 snapshot、验证；完成交互与加密后，在写入前再次读取并比较 canonical 内容及 revision，变化则 CONFLICT，绝不盲目覆盖。比较用严格解析后的确定性字段序列，null 单独处理。
- 写入后重新读取并验证完整目标 snapshot 相同才算成功。写调用抛异常时再次读回：若等于目标可确认成功；若等于原 snapshot 则 WRITE_FAILED（当前未见提交，不能保证延迟提交不存在）；若为不同有效值则 CONFLICT；不可读/无法判断则 WRITE_UNCERTAIN。成功返回前仍需核对 session 和 current default key ID。
- 写入已发生后遇到会话变化/取消/key ID 变化，结果须明确可能已保存或已保存但 stale；返回 WRITE_UNCERTAIN（或可确认 stale 的 STALE_SECRET_STORAGE_KEY），不要继续恢复或尝试回滚覆盖。
- 禁止自动重试整个变更流程、自动删除旧绑定、无条件覆盖冲突或自动回滚。调用者重新读取状态后才可再次发起操作。
- **必须记录**：跨设备同时 PUT 仍可能在最后读回之后覆盖；恶意服务端也可伪造读回。本阶段不声称解决分布式事务、恶意回滚或永久删除。后续 UI 应避免多设备同时编辑。

## 6. 密码学协议（v1 固定格式）

### 6.1 算法

每个绑定单独生成 32 字节 PRF salt、32 字节 HKDF salt、12 字节 IV，全部由 `crypto.getRandomValues` 生成。每次新加密必须使用新 IV 及新 salts；禁止重用已存在的 encryption parameters 进行新加密。已有绑定在添加/删除其他凭据时保持原密文，不需要重新加密。

1. `PRF = navigator.credentials.get(...).getClientExtensionResults().prf.results.first`，恰好 32 字节；传给 WebAuthn 的 `eval.first` 为原始 PRF salt，不自行套用 WebAuthn 内部的前缀 hash。
2. `IKM = PRF`，使用原生 Web Crypto `importKey('raw', ..., 'HKDF', false, ['deriveKey'])`。
3. HKDF SHA-256，salt = hkdfSalt，info 如下，派生不可导出的 AES-GCM 256-bit key。
4. `AES-GCM`，96-bit IV，128-bit authentication tag，additionalData 如下，明文为 Recovery Key 原始 32 字节。Web Crypto 返回的 ciphertext 与 tag 拼接整体按 base64url 保存。
5. 解密后必须验证明文长度恰好 32，并调用 Matrix port 验证当前默认 Secret Storage Key；不得只凭 GCM 成功就交付。

### 6.2 上下文编码

所有字段先验证，不对 Matrix userId 或 key ID 做大小写转换、Unicode 归一化、trim 等改变身份的操作。使用 `TextEncoder().encode(JSON.stringify(array))`；固定数组顺序、无空格、无对象字段排序问题。

```ts
const algorithm = 'HKDF-SHA-256/AES-256-GCM';
const context = [
  'WeMatrix.Recovery.v1',
  trusted.eventType,
  trusted.userId,
  trusted.origin,
  trusted.rpId,
  currentSecretStorageKeyId,
  binding.credentialId,
];
const info = utf8(JSON.stringify([...context, algorithm]));
const aad = utf8(JSON.stringify([
  ...context, algorithm, binding.prfSalt, binding.hkdfSalt,
]));
```

decrypt 时可信上下文来自 service 构造时的登录与部署配置，不得从不可信 envelope 反向构建 trusted context；envelope 必须匹配。`currentSecretStorageKeyId` 来自 Matrix port 当前描述。IV 由 GCM 本身验证；不同 salt/credential/key ID/origin/eventType/userId 不得产生可接受的解密结果。若密文为错误 key 但 GCM 合法，Matrix 校验仍应拒绝。

### 6.3 固定测试向量（必须独立断言）

以下为虚构测试数据，固定输入只允许在测试中。向量用 Python cryptography 的 HKDF 与 AESGCM 独立计算，以避免单纯 round-trip 掩盖共同实现错误。

```json
{
  "eventType": "com.example.wematrix.recovery.passkey",
  "userId": "@alice:example.test",
  "origin": "https://app.example.test",
  "rpId": "app.example.test",
  "secretStorageKeyId": "ssk-test-1",
  "credentialId": "jI2Oj5CRkpOUlZaXmJmamw",
  "prf": "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8",
  "recoveryKey": "ICEiIyQlJicoKSorLC0uLzAxMjM0NTY3ODk6Ozw9Pj8",
  "prfSalt": "QEFCQ0RFRkdISUpLTE1OT1BRUlNUVVZXWFlaW1xdXl8",
  "hkdfSalt": "YGFiY2RlZmdoaWprbG1ub3BxcnN0dXZ3eHl6e3x9fn8",
  "iv": "gIGCg4SFhoeIiYqL",
  "ciphertext": "UaLGX1OlNWmx_r7_uZQ8nGA86BNgoOe6Mrm6kEzTnC6-BYwvCwvire9R6NlY2-GG"
}
```

断言生产加密函数得到完全一致的 ciphertext，解密该 fixture 得到 Recovery Key；无需在生产代码导出派生密钥。另测随机新加密密文不同、篡改失败及非可导出 CryptoKey。不要将这组值用于真实绑定。

## 7. Browser Passkey Adapter

### 7.1 环境与 RP 边界

- HTTPS secure context；允许浏览器认可的 localhost/loopback 仅用于开发测试。生产要求 HTTPS、同源顶层窗口。拒绝不可信 origin、嵌套跨源 iframe、非安全上下文。
- v1 `rpId === new URL(trusted.origin).hostname` 且 origin 与浏览器实际 `location.origin` 完全一致；拒绝 parent-domain、related origins、origin 中 path/credentials 等非 canonical 值；不允许读取 Account Data 来指定 RP ID。不同 origin 的迁移不在本阶段。
- WebAuthn、PublicKeyCredential、SubtleCrypto 不存在时返回 UNSUPPORTED_ENVIRONMENT。若浏览器支持 `getClientCapabilities()`，可使用明确的 PRF 扩展支持信息辅助；缺少该探测 API 不代表不支持 PRF。注册或 assertion 返回的实际 PRF 结果才是最终依据；平台认证器探测为 false 不代表外部认证器不可用。

### 7.2 创建凭据

`navigator.credentials.create({ publicKey, signal })`，配置：

- 随机 32 字节 challenge，每次独立。
- `rp.id` 固定可信 rpId；`rp.name` 为 WeMatrix Recovery。
- `user.id` = SHA-256(UTF8(JSON.stringify(['WeMatrix.Recovery.User.v1', origin, eventType, userId])))，32 字节稳定 opaque handle。`user.name`/`displayName` 使用当前 Matrix ID（可在未来产品设计中改善）；不从 envelope 获取。
- `pubKeyCredParams` 提供 ES256 (-7) 与 RS256 (-257)；`residentKey: 'required'`、`userVerification: 'required'`、`attestation: 'none'`，不强制 platform attachment，以允许受支持的密码管理器及外部认证器。
- `excludeCredentials` 为当前有效 binding 的 rawId；`extensions: { prf: {} }`；有限 timeout（建议 60 秒）。
- `prf.enabled === false` 或缺失且无法后续评估时返回 PRF_UNAVAILABLE；不把注册成功当作 PRF 成功。即使 create 未返回 PRF bytes，也应允许后续 get 实际评估。
- 校验返回为 public-key credential，提取 rawId 并检查上限；检查 clientDataJSON 的 type (`webauthn.create`)、challenge、origin，拒绝 crossOrigin。不得序列化完整 credential。
- 创建后 MUST 执行一次指定 credential 的 get，取得 PRF，再执行加密；首次 setup/add 在写入前 MUST 通过第二次独立 get 解封本地候选并与原始 key 比较，证明凭据可重复解封。用户交互次数属于后续 UX 优化，不用牺牲本阶段安全门禁。
- 创建成功后如果 PRF/get/写入失败，认证器可能留下孤立凭据。浏览器无通用的强制删除保证，记录可诊断错误码但不自动删除已有有效绑定、不声称已撤销该凭据。

### 7.3 使用凭据

`navigator.credentials.get({ publicKey, signal })`：新的随机 32 字节 challenge；可信 rpId；`allowCredentials` 仅指定选中的 credential；`userVerification: 'required'`；`extensions: { prf: { eval: { first: prfSaltBytes } } }`；非静默、非自动登录、有限 timeout。

校验 `rawId` 与请求一致，clientDataJSON type=`webauthn.get`、challenge、origin、crossOrigin，assertion authenticatorData 的 RP ID hash 与 SHA-256(rpId) 匹配，并要求 UP/UV flag。PRF `results.first` 必须存在且为 32 字节；不得接受其他 credential 的输出或自动 fallback 至较弱算法。局部校验只是本地操作防御，不等价于服务端 WebAuthn 验签，不引入公钥注册或服务端认证实现。

`recover` 有多绑定时，明确 credentialId；未指定且仅一个时自动选择，多个时返回 INVALID_INPUT（未来 UI 选择）。不得无界循环弹出验证框。WebAuthn NotAllowedError 可能表示取消、超时或没有可用凭据，不能可靠区分；统一 USER_CANCELLED_OR_TIMEOUT。明确缺失或返回 ID 不匹配可映射 CREDENTIAL_UNAVAILABLE。InvalidStateError 在注册重复场景映射 DUPLICATE_CREDENTIAL；NotSupportedError/明确 PRF 不可用对应 PRF_UNAVAILABLE 或 UNSUPPORTED_ENVIRONMENT；AbortError 对应 ABORTED；SecurityError 对应环境/上下文错误。所有错误不含原始异常正文。

## 8. 业务操作规范

### 8.1 共通前置规则

所有操作必须核对当前会话（SessionGuard）及取消信号；存储 read 使用新鲜数据；涉及秘密的操作相同账户串行化，执行过程中在每个外部 port / 异步边界后复查会话及 signal。对于最终写入、handoff 前，再查 `currentDefaultKey()`，与初始 key ID 一致。无默认 key、已轮换或不匹配时不执行破坏性恢复/写入。`getStatus` 只读，可返回操作进行期间的 snapshot；不据此作授权。

### 8.2 setup(input)

1. 查 Matrix 当前 key ID；不存在 → NO_SECRET_STORAGE_KEY，禁止自动初始化。校验输入 key 32 字节，并复制；`verifyKey` 必须 true，否则 INVALID_RECOVERY_KEY。
2. 读取 Account Data。不存在或 disabled 且 context、当前 key ID 合法时允许首次 setup；active 则 ALREADY_CONFIGURED，不创建新凭据。对于 key ID 过期的 disabled tombstone，可用已验证的当前新 key 初始化；active stale 不得自动覆盖，交给未来专门迁移流程。
3. 检查浏览器能力，创建恢复专用 Passkey、评估 PRF、加密；重新评估 PRF、解密候选并校验和输入相同。整个过程中不写 Account Data。
4. 再检查默认 key ID、会话与旧 snapshot，构建 revision 新值、active envelope；按 §5.3 提交及确认。
5. 成功返回 credentialId；不调用 acceptRecoveredKey，不修改 Matrix 原生任何数据。所有路径清理临时秘密。

### 8.3 recover(input)

读取/校验 envelope、context、active 状态及当前默认 key ID；不存在/disabled 返回 NOT_CONFIGURED；stale 返回 STALE_SECRET_STORAGE_KEY；指定未绑定 ID 返回 BINDING_NOT_FOUND。取得指定凭据 PRF，派生 AES key 并解密，GCM 失败 DECRYPT_FAILED；用 Matrix port 校验，复查会话、取消、默认 key ID 及配置 snapshot，才调用 `acceptRecoveredKey()` 一次。调用成功返回 keyId，失败 MATRIX_HANDOFF_FAILED。绝不写 Account Data、重置 4S 或自行执行消息解密。handoff 发生后不得声称取消能撤销已执行的 SDK 副作用。

### 8.4 addPasskey(input)

需要 active/current envelope，最多 8 个绑定。proof 可为原有已绑定 Passkey 解封或传统恢复密钥；两者均必须经 Matrix 验证，不允许仅凭登录权限添加。验证 proof 后创建新 credential（排除已有 ID），使用独立 salts/IV，重新解封候选确认可用。新增记录并保留所有原绑定字段完全不变，按 §5.3 提交。失败保留原 envelope（已发写入的不确定情形除外）。

### 8.5 removePasskey(input)

需要 active/current envelope、目标存在且绑定数大于 1。必须通过一个将保留的 Passkey 或有效手动 Recovery Key 验证后才能移除；不允许仅用将移除的 Passkey 作为 proof。保留其他 binding 原值，写入新 revision。最后一条返回 LAST_BINDING，引导显式 disable。移除只是清单更新，不保证密码管理器删除，不是密码学吊销，服务器历史副本仍可能存在。

### 8.6 disable(input)

要求 active/current envelope 和有效的手动 Recovery Key（原始 32 字节），由调用者显式提供并验证。仅能证明调用者拥有有效密钥，无法证明用户确实保管好它；后续 UI 负责确认备用恢复方式。写 disabled tombstone、空 bindings、新 revision；不得删 Matrix 4S、Key Backup、cross-signing 或其他 account data。重复调用若已 disabled 且 context 合法，则幂等成功且不写入；不存在返回 NOT_CONFIGURED。损坏、未知版本或 stale active 不允许盲目清除。

### 8.7 状态与故障恢复

| 情况 | 状态/操作行为 |
|---|---|
| 从未配置 | unconfigured，setup 可用（需已有有效 key） |
| 配置正确且 key ID 匹配 | enabled；不代表实际 Passkey 可用 |
| 正确停用记录 | disabled；可重新 setup |
| active 且默认 key ID 不同/不存在 | stale；不重置、不写入、不尝试旧 key |
| 数据格式非法 | corrupt；不覆盖 |
| 新版本 envelope | unsupported-version；不降级、不覆盖 |
| 账号或 origin/RP 不符 | context-mismatch；不发 PRF 请求 |
| 环境能力未知 | capability=unknown；等显式操作验证 |
| 读失败 | READ_FAILED，不能误判未配置 |
| 写入结果未知 | WRITE_UNCERTAIN，先重新获取状态 |

所有 getStatus 状态独立表达 capability、配置和 4S 是否存在。不要使用单一 boolean 代表完整恢复状态。未来 UI/SDK 尚未集成，任何方法成功均不得文案化为「历史消息已经全部恢复」。

## 9. 测试设施与自动化验收

### 9.1 三层测试（全部必要）

A. 单元测试：真实 Web Crypto + schema + adapter 输入/输出测试。使用 Node 提供的 Web Crypto，不 Mock AES/HKDF。用可控随机源只在 fixture 生成或故障测试中注入。

B. 模块集成测试：真实 RecoveryService + 真实 Web Crypto + 独立 in-memory AccountDataPort/MatrixRecoveryPort + 仿 PRF 认证器。仿认证器为每个 credential 持有独立随机秘密，使用标准 HMAC-SHA-256(secret, salt) 模拟确定性输出；不将其宣称为 WebAuthn PRF 实现。服务实例重建时只能携带测试认证器存储及 Account Data 持久化 JSON，不能共享 service 内存密钥。Fake Matrix port 比较预设有效 key、记录无秘密调用计数，提供 key ID 轮换、异常、会话切换与故障注入。Fake Store 模拟全量覆盖、克隆、迟到写入及回读冲突，不提供真实 Account Data 不具备的 CAS。

C. 无界面真实浏览器测试：真实 browser-passkey adapter + Chromium WebAuthn 虚拟认证器 + Web Crypto + Fake Matrix ports。复用 Playwright 或现有浏览器工具，CDP `WebAuthn.enable`、`WebAuthn.addVirtualAuthenticator`，使用支持 `hasPrf` 的实际 Chromium；CTAP2（支持时选 CTAP2.1）、resident key、UV、自动 presence 和 user verified。实际探测返回的 `prf.results.first`，不能只断言 CDP flag。页面使用路由拦截注入最小空白 HTML/模块或本地 loopback 测试 harness；不开发产品 UI。禁止页面加载生产站点、第三方资源或真实账号。所有网络路由除测试 harness 外一律拒绝。

参考虚拟认证器配置（以锁定版本 CDP schema 为准）：

```ts
await cdp.send('WebAuthn.enable');
const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
  options: {
    protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal',
    hasResidentKey: true, hasUserVerification: true, hasPrf: true,
    automaticPresenceSimulation: true, isUserVerified: true,
  },
});
// 使用真实 navigator.credentials.create/get 测试。
// finally: removeVirtualAuthenticator / disable / close browser。
```

若浏览器工具版本不支持 hasPrf、浏览器不存在或当前环境禁止启动，记录具体版本、错误及复现命令，G4 必须 BLOCKED，不得跳过并宣称完整通过。可修复工具配置或使用可用的兼容浏览器后重跑；禁止改写 navigator.credentials 来冒充 C 层。真实设备、Apple/Google/第三方密码管理器跨设备 PRF 同步不由虚拟认证器证明。

### 9.2 验收测试矩阵（每个 ID 必须有自动化证据）

同一 ID 可以由多个 test case 覆盖；每个 test 必须验证返回结果、写入/交付副作用、关键错误码。正常与异常都检查无敏感日志。

| ID | 必测行为 | 层级 |
|---|---|---|
| U01 | 固定向量加密/解密与 §6.3 完全一致 | A |
| U02 | 新盐、新 IV、密文不同，AES key 不可导出 | A |
| U03 | 错 PRF、错盐、错 IV、篡改密文/tag 均失败 | A |
| U04 | 修改 userId、origin、rpId、keyId、credentialId、eventType、algorithm 后不能解封 | A |
| U05 | canonical base64url、各种长度边界、非法字符/padding、非 canonical 编码 | A |
| U06 | schema 未知字段/缺字段/类型/大小/重复 ID/空 active/非空 disabled/未知版本 | A |
| U07 | PRF 0/31/33 字节、错误类型、密钥错误长度拒绝 | A |
| U08 | 自有秘密缓冲清理；输入不被改写；不导出 KEK；异常正文不外泄 | A/B |
| U09 | 生成/请求 challenge 为随机、每次独立；create/get 参数、RP 和 UV 检查 | A/C |
| U10 | origin、challenge、type、credentialId、RP hash、UP/UV、crossOrigin 负例 | A |
| U11 | 不支持环境、PRF 缺失、注册无结果后 get 成功、取消/超时、DOM 异常映射 | A |
| U12 | 能力探测未知/不支持/可用，不弹窗；Node import 不依赖 DOM | A |
| I01 | 新用户已有有效 key 与老用户已有有效 key 走完全同一 setup | B |
| I02 | 未初始化/忘记且无法提供 key/错误 key：无创建、无写入 | B |
| I03 | setup 成功、独立 get 重复解封验证，密文存储无明文 | B |
| I04 | 销毁服务、JSON round-trip、新实例、同 credential 恢复并正确 handoff | B |
| I05 | 新 credential 或新认证器不同 PRF 不能解封原绑定 | B |
| I06 | 两个独立凭据保护同 key，任一个均能独立恢复 | B |
| I07 | 添加第 8 个可用，第 9 个拒绝；重复 ID 拒绝；已有 binding 不变 | B |
| I08 | 删除指定绑定后其他绑定仍可恢复；最后一个/错误 proof/删除 proof 本身拒绝 | B |
| I09 | disable 需有效手动 key；tombstone、幂等、重新 setup；不修改 Matrix 原生数据 | B |
| I10 | active 重复 setup 不创建/不写入；多绑定 recover 不指定 ID 时明确错误 | B |
| I11 | read 失败非 unconfigured；corrupt/unknown/context mismatch 不写、不触发 PRF | B |
| I12 | key ID 轮换、缺失、Matrix verifyKey false，即使合法 GCM 也不 handoff | B |
| I13 | PRF 创建后失败、重复 PRF 不稳定、加密失败：保留旧数据 | B |
| I14 | 写入失败、写成功但 ACK 丢失、readback 失败、晚到提交，正确返回或确认 | B |
| I15 | 同账户并发 BUSY；不同账号独立；模拟外部修改触发 CONFLICT | B |
| I16 | 模拟最后读回之后覆盖/旧有效记录回滚，证明设计限制并在报告标注 | B |
| I17 | 取消前/交互中/写入前/写入后；不得宣称取消回滚；密钥清理 | B |
| I18 | logout/切换账户时的中断，包括交互等待期间与写入后，不交付旧账号密钥 | B |
| I19 | Matrix port 异常、handoff 失败；不写入，不返回 key，不泄露异常正文 | B |
| I20 | status 无写入、无 Passkey prompt、无 raw key；所有状态/能力组合 | B |
| I21 | 序列化 envelope、日志、错误、Result、公开状态中无固定测试秘密或 PRF/派生密钥 | B |
| I22 | 添加/删除/停用操作期间 secret storage key ID 变化不得盲写 | B |
| I23 | 假设服务端保存已删除密文，旧凭据仍能解封的限制测试（非线上撤销承诺） | B |
| B01 | headless Chromium 原生 create/get，确实获得 32-byte PRF；同凭据同 salt 一致、不同 salt 不同 | C |
| B02 | 真实浏览器 setup→密文保存→清理页面/重载→重建 service→recover；同虚拟认证器持有原凭据 | C |
| B03 | 第二凭据 PRF 不同；替换/移除原虚拟凭据后不能错误恢复；其他绑定可恢复 | C |
| B04 | `hasPrf:false` 环境或实际不支持 PRF 的虚拟认证器，不允许写入成功记录 | C |
| B05 | UV 未满足或取消/超时路径；不得写入、不得 handoff；使用 AbortSignal 控制时长 | C |
| B06 | 无外部网络、无产品 UI、无需人工确认；浏览器、虚拟凭据和临时资源可自动清理 | C |

B02 的重载/重建不是实际两台物理设备同步测试。若虚拟认证器无法导出/恢复 PRF 秘密，不得伪造跨浏览器 context 迁移通过；同认证器内清空应用状态/重载 + B 层新实例即可验收本阶段约定。不同真实设备同步属于后续测试。

### 9.3 自动化测试质量

- 定时故障使用可控 Promise/barrier、fake clock，避免任意 sleep；WebAuthn 浏览器测试有超时并自动清理。
- 不允许 `.only`、新增跳过的必测项、测试专用生产分支、硬编码成功、删减失败断言、以不执行真实 crypto 方式提速。
- 核心生产模块覆盖率目标：line ≥ 95%、statement ≥ 95%、function ≥ 95%、branch ≥ 90%。对 adapter 的平台分支用 A 层覆盖，C 层真实浏览器验证核心路径。覆盖率只计算本模块生产代码，测试替身不计入；覆盖率不足必须说明并视为门禁失败，不能通过排除困难文件来达标。
- 失败测试记录测试 ID、错误码与复现命令，不 dump 秘密。测试报告只允许使用明确标识的 fixture 常量和统计；不得输出 PRF 或 recovery key 日志。
- 对关键断言进行至少三项反向验证：临时破坏密文/AAD 验证、跳过 Matrix key 校验、将 PRF 固定为常数时相应测试应失败。使用临时工作副本或可逆测试注入，验收前恢复生产源码，并最终全量重跑。不得保留故意破坏代码。

## 10. 开发与调试执行顺序

每阶段完成后立即运行对应测试，不要在全部编码结束后才开始验证。

| 阶段 | 实际工作 | 阶段退出条件 |
|---|---|---|
| P0 | 检查仓库、确定目录与脚本、记录原始测试/类型检查基线、检查 Chromium/CDP PRF 能力 | 已明确环境、现有失败与实施范围 |
| P1 | 定义 ports、错误、可信上下文、严格 codec、测试 fixture | schema/上下文单测通过 |
| P2 | 实现原生 Web Crypto 与固定向量 | U01–U08 相关用例通过 |
| P3 | 实现真实 browser adapter、建立真实虚拟认证器 smoke test | 原生 PRF 输出可验证或记录实际阻塞 |
| P4 | 实现 setup/recover/status、Matrix 与 Account Data 测试替身 | 核心独立实例恢复通过 |
| P5 | 实现 add/remove/disable、并发、取消、会话切换、故障恢复 | 全部模块集成测试通过 |
| P6 | 完善真实浏览器全流程、反向验证、隐私检查、覆盖率 | 所有必测用例有证据 |
| P7 | 运行完整门禁、检查变更范围、输出验收文档 | G0–G6 均有真实结果 |

调试流程：定位失败 ID → 用最小命令复现 → 检查失败所在边界（schema、crypto、PRF、port、并发）→ 修复真实实现 → 重跑原失败用例 → 重跑本层全部测试 → 全量验收。不得通过放宽安全断言来修复测试。无法解决的环境问题需保留完整可复现错误摘要并标记 BLOCKED，而不是向用户索要真实账户或人工操作。

### 10.1 建议脚本

使用仓库现有的 package manager 和测试 runner。以下名称为推荐的稳定入口；如仓库已有命令，优先复用，并在 README 和验收报告中写清实际命令。根目录增加聚合脚本时不得破坏已有命令。

```bash
npm run test:recovery:unit
npm run test:recovery:integration
npm run test:recovery:browser
npm run test:recovery:coverage
npm run test:recovery
```

`test:recovery` 必须聚合类型检查、本模块 lint、单元/集成/浏览器测试、覆盖率门禁以及本模块依赖边界/秘密检查。任何失败或必要工具缺失都返回非零退出码；报告区分 FAIL 和 BLOCKED。不能因缺少浏览器而默认只运行 Mock。允许单独运行前两项快速定位，但不能将其用作完整验收命令。

建议测试重复运行至少两次（包含一次全新测试进程），每次使用独立临时目录和虚拟认证器，确认没有顺序依赖、全局残留或跨账号泄漏。不得删除用户真实浏览器 profile 或真实 Passkey。

## 11. 最终验收门禁

| 门禁 | 通过标准 |
|---|---|
| G0 范围 | 未接入 UI/Pinia/应用启动、未接 Pocket ID 或真实 Matrix SDK/服务器；无新增生产依赖；变更范围符合 SPEC |
| G1 静态质量 | TypeScript 类型检查、本模块 lint 和依赖边界检查通过；现有项目检查没有新增失败 |
| G2 密码学 | U01–U12 全部通过；固定向量精确匹配；真实 Web Crypto、错误上下文与篡改拒绝 |
| G3 业务逻辑 | I01–I23 全部通过；新实例恢复、多凭据、错误处理、并发、会话边界、无破坏性行为 |
| G4 浏览器 | B01–B06 全部通过；真实 WebAuthn PRF 结果与真实 crypto；headless、无人操作、无远端请求 |
| G5 安全与覆盖率 | 达到 §9.3 全部覆盖率阈值；反向验证有效；日志、持久化、公开 API 与生产依赖审查通过 |
| G6 可复现性 | 聚合命令实际执行成功；独立重复测试通过；README、测试证据与验收报告完整 |

门禁值只能是 PASS / FAIL / BLOCKED。未执行的必测项属于 BLOCKED，不能标记 PASS。聚合结果：所有 G0–G6 PASS 才是 `PASS — isolated module`；任何 FAIL 则整体 FAIL；无 FAIL 但存在 BLOCKED 则整体 BLOCKED。仓库原有且与本任务无关的失败单独记录、比较基线；若无法建立可靠基线或确认无新增回归，相关门禁 BLOCKED。不得将模块验收通过描述为整个 WeMatrix 已可上线。

## 12. 交付物与验收报告格式

Codex 必须实际产出：

1. 独立 Recovery Service 生产源码及 public types / ports / browser adapter。
2. 单元、集成、真实浏览器测试、测试替身、固定向量与相关脚本。
3. 模块 README：运行方式、所有方法、示例调用（仅本地测试）、错误语义、数据格式、已知安全限制、未来 Matrix 集成边界。
4. Markdown 验收报告（建议 `docs/recovery-service-acceptance.md`，或现有仓库文档位置）。报告不能包含真实密钥或 token。

验收报告至少包括以下字段，必须以实际结果填写，禁止预填 PASS：

```markdown
# Recovery Service Acceptance
- Commit / working tree identifier:
- Node / package manager / test runner / browser / CDP versions:
- Environment and initial baseline:
- Changed files and reasons:
- Commands actually executed, exit codes and durations:
- Unit / integration / browser: passed, failed, skipped:
- Coverage: line, statement, function, branch:
- U01–U12 / I01–I23 / B01–B06: test file + case name + actual result:
- Negative/mutation verification and restoration evidence:
- Secret leakage and dependency boundary review:
- External request count (expected zero):
- G0–G6: PASS / FAIL / BLOCKED, evidence and blocker:
- Overall result:
- Known limitations / deviations / unresolved issues:
- Next-phase requirements:
```

最终回复用户时，简洁报告实现位置、运行命令、各层通过数量、整体门禁、未解决问题及报告文件路径。不要求用户亲自操作以完成本阶段。若环境缺少必备工具，已完成的部分照常交付，明确哪些门禁不能通过及原因。

## 13. 后续集成预留（本次不得实施）

1. Matrix SDK 适配：检查 WeMatrix 实际锁定的 matrix-js-sdk 版本，使用标准 Global Account Data API、`CryptoCallbacks.getSecretStorageKey`、Secret Storage `checkKey` 等完成 port 实现；检查 SDK 密钥 ID、验证数据和生命周期。不得将 Mock 验证器用于线上。后续集成测试需验证真实 Secret Storage 解锁、Cross-Signing、Key Backup 和历史消息恢复，尤其是已有账号、密钥轮换及其他客户端兼容。
2. UI/Pinia：只接入状态和显式用户操作，PRF 必须由用户可感知的 WebAuthn ceremony 执行；不承诺无提示自动解封；新旧用户只是引导不同。
3. Pocket ID：是独立认证功能，本方案不依赖它，也不复用其登录 Passkey。
4. 生产启用前：测试真实 Safari/Chromium/Firefox 与各密码管理器的 PRF 和跨设备同步；确认真实部署 origin、域名及事件命名空间；审计客户端安全、依赖供应链、取消与并发 UX；保留传统 Recovery Key 的灾难恢复路径；明确备份完成度。不得因本地自动化通过而跳过这些验证。
5. 官方方案：通过替换 provider/port、版本化 envelope，在能够合法解封现有 Recovery Key 时尝试迁移；待官方实际标准确定后制定无损迁移 SPEC。不保证官方协议与 v1 数据格式兼容，不提前删除旧密文或旧备份。

## 14. 参考资料

下列是本 SPEC 的技术依据，而不是要求 Codex 在执行测试时访问的外部服务。以仓库锁定工具版本、规范及实际运行结果为准。

- W3C WebAuthn Level 3，PRF、credential creation/request、RP 和 UV 约束：https://www.w3.org/TR/webauthn-3/#prf-extension
- MDN WebAuthn Extensions：https://developer.mozilla.org/en-US/docs/Web/API/Web_Authentication_API/WebAuthn_extensions#prf
- Web Crypto API：https://www.w3.org/TR/WebCryptoAPI/
- HKDF RFC 5869：https://www.rfc-editor.org/rfc/rfc5869
- Yubico PRF 开发说明：https://developers.yubico.com/WebAuthn/Concepts/PRF_Extension/Developers_Guide_to_PRF.html
- Matrix Client-Server API（Client config / Secret Storage / Key Backup）：https://spec.matrix.org/latest/client-server-api/
- matrix-js-sdk CryptoCallbacks：https://matrix-org.github.io/matrix-js-sdk/interfaces/crypto-api.CryptoCallbacks.html
- matrix-js-sdk CryptoApi：https://matrix-org.github.io/matrix-js-sdk/interfaces/crypto-api.CryptoApi.html
- Chromium CDP WebAuthn virtual authenticators：https://chromedevtools.github.io/devtools-protocol/tot/WebAuthn/
- CDP WebAuthn PDL（hasPrf）：https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/WebAuthn.pdl

---

**最终原则：本模块只负责安全地保护与解封有效的 Matrix 恢复密钥；不负责身份认证，不创造新的 Matrix 加密体系，不在缺少原始密钥时自动重置已有账号。开发和验收必须完全独立、无人值守，并明确区分真实密码学、浏览器验证与模拟 Matrix 集成。**
