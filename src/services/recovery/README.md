# WeMatrix Recovery Service

Recovery Service 将现有 Matrix 默认 Secret Storage（4S）密钥封装成可由恢复专用 Passkey 打开的密文。输入为原始 32 字节 `Uint8Array`。恢复成功时，通过受信任的 Matrix port 交付临时密钥副本，公开结果只包含 `keyId`。

v1 已有独立自动化验收。v2 功能迭代见下节及 [v2 功能报告](../../../docs/recovery-service-v2-report.md)，新代码须复跑门禁后才可声明验收完成。当前不接入 Matrix SDK 或 UI。维护约束、后续 Adapter 接线和历史设计分别见[模块 AGENTS.md](AGENTS.md)、[集成指南](INTEGRATION.md)和[原始 SPEC v1.0](../../../docs/WeMatrix-Recovery-Service-SPEC.md)。

## v2（新集成优先）

使用 `createRecoveryServiceV2({ context, accountData, matrix, session, passkeys: createBrowserPasskeyPort(), discovery: createBrowserRpDiscoveryPort(), policy? })`。Account Data 接受 `RecoveryEnvelope`；context 的 rpId 固定为当前网页 hostname，实际凭证 RP 通过 setup/add/migrate 参数及各 binding 决定。policy 可提供由可信部署和 PSL 校验的父域。普通流程不需要父域设置。

| 方法                                                                                     | v2 新增或变化                                                                                                                      |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| discoverRpIds(options?)                                                                  | 返回客户端、Matrix Server Name 和可选可信父域候选及 direct/authorized/denied/unknown/unsupported；只展示可用候选，不弹认证器       |
| setup({ recoveryKey, rpId?, signal? })                                                   | 默认当前客户端；指定域须满足发现策略；创建 v2                                                                                      |
| getStatus()                                                                              | 另含记录版本及各 binding RP ID；不触发 ROR 网络发现或 Passkey 弹窗                                                                 |
| recover({ credentialId?, signal? })                                                      | 按已存 RP ID 恢复，单 binding 可省略 ID；不因为发现失败改变 RP ID                                                                  |
| addPasskey({ proof, rpId?, signal? })                                                    | 可添加不同 RP ID；活动 v1 需先显式迁移                                                                                             |
| migratePasskey({ credentialId, targetRpId, proof, retainOld?, replaceLegacy?, signal? }) | 创建验证新 binding 后一次更新记录；保留其他 v2 绑定，可保留来源。v1 多绑定需 replaceLegacy:true 明确同意替换全部，不能混存 v1 密文 |
| removePasskey / disable                                                                  | 保留原 proof、最后一条绑定及写后确认规则；v2 停用写 v2 空记录                                                                      |

v2 wire: version=2，顶层不含 origin 和 rpId；每项 binding 增加 rpId。HKDF info 是 UTF-8 JSON 数组 `['WeMatrix.Recovery.v2', eventType, userId, rpId, keyId, credentialId, algorithm]`，AAD 在尾部添加 canonical base64url PRF salt、HKDF salt。随机参数、算法、上限及编码沿用 v1。旧格式只在原始 origin/RP 下恢复，显式重包裹后才成为 v2。v1 旧客户端不理解 v2，不应覆盖；不改变标准 Matrix 恢复。

新增稳定错误 RP_ID_UNAVAILABLE、LEGACY_MIGRATION_REQUIRED。CORS 或网络不可判定为 unknown；浏览器 WebAuthn 对实际调用仍具有最终决定权。旧域不再可调用时，使用手动密钥证明迁移；当前不支持跨 origin 打开原 v1 密文或自动覆盖 stale 活动记录。

以下 v1 调用示例和格式记录用于历史回归，不是新 SDK 集成接口。

## 运行测试

使用仓库 `package.json` 声明的 Node 版本和 npm。浏览器安装属于工具准备。验收使用无界面 Chromium、CDP 虚拟认证器和本地拦截的空白测试页面。

```sh
npm ci
npx playwright install chromium --only-shell
npm run test:recovery
```

| 命令                                | 检查范围                                                         |
| ----------------------------------- | ---------------------------------------------------------------- |
| `npm run test:recovery:types`       | 仓库和 Recovery 测试的 TypeScript 检查                           |
| `npm run test:recovery:lint`        | 模块、测试、验收脚本和配置的 Oxlint、ESLint、Prettier            |
| `npm run test:recovery:boundary`    | 生产导入边界、应用引用、敏感 API 和固定秘密 fixture              |
| `npm run test:recovery:unit`        | Node Web Crypto、固定向量、codec、浏览器适配器输入与错误         |
| `npm run test:recovery:integration` | 真实 Web Crypto、HMAC PRF 测试替身、Matrix 和 Account Data ports |
| `npm run test:recovery:browser`     | 实际 Chromium WebAuthn PRF、浏览器 Web Crypto 和虚拟认证器       |
| `npm run test:recovery:coverage`    | Node 两层测试及全部生产文件的覆盖率门禁                          |
| `npm run test:recovery`             | 依次执行上述检查，失败时退出非零                                 |

可以在单层命令后追加 `-- -t U03` 或 `-- -t I14`，浏览器按 `-- -g B03` 筛选。缺少浏览器或操作系统阻止其启动时，浏览器命令退出非零。将浏览器安装到工作区的命令是 `PLAYWRIGHT_BROWSERS_PATH=0 npx playwright install chromium --only-shell`，验收时使用同一环境变量。覆盖率摘要由工具写到 `coverage/recovery/coverage-summary.json`。实际门禁证据见[验收报告](../../../docs/recovery-service-acceptance.md)。

## 调用方式

唯一公开入口为 `src/services/recovery/index.ts`。每个实例固定绑定同一已认证会话的 `AccountDataPort`、`MatrixRecoveryPort`、`SessionGuard`。切换会话时，旧 guard 需要永久返回失效，新会话创建新实例。导入模块和创建实例均无浏览器凭据操作。生产浏览器使用 `createBrowserPasskeyPort()`，运行时默认使用全局原生 Web Crypto。Node 测试显式注入 `node:crypto` 的 `webcrypto`。

[公开类型](types.ts)定义了 `RecoveryDependencies` 和端口。核心协调会话、绑定流程和读回确认，浏览器适配器负责 WebAuthn，codec 和 Web Crypto 负责校验、封装与解封。调用方通过 `context` 提供可信用户、应用 origin、RP ID 和事件类型，通过 `passkeys` 注入浏览器适配器或测试替身。密钥输入必须为由普通 `ArrayBuffer` 支持的 32 字节 `Uint8Array`，调用方负责管理自己的副本。

下面的示例以 `tests/recovery/` 为所在目录，使用本地测试替身。可执行的新实例恢复用例见[集成测试 I04](../../../tests/recovery/service.integration.spec.ts)。

```ts
import { webcrypto } from 'node:crypto'
import { createRecoveryService } from '../../src/services/recovery'
import { FakeAccountData, FakeMatrix, FakeSession, fixtureKey, HmacAuthenticator } from './fakes'
import { context } from './fixtures'

const crypto = webcrypto as Crypto
const deps = {
    context,
    crypto,
    accountData: new FakeAccountData(),
    matrix: new FakeMatrix(),
    session: new FakeSession(),
    passkeys: new HmacAuthenticator(crypto),
}
const original = createRecoveryService(deps)
const key = fixtureKey()
try {
    const setup = await original.setup({ recoveryKey: key })
    if (setup.ok) {
        const reloaded = createRecoveryService({
            ...deps,
            accountData: new FakeAccountData(deps.accountData.text),
            matrix: new FakeMatrix(),
            session: new FakeSession(),
            passkeys: new HmacAuthenticator(crypto, new Map(deps.passkeys.credentials)),
        })
        const restored = await reloaded.recover({ credentialId: setup.value.credentialId })
        // restored 包含 Result<{ keyId: string }>。原始密钥经 Matrix port 交付。
    }
} finally {
    key.fill(0)
}
```

| 方法                                              | 行为                                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `isSupported()`                                   | 无交互能力探测。返回 `unsupported`、`unknown` 或 `available`。实际 PRF 以显式 ceremony 的结果为准 |
| `getStatus(options?)`                             | 读取能力、配置状态、默认 4S 密钥存在性和凭据 ID。状态读取不进行 credential ceremony 或写入        |
| `setup({ recoveryKey, signal? })`                 | 验证当前默认 4S 密钥，注册凭据并执行两次独立 PRF assertion，读回确认后返回 `credentialId`         |
| `recover({ credentialId?, signal? })`             | 单绑定可省略 ID，多绑定需选择 ID。解封后验证当前 4S 密钥和记录，再向 Matrix port 交付一次         |
| `addPasskey({ proof, signal? })`                  | 用有效手动密钥或已有绑定证明持有密钥，增加一个可独立恢复的绑定。最多八个                          |
| `removePasskey({ credentialId, proof, signal? })` | 用保留的绑定或手动密钥证明后移除指定绑定。保留最后一个绑定供显式停用                              |
| `disable({ manualRecoveryKey, signal? })`         | 验证手动密钥后写入空绑定的停用记录。已有合法停用记录时幂等成功                                    |

`getStatus(options?)` 的选项可传 `signal`。状态分别报告 `capability`、`configuration`、默认密钥的 `secretStorage` 存在性和 `bindings` 的凭据 ID。合法活动记录只有在 key ID 匹配时为 `enabled`，否则为 `stale`。此外会报告 `unconfigured`、`disabled`、`corrupt`、`unsupported-version` 或 `context-mismatch`。添加和删除绑定使用 `{ kind: 'passkey', credentialId }` 或 `{ kind: 'manual', recoveryKey }` 作为证明。

## 错误和副作用

公开方法都返回 `Result<T>`。失败包含稳定的 `code` 和 `retryable`，原生浏览器适配器用 `RecoveryError` 传递稳定错误码。`retryable` 只是调用方处理提示。具体写入结果和重试条件需要结合当前状态判断。

| 错误码                                                                        | 含义                                                             |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `INVALID_INPUT`                                                               | 原始密钥、凭据 ID 或证明不符合契约，或者多绑定时缺少选择         |
| `UNSUPPORTED_ENVIRONMENT` / `PRF_UNAVAILABLE`                                 | 运行能力不足，或者认证器没有给出有效 PRF                         |
| `USER_CANCELLED_OR_TIMEOUT` / `CREDENTIAL_UNAVAILABLE` / `ABORTED`            | 浏览器拒绝或超时、凭据不可用、或操作收到取消信号                 |
| `BUSY` / `SESSION_CHANGED`                                                    | 同账户的秘密操作正在执行，或者会话已经失效                       |
| `NO_SECRET_STORAGE_KEY` / `STALE_SECRET_STORAGE_KEY` / `INVALID_RECOVERY_KEY` | 缺少默认 4S 密钥、ID 变化或密钥验证未通过                        |
| `NOT_CONFIGURED` / `ALREADY_CONFIGURED` / `BINDING_NOT_FOUND`                 | 配置或请求的绑定缺失，或者已有活动配置                           |
| `DUPLICATE_CREDENTIAL` / `BINDING_LIMIT` / `LAST_BINDING`                     | 凭据重复、已达到上限，或尝试移除最后一个绑定                     |
| `CORRUPT_DATA` / `UNSUPPORTED_VERSION` / `CONTEXT_MISMATCH`                   | 存储格式非法、遇到未来整数版本，或当前登录及部署上下文不匹配     |
| `DECRYPT_FAILED`                                                              | 密文认证、解封或新绑定的重复解封确认失败                         |
| `READ_FAILED` / `WRITE_FAILED` / `WRITE_UNCERTAIN` / `CONFLICT`               | 读取失败、写入报错且读回仍是旧记录、写入结果无法确认，或记录变化 |
| `MATRIX_VALIDATION_FAILED` / `MATRIX_HANDOFF_FAILED` / `INTERNAL_ERROR`       | Matrix 验证端口、密钥交付端口，或其他底层操作失败                |

`NotAllowedError` 可来自用户取消、超时或缺少可用凭据，统一映射为 `USER_CANCELLED_OR_TIMEOUT`。写操作发出后会尝试读回确认。如果会话失效、读回无法确认或取消，结果可能是 `WRITE_UNCERTAIN`。确认保存且默认密钥已轮换时会返回 `STALE_SECRET_STORAGE_KEY`。读回仍是原记录不能排除晚到提交。遇到写入失败、结果不确定或冲突时先重新读取状态。已发出的 Matrix handoff 也可能在取消之后产生副作用。创建后失败可能在认证器中留下孤立凭据。

## v1 持久化数据

单个 Global Account Data envelope 包含 `version: 1`、活动或停用 `state`、`userId`、`origin`、`rpId`、`secretStorageKeyId`、`algorithm`、随机 16 字节 `revision` 和 `bindings`。活动列表包含 1–8 个绑定，按 credential ID 的 ASCII 字典序排序。每项保存 `credentialId`、独立的 32 字节 `prfSalt` 和 `hkdfSalt`、12 字节 `iv`，以及 48 字节 `ciphertext`（含 16 字节 GCM tag）。二进制字段使用无填充的 canonical base64url。解析检查纯 JSON、字段集合、UTF-8 长度和 32 KiB 体积上限，然后核对当前可信上下文。

每个绑定用原生 WebAuthn PRF 和 HKDF-SHA-256 派生仅可用于当次操作的 256 位不可导出 AES-GCM 密钥。v1 的 HKDF info 是 UTF-8 编码的 JSON 数组 `['WeMatrix.Recovery.v1', eventType, userId, origin, rpId, keyId, credentialId, algorithm]`。GCM AAD 在这个数组末尾添加 base64url 编码的 PRF salt 和 HKDF salt。事件类型由调用方固定配置。仓库没有产品事件命名空间确认，`com.example.wematrix.recovery.passkey` 仅用于测试。生产使用顶层 HTTPS 页面，v1 RP ID 等于部署 origin 的 hostname，本机测试可使用浏览器认可的 loopback secure context。

## 安全限制与 Matrix 集成

- 可信端口按已认证会话隔离。未来 Matrix SDK 适配器需要用真实 4S 描述校验当前默认 key，通过受控 callback 生命周期消费交付的原始 32 字节。模块会清除自己拥有的缓冲区，port 如需保留必须复制并管理其生命周期。浏览器和 Web Crypto 内部副本由运行时管理。
- Account Data 中的账号、部署和凭据 ID 对存储方可见。完整列表、停用状态和 revision 均可能被替换或回滚。进程内每账户互斥、写前 snapshot 比较和写后读回有助于发现冲突。跨设备并发 PUT 仍可在最后一次读回之后覆盖记录，恶意存储方也可伪造读回。
- 移除绑定和停用更新活动清单。已复制的历史密文仍可被相应旧凭据解封。设备、密码管理器或认证器 PRF 丢失可能影响恢复。保留传统 Recovery Key 作为灾难恢复路径。
- 浏览器侧 assertion 检查服务于本地解封。Matrix 登录、设备信任、4S 初始化与重置、cross-signing、Key Backup 和消息恢复各自由后续集成层处理。当前会话、浏览器和执行环境必须可信。
- 上线门禁需独立覆盖真实认证器及跨设备 PRF 同步、生产域名、Matrix SDK 端到端集成和安全审计。遇到未来 envelope 版本时保留原记录，等实际协议明确再设计迁移。
