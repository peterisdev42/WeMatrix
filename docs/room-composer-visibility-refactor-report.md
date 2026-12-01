# Room Composer 可见性和发送能力验收报告

## 实施范围

- `src/matrix/composer.ts` 从当前账号和房间事实派生隐藏、仅草稿、就绪三个状态。`src/matrix/notices/data.ts` 扩展出站能力事实，Notice 与 Composer 共用 membership、加密状态、普通消息权限和迁移目标。
- `src/matrix/room-state.ts` 校验替代房间并投影演示事件级权限。`src/matrix/mock-service.ts` 构建原子快照并在本地事件追加前复核发送权限。
- `src/stores/matrix.ts` 在文本、媒体、语音、编辑和转发派发前检查能力。回复和线程验证原始目标。房间页捕获原始目标和登录代次，旧组件与旧会话的回调无法提交。
- `RoomPage.vue`、`ThreadPopup.vue`、`ChatComposer.vue` 和 `ComposerExtras.vue` 接入原有显示和禁用控件。隐藏时卸载输入区并释放底部布局。表情、引用和草稿在本地编辑能力允许时可操作。消息菜单、投票、撤回和置顶分别使用各自权限。
- 沿用 TDesign 1.17.2 和现有按钮、布局、路由及通知优先级。仅草稿模式使用现有禁用样式。当前界面没有专门解释断线或策略原因的底部提示。

## SDK 权限与运行时事实

锁定 `matrix-js-sdk` 45.2.0。该版本 `Room.maySendMessage()` 根据房间的加密状态选择 `m.room.message` 或 `m.room.encrypted`。`RoomState.maySendEvent()` 比较指定事件所需权限。v12 的 creator 与 additional creators 由房间版本规则识别。演示使用当前 state events 投影相同规则，测试对照实际 SDK 的 `RoomState`，应用构建使用 SDK 的版本辅助函数以免加载客户端及加密 WASM。 [Room SDK](https://matrix-org.github.io/matrix-js-sdk/classes/matrix.Room.html) · [RoomState SDK](https://matrix-org.github.io/matrix-js-sdk/classes/matrix.RoomState.html)

出站事件具有独立权限。`MatrixClient.shouldEncryptEventForRoom()` 会考虑房间加密事件和加密存储。普通消息、附件、贴纸、投票等加密提交使用密文事件权限。Reaction 和 Redaction 仍以独立事件类型检查。编辑和转发遵循新的消息提交守卫。演示 RTC 延续本地状态路径。 [MatrixClient SDK](https://matrix-org.github.io/matrix-js-sdk/classes/matrix.MatrixClient.html)

浏览器 offline 信号立即阻止普通消息提交。严重使用限制演示提供明确受影响的房间发送能力。容量告警、普通维护公告、设备或成员身份提示及历史备份问题只按自身事实呈现。加密初始化、持续服务拒绝、出站信任拒绝、正在离开、退避、会话阻断、版本兼容性和存储异常均可由受控快照验证。当前路由只运行 Mock Matrix Service，暂无真实 MatrixClient、Crypto、Sync 或服务器错误接入。线上加密、拒绝回调、异步上传和 SDK 重试仍是生产验收阻塞项。 [Matrix Client-Server API](https://spec.matrix.org/v1.19/client-server-api/)

## 草稿、消息提交与重试

- 草稿在当前房间页面生命周期内保留。主时间线与各线程独立保存文本、引用、已录完的语音重试以及已选或已拍摄的 File。文件预览在卸载时释放 URL，在同一目标恢复时重建。
- 暂停和重新允许发送会保留输入。已经开始的相机或录音采集在禁用或卸载时取消。捕获的发送函数保留原始房间、线程、回复和登录代次。丢失有效目标时保留草稿并要求用户显式调整引用。
- 文本发送成功只清除对应修订号。独立编辑对话框保留打开时的编辑稿。切换账号清除页面草稿上下文。刷新、离开房间页面和退出继续使用原有的内存生命周期。
- Mock 媒体直接创建本地 URL。当前没有上传队列、typing 提交、粘贴或拖入附件发送、SDK 在途重试及真实离线队列路径。恢复网络后由用户再次提交。已进入服务的任务没有新增强制取消或自动重投逻辑。

## 复现

- 从「我的 → 调试 → Matrix 持久提示演示」选择原 42 个场景。账号场景选择后进入「消息 → 设计工作室」观察输入区。群组和私聊使用演示房间链接。 [逐项场景与 Composer 列](matrix-persistent-notice-scenarios.md)
- 在消息样例中输入草稿，通过浏览器切换离线，然后测试 Enter、附件确认或打开线程。重连后检查草稿仍在，时间线等待新的主动提交。
- 在群组场景选择「房间已升级」。旧房间隐藏输入区，点击原 NoticeBar 进入替代房间后出现独立输入区。受邀场景验证已确认 join 后恢复输入。

## C01–C48 验收

PASS 表示当前应用或受控事实通过该约束。PARTIAL 表示可重复的本地验证覆盖规则或守卫，真实异步业务链路仍需接入。BLOCKED 表示当前运行条件缺少实际信号或操作。

| ID | 结果 | 验证或限制 |
| --- | --- | --- |
| C01 | PASS | 正常私聊和群组、公开未加密及非公开房间均允许普通聊天 |
| C02 | PASS | 42 项逐项 fixture 和浏览器检查。额外覆盖 joined 加载和冷启动、出站策略明确受阻及容量警告对照 |
| C03 | PASS | Space、缺失房间、公开预览无聊天输入区 |
| C04 | PASS | 无有效 membership 时隐藏 |
| C05 | PASS | joined 且权限或加密加载时仅草稿 |
| C06 | PASS | 邀请确认前隐藏，Mock 发布 joined 后恢复输入区 |
| C07 | PASS | 非 joined 成员状态在原场景及新场景中隐藏输入区 |
| C08 | PASS | 未知 leave 原因仍隐藏，无 kick 推断 |
| C09 | PASS | 忽略、对方受邀、对方离开不改变自己的普通发送资格 |
| C10 | PARTIAL | 正在离开的事实产生仅草稿。暂无主动离开流程可覆盖请求失败及成功的链路 |
| C11 | PASS | 挂载 RoomPage，撤权卸载输入区，恢复后同一稿件可见 |
| C12 | PARTIAL | 权限使 Composer 即刻隐藏，初始只读显示 Info。主 SPEC 的生产权限撤销 Warning 尚未接入 |
| C13 | PASS | 事件级权限覆盖默认值，与 SDK 对照 |
| C14 | PASS | v12 creator 缺席 users 映射时与 SDK 投影一致 |
| C15 | PASS | 明文与密文分别检查实际事件类型，无降级路径 |
| C16 | PASS | SDK 权限测试区分文本和投票事件，菜单独立派生 |
| C17 | PASS | 有效 tombstone 下旧房停止聊天，替代房间独立 |
| C18 | PASS | 无效或指向自己的 tombstone 不触发迁移隐藏。必要状态待确认时仅草稿 |
| C19 | PASS | 私聊和群组不支持的算法隐藏输入区并拒绝发送 |
| C20 | PASS | 加密状态或能力加载时不发明文 |
| C21 | PASS | 出站加密阻断只限制依赖加密的房间 |
| C22 | PASS | 历史恢复相关的备份异常不限制新消息 |
| C23 | PASS | 身份风险继续显示原 Notice，出站允许时 Composer 就绪 |
| C24 | PARTIAL | 合成出站信任阻断时仅草稿。暂无设备或成员验证流程完成后的真实刷新链路 |
| C25 | PASS | 恢复与备份问题和出站资格分别处理 |
| C26 | PASS | 关闭公告和公开未加密提示不改变发送能力 |
| C27 | PASS | 只读与离线并存时隐藏，并保留独立原因 |
| C28 | PASS | 封禁优先于迁移及加密状态，无普通发送入口 |
| C29 | PASS | 浏览器离线与重连保留主时间线和线程草稿，恢复后等待主动发送 |
| C30 | PARTIAL | 已测试必要事实待确认和出站独立正常，真实 Sync 故障分类未接入 |
| C31 | PASS | 容量警告、演示房间发送受限和受控全局阻断分别得到就绪、仅草稿和隐藏 |
| C32 | PARTIAL | 全局阻断快照会隐藏。暂无真实账号停用或强制版本策略 |
| C33 | BLOCKED | 无真实 token 刷新或 Sync，未验收该生命周期 |
| C34 | PASS | 单次消息操作失败不会修改房间资格。历史恢复与媒体失败仍走现有局部路径 |
| C35 | PARTIAL | 已满足发送退避事实的 selector 测试，未接入服务器限速或 SDK scheduler |
| C36 | PASS | 仅草稿与隐藏的直接调用被拦截，Enter 不调用服务 |
| C37 | PARTIAL | 附件确认受网络状态和最终守卫控制，语音录制回调复核同一守卫。项目无拖入或粘贴附件发送入口 |
| C38 | PARTIAL | 延迟提交及旧登录代次无法调用服务。真实 SDK 上传和加密事务缺失 |
| C39 | BLOCKED | Mock 没有真实 SDK 在途发送或重试事务 |
| C40 | PASS | 缺少线程或编辑目标被拒绝，现有引用和线程 E2E 保持可用 |
| C41 | PASS | 权限恢复及重连保留同目标草稿。只有对应版本的成功发送清稿 |
| C42 | PARTIAL | 旧登录代次提交被拒绝，切换会话清除运行时稿件。真实 SDK 状态请求回包未接入 |
| C43 | PASS | 事件权限来源为当前 state，历史滚动不改变它 |
| C44 | PASS | RoomPage 测试中就绪与仅草稿切换复用原编辑器，立即阻止发送 |
| C45 | PASS | 隐藏态没有输入节点或底部 Composer 占位，原有交互和布局由浏览器回归覆盖 |
| C46 | PARTIAL | 受控本地存储阻断禁用编辑。草稿实际保存在内存，暂无真实配额故障采集 |
| C47 | PASS | 接受演示邀请和迁移继续可达，消息独立操作按各自权限检查 |
| C48 | PASS | 调试和消息事件均保留在本地演示数据 |

## 命令结果

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `npm run type-check` | 0 | Vue 和 TypeScript 检查通过 |
| `npm run build` | 0 | 生产构建和 PWA 生成通过。Vite 提示主包超过 500 kB |
| `npm run test:unit -- --run` | 0 | 3 个测试文件，135 项通过 |
| `npm run lint` | 1 | Oxlint 和 ESLint 通过。全仓 Prettier 检查报告生成文件 `auto-imports.d.ts` 格式问题 |
| `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/wematrix-playwright CI=1 npm run test:e2e -- --project=chromium --project=webkit --fully-parallel --workers=6 --retries=0 --reporter=line` | 0 | 167 通过，1 项按项目配置跳过的虚拟媒体设备测试 |
| 同上，增加 `--grep 'offline room\|attachment local\|migration route\|notice fixture (2\|17\|18\|19\|27\|29\|42) '` | 0 | 最终构建上 20 项重点浏览器回归通过 |
| `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/wematrix-playwright TMPDIR=/private/tmp CI=1 npm run test:e2e -- --project=firefox --grep 'notice fixture 1 account normal' --retries=0 --reporter=line` | 1 | Firefox 启动失败，报 `Could not find profile folder`。页面测试未执行 |

## 未完成项

完整的生产验收仍需要真实 Matrix 服务、SDK 对当前房间版本的支持信号和 Crypto 出站能力。需要用实际服务器覆盖权限变更、token 刷新、入群与离开请求、媒体异步上传、SDK 重试和服务器最终拒绝。现有演示已经覆盖输入区与本地最终守卫。线上验证、恢复与权限撤销 Notice 的接入仍见 [持久提示验收报告](persistent-notice-refactor-report.md)。
