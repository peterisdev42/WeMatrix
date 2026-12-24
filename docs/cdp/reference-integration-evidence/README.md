# 集中评审候选截图

这是 Chromium 移动模拟中的候选。320 大字为 TDesign 字号和行高 Token 放大至 200%。[能力和路径](coverage.md)提供逐控件原图。

## 目录遍历

| 视口 | 缩略总览 | 原图与几何记录 |
|---|---|---|
| 390 × 844 中文浅色 | [1](overview/390-zh-light/contact-1.jpg) · [2](overview/390-zh-light/contact-2.jpg) · [3](overview/390-zh-light/contact-3.jpg) · [4](overview/390-zh-light/contact-4.jpg) | [逐控件原图](coverage.md) · [测量](directory/390-zh-light/measurements.json) |
| 320 × 568 英文暗色 200% | [1](overview/320-en-dark-200/contact-1.jpg) · [2](overview/320-en-dark-200/contact-2.jpg) · [3](overview/320-en-dark-200/contact-3.jpg) · [4](overview/320-en-dark-200/contact-4.jpg) | [逐控件原图](coverage.md) · [测量](directory/320-en-dark-200/measurements.json) |

## 工作流程

| 流程 | 390 中文 | 320 中文 | 430 暗色 | 320 英文暗色 200% |
|---|---|---|---|---|
| R01 · 账户资料 | [原图](R01/phase4-390-zh-light/page.png) | [原图](R01/phase4-320-zh-light/page.png) | [原图](R01/phase4-430-zh-dark/page.png) | [原图](R01/phase4-320-en-dark-200/page.png) |
| R02 · 修改昵称 | [原图](R02/phase4-390-zh-light/page.png) | [原图](R02/phase4-320-zh-light/page.png) | [原图](R02/phase4-430-zh-dark/page.png) | [原图](R02/phase4-320-en-dark-200/page.png) |
| R03 · 注册资料 | [原图](R03/phase4-390-zh-light/page.png) | [原图](R03/phase4-320-zh-light/page.png) | [原图](R03/phase4-430-zh-dark/page.png) | [原图](R03/phase4-320-en-dark-200/page.png) |
| R04 · 音量与提醒 | [原图](R04/phase4-390-zh-light/page.png) | [原图](R04/phase4-320-zh-light/page.png) | [原图](R04/phase4-430-zh-dark/page.png) | [原图](R04/phase4-320-en-dark-200/page.png) |
| R05 · 创建房间 | [原图](R05/phase4-390-zh-light/page.png) | [原图](R05/phase4-320-zh-light/page.png) | [原图](R05/phase4-430-zh-dark/page.png) | [原图](R05/phase4-320-en-dark-200/page.png) |
| R06 · 编辑简介 | [原图](R06/phase4-390-zh-light/page.png) | [原图](R06/phase4-320-zh-light/page.png) | [原图](R06/phase4-430-zh-dark/page.png) | [原图](R06/phase4-320-en-dark-200/page.png) |
| R07 · 通知开关 | [原图](R07/phase4-390-zh-light/page.png) | [原图](R07/phase4-320-zh-light/page.png) | [原图](R07/phase4-430-zh-dark/page.png) | [原图](R07/phase4-320-en-dark-200/page.png) |
| R08 · 提醒偏好 | [原图](R08/phase4-390-zh-light/page.png) | [原图](R08/phase4-320-zh-light/page.png) | [原图](R08/phase4-430-zh-dark/page.png) | [原图](R08/phase4-320-en-dark-200/page.png) |
| R09 · 通知对象 | [原图](R09/phase4-390-zh-light/page.png) | [原图](R09/phase4-320-zh-light/page.png) | [原图](R09/phase4-430-zh-dark/page.png) | [原图](R09/phase4-320-en-dark-200/page.png) |
| R10 · 成员管理 | [原图](R10/phase4-390-zh-light/page.png) | [原图](R10/phase4-320-zh-light/page.png) | [原图](R10/phase4-430-zh-dark/page.png) | [原图](R10/phase4-320-en-dark-200/page.png) |

## 关键交互

- 创建房间：[提交前](R05/390-zh-light/target.png) · [必填错误](R05/390-zh-light/target-required.png) · [未决](R05/390-zh-light/target-loading.png) · [网络失败](R05/390-zh-light/target-network.png) · [业务拒绝](R05/390-zh-light/target-business.png) · [成功](R05/390-zh-light/target-created.png) · [请求记录](R05/390-zh-light/measurements.json)
- 输入焦点：[Tab](R03/phase4-fields/keyboard-focus.png) · [触摸](R03/phase4-fields/pointer-focus.png) · [大字错误](R05/phase4-error-field-200/invalid-limit.png) · [原生字体对照](R03/390-zh-light/native.png)
- 范围滑块：[双端等待](R04/phase4-coincident/right-pending.png) · [拖动与重试测量](R04/phase4-coincident/measurements.json)
- 成员移除：[危险动作 Card](R10/phase4-detail-layout/separate-danger-card.png) · [成功回到列表](R10/phase4-exploratory/after-removal.png)
- 开放式复查：[原先挤掉标题的 200% 总览](before-navbar-200.jpg) · [重采 ActionSheet](directory/320-en-dark-200/action-sheet.png) · [编辑说明挤在同一行](before-dialog-help.png)
- 正式控件弹层与过渡状态。[320-field-text-validation](interactions/320-field-text-validation.png) · [320-readonly-collapse](interactions/320-readonly-collapse.png) · [320-text-with-editor-description](interactions/320-text-with-editor-description.png) · [430-avatar-icon](interactions/430-avatar-icon.png) · [430-dark-200-percent-text](interactions/430-dark-200-percent-text.png) · [430-image-upload-preview](interactions/430-image-upload-preview.png) · [430-pagination-error](interactions/430-pagination-error.png) · [430-picker-multiple](interactions/430-picker-multiple.png) · [430-range-slider](interactions/430-range-slider.png) · [430-settings-privacy](interactions/430-settings-privacy.png) · [430-swipe-avatar-open](interactions/430-swipe-avatar-open.png) · [430-textarea-focus](interactions/430-textarea-focus.png)
