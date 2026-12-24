# 逐能力路径

所有查询均相对于 `/setting/debug/widgets`。目录截图证明入口和初始渲染。交互状态按[现有断言](../playground-coverage.md)与[流程测试](migrated-tests.md)核对。

| 来源 | 正式查询 | 分组与用法 | 本轮证据 |
|---|---|---|---|
| W01 · readonly | `?section=control&control=readonly` | Default · Empty · Long text | [390 浅色原图](directory/390-zh-light/readonly.png) · [320 大字原图](directory/320-en-dark-200/readonly.png) |
| W02 · readonly-multiline | `?section=control&control=readonly-multiline` | Default · Empty · Long text | [390 浅色原图](directory/390-zh-light/readonly-multiline.png) · [320 大字原图](directory/320-en-dark-200/readonly-multiline.png) |
| W03 · readonly-collapse | `?section=control&control=readonly-collapse` | Collapsed · Expanded · Disabled | [390 浅色原图](directory/390-zh-light/readonly-collapse.png) · [320 大字原图](directory/320-en-dark-200/readonly-collapse.png) |
| W04 · copy-text | `?section=control&control=copy-text` | Available · Empty · Disabled · Failure | [390 浅色原图](directory/390-zh-light/copy-text.png) · [320 大字原图](directory/320-en-dark-200/copy-text.png) |
| W05 · secret | `?section=control&control=secret` | Concealed · Empty · Disabled | [390 浅色原图](directory/390-zh-light/secret.png) · [320 大字原图](directory/320-en-dark-200/secret.png) |
| W06 · status | `?section=control&control=status` | Trailing badge · Inline badge | [390 浅色原图](directory/390-zh-light/status.png) · [320 大字原图](directory/320-en-dark-200/status.png) |
| W07 · tag | `?section=control&control=tag` | Trailing · Inline | [390 浅色原图](directory/390-zh-light/tag.png) · [320 大字原图](directory/320-en-dark-200/tag.png) |
| W08 · avatar | `?section=control&control=avatar` | Image · Fallback · Avatar badge | [390 浅色原图](directory/390-zh-light/avatar.png) · [320 大字原图](directory/320-en-dark-200/avatar.png) |
| W09 · text | `?section=control&control=text` | Default · Empty · Validation · Disabled · Read-only · Failure and retry | [390 浅色原图](directory/390-zh-light/text.png) · [320 大字原图](directory/320-en-dark-200/text.png) |
| W10 · textarea | `?section=control&control=textarea` | Default · Empty · Character limit · Disabled · Read-only | [390 浅色原图](directory/390-zh-light/textarea.png) · [320 大字原图](directory/320-en-dark-200/textarea.png) |
| W11 · password | `?section=control&control=password` | Reveal permitted · Reveal prohibited · Validation · Disabled · Read-only | [390 浅色原图](directory/390-zh-light/password.png) · [320 大字原图](directory/320-en-dark-200/password.png) |
| W12 · number | `?section=control&control=number` | Default · Empty · Bounds · Disabled · Read-only | [390 浅色原图](directory/390-zh-light/number.png) · [320 大字原图](directory/320-en-dark-200/number.png) |
| W13 · stepper | `?section=control&control=stepper` | Default · Boundary values · Step · Disabled | [390 浅色原图](directory/390-zh-light/stepper.png) · [320 大字原图](directory/320-en-dark-200/stepper.png) |
| W14 · switch | `?section=control&control=switch` | Basic switches · Switch with a description · Loading switches · Disabled · Read-only · Save failure and retry | [390 浅色原图](directory/390-zh-light/switch.png) · [320 大字原图](directory/320-en-dark-200/switch.png) |
| W15 · checkbox | `?section=control&control=checkbox` | Default · With description · Disabled · Read-only | [390 浅色原图](directory/390-zh-light/checkbox.png) · [320 大字原图](directory/320-en-dark-200/checkbox.png) |
| W16 · radio-group | `?section=control&control=radio-group` | Default · Unselected · Disabled group | [390 浅色原图](directory/390-zh-light/radio-group.png) · [320 大字原图](directory/320-en-dark-200/radio-group.png) |
| W17 · checkbox-group | `?section=control&control=checkbox-group` | Partial selection · Empty · Multiple selection · Disabled group | [390 浅色原图](directory/390-zh-light/checkbox-group.png) · [320 大字原图](directory/320-en-dark-200/checkbox-group.png) |
| W18 · action-sheet | `?section=control&control=action-sheet` | Selection · Disabled | [390 浅色原图](directory/390-zh-light/action-sheet.png) · [320 大字原图](directory/320-en-dark-200/action-sheet.png) |
| W19 · picker | `?section=control&control=picker` | Single column · Empty · Multiple columns · Disabled | [390 浅色原图](directory/390-zh-light/picker.png) · [320 大字原图](directory/320-en-dark-200/picker.png) |
| W20 · cascader | `?section=control&control=cascader` | Selected path · Unselected · No choices available · Disabled | [390 浅色原图](directory/390-zh-light/cascader.png) · [320 大字原图](directory/320-en-dark-200/cascader.png) |
| W21 · tree-select | `?section=control&control=tree-select` | Selected path · Unselected · No choices available · Disabled | [390 浅色原图](directory/390-zh-light/tree-select.png) · [320 大字原图](directory/320-en-dark-200/tree-select.png) |
| W22 · segmented | `?section=control&control=segmented` | Member status · device and guest results | [390 浅色原图](directory/390-zh-light/segmented.png) · [320 大字原图](directory/320-en-dark-200/segmented.png) |
| W23 · slider | `?section=control&control=slider` | Default · Boundary values · Step · Disabled | [390 浅色原图](directory/390-zh-light/slider.png) · [320 大字原图](directory/320-en-dark-200/slider.png) |
| W24 · range-slider | `?section=control&control=range-slider` | Default · Boundary values · Step · Disabled | [390 浅色原图](directory/390-zh-light/range-slider.png) · [320 大字原图](directory/320-en-dark-200/range-slider.png) |
| W25 · rate | `?section=control&control=rate` | Default · Empty · Half steps · Maximum · Disabled | [390 浅色原图](directory/390-zh-light/rate.png) · [320 大字原图](directory/320-en-dark-200/rate.png) |
| W26 · color-picker | `?section=control&control=color-picker` | Custom color · Presets · Disabled | [390 浅色原图](directory/390-zh-light/color-picker.png) · [320 大字原图](directory/320-en-dark-200/color-picker.png) |
| W27 · calendar | `?section=control&control=calendar` | Selected date · Empty · Date bounds · Read-only | [390 浅色原图](directory/390-zh-light/calendar.png) · [320 大字原图](directory/320-en-dark-200/calendar.png) |
| W28 · date-range | `?section=control&control=date-range` | Selected range · Empty · Date bounds · Disabled | [390 浅色原图](directory/390-zh-light/date-range.png) · [320 大字原图](directory/320-en-dark-200/date-range.png) |
| W29 · date-picker | `?section=control&control=date-picker` | Default · Date bounds · Disabled | [390 浅色原图](directory/390-zh-light/date-picker.png) · [320 大字原图](directory/320-en-dark-200/date-picker.png) |
| W30 · time-picker | `?section=control&control=time-picker` | Default · Time bounds · Disabled | [390 浅色原图](directory/390-zh-light/time-picker.png) · [320 大字原图](directory/320-en-dark-200/time-picker.png) |
| W31 · datetime-picker | `?section=control&control=datetime-picker` | Default · Date and time bounds · Disabled | [390 浅色原图](directory/390-zh-light/datetime-picker.png) · [320 大字原图](directory/320-en-dark-200/datetime-picker.png) |
| W32 · duration | `?section=control&control=duration` | Units · Empty · Disabled | [390 浅色原图](directory/390-zh-light/duration.png) · [320 大字原图](directory/320-en-dark-200/duration.png) |
| W33 · file-picker | `?section=control&control=file-picker` | Local selection · Selected file · Disabled | [390 浅色原图](directory/390-zh-light/file-picker.png) · [320 大字原图](directory/320-en-dark-200/file-picker.png) |
| W34 · file-upload | `?section=control&control=file-upload` | Empty · Selected file · Type and size · Failure and retry | [390 浅色原图](directory/390-zh-light/file-upload.png) · [320 大字原图](directory/320-en-dark-200/file-upload.png) |
| W35 · image-upload | `?section=control&control=image-upload` | Single image · Selected image · Multiple images · Failure and retry | [390 浅色原图](directory/390-zh-light/image-upload.png) · [320 大字原图](directory/320-en-dark-200/image-upload.png) |
| W36 · avatar-upload | `?section=control&control=avatar-upload` | Default · Failure and retry | [390 浅色原图](directory/390-zh-light/avatar-upload.png) · [320 大字原图](directory/320-en-dark-200/avatar-upload.png) |
| W37 · navigation | `?section=control&control=navigation` | Destination · Disabled | [390 浅色原图](directory/390-zh-light/navigation.png) · [320 大字原图](directory/320-en-dark-200/navigation.png) |
| W38 · external-link | `?section=control&control=external-link` | Available · Disabled · Adapter failure | [390 浅色原图](directory/390-zh-light/external-link.png) · [320 大字原图](directory/320-en-dark-200/external-link.png) |
| W39 · action | `?section=control&control=action` | Available · Disabled · Failure and retry | [390 浅色原图](directory/390-zh-light/action.png) · [320 大字原图](directory/320-en-dark-200/action.png) |
| W40 · action-menu | `?section=control&control=action-menu` | Commands · Disabled command | [390 浅色原图](directory/390-zh-light/action-menu.png) · [320 大字原图](directory/320-en-dark-200/action-menu.png) |
| W41 · confirm-action | `?section=control&control=confirm-action` | Confirmation · Disabled | [390 浅色原图](directory/390-zh-light/confirm-action.png) · [320 大字原图](directory/320-en-dark-200/confirm-action.png) |
| W42 · danger-action | `?section=control&control=danger-action` | Destructive confirmation · Disabled | [390 浅色原图](directory/390-zh-light/danger-action.png) · [320 大字原图](directory/320-en-dark-200/danger-action.png) |
| W43 · download | `?section=control&control=download` | Available · Unavailable · Failure and retry | [390 浅色原图](directory/390-zh-light/download.png) · [320 大字原图](directory/320-en-dark-200/download.png) |
| W44 · share | `?section=control&control=share` | Available · Unavailable | [390 浅色原图](directory/390-zh-light/share.png) · [320 大字原图](directory/320-en-dark-200/share.png) |
| W45 · swipe-navigation | `?section=control&control=swipe-navigation` | Swipe actions · Disabled command | [390 浅色原图](directory/390-zh-light/swipe-navigation.png) · [320 大字原图](directory/320-en-dark-200/swipe-navigation.png) |
| W46 · swipe-avatar | `?section=control&control=swipe-avatar` | Leading avatar · Trailing avatar | [390 浅色原图](directory/390-zh-light/swipe-avatar.png) · [320 大字原图](directory/320-en-dark-200/swipe-avatar.png) |
| W47 · swipe-status | `?section=control&control=swipe-status` | Status tones · Disabled command | [390 浅色原图](directory/390-zh-light/swipe-status.png) · [320 大字原图](directory/320-en-dark-200/swipe-status.png) |
| W48 · swipe-action | `?section=control&control=swipe-action` | Swipe actions · Disabled command | [390 浅色原图](directory/390-zh-light/swipe-action.png) · [320 大字原图](directory/320-en-dark-200/swipe-action.png) |
| W49 · form-dialog | `?section=control&control=form-dialog` | Validation and submit · Disabled · Failure and retry | [390 浅色原图](directory/390-zh-light/form-dialog.png) · [320 大字原图](directory/320-en-dark-200/form-dialog.png) |
| W50 · form-page | `?section=control&control=form-page` | Edit and submit · Disabled | [390 浅色原图](directory/390-zh-light/form-page.png) · [320 大字原图](directory/320-en-dark-200/form-page.png) |
| W51 · swipe-form-page | `?section=control&control=swipe-form-page` | Member record · Disabled command | [390 浅色原图](directory/390-zh-light/swipe-form-page.png) · [320 大字原图](directory/320-en-dark-200/swipe-form-page.png) |
| F01 · text | `?section=field&control=text` | Default · Required value · Disabled · Read-only · Failure and retry | [390 浅色原图](directory/390-zh-light/field-text.png) · [320 大字原图](directory/320-en-dark-200/field-text.png) |
| F02 · textarea | `?section=field&control=textarea` | Default · Empty · Character limit · Disabled · Read-only | [390 浅色原图](directory/390-zh-light/field-textarea.png) · [320 大字原图](directory/320-en-dark-200/field-textarea.png) |
| F03 · password | `?section=field&control=password` | Reveal permitted · Reveal prohibited · Required value · Disabled · Read-only | [390 浅色原图](directory/390-zh-light/field-password.png) · [320 大字原图](directory/320-en-dark-200/field-password.png) |
| F04 · number | `?section=field&control=number` | Default · Empty · Bounds · Disabled · Read-only | [390 浅色原图](directory/390-zh-light/field-number.png) · [320 大字原图](directory/320-en-dark-200/field-number.png) |
| F05 · stepper | `?section=field&control=stepper` | Default · Boundary values · Disabled | [390 浅色原图](directory/390-zh-light/field-stepper.png) · [320 大字原图](directory/320-en-dark-200/field-stepper.png) |
| F06 · switch | `?section=field&control=switch` | Default · Off · Disabled · Read-only | [390 浅色原图](directory/390-zh-light/field-switch.png) · [320 大字原图](directory/320-en-dark-200/field-switch.png) |
| F07 · checkbox | `?section=field&control=checkbox` | Default · Checked · Disabled · Read-only | [390 浅色原图](directory/390-zh-light/field-checkbox.png) · [320 大字原图](directory/320-en-dark-200/field-checkbox.png) |
| F08 · radio-group | `?section=field&control=radio-group` | Default · Unselected · Disabled | [390 浅色原图](directory/390-zh-light/field-radio-group.png) · [320 大字原图](directory/320-en-dark-200/field-radio-group.png) |
| F09 · checkbox-group | `?section=field&control=checkbox-group` | Default · Empty · Multiple selection · Disabled | [390 浅色原图](directory/390-zh-light/field-checkbox-group.png) · [320 大字原图](directory/320-en-dark-200/field-checkbox-group.png) |
| F10 · picker | `?section=field&control=picker` | Default · Empty · Multiple columns · Disabled | [390 浅色原图](directory/390-zh-light/field-picker.png) · [320 大字原图](directory/320-en-dark-200/field-picker.png) |
| F11 · cascader | `?section=field&control=cascader` | Default · Empty · No choices available · Disabled | [390 浅色原图](directory/390-zh-light/field-cascader.png) · [320 大字原图](directory/320-en-dark-200/field-cascader.png) |
| F12 · tree-select | `?section=field&control=tree-select` | Default · Empty · No choices available · Disabled | [390 浅色原图](directory/390-zh-light/field-tree-select.png) · [320 大字原图](directory/320-en-dark-200/field-tree-select.png) |
| F13 · calendar | `?section=field&control=calendar` | Default · Empty · Date bounds · Disabled | [390 浅色原图](directory/390-zh-light/field-calendar.png) · [320 大字原图](directory/320-en-dark-200/field-calendar.png) |
| F14 · date-range | `?section=field&control=date-range` | Default · Empty · Date bounds · Disabled | [390 浅色原图](directory/390-zh-light/field-date-range.png) · [320 大字原图](directory/320-en-dark-200/field-date-range.png) |
| F15 · date-picker | `?section=field&control=date-picker` | Default · Date bounds · Disabled | [390 浅色原图](directory/390-zh-light/field-date-picker.png) · [320 大字原图](directory/320-en-dark-200/field-date-picker.png) |
| F16 · time-picker | `?section=field&control=time-picker` | Default · Time bounds · Disabled | [390 浅色原图](directory/390-zh-light/field-time-picker.png) · [320 大字原图](directory/320-en-dark-200/field-time-picker.png) |
| F17 · datetime-picker | `?section=field&control=datetime-picker` | Default · Date and time bounds · Disabled | [390 浅色原图](directory/390-zh-light/field-datetime-picker.png) · [320 大字原图](directory/320-en-dark-200/field-datetime-picker.png) |
| F18 · color-picker | `?section=field&control=color-picker` | Custom color · Presets · Disabled | [390 浅色原图](directory/390-zh-light/field-color-picker.png) · [320 大字原图](directory/320-en-dark-200/field-color-picker.png) |
| F19 · slider | `?section=field&control=slider` | Default · Minimum · Maximum · Step · Disabled | [390 浅色原图](directory/390-zh-light/field-slider.png) · [320 大字原图](directory/320-en-dark-200/field-slider.png) |
| F20 · range-slider | `?section=field&control=range-slider` | Default · Boundary values · Step · Disabled | [390 浅色原图](directory/390-zh-light/field-range-slider.png) · [320 大字原图](directory/320-en-dark-200/field-range-slider.png) |
| F21 · rate | `?section=field&control=rate` | Default · Empty · Half steps · Maximum · Disabled | [390 浅色原图](directory/390-zh-light/field-rate.png) · [320 大字原图](directory/320-en-dark-200/field-rate.png) |
| F22 · segmented | `?section=control&control=segmented` | 旧字段链接进入 W22，保留原有配置类型供既有调用者使用 | [成员状态](directory/390-zh-light/segmented.png) · [P04](../../../e2e/cdp-reference/cdp-reference-integration.spec.ts) |
| F23 · upload | `?section=field&control=upload` | Empty · Selected file · Type, size and count · Disabled | [390 浅色原图](directory/390-zh-light/field-upload.png) · [320 大字原图](directory/320-en-dark-200/field-upload.png) |
| F24 · readonly | `?section=field&control=readonly` | Default · Empty | [390 浅色原图](directory/390-zh-light/field-readonly.png) · [320 大字原图](directory/320-en-dark-200/field-readonly.png) |

## 组合流程

| 来源 | 示例 | 交互证据 |
|---|---|---|
| P01 | 修改昵称 | R02 Dialog 自动聚焦、IME、取消、错误和重试 |
| P02 | 创建房间 | R05 字段校验、等待、重复操作、恢复和成功 |
| P03 | 编辑房间简介 | R06 即时保存、外层草稿、取消和失败恢复 |
| P04 | 成员状态 | 顶部 Segmented、隔离检索、真实分页失败和重试 |
| P05 | 选择通知对象 | R09 单选和多选、筛选保留、确认与取消。跨分页多选尚待覆盖 |
| P06 | 成员管理 | R10 滑动和键盘等价操作、危险确认、撤权与归还地址 |
| P07 | 创建房间与 Picker | R05 返回优先关闭 Picker，其次处理外层草稿 |
| P08 | 音量与提醒 | R04 短长值、双端、重合、取消、Form 与原生几何 |
