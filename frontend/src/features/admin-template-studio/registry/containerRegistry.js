// src/features/admin-template-studio/registry/containerRegistry.js
//
// Admin Studio Containers Registry with declarative `propertySchema`.

import { isRenderableCustomSection } from "../../templates/runtime/registries/sectionRegistry";

const CONTAINER_SCHEMA = [
    { tab: "content", path: "heading", label: "Container Heading", type: "text", placeholder: "Optional heading" },
    { tab: "content", path: "subtitle", label: "Container Subtitle", type: "textarea", rows: 2 },
    {
        tab: "content",
        path: "layoutMode",
        label: "Layout Mode",
        type: "select",
        options: [
            { value: "flex", label: "Flexbox (Responsive)" },
            { value: "flex-wrap", label: "Flexbox Wrap" },
            { value: "stack", label: "Vertical Stack" },
            { value: "grid", label: "CSS Grid (Custom Tracks)" },
            { value: "grid-2", label: "Grid (2 Columns)" },
            { value: "grid-3", label: "Grid (3 Columns)" },
            { value: "grid-4", label: "Grid (4 Columns)" },
            { value: "absolute", label: "Absolute (Free X/Y Position)" },
        ],
    },
    {
        tab: "style",
        path: "background",
        label: "Surface Background",
        type: "select",
        options: [
            { value: "white", label: "White" },
            { value: "gray", label: "Soft Gray" },
            { value: "brand", label: "Brand Tint" },
            { value: "dark", label: "Dark" },
        ],
    },
    {
        tab: "layout",
        path: "spacing",
        label: "Vertical Spacing",
        type: "select",
        options: [
            { value: "compact", label: "Compact" },
            { value: "normal", label: "Normal" },
            { value: "spacious", label: "Spacious" },
        ],
    },
    { tab: "layout", path: "gap", label: "Child Gap", type: "text", placeholder: "16px" },
    { tab: "layout", path: "maxWidth", label: "Max Width Class", type: "text", placeholder: "max-w-6xl" },
];

const RAW_STUDIO_CONTAINERS = [
    {
        id: "container",
        label: "Container",
        description: "Vertical stack wrapper for grouping elements",
        layoutMode: "stack",
        iconName: "Square",
        sectionType: "container",
        defaults: {
            heading: "",
            subtitle: "",
            layoutMode: "stack",
            gap: "16px",
            maxWidth: "max-w-6xl",
            background: "white",
            spacing: "normal",
        },
        propertySchema: CONTAINER_SCHEMA,
    },
    {
        id: "row",
        label: "Row",
        description: "Horizontal multi-item row container",
        layoutMode: "grid-2",
        iconName: "Rows2",
        sectionType: "container",
        defaults: {
            heading: "",
            subtitle: "",
            layoutMode: "grid-2",
            gap: "24px",
            maxWidth: "max-w-6xl",
            background: "white",
            spacing: "normal",
        },
        propertySchema: CONTAINER_SCHEMA,
    },
    {
        id: "column",
        label: "Columns (3)",
        description: "Three-column structured content container",
        layoutMode: "grid-3",
        iconName: "Columns3",
        sectionType: "container",
        defaults: {
            heading: "",
            subtitle: "",
            layoutMode: "grid-3",
            gap: "24px",
            maxWidth: "max-w-6xl",
            background: "white",
            spacing: "normal",
        },
        propertySchema: CONTAINER_SCHEMA,
    },
    {
        id: "grid",
        label: "Grid",
        description: "Four-column responsive grid layout",
        layoutMode: "grid-4",
        iconName: "LayoutGrid",
        sectionType: "container",
        defaults: {
            heading: "",
            subtitle: "",
            layoutMode: "grid-4",
            gap: "20px",
            maxWidth: "max-w-6xl",
            background: "white",
            spacing: "normal",
        },
        propertySchema: CONTAINER_SCHEMA,
    },
    {
        id: "flexbox",
        label: "Flexbox",
        description: "Adaptive wrap-friendly flex layout",
        layoutMode: "flex-wrap",
        iconName: "Component",
        sectionType: "container",
        defaults: {
            heading: "",
            subtitle: "",
            layoutMode: "flex-wrap",
            gap: "16px",
            maxWidth: "max-w-6xl",
            background: "white",
            spacing: "normal",
        },
        propertySchema: CONTAINER_SCHEMA,
    },
];

export const STUDIO_CONTAINERS = RAW_STUDIO_CONTAINERS.filter((item) =>
    isRenderableCustomSection(item.sectionType)
);

export const STUDIO_CONTAINER_BY_ID = new Map(
    STUDIO_CONTAINERS.map((item) => [item.id, item])
);

export function getContainerPropertySchema() {
    return CONTAINER_SCHEMA;
}
