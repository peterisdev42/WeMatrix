# CDP Playground 集中产品评审

从应用内 **设置 → 调试 → 控件展示** 进入，或在运行应用后打开 `/setting/debug/widgets`。本目录保存独立审查的 Chromium 原图和测量。大字视口用 TDesign 的字号和行高 Token 模拟 200%。所有图均供评审。

[逐项审查、修复及剩余决策](../independent-playground-review.md) · [修改前与候选版浏览器结果](browser-run.json)

## 目录 · 92 个目的地

| 视口 | 缩略总览 | 原图和 Card 测量 |
|---|---|---|
| 390 × 844 中文浅色 | [1](overview/390-zh-light/contact-1.jpg) · [2](overview/390-zh-light/contact-2.jpg) · [3](overview/390-zh-light/contact-3.jpg) · [4](overview/390-zh-light/contact-4.jpg) | [逐页原图](#逐页原图) · [测量](directory/390-zh-light/measurements.json) |
| 320 × 568 英文暗色 200% | [1](overview/320-en-dark-200/contact-1.jpg) · [2](overview/320-en-dark-200/contact-2.jpg) · [3](overview/320-en-dark-200/contact-3.jpg) · [4](overview/320-en-dark-200/contact-4.jpg) | [逐页原图](#逐页原图) · [测量](directory/320-en-dark-200/measurements.json) |

## 改动前后对照

| 页面 | 390 中文浅色 | 320 英文暗色 200% |
|---|---|---|
| readonly | [前](before/390-zh-light/readonly.png) · [后](directory/390-zh-light/readonly.png) | [前](before/320-en-dark-200/readonly.png) · [后](directory/320-en-dark-200/readonly.png) |
| copy-text | [前](before/390-zh-light/copy-text.png) · [后](directory/390-zh-light/copy-text.png) | [前](before/320-en-dark-200/copy-text.png) · [后](directory/320-en-dark-200/copy-text.png) |
| checkbox | [前](before/390-zh-light/checkbox.png) · [后](directory/390-zh-light/checkbox.png) | [前](before/320-en-dark-200/checkbox.png) · [后](directory/320-en-dark-200/checkbox.png) |
| range-slider | [前](before/390-zh-light/range-slider.png) · [后](directory/390-zh-light/range-slider.png) | [前](before/320-en-dark-200/range-slider.png) · [后](directory/320-en-dark-200/range-slider.png) |
| field-slider | [前](before/390-zh-light/field-slider.png) · [后](directory/390-zh-light/field-slider.png) | [前](before/320-en-dark-200/field-slider.png) · [后](directory/320-en-dark-200/field-slider.png) |
| status | [前](before/390-zh-light/status.png) · [后](directory/390-zh-light/status.png) | [前](before/320-en-dark-200/status.png) · [后](directory/320-en-dark-200/status.png) |
| swipe-status | [前](before/390-zh-light/swipe-status.png) · [后](directory/390-zh-light/swipe-status.png) | [前](before/320-en-dark-200/swipe-status.png) · [后](directory/320-en-dark-200/swipe-status.png) |
| duration | [前](before/390-zh-light/duration.png) · [后](directory/390-zh-light/duration.png) | [前](before/320-en-dark-200/duration.png) · [后](directory/320-en-dark-200/duration.png) |

## 配置弹层与轨道

[Widget 轨道](independent/configured-slider-and-choices/control-full-track.png) · [Form 轨道](independent/configured-slider-and-choices/field-full-track.png) · [多选弹层 Card](independent/configured-slider-and-choices/checkbox-group-card.png) · [上传弹层 Card](independent/configured-slider-and-choices/upload-card.png)

## R01–R10

| 流程 | 390 中文 | 320 中文 | 430 中文暗色 | 320 英文暗色 200% | 关键交互 |
|---|---|---|---|---|---|
| R01 账户资料 | [原图](R01/phase4-390-zh-light/page.png) | [原图](R01/phase4-320-zh-light/page.png) | [原图](R01/phase4-430-zh-dark/page.png) | [原图](R01/phase4-320-en-dark-200/page.png) | [目标](R01/390-zh-light/target.png) |
| R02 修改昵称 | [原图](R02/phase4-390-zh-light/page.png) | [原图](R02/phase4-320-zh-light/page.png) | [原图](R02/phase4-430-zh-dark/page.png) | [原图](R02/phase4-320-en-dark-200/page.png) | [320-zh-light](R02/320-zh-light/target.png) · [430-zh-light](R02/430-zh-light/target.png) · [phase4-error-200](R02/phase4-error-200/failure.png) |
| R03 注册资料 | [原图](R03/phase4-390-zh-light/page.png) | [原图](R03/phase4-320-zh-light/page.png) | [原图](R03/phase4-430-zh-dark/page.png) | [原图](R03/phase4-320-en-dark-200/page.png) | [320-en-dark-200](R03/320-en-dark-200/field-layout.png) · [phase4-english](R03/phase4-english/regular.png) · [phase4-fields](R03/phase4-fields/keyboard-focus.png) |
| R04 音量预设 | [原图](R04/phase4-390-zh-light/page.png) | [原图](R04/phase4-320-zh-light/page.png) | [原图](R04/phase4-430-zh-dark/page.png) | [原图](R04/phase4-320-en-dark-200/page.png) | [320-zh-light](R04/320-zh-light/native.png) · [390-zh-touch](R04/390-zh-touch/target.png) · [430-zh-light](R04/430-zh-light/native.png) |
| R05 创建房间 | [原图](R05/phase4-390-zh-light/page.png) | [原图](R05/phase4-320-zh-light/page.png) | [原图](R05/phase4-430-zh-dark/page.png) | [原图](R05/phase4-320-en-dark-200/page.png) | [320-en-dark-200](R05/320-en-dark-200/field-layout.png) · [320-zh-light](R05/320-zh-light/target.png) · [430-zh-light](R05/430-zh-light/target.png) |
| R06 房间简介 | [原图](R06/phase4-390-zh-light/page.png) | [原图](R06/phase4-320-zh-light/page.png) | [原图](R06/phase4-430-zh-dark/page.png) | [原图](R06/phase4-320-en-dark-200/page.png) | [320-en-dark-200](R06/320-en-dark-200/confirm.png) · [320-zh-light](R06/320-zh-light/target.png) · [430-zh-light](R06/430-zh-light/target.png) |
| R07 通知设置 | [原图](R07/phase4-390-zh-light/page.png) | [原图](R07/phase4-320-zh-light/page.png) | [原图](R07/phase4-430-zh-dark/page.png) | [原图](R07/phase4-320-en-dark-200/page.png) | [phase4-native-touch](R07/phase4-native-touch/switch-pending.png) |
| R08 提醒偏好 | [原图](R08/phase4-390-zh-light/page.png) | [原图](R08/phase4-320-zh-light/page.png) | [原图](R08/phase4-430-zh-dark/page.png) | [原图](R08/phase4-320-en-dark-200/page.png) | [320-en-dark-200](R08/320-en-dark-200/picker-toolbar.png) · [phase4-error-200](R08/phase4-error-200/failure.png) · [review-fixes](R08/review-fixes/invalid-current.png) |
| R09 选择对象 | [原图](R09/phase4-390-zh-light/page.png) | [原图](R09/phase4-320-zh-light/page.png) | [原图](R09/phase4-430-zh-dark/page.png) | [原图](R09/phase4-320-en-dark-200/page.png) | [phase4-choices](R09/phase4-choices/call-preferences.png) · [phase4-search-200](R09/phase4-search-200/search.png) · [review-fixes](R09/review-fixes/false-draft.png) |
| R10 成员管理 | [原图](R10/phase4-390-zh-light/page.png) | [原图](R10/phase4-320-zh-light/page.png) | [原图](R10/phase4-430-zh-dark/page.png) | [原图](R10/phase4-320-en-dark-200/page.png) | [390-zh-scroll](R10/390-zh-scroll/after-scroll.png) · [phase4-detail-layout](R10/phase4-detail-layout/separate-danger-card.png) · [phase4-english-swipe](R10/phase4-english-swipe/member-visible.png) |

## 逐页原图

| 目录组 | 页面 | 中文浅色 | 英文暗色 200% |
|---|---|---|---|
| information | `?section=control&control=readonly` | [原图](directory/390-zh-light/readonly.png) | [原图](directory/320-en-dark-200/readonly.png) |
| information | `?section=control&control=readonly-multiline` | [原图](directory/390-zh-light/readonly-multiline.png) | [原图](directory/320-en-dark-200/readonly-multiline.png) |
| information | `?section=control&control=readonly-collapse` | [原图](directory/390-zh-light/readonly-collapse.png) | [原图](directory/320-en-dark-200/readonly-collapse.png) |
| information | `?section=control&control=copy-text` | [原图](directory/390-zh-light/copy-text.png) | [原图](directory/320-en-dark-200/copy-text.png) |
| information | `?section=control&control=secret` | [原图](directory/390-zh-light/secret.png) | [原图](directory/320-en-dark-200/secret.png) |
| information | `?section=control&control=status` | [原图](directory/390-zh-light/status.png) | [原图](directory/320-en-dark-200/status.png) |
| information | `?section=control&control=tag` | [原图](directory/390-zh-light/tag.png) | [原图](directory/320-en-dark-200/tag.png) |
| information | `?section=control&control=avatar` | [原图](directory/390-zh-light/avatar.png) | [原图](directory/320-en-dark-200/avatar.png) |
| information | `?section=workflow&scenario=account-details` | [原图](directory/390-zh-light/workflow-account-details.png) | [原图](directory/320-en-dark-200/workflow-account-details.png) |
| text-editors | `?section=control&control=text` | [原图](directory/390-zh-light/text.png) | [原图](directory/320-en-dark-200/text.png) |
| text-editors | `?section=control&control=textarea` | [原图](directory/390-zh-light/textarea.png) | [原图](directory/320-en-dark-200/textarea.png) |
| text-editors | `?section=control&control=password` | [原图](directory/390-zh-light/password.png) | [原图](directory/320-en-dark-200/password.png) |
| text-editors | `?section=control&control=number` | [原图](directory/390-zh-light/number.png) | [原图](directory/320-en-dark-200/number.png) |
| text-editors | `?section=workflow&scenario=edit-nickname` | [原图](directory/390-zh-light/workflow-edit-nickname.png) | [原图](directory/320-en-dark-200/workflow-edit-nickname.png) |
| text-editors | `?section=workflow&scenario=registration-details` | [原图](directory/390-zh-light/workflow-registration-details.png) | [原图](directory/320-en-dark-200/workflow-registration-details.png) |
| text-editors | `?section=workflow&scenario=edit-description` | [原图](directory/390-zh-light/workflow-edit-description.png) | [原图](directory/320-en-dark-200/workflow-edit-description.png) |
| direct-controls | `?section=control&control=stepper` | [原图](directory/390-zh-light/stepper.png) | [原图](directory/320-en-dark-200/stepper.png) |
| direct-controls | `?section=control&control=switch` | [原图](directory/390-zh-light/switch.png) | [原图](directory/320-en-dark-200/switch.png) |
| direct-controls | `?section=control&control=checkbox` | [原图](directory/390-zh-light/checkbox.png) | [原图](directory/320-en-dark-200/checkbox.png) |
| direct-controls | `?section=control&control=segmented` | [原图](directory/390-zh-light/segmented.png) | [原图](directory/320-en-dark-200/segmented.png) |
| direct-controls | `?section=control&control=slider` | [原图](directory/390-zh-light/slider.png) | [原图](directory/320-en-dark-200/slider.png) |
| direct-controls | `?section=control&control=range-slider` | [原图](directory/390-zh-light/range-slider.png) | [原图](directory/320-en-dark-200/range-slider.png) |
| direct-controls | `?section=control&control=rate` | [原图](directory/390-zh-light/rate.png) | [原图](directory/320-en-dark-200/rate.png) |
| direct-controls | `?section=workflow&scenario=volume-preset` | [原图](directory/390-zh-light/workflow-volume-preset.png) | [原图](directory/320-en-dark-200/workflow-volume-preset.png) |
| direct-controls | `?section=workflow&scenario=notification-settings` | [原图](directory/390-zh-light/workflow-notification-settings.png) | [原图](directory/320-en-dark-200/workflow-notification-settings.png) |
| selectors | `?section=control&control=radio-group` | [原图](directory/390-zh-light/radio-group.png) | [原图](directory/320-en-dark-200/radio-group.png) |
| selectors | `?section=control&control=checkbox-group` | [原图](directory/390-zh-light/checkbox-group.png) | [原图](directory/320-en-dark-200/checkbox-group.png) |
| selectors | `?section=control&control=action-sheet` | [原图](directory/390-zh-light/action-sheet.png) | [原图](directory/320-en-dark-200/action-sheet.png) |
| selectors | `?section=control&control=picker` | [原图](directory/390-zh-light/picker.png) | [原图](directory/320-en-dark-200/picker.png) |
| selectors | `?section=control&control=cascader` | [原图](directory/390-zh-light/cascader.png) | [原图](directory/320-en-dark-200/cascader.png) |
| selectors | `?section=control&control=tree-select` | [原图](directory/390-zh-light/tree-select.png) | [原图](directory/320-en-dark-200/tree-select.png) |
| selectors | `?section=control&control=color-picker` | [原图](directory/390-zh-light/color-picker.png) | [原图](directory/320-en-dark-200/color-picker.png) |
| selectors | `?section=workflow&scenario=alert-preferences` | [原图](directory/390-zh-light/workflow-alert-preferences.png) | [原图](directory/320-en-dark-200/workflow-alert-preferences.png) |
| selectors | `?section=workflow&scenario=choose-recipients` | [原图](directory/390-zh-light/workflow-choose-recipients.png) | [原图](directory/320-en-dark-200/workflow-choose-recipients.png) |
| date-time | `?section=control&control=calendar` | [原图](directory/390-zh-light/calendar.png) | [原图](directory/320-en-dark-200/calendar.png) |
| date-time | `?section=control&control=date-range` | [原图](directory/390-zh-light/date-range.png) | [原图](directory/320-en-dark-200/date-range.png) |
| date-time | `?section=control&control=date-picker` | [原图](directory/390-zh-light/date-picker.png) | [原图](directory/320-en-dark-200/date-picker.png) |
| date-time | `?section=control&control=time-picker` | [原图](directory/390-zh-light/time-picker.png) | [原图](directory/320-en-dark-200/time-picker.png) |
| date-time | `?section=control&control=datetime-picker` | [原图](directory/390-zh-light/datetime-picker.png) | [原图](directory/320-en-dark-200/datetime-picker.png) |
| date-time | `?section=control&control=duration` | [原图](directory/390-zh-light/duration.png) | [原图](directory/320-en-dark-200/duration.png) |
| file-media | `?section=control&control=file-picker` | [原图](directory/390-zh-light/file-picker.png) | [原图](directory/320-en-dark-200/file-picker.png) |
| file-media | `?section=control&control=file-upload` | [原图](directory/390-zh-light/file-upload.png) | [原图](directory/320-en-dark-200/file-upload.png) |
| file-media | `?section=control&control=image-upload` | [原图](directory/390-zh-light/image-upload.png) | [原图](directory/320-en-dark-200/image-upload.png) |
| file-media | `?section=control&control=avatar-upload` | [原图](directory/390-zh-light/avatar-upload.png) | [原图](directory/320-en-dark-200/avatar-upload.png) |
| navigation-actions | `?section=control&control=navigation` | [原图](directory/390-zh-light/navigation.png) | [原图](directory/320-en-dark-200/navigation.png) |
| navigation-actions | `?section=control&control=external-link` | [原图](directory/390-zh-light/external-link.png) | [原图](directory/320-en-dark-200/external-link.png) |
| navigation-actions | `?section=control&control=action` | [原图](directory/390-zh-light/action.png) | [原图](directory/320-en-dark-200/action.png) |
| navigation-actions | `?section=control&control=action-menu` | [原图](directory/390-zh-light/action-menu.png) | [原图](directory/320-en-dark-200/action-menu.png) |
| navigation-actions | `?section=control&control=confirm-action` | [原图](directory/390-zh-light/confirm-action.png) | [原图](directory/320-en-dark-200/confirm-action.png) |
| navigation-actions | `?section=control&control=danger-action` | [原图](directory/390-zh-light/danger-action.png) | [原图](directory/320-en-dark-200/danger-action.png) |
| navigation-actions | `?section=control&control=download` | [原图](directory/390-zh-light/download.png) | [原图](directory/320-en-dark-200/download.png) |
| navigation-actions | `?section=control&control=share` | [原图](directory/390-zh-light/share.png) | [原图](directory/320-en-dark-200/share.png) |
| swipe | `?section=control&control=swipe-navigation` | [原图](directory/390-zh-light/swipe-navigation.png) | [原图](directory/320-en-dark-200/swipe-navigation.png) |
| swipe | `?section=control&control=swipe-avatar` | [原图](directory/390-zh-light/swipe-avatar.png) | [原图](directory/320-en-dark-200/swipe-avatar.png) |
| swipe | `?section=control&control=swipe-status` | [原图](directory/390-zh-light/swipe-status.png) | [原图](directory/320-en-dark-200/swipe-status.png) |
| swipe | `?section=control&control=swipe-action` | [原图](directory/390-zh-light/swipe-action.png) | [原图](directory/320-en-dark-200/swipe-action.png) |
| swipe | `?section=workflow&scenario=manage-members` | [原图](directory/390-zh-light/workflow-manage-members.png) | [原图](directory/320-en-dark-200/workflow-manage-members.png) |
| forms | `?section=control&control=form-dialog` | [原图](directory/390-zh-light/form-dialog.png) | [原图](directory/320-en-dark-200/form-dialog.png) |
| forms | `?section=control&control=form-page` | [原图](directory/390-zh-light/form-page.png) | [原图](directory/320-en-dark-200/form-page.png) |
| forms | `?section=control&control=swipe-form-page` | [原图](directory/390-zh-light/swipe-form-page.png) | [原图](directory/320-en-dark-200/swipe-form-page.png) |
| forms | `?section=workflow&scenario=create-room` | [原图](directory/390-zh-light/workflow-create-room.png) | [原图](directory/320-en-dark-200/workflow-create-room.png) |
| fields | `?section=field&control=readonly` | [原图](directory/390-zh-light/field-readonly.png) | [原图](directory/320-en-dark-200/field-readonly.png) |
| fields | `?section=field&control=text` | [原图](directory/390-zh-light/field-text.png) | [原图](directory/320-en-dark-200/field-text.png) |
| fields | `?section=field&control=textarea` | [原图](directory/390-zh-light/field-textarea.png) | [原图](directory/320-en-dark-200/field-textarea.png) |
| fields | `?section=field&control=password` | [原图](directory/390-zh-light/field-password.png) | [原图](directory/320-en-dark-200/field-password.png) |
| fields | `?section=field&control=number` | [原图](directory/390-zh-light/field-number.png) | [原图](directory/320-en-dark-200/field-number.png) |
| fields | `?section=field&control=stepper` | [原图](directory/390-zh-light/field-stepper.png) | [原图](directory/320-en-dark-200/field-stepper.png) |
| fields | `?section=field&control=switch` | [原图](directory/390-zh-light/field-switch.png) | [原图](directory/320-en-dark-200/field-switch.png) |
| fields | `?section=field&control=checkbox` | [原图](directory/390-zh-light/field-checkbox.png) | [原图](directory/320-en-dark-200/field-checkbox.png) |
| fields | `?section=field&control=slider` | [原图](directory/390-zh-light/field-slider.png) | [原图](directory/320-en-dark-200/field-slider.png) |
| fields | `?section=field&control=range-slider` | [原图](directory/390-zh-light/field-range-slider.png) | [原图](directory/320-en-dark-200/field-range-slider.png) |
| fields | `?section=field&control=rate` | [原图](directory/390-zh-light/field-rate.png) | [原图](directory/320-en-dark-200/field-rate.png) |
| fields | `?section=field&control=radio-group` | [原图](directory/390-zh-light/field-radio-group.png) | [原图](directory/320-en-dark-200/field-radio-group.png) |
| fields | `?section=field&control=checkbox-group` | [原图](directory/390-zh-light/field-checkbox-group.png) | [原图](directory/320-en-dark-200/field-checkbox-group.png) |
| fields | `?section=field&control=picker` | [原图](directory/390-zh-light/field-picker.png) | [原图](directory/320-en-dark-200/field-picker.png) |
| fields | `?section=field&control=cascader` | [原图](directory/390-zh-light/field-cascader.png) | [原图](directory/320-en-dark-200/field-cascader.png) |
| fields | `?section=field&control=tree-select` | [原图](directory/390-zh-light/field-tree-select.png) | [原图](directory/320-en-dark-200/field-tree-select.png) |
| fields | `?section=field&control=color-picker` | [原图](directory/390-zh-light/field-color-picker.png) | [原图](directory/320-en-dark-200/field-color-picker.png) |
| fields | `?section=field&control=calendar` | [原图](directory/390-zh-light/field-calendar.png) | [原图](directory/320-en-dark-200/field-calendar.png) |
| fields | `?section=field&control=date-range` | [原图](directory/390-zh-light/field-date-range.png) | [原图](directory/320-en-dark-200/field-date-range.png) |
| fields | `?section=field&control=date-picker` | [原图](directory/390-zh-light/field-date-picker.png) | [原图](directory/320-en-dark-200/field-date-picker.png) |
| fields | `?section=field&control=time-picker` | [原图](directory/390-zh-light/field-time-picker.png) | [原图](directory/320-en-dark-200/field-time-picker.png) |
| fields | `?section=field&control=datetime-picker` | [原图](directory/390-zh-light/field-datetime-picker.png) | [原图](directory/320-en-dark-200/field-datetime-picker.png) |
| fields | `?section=field&control=upload` | [原图](directory/390-zh-light/field-upload.png) | [原图](directory/320-en-dark-200/field-upload.png) |
| shared | `?section=navbar` | [原图](directory/390-zh-light/navbar.png) | [原图](directory/320-en-dark-200/navbar.png) |
| shared | `?section=list` | [原图](directory/390-zh-light/list.png) | [原图](directory/320-en-dark-200/list.png) |
| shared | `?section=shared&scenario=cell-layout` | [原图](directory/390-zh-light/cell-layout.png) | [原图](directory/320-en-dark-200/cell-layout.png) |
| shared | `?section=shared&scenario=accessibility` | [原图](directory/390-zh-light/accessibility.png) | [原图](directory/320-en-dark-200/accessibility.png) |
| shared | `?section=shared&scenario=theme-locale` | [原图](directory/390-zh-light/theme-locale.png) | [原图](directory/320-en-dark-200/theme-locale.png) |
| shared | `?section=shared&scenario=skeleton-layout` | [原图](directory/390-zh-light/skeleton-layout.png) | [原图](directory/320-en-dark-200/skeleton-layout.png) |
| shared | `?section=shared&scenario=editing-binding` | [原图](directory/390-zh-light/editing-binding.png) | [原图](directory/320-en-dark-200/editing-binding.png) |
| shared | `?section=shared&scenario=operation-feedback` | [原图](directory/390-zh-light/operation-feedback.png) | [原图](directory/320-en-dark-200/operation-feedback.png) |
