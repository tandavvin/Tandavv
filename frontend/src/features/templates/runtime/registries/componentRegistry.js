// src/features/templates/runtime/registries/componentRegistry.js
//
// Runtime Component Registry:
// Defines ONLY the component/element kinds that published websites and previews
// can safely render via ComponentRenderer -> ElementRenderer.
// Kept strictly independent of editor UI, sidebar catalogs, and plan prompts.

export const RUNTIME_ELEMENT_KINDS = new Set([
    "heading",
    "paragraph",
    "badge",
    "button",
    "button_group",
    "image",
    "video",
    "card",
    "icon_box",
    "list",
    "alert",
    "divider",
    "spacer",
    "socials",
    "text_link",
    "icon",
    "container",
    "commerce_widget",
    "interactive_widget",
    "custom_html",
]);

export function isRenderableElementKind(kind) {
    if (!kind || typeof kind !== "string") return false;
    return RUNTIME_ELEMENT_KINDS.has(kind);
}

export function getRenderableElementKinds() {
    return Array.from(RUNTIME_ELEMENT_KINDS);
}
