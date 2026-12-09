# MCR UI 消费端

- 先阅读 [集成文档](../../docs/mcr-ui-integration.md) 和 [MCR 约定](../mcr/AGENTS.md)。
- 从轻量入口使用共享 Registry。组、顺序、展示方式和选项由 Surface 和描述符提供。
- 新增 widget 或值契约时补结构化 UI 绑定、双语键、Mock 转换、独立矩阵和真实操作往返测试。
- 编辑依据服务订阅投影。权限、操作和值在 Mock Service 处复验。短期确认绑定单次提交，不进入账户持久化数据。
- 使用 `npm run mcr-ui:accept </dev/null` 在 macOS 本地执行并保留原始结果。

- 在 `widget-adapter.ts` 投影通用 CellWidget 配置，在 `widget-codecs.ts` 转换组合编辑值。同步复验生产模块图和四 Surface 浏览器往返，联合入口为 `npm run mcr-widget:accept </dev/null`。
