# Matrix Persistent Notice 状态映射

一级 Tab 共享当前登录实例的账号和服务器提示。Room 根据当前房间事实计算候选，只纳入实际关联的账号身份失效或服务阻断。Space 根 Tab 使用账号选择器，进入具体 Space 后按 Space 的房间事实计算。每个界面显示优先级最高的一条提示。

`info` 表示需要持续知晓的状态，`warning` 表示保护不足、状态不确定或非预期限制，`error` 表示已建立的信任失效或已确认的核心能力故障。成功反馈沿用原有 Toast。

## 数据与生命周期

- 应用入口目前运行 Mock Matrix Service。演示 provider 生成标准化事实，由 `resolve.ts` 执行共享规则。`select.ts` 排序、去重和抑制，原 TDesign NoticeBar 渲染结果。详情可以读取关闭或展示抑制前的房间候选。
- `loading`、`ready`、`stale`、`unavailable` 和 `failed` 保持独立。启动宽限为 15 秒。查询失败需至少两次且持续满 30 秒，或收到终止失败证据。已确认的失信、算法不支持，以及上次确认的备份风险可在当前查询失败时保留。等待阈值的计时器只刷新选择结果。
- 登录实例依据事实来源、homeserver、用户、设备和登录代号隔离。普通公告按房间和事件 ID 在当前登录内关闭。公开未加密 Info 使用账号、设备、房间和加入规则事件 ID 跨刷新记忆。已确认加密或加入规则改变时清除旧记录。缺失或加载中的事实等待后续快照。
- 各级优先级见下表。同级按 severity、code、稳定 ID 排序。同级公告按时间降序，再按 event ID 决胜。优先级改变和关闭只影响 NoticeBar。
- SDK 接口语义以项目的 **matrix-js-sdk 45.2.0** 为准。表中 SDK 接口标识生产事实的来源，当前运行使用对应演示事实。 [锁定版 SDK](https://github.com/matrix-org/matrix-js-sdk/tree/v45.2.0) · [Matrix Client-Server API](https://spec.matrix.org/v1.19/client-server-api/)

## Composer 与发送能力

Tab 和 Room Notice 规则与 Composer 选择器读取同一代事实。Notice 的主题、胜出顺序和关闭记录不参与发送判定。只读提示与 Composer 消费同一条普通消息事件权限。有效迁移和成员关系也使用共同的房间状态。

| Composer | 编辑草稿 | 新消息 | 实际条件 |
| --- | --- | --- | --- |
| 隐藏 | 否 | 否 | 无聊天目标、Space、未确认已加入、明确未加入、已升级、明确不兼容或没有普通消息权限 |
| 仅草稿 | 本地可用时允许 | 否 | 已加入，且必要状态待确认，或者实际出站加密、信任策略、网络或服务限制阻止发送 |
| 就绪 | 是 | 允许尝试 | 具备发送资格，仍按当前会话、实际事件类型和回复目标进行最终检查 |

已确认离线立即暂停发送。正常重连只恢复能力，草稿继续等待用户提交。历史消息的解密和恢复问题独立于出站加密。房间和线程共享发送守卫并各自保留草稿。当前应用使用本地演示服务，真实 SDK 与服务器授权仍需集成验收。 [Composer 验收报告](room-composer-visibility-refactor-report.md)

## Tab 规则

| Code | 级别 / 优先级 | 触发事实 | 操作 |
| --- | --- | --- | --- |
| `SERVER_USAGE_LIMIT` | error / 980 或 warning / 550 | 已加入且带服务器公告标记的房间置顶有效限制公告。只有明确关联到当前账号的核心服务阻断才升为 Error | 公告详情 |
| `OWN_IDENTITY_VERIFICATION_LOST` | error / 950 | 自身身份曾验证且当前明确不成立。对应 `getUserVerificationStatus` | 缺账号安全流程 |
| `CROSS_SIGNING_NOT_READY` | warning / 700 | 交叉签名 readiness 为 false。对应 `isCrossSigningReady` | 缺设置入口 |
| `DEVICE_UNVERIFIED` | warning / 690 | 当前设备明确未验证。对应 `getDeviceVerificationStatus` | 缺设备验证流程 |
| `DEVICE_VERIFICATION_UNKNOWN` | warning / 685 | 已就绪无设备验证记录，或查询持续不可确认 | 缺设备管理入口 |
| `BACKUP_UNTRUSTED` | warning / 650 | 备份存在，`isKeyBackupTrusted` 明确返回不可信 | 缺备份详情 |
| `BACKUP_KEY_MISSING` | warning / 640 | 已确认版本存在，`matchesDecryptionKey` 为 false | 缺密钥恢复流程 |
| `SECRET_STORAGE_INCOMPLETE` | warning / 631 | 已配置默认秘密存储，但 `getSecretStorageStatus` 确认缺少所需秘密 | 缺恢复设置 |
| `SECRET_STORAGE_MISSING` | warning / 630 | `getSecretStorageStatus` 成功确认没有默认存储 | 缺恢复设置 |
| `BACKUP_MISSING` | warning / 620 | 协议确认不存在当前备份。同一版本的相关候选不再成立 | 缺备份设置 |
| `BACKUP_DISABLED` | warning / 610 | 当前版本存在且检查结束，`getActiveSessionBackupVersion` 确认未启用。若原因明确是备份不可信，只展示具体根因 | 缺备份设置 |
| `BACKUP_QUERY_FAILED` | warning / 600 | 到达查询失败阈值。保留可信的上一次风险快照 | 重试演示查询 |
| `SERVER_ANNOUNCEMENT` | info / 300 | 当前有效的置顶服务器公告。撤回、取消置顶或标签失效后移除 | 查看公告、当前登录内关闭 |

服务器公告必须有同房间事件、置顶引用、公告消息格式及相应内容。限制公告额外要求有效的限制类型和联系方式。公告正文按原有纯文本方式显示。

## Room 规则

| Code | 级别 / 优先级 | 触发事实 | 操作 |
| --- | --- | --- | --- |
| `ROOM_SERVICE_BLOCKED` | error / 1000 | 此房间被确认受到与有效公告关联的服务限制。当前由组合测试提供事实 | 公告详情 |
| `ROOM_ENCRYPTION_UNSUPPORTED` | error / 950 | 完整状态存在 `m.room.encryption`，算法不受支持或无法识别 | 房间加密状态 |
| `OWN_IDENTITY_VERIFICATION_LOST` | error / 930 | 账号身份失效且当前已加入的聊天房间使用加密 | 缺账号安全流程 |
| `ROOM_IDENTITY_VERIFICATION_LOST` | error / 920 | 加密房间当前相关成员曾验证，当前验证失效。成员按 ID 去重 | 受影响成员及 Matrix ID |
| `ROOM_UPGRADED` | info / 790 | 有效 `m.room.tombstone` 指向替代房间，且当前用户未被封禁 | 已加入的替代房间 |
| `ROOM_BANNED` | warning / 780 | 当前 membership 为 ban | 房间状态 |
| `ROOM_KICKED` | warning / 770 | 最新成员事件证实他人将当前用户从 join 转为 leave | 房间状态 |
| `ROOM_INVITE_REVOKED` / `ROOM_KNOCK_REJECTED` | warning / 765 | 最新成员事件证实他人撤销邀请或拒绝请求 | 房间状态 |
| `ROOM_LEFT` / `ROOM_NOT_JOINED` | info / 760 | 证实自行从 join 转为 leave，或仅能确认当前未加入 | 可尝试时重新加入，或查看中性房间状态 |
| `ROOM_INVITED` | info / 750 | 当前 membership 为 invite | 接受演示邀请 |
| `ROOM_KNOCK_PENDING` | info / 740 | 当前 membership 为 knock | — |
| `ROOM_IDENTITY_CHANGED` | warning / 700 | 已加入加密成员的身份待批准，验证失效的成员归入 Error | 受影响成员及 Matrix ID |
| `DM_IDENTITY_UNKNOWN` | warning / 690 | 已加入的加密私聊对象没有已知身份，或查询持续不可确定 | 对方身份状态 |
| `DM_IDENTITY_UNVERIFIED` | warning / 680 | 已知的加密私聊对象当前未验证，无此前验证和待批准标志 | 缺对方验证流程 |
| `ROOM_UNENCRYPTED_PRIVATE` | warning / 670 | 私聊、非公开群组或公开性未确认，且明确未加密 | 房间加密状态 |
| `DM_PEER_LEFT` | warning / 650 | 唯一可确定的私聊对象已离开 | 房间状态 |
| `ROOM_READ_ONLY` | info / 600 | 当前用户已加入，普通发送权限判断为 false | 房间状态 |
| `DM_PEER_IGNORED` | info / 500 | 唯一可确定的私聊对象在忽略列表中 | 取消忽略 |
| `DM_PEER_INVITED` | info / 490 | 唯一可确定的私聊对象仍受邀 | — |
| `ROOM_UNENCRYPTED_PUBLIC` | info / 300 | 明确为普通公开群组，且明确未加密 | 查看房间状态、状态变化前关闭 |

当前成员资格优先于普通身份和发送判断。迁移遮蔽旧房只读和普通身份提示，保留独立的已确认失信。确认不支持的加密算法优先展示。未加密、Space、未加入的成员都不会派生普通身份提示。对方离开时，自己的发送权限仍取自原有房间权限判断。

[场景、文案与操作](matrix-persistent-notice-scenarios.md) · [能力和验收记录](persistent-notice-refactor-report.md)
