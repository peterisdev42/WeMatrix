# CDP 交互状态基线

> Historical reference. The [unified CDP UI Composition and Playground Demo SPEC](CDP-UI-Composition-and-Playground-Demo-SPEC.md) governs current composition and Playground acceptance. The original material is retained below.


本地和远端 main 均为 054d141b96256b848dde244bfa9e722be16cef27，初始工作树干净。macOS arm64、Node 26.15.0、npm 11.21.3、TDesign Mobile Vue 1.17.2。基线架构、生成文档和 357 项 CDP 单测通过。头像专项 Chromium 复现像素差。 [运行日志](../../artifacts/cdp/interactive-state/baseline)

7 类、32 个家族、51 个 Widget 和 24 个 FormField。实例 ID 从基线实际组装的 PageConfig 枚举。现有 Registry 状态逐项见 [Widget Catalog](widget-catalog.md) 和 [机器快照](../../artifacts/cdp/interactive-state/baseline/inventory.json)。

## Widget

| 分类 / 家族 | kind | 真实组合 / 提交 | 适用能力 | 基线实例 | 缺口 | 基线自动化 |
|---|---|---|---|---|---|---|
| information / read-only | readonly | Cell + note · none | empty, populated, long | cdp-readonly | empty and long variant | matrix-display.spec.ts |
| information / read-only | readonly-multiline | Cell + description · none | empty, populated, long | cdp-readonly-multiline | empty variant | matrix-display.spec.ts |
| information / read-only | readonly-collapse | Collapse + CollapsePanel + native header Cell · none | empty, populated, long, expanded, collapsed, disabled | cdp-readonly-collapse, cdp-readonly-collapse-structured | empty, long and live disabled | page.spec.ts |
| information / copy-text | copy-text | Cell + note + copy Icon · action | empty, populated, disabled, pending, success, error, retry | cdp-copy-text | family adapter error and retry | matrix-actions.spec.ts |
| information / secret | secret | Cell + masked note + visibility Icon · toggle-view | empty, concealed, revealed, remount, disabled | cdp-secret, cdp-secret-empty | live disabled | Chromium secret and disabled probe |
| information / status | status | Cell + Badge + status text · none | neutral, success, warning, error tones | cdp-status-neutral, cdp-status, cdp-status-warning, cdp-status-error | variant controller | playground.spec.ts |
| information / tag | tag | Cell + Tag (note or label) · none | themes, single, multiple, note and label placements | cdp-tag, cdp-tag-label | variant controller | Chromium Tag layouts |
| information / avatar | avatar | Cell + Avatar (left or right) · none | image, absent source, fallback, loading, error | cdp-avatar, cdp-avatar-right | broken image fallback, native loading, 3 px alignment | Chromium Avatar baseline |
| input-controls / input | text | Cell → Dialog + Input · confirm | empty, populated, disabled, readonly, invalid, pending, success, error, retry, cancel | cdp-text, cdp-text-with-editor-description | family availability and async states | Chromium Input and shared write failure |
| input-controls / input | password | Cell → Dialog + Input(type=password) · confirm | empty, populated, disabled, readonly, invalid, pending, success, error, retry, cancel | cdp-password | empty, validation and async states | Chromium password cancel, bindings.spec.ts |
| input-controls / input | number | Cell → Dialog + Input(type=number) · confirm | empty, populated, disabled, readonly, invalid, pending, success, error, retry, cancel, bounds | cdp-number-empty, cdp-number | availability and persistence | editor-interactions.spec.ts and Chromium bounds |
| input-controls / textarea | textarea | Cell → resizable bottom Popup + Textarea · confirm | empty, populated, max length, disabled, readonly, invalid, pending, success, error, retry, cancel | cdp-textarea, cdp-textarea-empty | availability, validation, and async | editor-interactions.spec.ts and Chromium sheet |
| input-controls / stepper | stepper | Cell + Stepper · change | min, normal, max, disabled, persisted async | cdp-stepper, cdp-stepper-disabled | persistent states and explicit bounds evidence | editor-interactions.spec.ts, bindings.spec.ts |
| input-controls / switch | switch | Cell + Switch · change | on, off, disabled, readonly, pending, success, error, rollback, retry | cdp-switch, cdp-switch-off, cdp-switch-disabled | readonly and async family demo | page.spec.ts and Chromium Switch modes |
| input-controls / checkbox | checkbox | Cell + Checkbox · change | unchecked, checked, disabled, readonly, persisted async | cdp-checkbox, cdp-checkbox-checked, cdp-checkbox-disabled | readonly and persistence | Chromium Checkbox modes, bindings.spec.ts |
| input-controls / checkbox | checkbox-group | Cell → Popup + CheckboxGroup + Checkbox + Buttons · confirm | empty, checked, partial group, disabled option/control, readonly, persisted async, cancel | cdp-checkbox-group, cdp-checkbox-group-multiple | disabled control, readonly, async | Chromium group options |
| input-controls / radio | radio-group | Cell → Popup + RadioGroup + Radio + Buttons · confirm | unselected, selected, disabled option/control, readonly, persisted async, cancel | cdp-radio-group | unselected, disabled, readonly, async | editor-interactions.spec.ts and page.spec.ts |
| input-controls / segmented | segmented | Cell + Segmented below content · change | meaningful selections, disabled option/control | cdp-segmented, cdp-segmented-disabled | controller; native prop has no overflow mode | editor-interactions.spec.ts |
| input-controls / slider | slider | Cell + Slider below content · drag-end | bounds, step, disabled, single value, drag | cdp-slider, cdp-slider-step, cdp-slider-disabled | explicit boundary proof | Chromium Slider release |
| input-controls / slider | range-slider | Cell + Slider(range) below content · drag-end | both endpoints, ordered bounds, step, disabled | cdp-range-slider | disabled and stepped range | Chromium release and editor-interactions.spec.ts |
| input-controls / rate | rate | Cell + Rate · change | zero, full, half if enabled, disabled, readonly | cdp-rate, cdp-rate-half, cdp-rate-disabled | zero, full and readonly | Chromium half stars |
| selectors / action-sheet | action-sheet | Cell → ActionSheet · select | open, normal, selected, disabled option, cancel | cdp-action-sheet | option exploration controller | editor-interactions.spec.ts and Chromium ActionSheet |
| selectors / action-sheet | action-menu | Cell → ActionSheet · select | open, normal, disabled, destructive, cancel, pending, success, error, retry | cdp-action-menu | disabled, destructive and deferred command | matrix-actions.spec.ts |
| selectors / picker | picker | Cell → Popup(bottom) + Picker · confirm | placeholder, selected, disabled option/control, cancel, persisted async | cdp-picker, cdp-picker-multiple | placeholder, disabled control and async lifecycle | Chromium picker spinner and column tests |
| selectors / picker | duration | Cell → Popup(bottom) + Picker(amount and unit) · confirm | placeholder, selected, disabled, cancel, persisted async | cdp-duration | placeholder, disabled and async | Chromium duration conversion |
| selectors / cascader | cascader | Cell → Cascader · confirm | unselected, selected path, empty result, disabled node/control, cancel | cdp-cascader, cdp-cascader-empty | empty-result and disabled proof | editor-interactions.spec.ts |
| selectors / tree-select | tree-select | Cell → Popup + TreeSelect + Buttons · confirm | unselected, selected path, empty result, disabled node/control, cancel | cdp-tree-select | empty and disabled controller | editor-interactions.spec.ts |
| selectors / calendar | calendar | Cell → Calendar(single) · confirm | no date, selected, disabled dates, bounds, cancel | cdp-calendar | no-date contract conflict and cancel proof | Chromium Calendar keyboard |
| selectors / calendar | date-range | Cell → Calendar(range) · confirm | no range, selected, disabled dates, bounds, cancel | cdp-date-range | empty contract conflict and cancel proof | Chromium range endpoints |
| selectors / datetime-picker | date-picker | Cell → Popup(bottom) + DateTimePicker(date) · confirm | initial, selected, bounds, cancel | cdp-date-picker | controller | Chromium native date picker |
| selectors / datetime-picker | time-picker | Cell → Popup(bottom) + DateTimePicker(time) · confirm | initial, selected, natural bounds, cancel | cdp-time-picker | controller; only natural bounds approved | Chromium 00:00 and 23:59 |
| selectors / datetime-picker | datetime-picker | Cell → Popup(bottom) + DateTimePicker(datetime) · confirm | initial, selected, bounds, cancel | cdp-datetime-picker | controller | Chromium native time modes |
| selectors / color-picker | color-picker | Cell → Popup + ColorPicker + Buttons · confirm | initial, selected, preset, cancel | cdp-color-picker, cdp-color-picker-swatches | controller | Chromium native palette |
| file-media / file-picker | file-picker | Cell → HTML file input · choose-file | empty, selected, disabled, type rejection, pending, success, error, retry, cancel | cdp-file-picker | real accept validation and persistence | Chromium native chooser, bindings.spec.ts |
| file-media / upload | file-upload | Cell → Popup + Upload + Buttons · confirm | empty, selected, disabled, type-size-count, pending, success, error, retry, cancel/remove | cdp-file-upload | type validation and deferred upload | Chromium staging and native editor test |
| file-media / upload | image-upload | Cell → Popup + Upload + ImageViewer + Buttons · confirm | empty, selected, multiple, preview, disabled, constraints, pending, success, error, retry, cancel/remove | cdp-image-upload | deferred upload and retry | Chromium ImageViewer |
| file-media / upload | avatar-upload | Cell + Avatar → Popup + Upload + Buttons · confirm | empty, selected, preview, disabled, constraints, pending, success, error, retry, cancel/remove | cdp-avatar-upload, cdp-avatar-upload-right | deferred upload and retry | Chromium type rejection and Blob disposal |
| navigation-actions / navigation | navigation | Cell(arrow) + Router adapter; Home account retains native Avatar · action | enabled, disabled, unavailable where detectable, Promise pending/error | cdp-navigation | availability and deferred adapter | matrix-actions.spec.ts |
| navigation-actions / external-link | external-link | Cell + external-link Icon · action | enabled, disabled, unavailable where detectable, adapter failure | cdp-external-link, cdp-external-link-error | disabled and deferred adapter | matrix-actions.spec.ts and Chromium same-origin mock |
| navigation-actions / action | action | Cell + action label · action | enabled, disabled, unavailable, pending, success, error, retry | cdp-action, cdp-action-labeled | family lifecycle | matrix-actions.spec.ts and shared Operation Feedback |
| navigation-actions / confirm-action | confirm-action | Cell → Dialog · confirm | enabled, disabled, pending, success, error, retry, cancel | cdp-confirm-action | family lifecycle | matrix-actions.spec.ts |
| navigation-actions / confirm-action | danger-action | Cell(danger) → Dialog(danger confirm) · confirm | enabled, disabled, danger confirmation, pending, success, error, retry, cancel | cdp-danger-action | family lifecycle | matrix-actions.spec.ts |
| navigation-actions / download | download | Cell + download Icon · action | enabled, unavailable, pending, success, error, retry | cdp-download | availability and lifecycle | matrix-actions.spec.ts |
| navigation-actions / share | share | Cell + share Icon · action | enabled, unavailable, pending, success, error, retry | cdp-share | async and recovery | matrix-actions.spec.ts and Chromium share |
| swipe / swipe-cell | swipe-navigation | SwipeCell + navigation Cell + right Buttons · action | closed, right, multiple actions, disabled action, pending, success, error, retry, keyboard | cdp-swipe-navigation | disabled action and deferred command | matrix-actions.spec.ts and Chromium swipe |
| swipe / swipe-cell | swipe-avatar | SwipeCell + Cell(arrow) + Avatar + right Buttons · action | closed, right, multiple actions, disabled action, pending, success, error, retry, keyboard | cdp-swipe-avatar, cdp-swipe-avatar-right | disabled action, deferred command and loaded image layout | matrix-actions.spec.ts and Chromium swipe |
| swipe / swipe-cell | swipe-status | SwipeCell + status Cell + right Buttons · action | closed, right, multiple actions, disabled action, pending, success, error, retry, keyboard, tones | cdp-swipe-status-neutral, cdp-swipe-status, cdp-swipe-status-warning, cdp-swipe-status-error | disabled action and deferred command | matrix-actions.spec.ts and Chromium swipe |
| swipe / swipe-cell | swipe-action | SwipeCell + action Cell + right Buttons · action | closed, right, multiple actions, disabled action, pending, success, error, retry, keyboard | cdp-swipe-action | disabled action and deferred command | matrix-actions.spec.ts and Chromium swipe |
| swipe / swipe-cell | swipe-form-page | SwipeCell + form-page Cell + right Buttons · form-submit | right swipe operations plus Form Page states | cdp-swipe-form-page | disabled swipe option and deferred form submit | matrix-actions.spec.ts and Chromium form routes |
| forms / form-entry | form-dialog | Cell → Dialog + Form + FormItem · form-submit | pristine, dirty, invalid, submitting, success, error, retry, canceled, readonly/disabled fields | cdp-form-dialog | deferred dialog and distinct field availability | page.spec.ts compact dialog |
| forms / form-entry | form-page | Cell → CDP page + Form + FormItem · form-submit | pristine, dirty, invalid, submitting, success, error, retry, back guard, readonly/disabled fields | cdp-form-page | family controller and distinct field availability | Chromium validation and dirty back |

## FormField

每种字段在原生 FormItem 内展示。可编辑字段适用正常、disabled、readonly、提交锁和已配置规则的错误状态。字段只修改本地草稿。pending、重试和失败归表单提交。基线分组实例通过现有 grouped E2E 和 page.spec.ts，字段级异常演示和可用性语义仍待补齐。

| 分组 | kind | 生产组合 | 可达实例 | 专有适用项 |
|---|---|---|---|---|
| fields-input | text | Input | text | empty, required, input length and format |
| fields-input | password | Input(type=password) | password | empty, masked input and length |
| fields-input | number | Input(type=number) | number | null, format, minimum and maximum |
| fields-input | textarea | Textarea | textarea | empty, multiline, length and format |
| fields-input | stepper | Stepper | stepper | bounds and step |
| fields-direct | switch | Switch | switch | on and off |
| fields-direct | checkbox | Checkbox | checkbox | checked and unchecked |
| fields-direct | radio-group | RadioGroup + Radio | radio-group | unselected, selected and disabled option |
| fields-direct | checkbox-group | CheckboxGroup + Checkbox | checkbox-group | empty, partial and disabled option |
| fields-direct | segmented | Segmented | segmented | different selections and disabled option |
| fields-direct | slider | Slider | slider | value, bounds and step |
| fields-direct | range-slider | Slider(range) | range-slider | ordered endpoints, bounds and step |
| fields-direct | rate | Rate | rate, half-rate | zero stars, whole and half steps, upper limit |
| fields-selectors | picker | Arrow → Popup(bottom) + Picker | picker, multi-picker | placeholder, single and multi columns, confirm and cancel |
| fields-selectors | cascader | Arrow → Cascader | cascader | empty result, path, disabled node and cancel |
| fields-selectors | tree-select | Arrow → Popup + TreeSelect + Buttons | tree-select | empty result, path, disabled node and cancel |
| fields-selectors | calendar | Arrow → Calendar(single) | calendar | selection, bounds, disabled dates and cancel |
| fields-selectors | date-range | Arrow → Calendar(range) | date-range | both endpoints, bounds, disabled dates and cancel |
| fields-selectors | date-picker | Arrow → Popup(bottom) + DateTimePicker(date) | date-picker | initial date, configured bounds and cancel |
| fields-selectors | time-picker | Arrow → Popup(bottom) + DateTimePicker(time) | time-picker | initial time, natural bounds and cancel |
| fields-selectors | datetime-picker | Arrow → Popup(bottom) + DateTimePicker(datetime) | datetime-picker | initial date/time, configured bounds and cancel |
| fields-selectors | color-picker | Arrow → Popup + ColorPicker + Buttons | color-picker | initial, custom, palette and cancel |
| fields-file | upload | Upload(autoUpload=false) | upload | empty, choose and remove, type-size-count rejection |
| fields-file | readonly | Plain text | readonly | present value without write or editor |

## 不适用和契约冲突

- 静态内容没有写入或动作生命周期。直接控件没有可取消的独立草稿。纯位置、图标、描述、主题、Skeleton 与视口是共享状态。Secret 无已批准的复制路径。只有 SwipeCell 需要键盘动作等价入口。生产 SwipeCell 仅注册右侧，左侧属于 N/A。
- FilePicker 单文件无 Upload 预览和大小/数量配置。FileUpload、AvatarUpload 限一份。ImageUpload 和 Form Upload 支持配置多个文件。Browser/Navigation adapter 不接收 AbortSignal，只有运行时可以废弃迟到反馈。图像加载使用 Avatar 应用的原生 Image 路径，和业务写入分开。
- Segmented 的锁定类型仅公开 block、options、value、disabled 等参数，无溢出模式。滑块保留本地演示，网络生命周期只适用于确实持久化的示例。
- Calendar 的空日期存在契约冲突。专项 §5 明确要求 no date，主规范 §5.2 对 calendar 规定 YYYY-MM-DD，对 date-range 规定两端点。WidgetOptions 没有空值类型，Registry 没有 empty 状态。TDesign Calendar 可以省略 value。CdpSelector.parseDate 会将空字符串解析为 undefined，但空字符串不属于当前约定的日期值。维护者在基线调查后批准单日空字符串和双空端点，确认只提交有效日期。该决定仅更新后续实施契约。
- RadioGroup 使用 Scalar，未知值由主规范要求保持不变并显示未识别状态。可以验证原生初始无 checked 和选中合法选项，但不能静默改写未知业务值。纯时间按已获批 00:00–23:59 自然边界。

## 生产缺口与原生依据

- CdpCell 的 busy 只影响 ARIA 和交互，很多未解决的写入或动作没有可见 Loading。锁定版具备原生 Loading。CdpWidgetRow 合并 readonly 与 disabled，CdpFormField 合并 readonly、disabled 和 pending。锁定 Input 和 Textarea 都声明原生 readonly。
- useWidgetModel 仅监听禁用、只读和 ID，没有取消同 ID 更换绑定时的旧操作。useOperation 已有 AbortController 和晚到响应丢弃，可以沿用。
- CdpUploadDialog 声明 error，WidgetRenderer 未传入。锁定 Upload 的 accept 是文件选择过滤，UploadValidateType 只提供大小、数量及上传前行为等标记，不提供文件类型错误。CDP 已有 image-only 守卫，可按既有 accept 配置验证其他类型。
- 锁定 Avatar 提供 imageProps 和 onError。生产未接入错误后的文本回退。原生 badge 的 inline 行盒还导致真图居中偏差 3 CSS px，旧报告和本轮 Chromium 均已复现。新 SPEC §7 允许修正生产表现。

## 计划变更文件

- 规范和报告：docs/cdp/CDP-Interactive-State-Coverage-SPEC.md、CDP-Playground-Refinement-SPEC.md、CDP-Unification-SPEC.md、interactive-state-baseline.md、interactive-state-acceptance-report.md、src/cdp/AGENTS.md、README.md。
- 内部生产表现：src/cdp/widget/CdpCell.vue、CdpWidgetRow.vue、WidgetRenderer.vue、CdpDirectControl.vue、CdpUpload.vue、CdpUploadDialog.vue、CdpTextDialog.vue、CdpSelector.vue、CdpSwipeCell.vue、models.ts、src/cdp/form/CdpForm.vue、CdpFormField.vue 和内部文件类型校验模块。
- Playground：src/cdp/pages/playground/fixtures.ts、family-demos.ts、forms.ts、独立状态 catalog/controller 模块及中英 i18n。保持现有入口、目录和各 Widget 主归属。
- 验证：src/cdp/__tests__/interactive-state-oracle.ts、interactive-state.spec.ts、e2e/cdp-playground.spec.ts、scripts/cdp/docs.mjs、playground-coverage.mjs、生成 playground-coverage.md。保持 Registry、公开配置、Settings 业务和 MCR。
