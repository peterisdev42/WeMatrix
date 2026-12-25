# CDP 第一轮产品评审整改

实际基线为 `main` 的 `c59c1d9b12ee097b5f1091502b77b58c81f9bdfe`。锁文件版本为 TDesign Mobile Vue 1.17.2。复审从设置 → 调试 → 控件展示进入。[本轮 SPEC](WeMatrix-CDP-Product-Review-Round-1-SPEC.md) · [目录与覆盖台账](playground-coverage.md) · [Widget Catalog](widget-catalog.md)

| 项 | 整改与浏览器验证 | 直达与原图 |
| --- | --- | --- |
| 1 | 页首说明使用独立原生 Card 和 Desc，距 Navbar 16 px，与业务 Card 同边距。验证了长说明自然换行、缺省及空白说明无卡片。 | [只读文本](http://127.0.0.1:5174/setting/debug/widgets?section=control&control=readonly) · [默认](product-review-round-1-evidence/readonly.png) · [长说明](product-review-round-1-evidence/long-description.png) · [无说明](product-review-round-1-evidence/no-description.png) |
| 2 | 隐藏和显露时，Label、摘要、眼睛中心均为 y=191 px。空值无掩码，禁用无眼睛，行高一致。 | [隐私文本](http://127.0.0.1:5174/setting/debug/widgets?section=control&control=secret) · [隐藏及禁用](product-review-round-1-evidence/secret-concealed.png) · [显露](product-review-round-1-evidence/secret-revealed.png) |
| 3 | 三种会话的尾部 Badge 仍有状态文字。新设备仅显示警示点，读屏名称为「待审核」。 | [状态](http://127.0.0.1:5174/setting/debug/widgets?section=control&control=status) · [原图](product-review-round-1-evidence/status.png) |
| 4 | 核对 0、1、99、100 的实际徽标及 1→0→100 时的头像和 Label 矩形。已有 `showZero` 配置仍能解析。 | [头像](http://127.0.0.1:5174/setting/debug/widgets?section=control&control=avatar) · [原图](product-review-round-1-evidence/avatar-counts.png) |
| 5 | 两处 Hero 的头像均为 52×52 px，Label 16 px，Desc 14 px。320、390、430 px 均能完整读取长 ID。逐个点击头像、昵称、ID、Arrow，每次新增一个 SPA 历史条目。只读卡无 Arrow，坏图回退为首字母。 | [账户资料](http://127.0.0.1:5174/setting/debug/widgets?section=workflow&scenario=account-details) · [设置首页](product-review-round-1-evidence/settings-hero.png) · [三种示例](product-review-round-1-evidence/playground-hero.png) |
| 6 | 单字段说明与原生 FormItem 错误分开。普通字号下实测标题 18/26 px，正文、输入和 footer 16/24 px，与原生对照一致。另在默认和 200% 文本尺寸下，对照单字段文本、数字、密码、FormDialog、普通及危险确认、头像与标签详情。失败留稿，无重复 Toast。等待时仅确认按钮加载，按钮矩形和背景摘要稳定。 | [原生对照](product-review-round-1-evidence/dialog-native.png) · [字段错误](product-review-round-1-evidence/dialog-failure.png) · [等待](product-review-round-1-evidence/dialog-waiting.png) · [200% 原生](product-review-round-1-evidence/dialog-native-200.png) · [200% Form](product-review-round-1-evidence/dialog-form-200.png) · [200% 危险确认](product-review-round-1-evidence/dialog-danger-200.png) |
| 7 | Cell 及其导航链接的焦点反馈使用背景色。浏览器验证键盘打开、Tab 循环、Esc 关闭还焦和普通 Cell 的 `outline-style: none`，输入与独立按钮的键盘反馈继续生效。 | [还焦原图](product-review-round-1-evidence/dialog-return-focus.png) · [键盘回归](../../e2e/cdp-reference/cdp-reference-phase4.spec.ts) |
| 8 | 320、390、430 px 下，收起的真实 textarea 分别为 288×504、358×504、398×504 px，展开后高度均为 715 px。覆盖 150/200、200/200、普通输入、粘贴和模拟组合输入。不限字数模式无指示器。 | [多行文本](http://127.0.0.1:5174/setting/debug/widgets?section=control&control=textarea) · [150/200](product-review-round-1-evidence/sheet-150.png) · [展开](product-review-round-1-evidence/sheet-200-expanded.png) · [不限字数](product-review-round-1-evidence/sheet-unlimited.png) · [320 px 暗色大字](product-review-round-1-evidence/sheet-320-en-dark-200.png) |
| 9 | 「修改昵称」从目录移除。文本 Widget 详情覆盖有无说明、必填、长值校验、取消、失败重试和权限撤销。旧地址跳转到该详情。 | [文本输入](http://127.0.0.1:5174/setting/debug/widgets?section=control&control=text) · [旧书签](http://127.0.0.1:5174/setting/debug/widgets?section=workflow&scenario=edit-nickname) |
| 10 | 「注册资料」在表单入口，Navbar 为「注册」或 Register。无效数字原生报错且零请求。验证了等待防重、网络 Toast、字段拒绝、业务 Dialog、成功和草稿保护。模拟请求仅记录昵称及人数上限。 | [注册资料](http://127.0.0.1:5174/setting/debug/widgets?section=workflow&scenario=registration-details) · [无效数字](product-review-round-1-evidence/registration-invalid.png) · [等待](product-review-round-1-evidence/registration-waiting.png) · [网络失败](product-review-round-1-evidence/registration-network.png) · [英文与草稿保护](product-review-round-1-evidence/registration-en-dark.png) |
| 11 | 「编辑房间简介」从目录移除，旧地址跳到多行文本 Widget。Widget 确认即写入，Form Field 子 Sheet 确认只更新外层草稿。验证浏览器返回、取消、失败留稿和重试从各自入口生效。 | [旧书签](http://127.0.0.1:5174/setting/debug/widgets?section=workflow&scenario=edit-description) · [Textarea Form Field](http://127.0.0.1:5174/setting/debug/widgets?section=field&control=textarea) · [Form Field 原图](product-review-round-1-evidence/textarea-field-320-en-dark-200.png) |

共享实现见 [CdpList](../../src/cdp/list/CdpList.vue)、[CdpCell](../../src/cdp/widget/CdpCell.vue)、[Widget 行](../../src/cdp/widget/CdpWidgetRow.vue)、[Dialog](../../src/cdp/components/CdpAccessibleDialog.vue)、[单字段编辑](../../src/cdp/widget/CdpTextDialog.vue)、[Sheet](../../src/cdp/widget/CdpSheet.vue)、[Textarea FormItem](../../src/cdp/widget/CdpTextareaForm.vue)、[Form](../../src/cdp/form/CdpForm.vue)及[注册资料](../../src/cdp/pages/playground/workflows/InputSample.vue)。浏览器检查集中在[本轮专项](../../e2e/cdp-reference/cdp-product-review-round-1.spec.ts)和迁移后的 [R02、R06](../../e2e/cdp-reference/cdp-reference-samples.spec.ts)。

## 验证环境

浏览器使用 Chromium，主视口为 390×844 CSS px。布局回归覆盖 320、430 px，以及英文、暗色、200% 文本 Token。没有使用实体设备验证软键盘、触屏拖动和系统输入法。粘贴和组合输入使用浏览器事件模拟。

[Cell 测量](product-review-round-1-evidence/cell-measurements.json) · Hero 与 Sheet 测量 [320 px](product-review-round-1-evidence/geometry-320.json)、[390 px](product-review-round-1-evidence/geometry-390.json)、[430 px](product-review-round-1-evidence/geometry-430.json) · [200% Dialog 字号对照](product-review-round-1-evidence/dialog-typography-200.json)

## 最终运行结果

| 命令 | 结果 |
| --- | --- |
| `npm run cdp:test` | 463 项通过 |
| `npm run cdp:e2e -- --workers=6` | 165 项通过，包含本轮新增的 7 项浏览器验收 |
| `npm run cdp:check` | 类型与依赖边界检查通过 |
| `npm run cdp:docs`、`npm run cdp:docs:check` | Widget Catalog 和覆盖台账已重生成并校验通过 |
| `npm run test:unit -- --run` | 766 项通过，包含 CDP 单测 |
| `npm run build` | 构建与应用类型检查通过，Vite 输出大分块提示 |
| `git diff --check` | 通过 |

基线的三条 Card 布局测试全部通过，并复现了最终运行也出现的 Chromium ResizeObserver 通知。前期回归发现 Sheet 的 Form 背景和触屏按压效果会遮住 Card 边界，修复后 B02–B04 单独重跑及全量回归均通过。

本地开发服务已启动，产品负责人可从[原控件展示入口](http://127.0.0.1:5174/setting/debug/widgets)进行第二批人工复审。
