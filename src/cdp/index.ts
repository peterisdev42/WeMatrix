export { default as CdpPage } from './CdpPage.vue'

export type { PageAdapters, PageConfig } from './core/page'
export type { CdpIconName, DateRange, LocalText, Option, Range, RowState, Scalar, TreeOption, ValueSource, WidgetBinding, WriteResult } from './core/values'
export type { FormConfig, FormData, FormFieldConfig, FormFieldKind, FormFieldValues, FormValue } from './form/types'
export type { DataSource, ListBlock, RemoteBlock, SkeletonLayout, SkeletonTemplate } from './list/types'
export type { NavbarConfig } from './navbar/types'
export type { ActionOption, BrowserAdapter, Confirmation, FormWriteResult, NavigationAdapter, NavigationTarget, PageAction } from './runtime/actions'
export type { AvatarBadge, AvatarValue, CollapseValue, StatusValue, TagValue, WidgetConfig, WidgetKind } from './widget/types'
export { assertPageConfig } from './core/validate'
export { widgetRegistry, isWidgetKind } from './widget/registry'
export { formFieldCatalog, formFieldPattern, isFormFieldKind } from './form/catalog'
export type { CompositionPattern, WidgetEntry } from './widget/registry'
export { createFormFieldFixture, createFormFixture, fixtureOptions, fixtureTree, sampleOptions } from './form/fixtures'
export type { FixtureTranslate } from './form/fixtures'

/** @internal Directory composition for the built-in Playground. */
export { catalogExpansion } from './list/group-context'
