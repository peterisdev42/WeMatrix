# Recovery Service Acceptance

**总体结果：PASS — isolated module**

- 验收日期 2026-11-30
- 开发分支 `feature/recovery-service`，worktree `/private/tmp/wematrix-recovery-service`
- 已验收的代码与测试提交 `2f4993a074c9365fcb9df37f5d0d9ab8a4396931`，本报告单独提交
- 基线 `main` 为 `3cd9c52e025c2be7727f4ca71c74bf1902db5a07`，也是分支 merge base。现有 `origin/main` 跟踪引用 `cbd4cf2` 与本地 `main` 分叉，只有许可和项目管理文件。本地 `main` 提供本次验收的应用和测试设施
- 原工作区位于 `codex/dual-licensing`，原有已跟踪修改及未跟踪文件仍保留。代码验收提交后的独立工作区为干净状态

## 门禁

| 门禁            | 结果 | 证据                                                                                                                                        |
| --------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| G0 范围         | PASS | 相对 `main` 的变更仅为 Recovery 生产模块、测试、开发工具配置和文档。生产依赖保持一致。应用 JS 和 CSS 构建产物与基线的 SHA-256 一致          |
| G1 静态质量     | PASS | 仓库及 Recovery 测试通过类型检查。Recovery lint 和边界检查通过。应用构建、单测和 lint 对比基线无回归。已知格式及原 Firefox 启动问题见基线表 |
| G2 密码学       | PASS | U01–U12 均有通过证据。固定向量精确匹配。真实 Web Crypto 拒绝错误参数、上下文及认证标签                                                      |
| G3 业务逻辑     | PASS | I01–I23 均有通过证据，包括独立实例、双凭据、无效密钥、冲突、取消及会话切换                                                                  |
| G4 浏览器       | PASS | B01–B06 均通过。Chromium 实际返回 32 字节 WebAuthn PRF。页面使用原生 Web Crypto 和虚拟认证器，远端请求 0                                    |
| G5 安全与覆盖率 | PASS | 生产代码覆盖率四项全部达标。四项反向验证触发预期失败。依赖、固定 fixture、持久化、公开结果、日志及自有秘密缓冲检查通过                      |
| G6 可复现性     | PASS | 聚合命令经两个独立进程和临时目录实际执行成功。独立逐项复跑也通过。本报告及模块 README 已归档                                                |

## 环境和项目基线

macOS 27.0（26A428，arm64），Node 26.13.1，npm 11.20.0，Vitest 与覆盖率插件 4.1.12，Playwright 1.65.1，Vite 8.3.8。Recovery 浏览器为 `HeadlessChrome/159.0.8154.6`（Playwright shell v1255，CDP 1.3）。虚拟认证器使用 CTAP 2.1、resident key 及用户验证。采集原有 E2E 基线时另用了锁定的 WebKit 27.2 和 Firefox 159.0。

`git archive main` 生成的构建及 E2E 基线位于独立 worktree 的临时目录。源仓库已有 npm、TypeScript、Vitest、Playwright、Oxlint、ESLint 和 Prettier，未发现适用的 `AGENTS.md` 或已确认的正式 Recovery 事件命名空间。开发和验收复用项目测试设施，另加入与锁定 Vitest 一致的开发期覆盖率插件。

| 原有项目命令                                                                                     | `main` 基线，退出码 / 实耗 | 开发分支，退出码 / 实耗 | 核对                                                                                     |
| ------------------------------------------------------------------------------------------------ | -------------------------- | ----------------------- | ---------------------------------------------------------------------------------------- |
| `npm run type-check`                                                                             | 0 / 2.12 s                 | 0 / 0.97 s              | 两次通过                                                                                 |
| `npm run test:unit -- --run`                                                                     | 0 / 2.25 s                 | 0 / 1.25 s              | 均 1 通过、0 失败、0 跳过                                                                |
| `node_modules/.bin/oxlint .`                                                                     | 0 / 0.64 s                 | 0 / 0.07 s              | 两次通过                                                                                 |
| `node_modules/.bin/eslint .`                                                                     | 0 / 0.97 s                 | 0 / 0.80 s              | 两次通过                                                                                 |
| `npm run format:check`                                                                           | 1 / 0.50 s                 | 1 / 0.29 s              | 两次均只报告现有 `auto-imports.d.ts` 格式告警。Recovery 局部格式检查通过                 |
| `npm run build`                                                                                  | 0 / 1.02 s                 | 0 / 0.97 s              | 均构建通过，应用 JS 与 CSS 的文件名和 SHA-256 一致                                       |
| `CI=1 PLAYWRIGHT_BROWSERS_PATH=0 PLAYWRIGHT_HTML_OPEN=never npm run test:e2e -- --reporter=list` | 1 / 2.76 s                 | 1 / 2.41 s              | 均为 Chromium、WebKit 通过，Firefox 启动报 `Could not find profile folder`，重试结果一致 |

现有 Firefox 问题在两侧命令均用独立的工作区临时目录设置 `TMPDIR` 后仍可复现，发生在原应用断言执行前。此项目的对比结果为基线问题。Recovery G4 的六项 Chromium 用例均实际执行。

## 变更范围

| 文件                                                                                          | 目的                                                              |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `src/services/recovery/index.ts`、`types.ts`、`errors.ts`                                     | 唯一公开入口、服务与端口契约、安全错误模型                        |
| `src/services/recovery/context.ts`、`envelope.ts`、`crypto.ts`                                | 可信上下文、严格 JSON/base64url、HKDF-SHA-256 和 AES-256-GCM      |
| `src/services/recovery/browser-passkey.ts`、`recovery-service.ts`                             | 原生 WebAuthn 适配、密钥生命周期、会话检查和写后确认              |
| `tests/recovery/envelope.unit.spec.ts`、`crypto.unit.spec.ts`、`browser-passkey.unit.spec.ts` | schema、固定向量、密码学负例及适配器单测                          |
| `tests/recovery/service.integration.spec.ts`、`fakes.ts`、`fixtures.ts`、`no-console.ts`      | 模块集成、JSON 存储/Matrix/HMAC 测试替身、固定 fixture 与日志断言 |
| `tests/recovery/recovery.browser.spec.ts`、`browser-entry.ts`                                 | 六项原生 Chromium 证据和隔离的本地 harness                        |
| `playwright.recovery.config.ts`、`vitest.recovery.config.ts`、`tsconfig.recovery.json`        | 专用浏览器、覆盖率及类型门禁                                      |
| `vitest.config.ts`                                                                            | 原 jsdom 测试入口避开有自己配置的 Recovery 测试目录               |
| `package.json`、`package-lock.json`、`scripts/check-recovery-boundaries.mjs`                  | 聚合命令、开发期覆盖率插件及静态边界检查                          |
| `src/services/recovery/README.md`、本报告                                                     | 本地用法、公开契约、安全限制和实际验收记录                        |

## 实际执行

| 命令                                                                                                                     | 退出码 |   实耗 | 证据                                        |
| ------------------------------------------------------------------------------------------------------------------------ | -----: | -----: | ------------------------------------------- |
| `PLAYWRIGHT_BROWSERS_PATH=0 npm run test:recovery`，第一轮                                                               |      0 | 8.92 s | 类型、lint、边界、三层测试、覆盖率均通过    |
| `PLAYWRIGHT_BROWSERS_PATH=0 npm run test:recovery`，第二轮                                                               |      0 | 6.70 s | 新进程及另一 `TMPDIR`，覆盖率与测试计数相同 |
| `npm run test:recovery:unit -- --reporter=json --outputFile=<unit.json>`                                                 |      0 | 0.36 s | 15 通过 / 0 失败 / 0 跳过                   |
| `npm run test:recovery:integration -- --reporter=json --outputFile=<integration.json>`                                   |      0 | 0.33 s | 27 通过 / 0 失败 / 0 跳过                   |
| `PLAYWRIGHT_BROWSERS_PATH=0 PLAYWRIGHT_JSON_OUTPUT_FILE=<browser.json> npm run test:recovery:browser -- --reporter=json` |      0 | 2.69 s | 6 通过 / 0 失败 / 0 跳过                    |

每轮 Playwright 使用独立浏览器配置文件与虚拟认证器。生产文件的 V8 覆盖率统计如下，8 个生产 TypeScript 文件全部包含在范围内，测试替身和 harness 在范围之外。

| 指标       |              实测 | 阈值 |
| ---------- | ----------------: | ---: |
| Lines      |   100%（379/379） |  95% |
| Statements | 99.33%（447/450） |  95% |
| Functions  |     100%（94/94） |  95% |
| Branches   | 98.58%（279/283） |  90% |

## 逐项自动化证据

下表读取独立复跑的 Vitest 和 Playwright JSON 结果。路径相对于 `tests/recovery/`。同一用例可验证多个 ID。

| ID  | 文件                           | 用例                                                                                                             | 实测 |
| --- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ---- |
| U01 | `crypto.unit.spec.ts`          | U01 exactly matches the independent HKDF and AES-GCM vector in both directions                                   | PASS |
| U02 | `crypto.unit.spec.ts`          | U02 creates independent random parameters and nonextractable single-usage AES keys                               | PASS |
| U03 | `crypto.unit.spec.ts`          | U03 rejects wrong PRF, salts, IV, ciphertext and tag independently                                               | PASS |
| U04 | `crypto.unit.spec.ts`          | U04 rejects substitutions in every trusted context field, binding ID or algorithm                                | PASS |
| U05 | `envelope.unit.spec.ts`        | U05 round trips boundary lengths and rejects noncanonical base64url                                              | PASS |
| U06 | `envelope.unit.spec.ts`        | U06 parses strict v1, distinguishes absence and future versions, and canonicalizes ASCII order                   | PASS |
| U06 | `envelope.unit.spec.ts`        | U06 enforces trusted context, canonical origin, host and UTF-8 limits                                            | PASS |
| U06 | `envelope.unit.spec.ts`        | U06 enforces the UTF-8 budget before version dispatch and refuses non-JSON structures without invoking accessors | PASS |
| U07 | `crypto.unit.spec.ts`          | U07 refuses invalid PRF and recovery material before calling crypto                                              | PASS |
| U07 | `crypto.unit.spec.ts`          | U07 clears unexpected plaintext length on the defensive decrypt path                                             | PASS |
| U08 | `service.integration.spec.ts`  | I17 U08 handles abort before work, during evaluation, before write and after write with cleanup                  | PASS |
| U08 | `service.integration.spec.ts`  | I21 U08 keeps secrets out of results and persisted format, clears temporary copies and preserves caller input    | PASS |
| U08 | `service.integration.spec.ts`  | U08 isolates a caller buffer immediately and clears Matrix/PRF buffers across cancellation and crypto rejection  | PASS |
| U09 | `browser-passkey.unit.spec.ts` | U09 sends independent random challenges, opaque user ID, required UV and exact RP/credential constraints         | PASS |
| U09 | `recovery.browser.spec.ts`     | B01 U09 native WebAuthn emits 32-byte PRFs bound to the input salt                                               | PASS |
| U10 | `browser-passkey.unit.spec.ts` | U10 rejects untrusted client data and assertions with incorrect RP hash or presence/verification flags           | PASS |
| U11 | `browser-passkey.unit.spec.ts` | U11 requires PRF, permits a creation without PRF results, and clears malformed output                            | PASS |
| U11 | `browser-passkey.unit.spec.ts` | U11 maps DOM failures and abort without exposing platform exception text                                         | PASS |
| U12 | `browser-passkey.unit.spec.ts` | U12 lazily imports in Node and probes supported, unsupported and unknown without prompting                       | PASS |
| U12 | `service.integration.spec.ts`  | U12 and I20 preserve read-only status and refuse cryptographic actions when Web Crypto is unavailable            | PASS |
| I01 | `service.integration.spec.ts`  | I01 uses the same setup for both accounts with an initialized default key                                        | PASS |
| I02 | `service.integration.spec.ts`  | I02 leaves accounts without an initialized or valid 4S key untouched                                             | PASS |
| I03 | `service.integration.spec.ts`  | I03 independently evaluates the same credential twice before its first write                                     | PASS |
| I04 | `service.integration.spec.ts`  | I04 restores a fresh service using only persisted JSON and independent authenticator state                       | PASS |
| I05 | `service.integration.spec.ts`  | I05 refuses different authentication material even under the same credential ID                                  | PASS |
| I06 | `service.integration.spec.ts`  | I06 accepts two credential proofs and independently hands off the same validated key                             | PASS |
| I07 | `service.integration.spec.ts`  | I07 preserves the original binding, rejects duplicate IDs and caps the list at eight                             | PASS |
| I08 | `service.integration.spec.ts`  | I08 requires proof from a retained credential or manual key and protects the final binding                       | PASS |
| I09 | `service.integration.spec.ts`  | I09 writes an empty tombstone only with a valid manual key and allows setup after rotation                       | PASS |
| I10 | `service.integration.spec.ts`  | I10 refuses repeated setup and requires explicit selection with multiple bindings                                | PASS |
| I11 | `service.integration.spec.ts`  | I11 propagates read errors and refuses to prompt or replace rejected records                                     | PASS |
| I12 | `service.integration.spec.ts`  | I12 refuses rotated or missing IDs and refuses an authentic ciphertext for the wrong Matrix key                  | PASS |
| I13 | `service.integration.spec.ts`  | I13 leaves old bindings untouched after credential creation if PRF, repeat PRF or encryption fails               | PASS |
| I14 | `service.integration.spec.ts`  | I14 distinguishes failed writes, lost acknowledgements, uncertainty, late commits and competing readback         | PASS |
| I14 | `service.integration.spec.ts`  | I14 reports uncertainty when checking the default key after matching readback fails                              | PASS |
| I15 | `service.integration.spec.ts`  | I15 serializes same-account operations and detects external replacement without blocking another account         | PASS |
| I16 | `service.integration.spec.ts`  | I16 detects readback before reporting success while later replacement and rollback remain possible               | PASS |
| I17 | `service.integration.spec.ts`  | I17 U08 handles abort before work, during evaluation, before write and after write with cleanup                  | PASS |
| I17 | `service.integration.spec.ts`  | I17 clears authenticated plaintext when cancelled at the Web Crypto boundary and does not undo an issued handoff | PASS |
| I18 | `service.integration.spec.ts`  | I18 refuses a logged-out session before work, after a pending assertion and after write dispatch                 | PASS |
| I19 | `service.integration.spec.ts`  | I19 maps Matrix read/verify/handoff exceptions and clears the handoff copy                                       | PASS |
| I20 | `service.integration.spec.ts`  | I20 reports each configuration independently of capability and current key presence without prompting            | PASS |
| I20 | `service.integration.spec.ts`  | U12 and I20 preserve read-only status and refuse cryptographic actions when Web Crypto is unavailable            | PASS |
| I21 | `service.integration.spec.ts`  | I21 U08 keeps secrets out of results and persisted format, clears temporary copies and preserves caller input    | PASS |
| I22 | `service.integration.spec.ts`  | I22 rechecks default key during add, remove and disable, including a rotation after acknowledged write           | PASS |
| I23 | `service.integration.spec.ts`  | I23 demonstrates that a retained old ciphertext can still be opened by its removed credential                    | PASS |
| B01 | `recovery.browser.spec.ts`     | B01 U09 native WebAuthn emits 32-byte PRFs bound to the input salt                                               | PASS |
| B02 | `recovery.browser.spec.ts`     | B02 recovers with a fresh page, service and store loaded from ciphertext JSON                                    | PASS |
| B03 | `recovery.browser.spec.ts`     | B03 compares independent native PRFs and preserves the other binding when the original credential is removed     | PASS |
| B04 | `recovery.browser.spec.ts`     | B04 rejects setup when a real virtual authenticator lacks PRF                                                    | PASS |
| B05 | `recovery.browser.spec.ts`     | B05 aborted native registration and assertion leave ciphertext and handoff untouched                             | PASS |
| B06 | `recovery.browser.spec.ts`     | B06 runs a blank isolated harness with clean browser storage and locally fulfilled requests only                 | PASS |

## 反向验证和恢复

在 worktree 临时注入下列改动，其中浏览器验证保持真实 Chromium 及原生凭据调用。每次运行仅针对对应断言，随后恢复原文件并逐一比对修改前后的 SHA-256。两轮聚合和独立逐项复跑均在还原之后执行。

| 临时改动                          | 复现命令                                                             | 实测失败                                     |   实耗 |
| --------------------------------- | -------------------------------------------------------------------- | -------------------------------------------- | -----: |
| GCM 解密失败时返回固定长度明文    | `npm run test:recovery:unit -- -t U03`                               | 退出 1，篡改后仍应拒绝的断言失败             | 0.37 s |
| AAD 省略两项 salt                 | `npm run test:recovery:unit -- -t U03`                               | 退出 1，新封装记录的 PRF salt 篡改断言失败   | 0.34 s |
| 忽略 Matrix 密钥验证的 false 结果 | `npm run test:recovery:integration -- -t I12`                        | 退出 1，认证合法但 4S 密钥错误的拒绝断言失败 | 0.34 s |
| 将浏览器返回的 PRF 置为常量       | `PLAYWRIGHT_BROWSERS_PATH=0 npm run test:recovery:browser -- -g B01` | 退出 1，要求不同盐得到不同 PRF 的断言失败    | 0.98 s |

过程中定位并修复了两个测试环境问题。Vite lib 构建的单格式结果仍以数组返回，harness 现可读取实际 ESM chunk。B03 使用两个各自持有原生凭据的独立 CDP 页面，避免单认证器的凭据排除规则及同一 target 的认证器选择影响复现。首次尝试从全局缓存启动旧 Chromium 遇到 macOS Mach 端口权限限制，随后在独立 worktree 里安装了 Playwright 锁定的 Chromium 并完成原生验收。

## 隐私、依赖和网络

- 静态检查扫描了 8 个生产文件，检查外部导入、应用中的 Recovery 引用、敏感浏览器 API、固定秘密 fixture 和日志相关 API。运行期单元、集成及 Chromium harness 均检查应用控制台。已用真实 Web Crypto 验证派生 AES key 不可导出。
- U08 和 I21 检查调用方输入保持、Matrix/PRF/明文临时副本清理、失败异常截断，及持久化、状态、公开结果中的秘密缺失。服务返回的恢复结果仅含 key ID。存储留有凭据及部署元数据和认证密文。
- Recovery 验收的远端请求为 **0**。Chromium harness 通过路由拦截在内存中提供空白 HTML 和打包 ESM，拒绝其他 URL。测试记录到的额外请求为 0，浏览器配置阻止 service worker 和域名解析。npm 及浏览器下载属于验收前工具准备。
- 原有应用 E2E 访问本机预览服务。Git 工作区检查覆盖独立分支的状态、相对于 `main` 的全部增改文件以及基线提交。开发过程无合并、Push 或 PR。

## 限制与后续门禁

I16 与 I23 复现了读回之后被覆盖、记录回滚以及已移除凭据仍能解封历史密文。revision 仅用于识别写入，Account Data 仍允许其他客户端或服务器覆盖。创建后失败可能留下孤立凭据。会话或取消在写入及 handoff 已发出时无法撤销外部副作用。本模块的启用状态只表示当前 4S key ID 匹配的配置存在。

实机验证、不同密码管理器或物理设备上的 PRF 同步、生产 RP 和事件命名空间、Matrix SDK 真实会话适配及审计属于后续门禁。真实 Matrix 集成还需分别验证 Secret Storage、cross-signing、Key Backup 和消息历史恢复。

## 2026-12-01 封存回归

封存基线为本报告的原验收提交 `c4426bffaa779635c544dd3f56e8b9ea29329473`，对应已验收代码 `2f4993a074c9365fcb9df37f5d0d9ab8a4396931`。本次变更限定在文档，生产源码、公开类型、密码学、测试逻辑及依赖与封存基线一致。

`PLAYWRIGHT_BROWSERS_PATH=0 npm run test:recovery` 退出码为 0，实耗 7.61 s。类型检查、lint、边界检查、15 项单元测试、27 项集成测试、6 项原生 Chromium 测试以及覆盖率门禁均通过，无失败或跳过。行、语句、函数、分支覆盖率分别为 100%、99.33%、100%、98.58%，与原验收结果一致。

模块处于封存待集成状态。原始附件按字节保存为 [SPEC v1.0](WeMatrix-Recovery-Service-SPEC.md)。未来接线和真实 Matrix 环境门禁见[集成指南](../src/services/recovery/INTEGRATION.md)。
