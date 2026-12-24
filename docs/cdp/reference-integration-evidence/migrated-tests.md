# 历史测试迁移映射

测试由 `npm run cdp:e2e -- --list` 发现。R01–R10 由原测试分组迁入，保留每条断言的可定位名称。A01 的 2px 固定实现断言由真实键盘和触摸外观检查替代。

## layout.spec.ts

旧文件 `cdp-reference/tests/layout.spec.ts` → [正式 SPA 用例](../../../e2e/cdp-reference/cdp-reference-layout.spec.ts)。

- R02, R04, R05 and R06 geometry at 320px
- R02, R04, R05 and R06 geometry at 430px
- English and dark theme with 200% text tokens

## phase4.spec.ts

旧文件 `cdp-reference/tests/phase4.spec.ts` → [正式 SPA 用例](../../../e2e/cdp-reference/cdp-reference-phase4.spec.ts)。

- A08 ten pages retain native titled groups and token spacing at 390-zh-light
- A08 ten pages retain native titled groups and token spacing at 320-zh-light
- A08 ten pages retain native titled groups and token spacing at 430-zh-dark
- A08 ten pages retain native titled groups and token spacing at 320-en-dark-200
- A01 A06 A07 Input matches native typography, shows keyboard focus and spends space on actual labels
- A03 coincident and crossing range thumbs retain the fixed endpoint throughout touch gestures
- A02 large text network feedback stays readable above all four editing or confirmation surfaces
- A04 A05 R09 confirms filtered choices without a count and keeps two notification scopes independent
- A10 A12 guarded controls explain the lock and Switch keeps its native hit boundary
- Exploratory R10 successful removal from a member detail returns to the real list entry
- A01 A06 A07 dark input styles match native and the long field error keeps full words at 200 percent

## review-fixes.spec.ts

旧文件 `cdp-reference/tests/review-fixes.spec.ts` → [正式 SPA 用例](../../../e2e/cdp-reference/cdp-reference-review-fixes.spec.ts)。

- P1-01 preserves both committed slider values across preset navigation
- P1-02 isolates the create business dialog and restores the originating control
- P1-02 and P1-05 contain member confirmation, identify each member, and return focus
- P1-03 and P2-03 keep Sheet actions visible and identify the two save boundaries
- P1-04 and P2-04 lock a submitted wheel value and keep sibling entry usable
- P2-01 and P2-02 keep the failed input reachable and connect labels to editing
- P2-05 uses native radio geometry and saves false only from the form action
- P2-02/P2-04 show readable field captions and picker title at 320px with enlarged dark text

## samples.spec.ts

旧文件 `cdp-reference/tests/samples.spec.ts` → [正式 SPA 用例](../../../e2e/cdp-reference/cdp-reference-samples.spec.ts)。

- R01 card adjacency, copy by title, value and icon, empty value and revoked permission
- R02 dialog title, blur validation, IME, cancel, network failure and retry
- R03 horizontal input, retained long value and caret, clear, numeric zero and private password
- R04 full width, native safety inset, drag ends, cancellation, endpoints and form draft
- R05 create, field rejection, busy and duplicate click, business detail, retry and navigation
- R05 browser Back closes Picker before showing dirty-page confirmation
- R06 textarea Sheet isolation, long text, browser back, failed outer save and success
- R07 six groups and ten rows, real pending requests, description clicks and independent rollback
- R08 ActionSheet selection and Picker confirmation write at different boundaries
- R09 square whole-row checkbox, searchable multiple and circular single selection
- R10 member swipe, one open row, keyboard, danger confirmation and revoke permissions
- R02 revocation aborts pending work and removes the edit affordance
- R04 and R10 vertical touch scroll closes gestures without a write
- R04 touch reaches both single and range endpoints on the native track

## 集成补充

[目录、分组几何、负样本和 P04 浏览](../../../e2e/cdp-reference/cdp-reference-integration.spec.ts)。
