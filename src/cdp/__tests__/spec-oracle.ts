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
text|cell|confirm|S1|Cell → Dialog + Form + Card CellGroup + FormItem + Cell + Input
textarea|cell|confirm|S2|Cell → Sheet + Form + FormItem + Textarea
password|cell|confirm|S1|Cell → Dialog + Form + Card CellGroup + FormItem + Cell + password input
number|cell|confirm|S1|Cell → Dialog + Form + Card CellGroup + FormItem + Cell + Input(type=number)
stepper|cell|change|S4|Cell note + Stepper
switch|cell|change|S4|Cell rightIcon + Switch
checkbox|cell|change|S4|Cell rightIcon + square Checkbox
radio-group|cell|confirm|S1|Cell → Popup(bottom) + RadioGroup + circular Radio + Buttons
checkbox-group|cell|confirm|S1|Cell → Popup(bottom) + CheckboxGroup + square Checkbox + Buttons
action-sheet|cell|select|S1|Cell → ActionSheet (immediate, no selection marker)
picker|cell|confirm|S1|Cell → Popup(bottom) + Picker
cascader|cell|confirm|S1|Cell → Cascader
tree-select|cell|confirm|S1|Cell → Popup + TreeSelect + Buttons
segmented|cell|change|S4|Cell description + Segmented (legacy only)
slider|cell|drag-end|S4|Cell description + Slider; live note
range-slider|cell|drag-end|S4|Cell description + Slider(range); live note
rate|cell|change|S4|Cell note + Rate
color-picker|cell|confirm|S1|Cell → Popup + ColorPicker(multiple) + Buttons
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
navigation|cell|action|S6|Cell + optional account Avatar and SPA arrow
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
text|Cell + Input
textarea|Cell → Sheet + Form + FormItem + Textarea
password|Cell + password input
number|Cell + Input(type=number)
stepper|Cell note + Stepper
switch|Cell rightIcon + Switch
checkbox|Cell rightIcon + square Checkbox
radio-group|Cell → Popup(bottom) + RadioGroup + circular Radio + Buttons
checkbox-group|Cell → Popup(bottom) + CheckboxGroup + square Checkbox + Buttons
picker|Cell(arrow) → Popup(bottom) + Picker
cascader|Cell(arrow) → Cascader
tree-select|Cell(arrow) → Popup + TreeSelect + Buttons
calendar|Cell(arrow) → Calendar(single)
date-range|Cell(arrow) → Calendar(range)
date-picker|Cell(arrow) → Popup(bottom) + DateTimePicker(date)
time-picker|Cell(arrow) → Popup(bottom) + DateTimePicker(time)
datetime-picker|Cell(arrow) → Popup(bottom) + DateTimePicker(datetime)
color-picker|Cell(arrow) → Popup + ColorPicker + Buttons
slider|Cell description + Slider; live note
range-slider|Cell description + Slider(range); live note
rate|Cell note + Rate
segmented|Cell description + Segmented (legacy only)
upload|Cell + Upload(autoUpload=false)
readonly|Cell + note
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
