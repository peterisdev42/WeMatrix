# CDP Widget Catalog

Generated from the Widget Registry and FormField catalog. Run `npm run cdp:docs` to regenerate.

Rows use the common Cell renderer or its SwipeCell wrapper. CollapsePanel provides the one native header Cell for `readonly-collapse`. Home account navigation alone can retain its Avatar.
All Cell and SwipeCell rows use native card CellGroups and the group title prop. An Avatar goes on the right when a Cell has an icon. `avatarPosition` otherwise defaults to `left`. `tagPosition` defaults to `right`, and both Tag placements support wrapping multiple values.

Each Widget requires `id`, `kind`, and one of `label` or `labelKey`. Common optional fields are `description`, `icon`, `visible`, `disabled`, and `disabledReason`. Registry groups describe production metadata. The [Playground refinement SPEC](CDP-Playground-Refinement-SPEC.md) defines demo families, shared theme and Skeleton examples, and independent state coverage. The listed fixture IDs identify reusable Registry fixtures.

## Widgets

| Kind | Native composition | Value | Commit | Skeleton | Required | Optional | States | Fixture ID |
|---|---|---|---|---|---|---|---|---|
| readonly | Cell + note | string | none | S1 | binding |  | default, icon, description, long-text, light, dark, skeleton, value | cdp-readonly |
| readonly-multiline | Cell + description | string | none | S5 | binding |  | default, icon, description, long-text, light, dark, skeleton, value | cdp-readonly-multiline |
| readonly-collapse | Collapse + CollapsePanel + native header Cell | CollapseValue | none | S2 | binding | defaultExpanded | default, icon, description, long-text, light, dark, skeleton, value, collapsed, expanded | cdp-readonly-collapse |
| copy-text | Cell + note + copy Icon | string | action | S1 | binding |  | default, icon, description, long-text, light, dark, skeleton, value, disabled, pending, error, success | cdp-copy-text |
| secret | Cell + masked note + visibility Icon | string | toggle-view | S1 | binding |  | default, icon, description, long-text, light, dark, skeleton, value, disabled, empty, hidden, shown, unmounted | cdp-secret |
| status | Cell + Badge + status text | StatusValue | none | S1 | binding |  | default, icon, description, long-text, light, dark, skeleton, value | cdp-status |
| tag | Cell + Tag (note or label) | TagValue \| readonly TagValue[] | none | S1 | binding | tagPosition | default, icon, description, long-text, light, dark, skeleton, value | cdp-tag |
| avatar | Cell + Avatar (left or right) | AvatarValue | none | S3 | binding | avatarPosition | default, icon, description, long-text, light, dark, skeleton, value | cdp-avatar |
| text | Cell → Dialog + Input | string | confirm | S1 | binding | editor | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-text |
| textarea | Cell → resizable bottom Popup + Textarea | string | confirm | S2 | binding | editor | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-textarea |
| password | Cell → Dialog + Input(type=password) | string | confirm | S1 | binding | editor | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-password |
| number | Cell → Dialog + Input(type=number) | number \| null | confirm | S1 | binding | editor, min, max, step | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-number |
| stepper | Cell + Stepper | number | change | S4 | binding | min, max, step | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-stepper |
| switch | Cell + Switch | boolean | change | S4 | binding |  | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-switch |
| checkbox | Cell + Checkbox | boolean | change | S4 | binding |  | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-checkbox |
| radio-group | Cell → Popup + RadioGroup + Radio + Buttons | scalar | confirm | S1 | binding, options | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-radio-group |
| checkbox-group | Cell → Popup + CheckboxGroup + Checkbox + Buttons | scalar[] | confirm | S1 | binding, options | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, empty | cdp-checkbox-group |
| action-sheet | Cell → ActionSheet | scalar | select | S1 | binding, options | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-action-sheet |
| picker | Cell → Popup(bottom) + Picker | scalar[] | confirm | S1 | binding, columns | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, empty | cdp-picker |
| cascader | Cell → Cascader | scalar[] | confirm | S1 | binding, options | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, empty | cdp-cascader |
| tree-select | Cell → Popup + TreeSelect + Buttons | scalar[] | confirm | S1 | binding, options | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, empty | cdp-tree-select |
| segmented | Cell + Segmented below content | scalar | change | S4 | binding, options |  | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-segmented |
| slider | Cell + Slider below content | number | drag-end | S4 | binding | min, max, step | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-slider |
| range-slider | Cell + Slider(range) below content | [number, number] | drag-end | S4 | binding | min, max, step | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-range-slider |
| rate | Cell + Rate | number | change | S4 | binding | count, allowHalf | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error | cdp-rate |
| color-picker | Cell → Popup + ColorPicker + Buttons | color string | confirm | S1 | binding | title, swatchColors | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-color-picker |
| calendar | Cell → Calendar(single) | YYYY-MM-DD | confirm | S1 | binding | minDate, maxDate, title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-calendar |
| date-range | Cell → Calendar(range) | DateRange | confirm | S1 | binding | minDate, maxDate, title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-date-range |
| date-picker | Cell → Popup(bottom) + DateTimePicker(date) | YYYY-MM-DD | confirm | S1 | binding | start, end, title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-date-picker |
| time-picker | Cell → Popup(bottom) + DateTimePicker(time) | HH:mm | confirm | S1 | binding | start, end, title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-time-picker |
| datetime-picker | Cell → Popup(bottom) + DateTimePicker(datetime) | YYYY-MM-DD HH:mm | confirm | S1 | binding | start, end, title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel | cdp-datetime-picker |
| duration | Cell → Popup(bottom) + Picker(amount and unit) | milliseconds \| null | confirm | S1 | binding, amounts, units | title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, empty | cdp-duration |
| file-picker | Cell → HTML file input | File \| null | choose-file | S1 | binding | accept | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, empty | cdp-file-picker |
| file-upload | Cell → Popup + Upload + Buttons | File[0..1] | confirm | S1 | binding | accept, maxSizeBytes, title | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-file-upload |
| image-upload | Cell → Popup + Upload + ImageViewer + Buttons | File[] | confirm | S1 | binding | accept, maxSizeBytes, title, maxFiles | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-image-upload |
| avatar-upload | Cell + Avatar → Popup + Upload + Buttons | File \| null | confirm | S3 | binding, avatar | accept, maxSizeBytes, title, avatarPosition | default, icon, description, long-text, light, dark, skeleton, value, disabled, readonly, saving, error, cancel, invalid, empty | cdp-avatar-upload |
| navigation | Cell(arrow) + Router adapter; Home account retains native Avatar | target | action | S6 | target | accountAvatar | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success | cdp-navigation |
| external-link | Cell + external-link Icon | HTTP(S) URL | action | S6 | url |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success | cdp-external-link |
| action | Cell + action label | action ID | action | S1 | actionId | actionLabel | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success | cdp-action |
| action-menu | Cell → ActionSheet | actions | select | S6 | actions |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, cancel | cdp-action-menu |
| confirm-action | Cell → Dialog | action ID | confirm | S1 | actionId, confirmation |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, cancel | cdp-confirm-action |
| danger-action | Cell(danger) → Dialog(danger confirm) | action ID | confirm | S1 | actionId, confirmation |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, cancel | cdp-danger-action |
| download | Cell + download Icon | action ID | action | S1 | actionId |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success | cdp-download |
| share | Cell + share Icon | action ID | action | S1 | actionId, unavailableReason |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success | cdp-share |
| swipe-navigation | SwipeCell + navigation Cell + right Buttons | target + actions | action | S6 | target, actions, equivalent |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, swipe-closed, swipe-open, swipe-switch, swipe-cancel, keyboard, cancel | cdp-swipe-navigation |
| swipe-avatar | SwipeCell + Cell(arrow) + Avatar + right Buttons | avatar + target + actions | action | S3 | target, actions, equivalent, avatar | avatarPosition | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, swipe-closed, swipe-open, swipe-switch, swipe-cancel, keyboard, cancel | cdp-swipe-avatar |
| swipe-status | SwipeCell + status Cell + right Buttons | StatusValue + actions | action | S1 | binding, actions, equivalent |  | default, icon, description, long-text, light, dark, skeleton, value, disabled, pending, error, success, swipe-closed, swipe-open, swipe-switch, swipe-cancel, keyboard, cancel | cdp-swipe-status |
| swipe-action | SwipeCell + action Cell + right Buttons | action ID + actions | action | S1 | actionId, actions, equivalent | actionLabel | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, swipe-closed, swipe-open, swipe-switch, swipe-cancel, keyboard, cancel | cdp-swipe-action |
| form-dialog | Cell → Dialog + Form + FormItem | FormConfig | form-submit | S6 | form |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, cancel, invalid, saving | cdp-form-dialog |
| form-page | Cell → CDP page + Form + FormItem | FormConfig + target | form-submit | S6 | form, target |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, cancel, invalid, saving | cdp-form-page |
| swipe-form-page | SwipeCell + form-page Cell + right Buttons | FormConfig + actions | form-submit | S6 | form, target, actions, equivalent |  | default, icon, description, long-text, light, dark, skeleton, disabled, pending, error, success, cancel, invalid, saving, swipe-closed, swipe-open, swipe-switch, swipe-cancel, keyboard | cdp-swipe-form-page |

## Form fields

Each field uses native FormItem and requires `name`, `kind`, and one of `label` or `labelKey`. Common optional fields are `help`, `rules`, `disabled`, and `readonly`. Selectors only update the form draft.

| Kind | FormItem composition | Value | Required | Optional |
|---|---|---|---|---|
| text | FormItem + Input | string |  | placeholder, maxLength |
| textarea | FormItem + Textarea | string |  | placeholder, maxLength |
| password | FormItem + Input(type=password) | string |  | placeholder, maxLength |
| number | FormItem + Input(type=number) | number \| null |  | placeholder, maxLength, min, max, step |
| stepper | FormItem + Stepper | number |  | min, max, step |
| switch | FormItem + Switch | boolean |  |  |
| checkbox | FormItem + Checkbox | boolean |  |  |
| radio-group | FormItem + RadioGroup + Radio | scalar | options |  |
| checkbox-group | FormItem + CheckboxGroup + Checkbox | scalar[] | options |  |
| picker | FormItem + Arrow → Popup(bottom) + Picker | scalar[] | columns |  |
| cascader | FormItem + Arrow → Cascader | scalar[] | options |  |
| tree-select | FormItem + Arrow → Popup + TreeSelect + Buttons | scalar[] | options |  |
| calendar | FormItem + Arrow → Calendar(single) | YYYY-MM-DD |  | minDate, maxDate |
| date-range | FormItem + Arrow → Calendar(range) | DateRange |  | minDate, maxDate |
| date-picker | FormItem + Arrow → Popup(bottom) + DateTimePicker(date) | YYYY-MM-DD |  | start, end |
| time-picker | FormItem + Arrow → Popup(bottom) + DateTimePicker(time) | HH:mm |  | start, end |
| datetime-picker | FormItem + Arrow → Popup(bottom) + DateTimePicker(datetime) | YYYY-MM-DD HH:mm |  | start, end |
| color-picker | FormItem + Arrow → Popup + ColorPicker + Buttons | color string |  | swatchColors |
| slider | FormItem + Slider | number |  | min, max, step |
| range-slider | FormItem + Slider(range) | [number, number] |  | min, max, step |
| rate | FormItem + Rate | number |  | count, allowHalf |
| segmented | FormItem + Segmented | scalar | options |  |
| upload | FormItem + Upload(autoUpload=false) | File[] |  | accept, maxFiles, maxSizeBytes |
| readonly | FormItem + Plain text | string |  |  |

## Calendar initial values

In both Widget and FormField, an empty string means no single date has been selected. A range with two empty string endpoints means no range has been selected. Confirmation commits only a valid canonical date or a complete ordered range.

## Limits

- Extra props and unregistered kinds are invalid. Widget configurations expose no slots, arbitrary components, renderer overrides, or native prop bags.
- Disabled, pending, and cancel apply only to interactive operations. Empty fixtures are omitted for contracts that do not accept an empty value. Swipe states and keyboard equivalents apply to SwipeCell only.
- Read-only kinds omit write and edit states. Validation states apply to configured text, numeric, upload, and Form validation. Group selectors demonstrate disabled options without replacing their native controls.
- Confirmed editors commit one value. Form fields commit to a local draft, then Form submits the full draft. Cursor pagination defaults to scroll, with an explicit manual mode.
- Picker scalar values use stable options. External links use HTTP(S). Raw passwords stay out of notes and logs. A secret becomes visible only after explicit reveal and clears when its row leaves the page.
