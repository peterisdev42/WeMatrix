# MCR 页面和成员管理

WM-MCR-IA-MEMBERS-02 固定四个 Surface 的页面顺序。运行时使用 Registry 投影过滤不适用的项，相对顺序由 `src/mcr-ui/ia/config.ts` 决定。独立的 `scripts/mcr-ia/oracle.json` 按 SPEC 记录所有 132 个位置。Surface 管理代码与 Registry 生成文件分开维护。

## 一级页面顺序

| 顺序 | Create Room (`room.create`) | Create Space (`space.create`) | Room Details (`room.detail`) | Space Details (`space.detail`) |
|---|---|---|---|---|
| 1 | 基本资料 | 基本资料 | 基本资料 | 基本资料 |
| 2 | 访问与可见性 | 访问与可见性 | 成员 | 空间结构 |
| 3 | 端到端加密（switch） | 邀请成员 | 消息免打扰（switch） | 成员 |
| 4 | 邀请成员 | 空间结构 | 所属空间 | 消息免打扰（switch） |
| 5 | 所属空间 | 高级设置 | 访问与可见性 | 访问与可见性 |
| 6 | 高级设置 | — | 安全与隐私 | 角色与权限 |
| 7 | — | — | 角色与权限 | 高级设置 |
| 8 | — | — | 高级设置 | 退出空间 |
| 9 | — | — | 退出房间 | — |

房间详情的持久通知及公告位于能力菜单之前。基本资料以头像、名称和简介摘要导航。成员摘要仅计入已加入记录，创建时显示邀请草稿的条数。访问摘要使用加入规则。

## 路由

```mermaid
flowchart TD
    Create["/create/room · /create/space"] --> Draft["/create/:kind/:section"]
    Draft --> DraftMember["/create/:kind/members/:member"]
    Detail["/setting/room?id=… · /setting/space?id=…"] --> Settings["/setting/:kind/:section?id=…"]
    Settings --> Member["/setting/:kind/members/:member?id=…"]
```

浏览器历史有当前会话记录时，AppHeader 只在上一条地址匹配父级时使用 back。其余情况替换到对应父级。创建草稿在内存中由当前 Store、账户 generation、kind 和本次创建会话身份限定。对话框保存后才更新草稿。根页提交，离开已编辑的创建流程时确认放弃。直接打开创建子页会回到创建根并提示新会话。

二级页面按顺序展示资料、访问、安全、权限、层级、成员或高级设置。房间号位于高级设置的协议信息内，可复制。创建参数、管理、协议信息和维护是高级设置的有序分组。原 advanced 展开按钮已移除。Registry 的 advanced 位于已配置的二级语义页面。一级快捷项若动态变为 advanced，则落到配置的高级二级 fallback。

## 全部 33 项 canonical 归属

RC 为创建房间，RD 为房间详情，SC 为创建空间，SD 为空间详情。— 表示隐藏。

| Capability | 原矩阵 | RC | RD | SC | SD |
|---|---|---|---|---|---|
| room.name | VVVV | profile | profile | profile | profile |
| room.topic | VVVV | profile | profile | profile | profile |
| room.avatar | VVVV | profile | profile | profile | profile |
| room.avatar.upload | DDDD | profile | profile | profile | profile |
| room.alias | AVAV | access | access | access | access |
| room.directory.visibility | VVVV | access | access | access | access |
| room.joinRules | VVVV | access | access | access | access |
| room.historyVisibility | AAHH | access | access | — | — |
| room.guestAccess | AAAA | access | access | access | access |
| room.encryption | VVHH | root encryption | security | — | — |
| room.version | ARAR | advanced/create | advanced/info | advanced/create | advanced/info |
| room.federation | ARAR | advanced/create | advanced/info | advanced/create | advanced/info |
| room.preset | AHAH | advanced/create | — | advanced/create | — |
| room.directMarker | VHHH | members | — | — | — |
| room.directMapping | HVHH | — | security | — | — |
| room.type | HRHR | — | advanced/info | — | advanced/info |
| permission.powerLevels | AVAV | advanced/create | permissions | advanced/create | permissions |
| membership.invite | VVVV | members | members | members | members |
| membership.inviteThirdParty | DDDD | members | members | members | members |
| membership.list | HRHR | — | members | — | members |
| membership.kick | HVHV | — | members | — | members |
| membership.ban | HVHV | — | members | — | members |
| membership.unban | HVHV | — | members | — | members |
| moderation.serverAcl | AAAA | advanced/manage | advanced/manage | advanced/manage | advanced/manage |
| room.retention | DDHH | advanced/manage | security | — | — |
| room.pinnedEvents | HEHH | — | advanced/manage | — | — |
| space.parent | VVVV | hierarchy | hierarchy | hierarchy | hierarchy |
| space.childRoom | HHVV | — | — | hierarchy | hierarchy |
| space.childSpace | HHVV | — | — | hierarchy | hierarchy |
| notification.roomPreferences | HVHV | — | root mute | — | root mute |
| room.upgrade | HVHV | — | advanced/maintenance | — | advanced/maintenance |
| membership.leave | HVHV | — | root bottom danger | — | root bottom danger |
| room.report | HDHD | — | advanced/maintenance | — | advanced/maintenance |

## 成员状态与操作

详情页用同一个 TDesign Mobile Vue Segmented 管理四个状态。默认已加入，其余依次为已邀请、待审批、已封禁。搜索在当前状态内按显示名和 MXID 匹配，键盘支持箭头、Home、End 和 Enter。创建成员页展示邀请草稿，添加或移除在根页提交前仅影响草稿。

成员来自 Service 的房间状态投影。创建者排在首位，之后按可确认的有效权力降序排列。同组内按本地化显示名，名称相同使用 MXID 稳定排序。没有可信的管理员身份标签时显示实际权限数值，缺失显示未知。v12 创建者和 additional creators 使用独立的 creator 类型承载无限权力语义。本人标注「你」。

SwipeCell 仅露出动作，详情和滑动使用同一逐目标资格。加入、邀请或待审批可以在授权时踢出，邀请和待审批分别显示撤销邀请、拒绝申请。已封禁成员可在授权时解封。成员详情以当前房间及目标 MXID 锁定操作，确认弹层展示目标和原因。操作结果以订阅状态为准。

详情右上角 ActionSheet 提供邀请和当前有候选的批量管理动作。全选仅影响当前分段及搜索结果。确认前保留并列出被筛选隐藏的选中项。状态或权限变化会移除失去资格的选择并提示。邀请通过原单个 `membership.invite` intent 提交去重后的 MXID 列表。

## Service 契约

`McrMemberBatchIntent` 绑定目标 roomId、kind、generation、revision、单个操作 capability 和带可选原因的唯一目标列表。支持 kick、ban、unban，每批上限 100。Mock 确认时校验整批并发出一次性令牌，执行时消费令牌、复验 stamp、重新按 Registry 的单目标契约验证每个值，并共用 `memberPolicy` 和 `memberWrites`。任一目标无效、范围不符、已过期、令牌已撤销或请求取消时，成员状态保持原样。

Mock 预先制定完整写入计划，更新同一房间的成员事件、目录计数及成员摘要，统一发布一次。单项动作保留原 `m.room.member` state key 及原因字段。Store 根据 Service 提供的可选方法暴露批量支持。未来 Homeserver adapter 需要独立的多请求结果和部分成功语义。

## 原测试布局迁移

| 原断言 | 当前验证 |
| --- | --- |
| 根页直接挂载 visible 字段 | 精确比较根菜单顺序，逐二级页面核对 canonical owner、控件和负例 |
| advanced 展开以挂载 A/E 字段 | 点击真实路由导航，断言根页无字段，二级页可定位，并核对延期没有提交入口 |
| Registry group/order 决定视觉顺序 | 变更 Registry 后确认产品顺序及归属稳定，选项、隐藏和可执行性仍随投影变动 |
| 逐字段表单操作后就地提交创建 | 经二级页面编辑，再返回根页执行整表提交 |
| 在通用成员编辑器里任意输入目标 | 从实际名单进入专用详情，以锁定目标保存原因和执行确认 |
| Power Levels 通过首个控件设置 ban | 按 ban 字段名称定位，保留原 wire 字段断言 |

Gallery 白名单仅加 SegmentedControl.vue 和 SwipeRow.vue。两项同时接受相对与别名导入审计，并从真实生产模块图复核传递依赖。

本机验收入口为 `npm run mcr-ia:accept </dev/null`。结果与原始数据留在 `artifacts/mcr-ia/<runId>/`。
