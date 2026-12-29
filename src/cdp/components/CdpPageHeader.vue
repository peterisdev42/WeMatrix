<template>
    <header class="cdp-page-header">
        <div class="cdp-page-header__surface">
            <slot />
            <div v-if="$slots.search" class="cdp-page-header__search"><slot name="search" /></div>
        </div>
        <slot name="tools" />
    </header>
</template>

<style scoped>
.cdp-page-header {
    min-width: 0;
    flex: none;
}
.cdp-page-header__surface {
    background: var(--td-bg-color-container);
}
.cdp-page-header__search {
    padding: var(--td-spacer, 8px) var(--td-cell-group-card-horizontal-padding, 16px);
}
</style>
