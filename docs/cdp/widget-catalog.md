# CDP Widget Catalog

Generated from the Widget Registry and FormField catalog. Run `npm run cdp:docs` to regenerate.

Rows use the common Cell renderer or its SwipeCell wrapper. CollapsePanel provides the one native header Cell for `readonly-collapse`. Navigation with accountAvatar uses a leading Avatar and a full ID in description. Supply a target for SPA navigation or omit it for read-only display. Other navigation rows require a target.
All Cell and SwipeCell rows use native card CellGroups and the group title prop. An Avatar goes on the right when a Cell has an icon. `avatarPosition` otherwise defaults to `left`. Tags default to trailing placement and support inline placement. The original `tagPosition` spelling remains supported. Trailing status shows a dot and text. Inline status shows a dot with an accessible name. Avatar shows a native count Badge only for positive counts.

Each Widget requires `id`, `kind`, and one of `label` or `labelKey`. Common optional fields are `description`, `icon`, `visible`, `disabled`, and `disabledReason`. Registry groups describe production metadata. The [Card Cell Refactor SPEC](WeMatrix-CDP-TDesign-Mobile-Card-Cell-Refactor-SPEC.md) defines composition and the home directory. The [Control-Centric Static Showcase SPEC](CDP-Playground-Control-Centric-Static-Showcase-SPEC.md) defines static examples and evidence requirements. [Playground coverage](playground-coverage.md) records developer-facing state and evidence decisions outside the production Registry.

## Widgets

| Kind | Pattern | Native composition | Value | Commit | Skeleton | Required | Optional |
|---|---|---|---|---|---|---|---|
| readonly | display | Cell + note | string | none | S1 | binding |  |
| readonly-multiline | display | Cell + description | string | none | S5 | binding |  |
| readonly-collapse | display | Collapse + CollapsePanel + native header Cell | CollapseValue | none | S2 | binding | defaultExpanded |
| copy-text | display | Cell + note + copy Icon | string | action | S1 | binding |  |
| secret | display | Cell + masked note + visibility Icon | string | toggle-view | S1 | binding |  |
| status | display | Cell + Badge + status text | StatusValue | none | S1 | binding | badgePlacement |
| tag | display | Cell + Tag (note or label) | TagValue \| readonly TagValue[] | none | S1 | binding | tagPosition, placement |
| avatar | display | Cell + Avatar (left or right) | AvatarValue | none | S3 | binding | avatarPosition, badge, allowPreview |
| text | form-input | Cell → Dialog + Form + Card CellGroup + FormItem + Cell + Input | string | confirm | S1 | binding | editor |
| textarea | form-input | Cell → Sheet + Form + FormItem + Textarea | string | confirm | S2 | binding | editor |
| password | form-input | Cell → Dialog + Form + Card CellGroup + FormItem + Cell + password input | string | confirm | S1 | binding | editor |
| number | form-input | Cell → Dialog + Form + Card CellGroup + FormItem + Cell + Input(type=number) | number \| null | confirm | S1 | binding | editor, min, max, step |
| stepper | inline-control | Cell note + Stepper | number | change | S4 | binding | min, max, step |
| switch | inline-control | Cell rightIcon + Switch | boolean | change | S4 | binding |  |
| checkbox | inline-control | Cell rightIcon + square Checkbox | boolean | change | S4 | binding |  |
| radio-group | popup-input | Cell → Popup(bottom) + RadioGroup + circular Radio + Buttons | scalar | confirm | S1 | binding, options | title |
| checkbox-group | popup-input | Cell → Popup(bottom) + CheckboxGroup + square Checkbox + Buttons | scalar[] | confirm | S1 | binding, options | title |
| action-sheet | popup-input | Cell → ActionSheet (immediate, no selection marker) | scalar | select | S1 | binding, options | title |
| picker | popup-input | Cell → Popup(bottom) + Picker | scalar[] | confirm | S1 | binding, columns | title |
| cascader | popup-input | Cell → Cascader | scalar[] | confirm | S1 | binding, options | title |
| tree-select | popup-input | Cell → Popup + TreeSelect + Buttons | scalar[] | confirm | S1 | binding, options | title |
| segmented | inline-control | Cell description + Segmented (legacy only) | scalar | change | S4 | binding, options |  |
| slider | inline-control | Cell description + Slider; live note | number | drag-end | S4 | binding | min, max, step |
| range-slider | inline-control | Cell description + Slider(range); live note | [number, number] | drag-end | S4 | binding | min, max, step |
| rate | inline-control | Cell note + Rate | number | change | S4 | binding | count, allowHalf |
| color-picker | popup-input | Cell → Popup + palette/RGBA/HEX + Buttons | color string | confirm | S1 | binding | title, swatchColors, enableAlpha, format |
| calendar | popup-input | Cell → Calendar(single) | YYYY-MM-DD | confirm | S1 | binding | minDate, maxDate, switchMode, title |
| date-range | popup-input | Cell → Calendar(range) | DateRange | confirm | S1 | binding | minDate, maxDate, switchMode, title |
| date-picker | popup-input | Cell → Popup(bottom) + DateTimePicker(date) | YYYY-MM-DD | confirm | S1 | binding | start, end, title |
| time-picker | popup-input | Cell → Popup(bottom) + DateTimePicker(time) | HH:mm | confirm | S1 | binding | start, end, title |
| datetime-picker | popup-input | Cell → Popup(bottom) + DateTimePicker(datetime) | YYYY-MM-DD HH:mm | confirm | S1 | binding | start, end, title |
| duration | popup-input | Cell → Popup(bottom) + Picker(amount and unit) | milliseconds \| null | confirm | S1 | binding, amounts, units | title |
| file-picker | file-media | Cell → HTML file input | File \| null | choose-file | S1 | binding | accept |
| file-upload | file-media | Cell → chooser or Popup + Upload | File[] | confirm | S1 | binding | accept, maxSizeBytes, title, maxFiles |
| image-upload | file-media | Cell → chooser or Popup + Upload + ImageViewer | File[] | confirm | S1 | binding | accept, maxSizeBytes, title, maxFiles |
| avatar-upload | file-media | Cell + Avatar → chooser | File \| null | choose-file | S3 | binding, avatar | accept, maxSizeBytes, title, avatarPosition, allowPreview |
| navigation | navigation-action | Cell + optional account Avatar and SPA arrow | target | action | S6 |  | target, accountAvatar |
| external-link | navigation-action | Cell + external-link Icon | HTTP(S) URL | action | S6 | url |  |
| action | navigation-action | Cell + action label | action ID | action | S1 | actionId | actionLabel |
| action-menu | popup-input | Cell → ActionSheet | actions | select | S6 | actions |  |
| confirm-action | navigation-action | Cell → Dialog | action ID | confirm | S1 | actionId, confirmation |  |
| danger-action | navigation-action | Cell(danger) → Dialog(danger confirm) | action ID | confirm | S1 | actionId, confirmation |  |
| download | navigation-action | Cell + download Icon | action ID | action | S1 | actionId |  |
| share | navigation-action | Cell + share Icon | action ID | action | S1 | actionId, unavailableReason |  |
| swipe-navigation | swipe-cell | SwipeCell + navigation Cell + right Buttons | target + actions | action | S6 | target, actions, equivalent |  |
| swipe-avatar | swipe-cell | SwipeCell + Cell(arrow) + Avatar + right Buttons | avatar + target + actions | action | S3 | target, actions, equivalent, avatar | avatarPosition |
| swipe-status | swipe-cell | SwipeCell + status Cell + right Buttons | StatusValue + actions | action | S1 | binding, actions, equivalent |  |
| swipe-action | swipe-cell | SwipeCell + action Cell + right Buttons | action ID + actions | action | S1 | actionId, actions, equivalent | actionLabel |
| form-dialog | form-entry | Cell → Sheet + Form + FormItem | FormConfig | form-submit | S6 | form |  |
| form-page | form-entry | Cell → CDP page + Form + FormItem | FormConfig + target | form-submit | S6 | form, target |  |
| swipe-form-page | swipe-cell | SwipeCell + form-page Cell + right Buttons | FormConfig + actions | form-submit | S6 | form, target, actions, equivalent |  |

## Form fields

Each field uses native FormItem and requires `name`, `kind`, and one of `label` or `labelKey`. Common optional fields are `help`, `rules`, `group`, `dependsOn`, `disabled`, and `readonly`. Fields render in Cell and update the form draft. A Form submits the draft through its action.
Text, number, and password editors use a single visible Cell title and expose the caption as the input’s accessible name. Switches and standalone checkboxes use the native rightIcon slot.

| Kind | Pattern | FormItem composition | Value | Required | Optional |
|---|---|---|---|---|---|
| text | form-input | FormItem + Cell + Input | string |  | placeholder, maxLength |
| textarea | form-input | FormItem + Cell → Sheet + Form + FormItem + Textarea | string |  | placeholder, maxLength |
| password | form-input | FormItem + Cell + password input | string |  | placeholder, maxLength, allowReveal |
| number | form-input | FormItem + Cell + Input(type=number) | number \| null |  | placeholder, maxLength, min, max, step |
| stepper | inline-control | FormItem + Cell note + Stepper | number |  | min, max, step |
| switch | inline-control | FormItem + Cell rightIcon + Switch | boolean |  |  |
| checkbox | inline-control | FormItem + Cell rightIcon + square Checkbox | boolean |  |  |
| radio-group | popup-input | FormItem + Cell → Popup(bottom) + RadioGroup + circular Radio + Buttons | scalar | options |  |
| checkbox-group | popup-input | FormItem + Cell → Popup(bottom) + CheckboxGroup + square Checkbox + Buttons | scalar[] | options |  |
| picker | popup-input | FormItem + Cell(arrow) → Popup(bottom) + Picker | scalar[] | columns |  |
| cascader | popup-input | FormItem + Cell(arrow) → Cascader | scalar[] | options |  |
| tree-select | popup-input | FormItem + Cell(arrow) → Popup + TreeSelect + Buttons | scalar[] | options |  |
| calendar | popup-input | FormItem + Cell(arrow) → Calendar(single) | YYYY-MM-DD |  | minDate, maxDate, switchMode |
| date-range | popup-input | FormItem + Cell(arrow) → Calendar(range) | DateRange |  | minDate, maxDate, switchMode |
| date-picker | popup-input | FormItem + Cell(arrow) → Popup(bottom) + DateTimePicker(date) | YYYY-MM-DD |  | start, end |
| time-picker | popup-input | FormItem + Cell(arrow) → Popup(bottom) + DateTimePicker(time) | HH:mm |  | start, end |
| datetime-picker | popup-input | FormItem + Cell(arrow) → Popup(bottom) + DateTimePicker(datetime) | YYYY-MM-DD HH:mm |  | start, end |
| color-picker | popup-input | FormItem + Cell → Popup + palette/RGBA/HEX + Buttons | color string |  | swatchColors, enableAlpha, format |
| slider | inline-control | FormItem + Cell description + Slider; live note | number |  | min, max, step |
| range-slider | inline-control | FormItem + Cell description + Slider(range); live note | [number, number] |  | min, max, step |
| rate | inline-control | FormItem + Cell note + Rate | number |  | count, allowHalf |
| segmented | inline-control | FormItem + Cell description + Segmented (legacy only) | scalar | options |  |
| upload | file-media | FormItem + Cell → chooser or Popup + Upload(autoUpload=false) | File[] |  | accept, maxFiles, maxSizeBytes |
| readonly | display | FormItem + Cell + note | string |  |  |

## Choice and input behavior

The [third product review SPEC](WeMatrix-CDP-Product-Review-Round-3-SPEC.md) defines current navigation, editor and directory behavior. Search belongs immediately below Navbar and above the optional Segmented. Color editing also uses Segmented to switch modes. Existing row and FormField Segmented remain compatible.
ActionSheet executes a command or applies a scalar immediately, with no selected mark. Use RadioGroup for a visible checked state and explicit confirmation. A Radio option may supply a hex `colorSwatch`. ColorPicker shares one draft across the full palette, numeric channels and HEX. Configure `enableAlpha`, `format` and supplemental `swatchColors`.
Openers with no selectable options are disabled. Empty choice drafts prompt for selection and stale saved values prompt for reselection. Disabled saved values keep their labels.
Editable password fields default to masked with a keyboard-accessible eye unless `allowReveal: false` is configured. Validation waits for 300 ms after a change and flushes on blur or submit.

Single media fields open a system chooser. Multiple media fields stage a local Upload queue. Form upload confirmation updates the draft.
Use the shared form on a page or an expandable Sheet. The original `form-dialog` kind opens the Sheet. Generic write failures use Toast, field rejections remain attached to the field, and detailed business failures open Dialog.

## Calendar initial values

In both Widget and FormField, an empty string means no single date has been selected. A range with two empty string endpoints means no range has been selected. Confirmation commits only a valid canonical date or a complete ordered range. `switchMode` defaults to `month`; use `year-month` for year navigation or explicitly request `none` for the native scrolling panel.

## Limits

- Extra props and unregistered kinds are invalid. Widget configurations expose no slots, arbitrary components, renderer overrides, or native prop bags.
- Disabled, pending, and cancel apply only to interactive operations. Empty fixtures are omitted for contracts that do not accept an empty value. Swipe states and keyboard equivalents apply to SwipeCell only.
- Read-only kinds omit write and edit states. Validation states apply to configured text, numeric, upload, and Form validation. Group selectors demonstrate disabled options without replacing their native controls.
- Confirmed editors commit one value. Form fields commit to a local draft, then Form submits the full draft. Cursor pagination defaults to scroll, with an explicit manual mode.
- Picker scalar values use stable options. External links use HTTP(S). Raw passwords stay out of notes and logs. A secret becomes visible only after explicit reveal and clears when its row leaves the page.
