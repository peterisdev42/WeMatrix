# CDP 第五轮专项整改报告

基线为 GitHub `main` 的 `09027b7ac8bba8169f635b9fffa98274d97891d5`，开工时远端、HEAD 与干净工作树一致。依赖锁定为 TDesign Mobile Vue 1.17.2。基线问题在该提交的独立快照中用 Chromium 复现。[第五轮 SPEC](WeMatrix-CDP-Product-Review-Round-5-SPEC.md)

唯一产品评审入口是 [设置 → 调试 → 控件展示](http://127.0.0.1:5192/setting/debug/widgets)。本地服务需要重启时，运行 `npm run dev -- --host 127.0.0.1 --port 5192 --strictPort`。若出现登录页，使用演示服务器 `https://matrix.example`、用户 `@demo`、演示密码 `sample`，再打开评审入口。

## R5-01 · Shared Foundations 与目录

基线 Shared Foundations 展开有 8 项。现在同组只显示 Navbar、List。移除了其余独立 fixture、路由目的地、菜单项及仅供旧主题预览使用的状态。目录的两次逐页遍历各打开 47 个唯一目的地，第四轮为 53 个。全部 canonical 目录入口以浏览器实际读取的路径清单为准。[旧共享组](product-review-round-5-evidence/baseline/directory-shared.png) · [新共享组](product-review-round-5-evidence/directory-390-en-dark/shared-open.png) · [390px 目录清单](product-review-round-5-evidence/directory/390-zh-light.json) · [320px 目录清单](product-review-round-5-evidence/directory/320-en-dark-200.json)

修改位于 `catalog.ts`、`fixtures.ts`、`PlaygroundPage.vue`、覆盖台账生成器与独立目录 oracle。公开运行时继续支持实际操作反馈、编辑绑定、主题与语言、键盘及 Cell 布局。旧用例迁入真实控件流程，按下表归属。

| 退役地址或保留入口 | 归一化后的地址 | 原有行为的验收去向 |
| --- | --- | --- |
| `shared/operation-feedback`、`runtime/error` | `?section=control&control=navigation` | Navigation 操作、禁用与 pending，Text 异步保存、Form 提交，List 首载、刷新、分页反馈 |
| `shared/editing-binding`、`runtime/{binding,commit,cancel,disabled,readonly}` | `?section=control&control=text` | Text、Textarea、Password、Switch、选择器与 Form 的草稿、取消、失败留稿及单次写入 |
| `shared/theme-locale`、`runtime/locale` | 根目录 | 应用设置的 ActionSheet 和语言 Picker，同一路径实际展示中文、英文、明暗主题 |
| `shared/accessibility`、`runtime/{keyboard,swipe-gesture}` | `?section=control&control=swipe-navigation` | SwipeCell、Dialog、Sheet、文本、选择与 Collapse 的键盘等效操作、焦点恢复、禁用拦截 |
| `shared/cell-layout`、`runtime/long-text` | `?section=control&control=readonly` | Information、Text、Avatar、Navigation、SwipeCell 与 Form 的真实布局 |
| `shared/skeleton-layout`、`runtime/skeleton-layout`、`list/{skeleton,loading}` | `?section=list&scenario=remote` | 对应控件初载、远程列表与混合 List |
| `?section=shared` | 根目录并展开 Shared Foundations | 保留共享目录展开入口 |
| `navbar/{default,text-action,icon-action,disabled,pending,pending-failure,overflow-title}` | `?section=navbar` | 旧合法模式初始化一次当前页配置 |
| `?section=navbar&scenario=invalid` | `?section=navbar` | 默认 Navbar |
| `?section=navbar`、`?section=list` | 原入口 | Shared Foundations 的两个产品入口 |
| `?section=list&scenario={search,static,grouped,remote,paginated,manual-pagination,mixed,multiple-data-sources,empty,initial-error,pagination-error,retry,refresh}` | 原入口 | List 的保留子场景 |

表中的短地址按原查询参数组合验证。28 个旧地址各记录一次 replace，普通目录导航、浏览器及应用 Back 单独验证。[兼容地址和实际 replace](product-review-round-5-evidence/routes/measurements.json) · [覆盖台账](playground-coverage.md)

## R5-02 · Card 与 Collapse 分隔线

基线暗色的闭合标题 `::after` 实测有 1px bottom border，展开面板还有独立的全宽边缘。整改在共享 `CdpDisclosure.vue` 控制 native pseudo-element，保留展开头部与正文之间的内部线。`WidgetRenderer.vue` 根据实际相邻 Widget 传递 Card 内边界，用 Cell 的 inset 和颜色。共享 `CdpCell.vue` 明确启用默认 border，选择页筛选后由原生末行规则去除底线。Form 继续由 FormItem 管理，Skeleton 显式给最后一行关闭 border。[旧目录暗色](product-review-round-5-evidence/baseline/directory-closed.png) · [新目录暗色](product-review-round-5-evidence/directory-390-en-dark/closed-cards.png) · [暗色实测](product-review-round-5-evidence/directory-390-en-dark/measurements.json)

实际点击和键盘展开、合拢，检查一项、多项、禁用、末行隐藏再恢复。浏览器记录 header、panel 与各行的 pseudo-element。目录另遍历 390px 中文明色、390px 英文暗色、320px 英文暗色 200% 字体 token、430px 中文明色。选择页 3→1→3 时边界随可见行更新，另做 SwipeCell、Form、Skeleton 首载和 loaded 检查。[390px 明色](product-review-round-5-evidence/directory-390-zh-light/closed-cards.png) · [320px 暗色大字](product-review-round-5-evidence/directory-320-en-dark-200/shared-open.png) · [430px 明色](product-review-round-5-evidence/directory-430-zh-light/closed-cards.png) · [详情与后续行](product-review-round-5-evidence/disclosure/expanded-with-next-row.png) · [末行 Collapse](product-review-round-5-evidence/disclosure/last-visible-collapse.png) · [分隔线测量](product-review-round-5-evidence/disclosure/measurements.json) · [选择页筛选](product-review-round-5-evidence/selection/filtered-last-row.png) · [选择页测量](product-review-round-5-evidence/selection/measurements.json)

## R5-03 · 对应控件的真实初载

基线可从独立 Skeleton Layout 或 List Skeleton 进入占位演示。现由 `loading-examples.ts` 将使用真实初载的 31 种 Widget 映射到 28 个 canonical 控件；覆盖台账也列出无需远程初载的原生流程。样例走公开 RemoteBlock、`CdpRemote`、`CdpSkeleton`，首批请求解析后回到原控件。页内 Action Cell 以数据源版本重放，Card 与其相邻内容保持。List Remote 保留五组占位形态，Mixed List 可观察同页不同来源先后加载。[旧占位与加载](product-review-round-5-evidence/baseline/skeleton-waiting.png) · [旧加载结果](product-review-round-5-evidence/baseline/skeleton-loaded.png) · [形态与放置台账](playground-coverage.md)

浏览器在 390px 与 430px 比较 Card、逐行位置、控件高度、Divider、焦点与占位命中。视觉复查发现 Slider 占位轨道比真实轨道短，且真实数值摘要截断。共享 `cell-slider.css` 让占位和 Slider 使用同一 Cell grid 及原生 inset，通用 Cell 的摘要宽度限制排除 Slider。实测单独比较轨道宽、起点、厚度和摘要溢出。

| 实际控件 | 等待 / 加载后 | 几何与状态 |
| --- | --- | --- |
| 只读、长说明、Collapse | [多行等待](product-review-round-5-evidence/loading-1/readonly-multiline-waiting.png) · [多行加载](product-review-round-5-evidence/loading-1/readonly-multiline-loaded.png) · [Collapse 等待](product-review-round-5-evidence/loading-1/readonly-collapse-waiting.png) · [Collapse 加载](product-review-round-5-evidence/loading-1/readonly-collapse-loaded.png) | [第 1 组](product-review-round-5-evidence/loading-1/measurements.json) |
| Avatar、Switch、Textarea | [Avatar 等待](product-review-round-5-evidence/loading-2/avatar-waiting.png) · [Avatar 加载](product-review-round-5-evidence/loading-2/avatar-loaded.png) · [Switch 等待](product-review-round-5-evidence/loading-2/switch-waiting.png) · [Switch 加载](product-review-round-5-evidence/loading-2/switch-loaded.png) | [第 2 组](product-review-round-5-evidence/loading-2/measurements.json) |
| Slider 和选择器 | [Slider 等待](product-review-round-5-evidence/loading-3/slider-waiting.png) · [Slider 加载](product-review-round-5-evidence/loading-3/slider-loaded.png) | [第 3 组](product-review-round-5-evidence/loading-3/measurements.json) |
| Navigation、SwipeCell、ImageUpload | [Swipe 等待](product-review-round-5-evidence/loading-4/swipe-navigation-waiting.png) · [Swipe 加载](product-review-round-5-evidence/loading-4/swipe-navigation-loaded.png) · [图片等待](product-review-round-5-evidence/loading-4/image-upload-waiting.png) · [图片加载](product-review-round-5-evidence/loading-4/image-upload-loaded.png) | [第 4 组](product-review-round-5-evidence/loading-4/measurements.json) |

混合列表用浏览器拦截独立控制两个来源。部分等待时可操作已就绪的静态与远程兄弟块，随后同一个 Card 替换为数据行。首次加载失败后单块重试并恢复，另保留第四轮刷新、分页、空态与陈旧查询数据的回归。[部分等待](product-review-round-5-evidence/mixed-list/one-source-waiting.png) · [加载完成](product-review-round-5-evidence/mixed-list/one-source-loaded.png) · [同实例与重试](product-review-round-5-evidence/mixed-list/measurements.json) · [刷新失败](product-review-round-5-evidence/requests-390/refresh-failure.png) · [刷新恢复](product-review-round-5-evidence/requests-390/refresh-recovered.png) · [请求记录](product-review-round-5-evidence/requests-390/measurements.json)

## R5-04 · 单页实时配置 Navbar

基线七个模式是目录 Cell，每次点击都进入带 scenario 的 URL。现在 `navbar-demo.ts` 用 CDP 文本编辑、ActionSheet 和页内 Reset 配置同一个 Navbar。`CdpNavbar.vue` 的异步操作与当前 action 及页面作用域关联，重置、动作变化或离开会取消等待。`CdpNavbarView.vue` 依据实际两侧宽度约束视觉标题，并为辅助技术保留完整标题。[旧模式菜单](product-review-round-5-evidence/baseline/navbar-menu.png) · [旧 URL 与历史](product-review-round-5-evidence/baseline/measurements.json)

Chromium 实际编辑标题和动作标签，操作七种模式，覆盖原生 ActionSheet、键盘、禁用、重复触发、失败重试、Reset 与离场。切模式期间 URL、history、路由动画计数和 Navbar DOM 身份保持一致。返回只需一次，目录恢复进页前的展开状态和滚动位置。记录了七次有效请求，四次成功、一次网络失败、两次取消。320、390、430px 检查居中、截断以及与两侧按钮的边界。320px 暗色 200% 字体下，配置区沿用原生 Cell 的省略规则，截图可见。[URL、历史、实例、滚动与请求详情](product-review-round-5-evidence/navbar/measurements.json)

[默认](product-review-round-5-evidence/navbar/default.png) · [文字](product-review-round-5-evidence/navbar/text.png) · [图标](product-review-round-5-evidence/navbar/icon.png) · [禁用](product-review-round-5-evidence/navbar/disabled.png) · [等待](product-review-round-5-evidence/navbar/pending.png) · [失败](product-review-round-5-evidence/navbar/failed.png) · [320px 大字](product-review-round-5-evidence/navbar/overflow-320.png) · [390px](product-review-round-5-evidence/navbar/overflow-390.png) · [430px](product-review-round-5-evidence/navbar/overflow-430.png) · [Reset](product-review-round-5-evidence/navbar/reset.png)

## 历史规则回归范围

| 轮次 | 实际用例覆盖 |
| --- | --- |
| 第一轮 | 原生 Card、Cell 描述和徽标、Hero ID、密码/文字 Dialog、Textarea 计数与白底、Sheet 返回、表单错误及单次提交 |
| 第二轮 | push/pop/replace、Checkbox 整行、Radio/ActionSheet、Slider/Rate、Picker/TreeSelect/Cascader、Calendar 跨月、错误持续、禁用、无选项 |
| 第三轮 | Navbar/Reset、分页与局部空态、原生 Search、颜色三模式、上传、独立单/多选、半屏和展开 Form、SwipeCell、Toast/Dialog 作用域 |
| 第四轮 | Segmented 合法位置、真实首载及刷新、分页和查询错误的重试、混合块 Empty、滚动锚点、密码几何和点击命中 |

## 命令、限制与交付

| 检查 | 实际结果 |
| --- | --- |
| 基线 `npm run cdp:test`、`npm run cdp:e2e` | 466 项 CDP 单测、200 项 Chromium 通过 |
| `npm run cdp:test` | 466 项通过 |
| `npm run cdp:check` | 类型与 CDP 架构边界通过 |
| `npm run cdp:docs`、`npm run cdp:docs:check` | 已生成并校验 Widget Catalog 和 Playground 覆盖 |
| `npm run test:unit -- --run` | 应用 769 项通过 |
| `npm run build` | 通过，保留现有的大分块提示 |
| `npm run test:e2e -- e2e/vue.spec.ts --project=chromium --grep 'slides detail pages\|animates the settings Action Sheet\|restores settings scroll'` | 应用导航、设置 ActionSheet 动画与滚动恢复 3 项通过 |
| `npm run cdp:e2e -- --project=chromium --workers=7` | 213 项通过，含第五轮 13 项、前四轮、完整目录与普通设置回归 |
| `git diff --check` | 通过 |

真机、Safari、移动端输入法与系统返回手势、读屏及系统文件选择器仍待人工设备验收。当前触摸和 200% 字号证据来自 Chromium 模拟。既有的 320px 极端大字密码布局通过第四轮断言回归。基线和本次运行均出现旧文件示例的一条中文翻译警告（`playground.the-local-save-fails-once-choose-the-file-again-to-retry`），对应英文兜底仍可见。

候选代码提交为 `693c67e0c822ebb3c8e3cfd2148bc9a8296c651c`，已完成浏览器及构建验收，等待人工产品评审。[最终 CDP 浏览器日志](product-review-round-5-evidence/runs/release-e2e.txt) · [应用导航日志](product-review-round-5-evidence/runs/release-app-e2e.txt) · [基线浏览器日志](product-review-round-5-evidence/runs/base-e2e.txt)
