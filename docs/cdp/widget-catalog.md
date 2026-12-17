# CDP Widget Catalog

Generated from the Widget Registry and FormField catalog. Run `npm run cdp:docs` to regenerate.

Rows use the common Cell renderer or its SwipeCell wrapper. CollapsePanel provides the one native header Cell for `readonly-collapse`. Home account navigation alone can retain its Avatar.
All Cell and SwipeCell rows use native card CellGroups and the group title prop. An Avatar goes on the right when a Cell has an icon. `avatarPosition` otherwise defaults to `left`. Tags default to trailing placement and support inline placement. The original `tagPosition` spelling remains supported. Status Badge uses trailing or inline placement, and Avatar supports an attached native Badge.

Each Widget requires `id`, `kind`, and one of `label` or `labelKey`. Common optional fields are `description`, `icon`, `visible`, `disabled`, and `disabledReason`. Registry groups describe production metadata. The [unified SPEC](CDP-UI-Composition-and-Playground-Demo-SPEC.md) defines demo families, shared theme and Skeleton examples, and independent state coverage. The listed fixture IDs identify reusable Registry fixtures.

## Widgets

| Kind | Pattern | Native composition | Value | Commit | Skeleton | Required | Optional | States | Fixture ID |
|---|---|---|---|---|---|---|---|---|---|
| readonly | display | Cell + note | string | none | S1 | binding |  | default, icon, description, long-text, light, dark, skeleton, value | cdp-readonly |
| readonly-multiline | display | Cell + description | string | none | S5 | binding |  | default, icon, description, long-text, light, dark, skeleton, value | cdp-readonly-multiline |
| readonly-collapse | display | Collapse + CollapsePanel + native header Cell | CollapseValue | none | S2 | binding | defaultExpanded | default, icon, description, long-text, light, dark, skeleton, value, collapsed, expanded | cdp-readonly-collapse |
| copy-text | display | Cell + note + copy Icon | string | action | S1 | binding |  | default, icon, description, long-text, light, dark, skeleton, value, disabled, pending, error, success | cdp-copy-text |
| secret | display | Cell + masked note + visibility Icon | string | toggle-view | S1 | binding |  | default, icon, description, long-text, light, dark, skeleton, value, disabled, empty, hidden, shown, unmounted | cdp-secret |
| status | display | Cell + Badge + status text | StatusValue | none | S1 | binding | badgePlacement | default, icon, description, long-text, light, dark, skeleton, value | cdp-status |
| tag | display | Cell + Tag (note or label) | TagValue \| readonly TagValue[] | none | S1 | binding | tagPosition, placement | default, icon, description, long-text, light, dark, skeleton, value | cdp-tag |
| avatar | display | Cell + Avatar (left or right) | AvatarValue | none | S3 | binding | avatarPosition, badge | default, icon, description, long-text, light, dark, skeleton, value | cdp-avatar |
| text | form-input | Cell → Dialog + Form + FormItem + Cell + Input | string | confirm | S1 | binding | editor | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-text |
| textarea | form-input | Cell → Sheet + Form + FormItem + Textarea | string | confirm | S2 | binding | editor | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-textarea |
| password | form-input | Cell → Dialog + Form + FormItem + Cell + password input | string | confirm | S1 | binding | editor | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-password |
| number | form-input | Cell → Dialog + Form + FormItem + Cell + Input(type=number) | number \| null | confirm | S1 | binding | editor, min, max, step | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-number |
| stepper | inline-control | Cell + Stepper | number | change | S4 | binding | min, max, step | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-stepper |
| switch | inline-control | Cell + Switch | boolean | change | S4 | binding |  | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-switch |
| checkbox | inline-control | Cell + Checkbox | boolean | change | S4 | binding |  | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-checkbox |
| radio-group | inline-control | Cell description + circular RadioGroup + draft actions | scalar | confirm | S1 | binding, options | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-radio-group |
| checkbox-group | inline-control | Cell description + square CheckboxGroup + draft actions | scalar[] | confirm | S1 | binding, options | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, empty | cdp-checkbox-group |
| action-sheet | popup-input | Cell → ActionSheet | scalar | select | S1 | binding, options | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-action-sheet |
| picker | popup-input | Cell → Popup(bottom) + Picker | scalar[] | confirm | S1 | binding, columns | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, empty | cdp-picker |
| cascader | popup-input | Cell → Cascader | scalar[] | confirm | S1 | binding, options | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, empty | cdp-cascader |
| tree-select | popup-input | Cell → Popup + TreeSelect + Buttons | scalar[] | confirm | S1 | binding, options | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, empty | cdp-tree-select |
| segmented | inline-control | Cell + Segmented below content | scalar | change | S4 | binding, options |  | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-segmented |
| slider | inline-control | Cell description + Slider; live note | number | drag-end | S4 | binding | min, max, step | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-slider |
| range-slider | inline-control | Cell description + Slider(range); live note | [number, number] | drag-end | S4 | binding | min, max, step | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-range-slider |
| rate | inline-control | Cell + Rate | number | change | S4 | binding | count, allowHalf | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-rate |
| color-picker | popup-input | Cell → Popup + ColorPicker + Buttons | color string | confirm | S1 | binding | title, swatchColors | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-color-picker |
| calendar | popup-input | Cell → Calendar(single) | YYYY-MM-DD | confirm | S1 | binding | minDate, maxDate, title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-calendar |
| date-range | popup-input | Cell → Calendar(range) | DateRange | confirm | S1 | binding | minDate, maxDate, title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-date-range |
| date-picker | popup-input | Cell → Popup(bottom) + DateTimePicker(date) | YYYY-MM-DD | confirm | S1 | binding | start, end, title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-date-picker |
| time-picker | popup-input | Cell → Popup(bottom) + DateTimePicker(time) | HH:mm | confirm | S1 | binding | start, end, title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-time-picker |
| datetime-picker | popup-input | Cell → Popup(bottom) + DateTimePicker(datetime) | YYYY-MM-DD HH:mm | confirm | S1 | binding | start, end, title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-datetime-picker |
| duration | popup-input | Cell → Popup(bottom) + Picker(amount and unit) | milliseconds \| null | confirm | S1 | binding, amounts, units | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, empty | cdp-duration |
| file-picker | file-media | Cell → HTML file input | File \| null | choose-file | S1 | binding | accept | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, empty | cdp-file-picker |
| file-upload | file-media | Cell → Popup + Upload + Buttons | File[0..1] | confirm | S1 | binding | accept, maxSizeBytes, title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-file-upload |
| image-upload | file-media | Cell → Popup + Upload + ImageViewer + Buttons | File[] | confirm | S1 | binding | accept, maxSizeBytes, title, maxFiles | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-image-upload |
| avatar-upload | file-media | Cell + Avatar → Popup + Upload + Buttons | File \| null | confirm | S3 | binding, avatar | accept, maxSizeBytes, title, avatarPosition | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-avatar-upload |
| navigation | navigation-action | Cell(arrow) + Router adapter; Home account retains native Avatar | target | action | S6 | target | accountAvatar | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success | cdp-navigation |
| external-link | navigation-action | Cell + external-link Icon | HTTP(S) URL | action | S6 | url |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success | cdp-external-link |
| action | navigation-action | Cell + action label | action ID | action | S1 | actionId | actionLabel | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success | cdp-action |
| action-menu | popup-input | Cell → ActionSheet | actions | select | S6 | actions |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, cancel | cdp-action-menu |
| confirm-action | navigation-action | Cell → Dialog | action ID | confirm | S1 | actionId, confirmation |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, cancel | cdp-confirm-action |
| danger-action | navigation-action | Cell(danger) → Dialog(danger confirm) | action ID | confirm | S1 | actionId, confirmation |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, cancel | cdp-danger-action |
| download | navigation-action | Cell + download Icon | action ID | action | S1 | actionId |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success | cdp-download |
| share | navigation-action | Cell + share Icon | action ID | action | S1 | actionId, unavailableReason |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success | cdp-share |
| swipe-navigation | swipe-cell | SwipeCell + navigation Cell + right Buttons | target + actions | action | S6 | target, actions, equivalent |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, swipe-closed, swipe-open, swipe-switch, swipe-cancel, keyboard, cancel | cdp-swipe-navigation |
| swipe-avatar | swipe-cell | SwipeCell + Cell(arrow) + Avatar + right Buttons | avatar + target + actions | action | S3 | target, actions, equivalent, avatar | avatarPosition | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, swipe-closed, swipe-open, swipe-switch, swipe-cancel, keyboard, cancel | cdp-swipe-avatar |
| swipe-status | swipe-cell | SwipeCell + status Cell + right Buttons | StatusValue + actions | action | S1 | binding, actions, equivalent |  | default, icon, description, long-text, light, dark, skeleton, value, disabled, pending, error, success, swipe-closed, swipe-open, swipe-switch, swipe-cancel, keyboard, cancel | cdp-swipe-status |
| swipe-action | swipe-cell | SwipeCell + action Cell + right Buttons | action ID + actions | action | S1 | actionId, actions, equivalent | actionLabel | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, swipe-closed, swipe-open, swipe-switch, swipe-cancel, keyboard, cancel | cdp-swipe-action |
| form-dialog | form-entry | Cell → Dialog + Form + FormItem | FormConfig | form-submit | S6 | form |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, cancel, invalid, saving | cdp-form-dialog |
| form-page | form-entry | Cell → CDP page + Form + FormItem | FormConfig + target | form-submit | S6 | form, target |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, cancel, invalid, saving | cdp-form-page |
| swipe-form-page | swipe-cell | SwipeCell + form-page Cell + right Buttons | FormConfig + actions | form-submit | S6 | form, target, actions, equivalent |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, cancel, invalid, saving, swipe-closed, swipe-open, swipe-switch, swipe-cancel, keyboard | cdp-swipe-form-page |

## Form fields

Each field uses native FormItem and requires `name`, `kind`, and one of `label` or `labelKey`. Common optional fields are `help`, `rules`, `disabled`, and `readonly`. Fields render in Cell and update the form draft. A Form submits the draft through its action.

| Kind | Pattern | FormItem composition | Value | Required | Optional |
|---|---|---|---|---|---|
| text | form-input | FormItem + Cell + Input | string |  | placeholder, maxLength |
| textarea | form-input | FormItem + Cell → Sheet + Textarea | string |  | placeholder, maxLength |
| password | form-input | FormItem + Cell + password input | string |  | placeholder, maxLength, allowReveal |
| number | form-input | FormItem + Cell + Input(type=number) | number \| null |  | placeholder, maxLength, min, max, step |
| stepper | inline-control | FormItem + Cell + Stepper | number |  | min, max, step |
| switch | inline-control | FormItem + Cell + Switch | boolean |  |  |
| checkbox | inline-control | FormItem + Cell + square Checkbox | boolean |  |  |
| radio-group | inline-control | FormItem + Cell + RadioGroup + circular Radio | scalar | options |  |
| checkbox-group | inline-control | FormItem + Cell + CheckboxGroup + square Checkbox | scalar[] | options |  |
| picker | popup-input | FormItem + Cell(arrow) → Popup(bottom) + Picker | scalar[] | columns |  |
| cascader | popup-input | FormItem + Cell(arrow) → Cascader | scalar[] | options |  |
| tree-select | popup-input | FormItem + Cell(arrow) → Popup + TreeSelect + Buttons | scalar[] | options |  |
| calendar | popup-input | FormItem + Cell(arrow) → Calendar(single) | YYYY-MM-DD |  | minDate, maxDate |
| date-range | popup-input | FormItem + Cell(arrow) → Calendar(range) | DateRange |  | minDate, maxDate |
| date-picker | popup-input | FormItem + Cell(arrow) → Popup(bottom) + DateTimePicker(date) | YYYY-MM-DD |  | start, end |
| time-picker | popup-input | FormItem + Cell(arrow) → Popup(bottom) + DateTimePicker(time) | HH:mm |  | start, end |
| datetime-picker | popup-input | FormItem + Cell(arrow) → Popup(bottom) + DateTimePicker(datetime) | YYYY-MM-DD HH:mm |  | start, end |
| color-picker | popup-input | FormItem + Cell(arrow) → Popup + ColorPicker + Buttons | color string |  | swatchColors |
| slider | inline-control | FormItem + Cell description + Slider; live note | number |  | min, max, step |
| range-slider | inline-control | FormItem + Cell description + Slider(range); live note | [number, number] |  | min, max, step |
| rate | inline-control | FormItem + Cell + Rate | number |  | count, allowHalf |
| segmented | inline-control | FormItem + Cell description + Segmented | scalar | options |  |
| upload | file-media | FormItem + Cell + Upload(autoUpload=false) | File[] |  | accept, maxFiles, maxSizeBytes |
| readonly | display | FormItem + Cell + note | string |  |  |

## Calendar initial values

In both Widget and FormField, an empty string means no single date has been selected. A range with two empty string endpoints means no range has been selected. Confirmation commits only a valid canonical date or a complete ordered range.

## Limits

- Extra props and unregistered kinds are invalid. Widget configurations expose no slots, arbitrary components, renderer overrides, or native prop bags.
- Disabled, pending, and cancel apply only to interactive operations. Empty fixtures are omitted for contracts that do not accept an empty value. Swipe states and keyboard equivalents apply to SwipeCell only.
- Read-only kinds omit write and edit states. Validation states apply to configured text, numeric, upload, and Form validation. Group selectors demonstrate disabled options without replacing their native controls.
- Confirmed editors commit one value. Form fields commit to a local draft, then Form submits the full draft. Cursor pagination defaults to scroll, with an explicit manual mode.
- Picker scalar values use stable options. External links use HTTP(S). Raw passwords stay out of notes and logs. A secret becomes visible only after explicit reveal and clears when its row leaves the page.
