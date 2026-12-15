// Independently transcribed from SPEC 1.1 §§5.1–5.3 and §6.1.
const widgetRows = `
readonly|cell|none|S1|Cell + note
readonly-multiline|cell|none|S5|Cell + description
readonly-collapse|cell|none|S2|Collapse + CollapsePanel + native header Cell
copy-text|cell|action|S1|Cell + note + copy Icon
secret|cell|toggle-view|S1|Cell + masked note + visibility Icon
status|cell|none|S1|Cell + Badge + status text
tag|cell|none|S1|Cell + Tag (note or label)
avatar|cell|none|S3|Cell + Avatar (left or right)
text|cell|confirm|S1|Cell → Dialog + Input
textarea|cell|confirm|S2|Cell → resizable bottom Popup + Textarea
password|cell|confirm|S1|Cell → Dialog + Input(type=password)
number|cell|confirm|S1|Cell → Dialog + Input(type=number)
stepper|cell|change|S4|Cell + Stepper
switch|cell|change|S4|Cell + Switch
checkbox|cell|change|S4|Cell + Checkbox
radio-group|cell|confirm|S1|Cell → Popup + RadioGroup + Radio + Buttons
checkbox-group|cell|confirm|S1|Cell → Popup + CheckboxGroup + Checkbox + Buttons
action-sheet|cell|select|S1|Cell → ActionSheet
picker|cell|confirm|S1|Cell → Popup(bottom) + Picker
cascader|cell|confirm|S1|Cell → Cascader
tree-select|cell|confirm|S1|Cell → Popup + TreeSelect + Buttons
segmented|cell|change|S4|Cell + Segmented below content
slider|cell|drag-end|S4|Cell + Slider below content
range-slider|cell|drag-end|S4|Cell + Slider(range) below content
rate|cell|change|S4|Cell + Rate
color-picker|cell|confirm|S1|Cell → Popup + ColorPicker + Buttons
calendar|cell|confirm|S1|Cell → Calendar(single)
date-range|cell|confirm|S1|Cell → Calendar(range)
date-picker|cell|confirm|S1|Cell → Popup(bottom) + DateTimePicker(date)
time-picker|cell|confirm|S1|Cell → Popup(bottom) + DateTimePicker(time)
datetime-picker|cell|confirm|S1|Cell → Popup(bottom) + DateTimePicker(datetime)
duration|cell|confirm|S1|Cell → Popup(bottom) + Picker(amount and unit)
file-picker|cell|choose-file|S1|Cell → HTML file input
file-upload|cell|confirm|S1|Cell → Popup + Upload + Buttons
image-upload|cell|confirm|S1|Cell → Popup + Upload + ImageViewer + Buttons
avatar-upload|cell|confirm|S3|Cell + Avatar → Popup + Upload + Buttons
navigation|cell|action|S6|Cell(arrow) + Router adapter; Home account retains native Avatar
external-link|cell|action|S6|Cell + external-link Icon
action|cell|action|S1|Cell + action label
action-menu|cell|select|S6|Cell → ActionSheet
confirm-action|cell|confirm|S1|Cell → Dialog
danger-action|cell|confirm|S1|Cell(danger) → Dialog(danger confirm)
download|cell|action|S1|Cell + download Icon
share|cell|action|S1|Cell + share Icon
swipe-navigation|swipe|action|S6|SwipeCell + navigation Cell + right Buttons
swipe-avatar|swipe|action|S3|SwipeCell + Cell(arrow) + Avatar + right Buttons
swipe-status|swipe|action|S1|SwipeCell + status Cell + right Buttons
swipe-action|swipe|action|S1|SwipeCell + action Cell + right Buttons
form-dialog|cell|form-submit|S6|Cell → Dialog + Form + FormItem
form-page|cell|form-submit|S6|Cell → CDP page + Form + FormItem
swipe-form-page|swipe|form-submit|S6|SwipeCell + form-page Cell + right Buttons
`

const fieldRows = `
text|Input
textarea|Textarea
password|Input(type=password)
number|Input(type=number)
stepper|Stepper
switch|Switch
checkbox|Checkbox
radio-group|RadioGroup + Radio
checkbox-group|CheckboxGroup + Checkbox
picker|Arrow → Popup(bottom) + Picker
cascader|Arrow → Cascader
tree-select|Arrow → Popup + TreeSelect + Buttons
calendar|Arrow → Calendar(single)
date-range|Arrow → Calendar(range)
date-picker|Arrow → Popup(bottom) + DateTimePicker(date)
time-picker|Arrow → Popup(bottom) + DateTimePicker(time)
datetime-picker|Arrow → Popup(bottom) + DateTimePicker(datetime)
color-picker|Arrow → Popup + ColorPicker + Buttons
slider|Slider
range-slider|Slider(range)
rate|Rate
segmented|Segmented
upload|Upload(autoUpload=false)
readonly|Plain text
`

export const specWidgets = widgetRows
    .trim()
    .split('\n')
    .map((row) => {
        const [kind = '', container, commit, skeleton, composition] = row.split('|')
        return { kind, container, commit, skeleton, composition }
    })
export const specFields = fieldRows
    .trim()
    .split('\n')
    .map((row) => {
        const [kind = '', control] = row.split('|')
        return { kind, control }
    })
