# WeMatrix Widget System

从「我 → 调试 → 控件展示」进入 Gallery。页面使用项目现有的 AppCell、AppIcon 和 SettingsGroup，按信息、输入、选择、日期时间、媒体、操作与复合控件分组。Gallery 直接挂载 68 个 R1 控件的固定例子。相同交互在多种布局中的重复展示已合并。列表、键值和 JSON 的独立编辑由原有页面返回栈承载。

## 使用方式

通过 `src/widgets/index.ts` 导入 `WidgetRenderer`、类型和适配器。示例与业务宿主用同一渲染入口。Registry 维持 canonical ID、编译期类型、运行时值检查和布局与编辑兼容关系。保留共用编辑生命周期、校验、异步回报和访问限制。Gallery 只为每个例子保存值。上传例子验证本地文件，使用可取消的适配器；业务宿主决定实际上传目的地。

```vue
<template>
    <WidgetRenderer :config="{ ...config, value: enabled }" @intent="handleIntent" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { WidgetRenderer, type WidgetConfig, type WidgetEvent } from '@/widgets'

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

## 原生组件审核

- [68 个 Widget 的原生组件映射](../../scripts/widgets/native-mapping.json)
- [版本适配和组件组合例外](../../scripts/widgets/native-exceptions.json)
- [1.17.2 官方源码、文档及同目录 Demo](https://github.com/Tencent/tdesign-mobile-vue/tree/0b4f11a87117ef032ccb38fde29fcc96b9002d95/src)
- [1.17.2 发布记录](https://github.com/Tencent/tdesign-mobile-vue/releases/tag/1.17.2)

逐项检查安装包的 ES 类型声明、渲染源码、官方 Demo 与实际浏览器行为。保留单独的文件选择，因为它的契约是取得待处理 File，上传控件则使用原生 Upload。范围时间由两组原生 DateTimePicker 提供。Slider 在真实手柄上补充键盘与 ARIA，Picker 在原生选项插槽中补充点选。

## 验收

```sh
npm ci --offline --no-audit --no-fund
npx --no-install playwright install chromium webkit
npm run widgets:accept
npm run widgets:report
```

验收在 macOS 使用 Chromium 桌面和移动配置以及 WebKit 移动配置。Playwright 默认使用 5174。端口被原工作区占用时使用 `WEMATRIX_PLAYWRIGHT_PORT` 指定空闲端口。也可设置 `WEMATRIX_WIDGET_REGRESSION_PORT` 隔离应用回归服务。视觉门禁比较审核后的 Gallery 快照，运行验收时只读。

[整改报告](acceptance.md) 链接完整运行记录。其余证据位于 `artifacts/widgets/`，包括与整改前提交的实际源码补丁、原生映射与例外、真实浏览器附件，以及通过证据校验的 JSON。
