import * as TDesign from 'tdesign-mobile-vue'

export function runtimeExports() {
    return Object.keys(TDesign).sort()
}

export function runtimeApi() {
    return {
        cell: typeof TDesign.Cell,
        picker: typeof TDesign.Picker,
        toast: typeof TDesign.ToastPlugin,
        message: typeof TDesign.MessagePlugin.info,
        dialog: typeof TDesign.DialogPlugin.confirm,
        actionSheet: typeof TDesign.ActionSheetPlugin.show,
        checkTag: typeof TDesign.CheckTag,
        version: TDesign.version,
    }
}
