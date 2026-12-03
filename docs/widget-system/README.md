# WeMatrix Widget System

调试入口位于「我 → 调试 → 控件展示」。Gallery 沿用应用的登录与调试访问规则。已登录的演示帐号可以打开主页、分类、控件 Playground 和综合场景。主页也保留原 12 项调试示例的入口，统一指向注册控件或编辑变体。

## 开发入口

应用从 `src/widgets/index.ts` 导入 `WidgetCellGroup`、`WidgetRenderer`、`WidgetConfig`、`WidgetState` 和适配器注入契约。页面持有最后确认的值、读写状态、异步结果和事件处理。控件配置只包含可验证的数据。宿主通过受信任的 TypeScript 接口提供导航、选项查询、文件上传和扩展确认。

```vue
<template>
    <WidgetCellGroup>
        <WidgetRenderer :config="{ ...config, value: enabled }" @intent="handleIntent" />
    </WidgetCellGroup>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { WidgetCellGroup, WidgetRenderer, type WidgetConfig, type WidgetEvent } from '@/widgets'

const enabled = ref(false)
const config = {
    widget: 'switch',
    id: 'preview-enabled',
    label: 'Enable preview',
    combo: { layout: 'cell', editor: 'inline' },
    props: {},
    intent: 'immediate',
} satisfies WidgetConfig<'switch'>

function handleIntent(event: WidgetEvent) {
    if (event.type === 'commit' && typeof event.value === 'boolean') enabled.value = event.value
}
</script>
```

- `core/registry.ts` 定义 canonical ID、值和属性契约、默认工厂、兼容 tuple、同义词、状态能力和界面入口。Core 保持框架无关。运行时使用 `isWidgetConfig` 验证外部 DTO。
- `components/WidgetRenderer.vue` 编排 Cell、值摘要、动作、编辑请求、草稿以及提交事件。 `EditorHost.vue` 负责弹层、焦点、Esc 和交互控件。独立编辑的 request ID 由 Gallery 路由适配器传入查询参数，从当前不可复用的编辑会话生命周期获得。
- `implementations/` 包含各控件家族，组件利用 TDesign 的公开入口。通过 `WidgetField` 根据 Registry 调用控件实现。
- `gallery/` 持有示例 DTO、异步模拟与基础设施案例。Mock 读写通过可取消任务完成。系统返回、配置重置和卸载回收任务与临时 URL。
- `scripts/widgets/baseline/requirements.json` 独立记录 SPEC 1.0 的 68 个 R1 ID、145 个 tuple 与 R2/D 处置。Registry 的默认项和候选项分别与其核对。动作的 Cell 变体使用行，展开变体使用普通或图标按钮。图片上传的 single/gallery 均覆盖各适用编辑呈现。
- 使用项目统一的 TDesign 卡片、主题色与 15px 卡片圆角 token。可交互 Cell 有单独的行焦点。信息、输入和内嵌控件使用各自的语义。

## 编辑与值

- 宿主保存值。弹层确认前只发出 `draft`，取消和返回丢弃草稿。即时编辑、确认、表单草稿提交、失焦、防抖、手动保存和无提交分别由控件生命周期或 Mock 宿主触发。
- 文件原始对象仅用于临时选择或交给上传适配器。Inspector 只保留文件元数据。图片浏览只接受安全的 HTTP(S) URL，上传本地预览限制到常用栅格图片 MIME。预览使用的 Object URL 在移除、重置和卸载时释放。
- 数字与 UI 输入文本分开。值比较对标量使用 `Object.is`，对数组按顺序比较，对记录按键比较，File 对象按引用比较。时刻使用带明确 offset 的 ISO 字符串。日期、月份和当天时间分别保留其本地语义；跨日时间范围需要显式开启。
- 单选与多选使用不同值类型。既有未知枚举可显示，通过选项 ID 校验后才可提交。文本格式的 Matrix 协议语义留给未来业务适配器。
- 已注册的 `sample.counter` 是自定义组件示例。增加自定义项须先增加静态信任清单及其契约，再接对应实现。JSON 配置只读数据。
- 将用户可编辑的敏感数据通过 Registry 脱敏。Gallery 只使用合成数据。密码、秘密、Blob URL 和 File 内容不属于可分享的 DTO 或事件日志。

## 增加 Widget 或升级 TDesign

1. 在需求台账明确记录 ID、适用 tuple、输入/显示契约、状态和事件。记录不适用项的原因。
2. 在 Registry 注册守卫、工厂、实现分组和别名。确保 props 和组合支持类型推导，运行时守卫拒绝未知属性和非法组合。
3. 为该 ID 增加中英文名称、合法初始值、边界与非法夹具、主要互动驱动以及相关状态。通过真实 Renderer 覆盖所有适用 tuple。
4. 运行库存检查并对照公开 API。库存覆盖顶层类型入口、组件、插件、别名以及工具。以显式的 `mapping-policy.json` 审核每个公开值。
5. TDesign 升级时先运行 `npm run widgets:inventory` 查看候选与 diff。审核组件、事件、参数、声明哈希和浏览器运行探针后单独更新 `baseline/tdesign-reviewed.json`。普通检查和验收不更新审核基线。
6. 运行完整验收。如果首次引入视觉场景，先运行 DOM、主题和几何断言，再显式生成缺失的快照候选。审核候选后用只读的 Playwright 配置复验。

TDesign Picker 的键盘和桌面替代使用公开的按钮与选项 ID，避免依赖内部 DOM 或合成触摸事件。Calendar 和日期时间滚轮同时保留可键盘输入的值。级联使用 RadioGroup 组合，保留路径语义。上传由可取消适配器负责，请求与预览资源在 Widget 边界内管理。映射清单同时记录这些组件的可用上游 API，组合实现可能只取其中一部分。

## 本机运行验收

```sh
npm ci --offline --no-audit --no-fund
npx --no-install playwright install chromium webkit
npm run widgets:inventory
npm run widgets:check
npm run widgets:test
npm run widgets:e2e
npm run widgets:audit
npm run widgets:accept
npm run widgets:report
```

默认开发端口为 5174。独立工作树可设置 `WEMATRIX_PLAYWRIGHT_PORT` 使用空闲端口。验收只使用锁定版本的 Chromium 桌面与移动配置、WebKit 移动配置，应用回归运行 Chromium 与 WebKit。所有浏览器以无头模式运行。可用 `PLAYWRIGHT_BROWSERS_PATH` 指定独立缓存目录。

摘要见 [验收报告](acceptance.md)。实际日志、测试及浏览器证据保存在 `artifacts/widgets/`。 `widgets:report` 只读取并校验已落盘的运行记录和哈希。

### 首批视觉基线

`e2e/widget-snapshots/` 的 72 张快照覆盖九个代表场景、三项窄屏场景、两种主题和三类浏览器配置。创建初次候选时先断言主题、目标组件挂载和容器边界。审核截图发现滚轮内部有重复工具栏，改用已安装版本公开的标题插槽与按钮配置。保留其他快照并比较现有基线，只为改正后的新滚轮场景单独补建最初基线。日常验收将 `updateSnapshots` 固定为 `none`，失败会输出差异和对应的实际图像。
