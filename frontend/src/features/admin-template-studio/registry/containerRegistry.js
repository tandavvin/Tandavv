// src/features/admin-template-studio/registry/containerRegistry.js
//
// Admin Studio Containers Registry.
// Containers group child elements inside layout modes supported by ContainerBlock.jsx.

import { isRenderableCustomSection } from "../../templates/runtime/registries/sectionRegistry";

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
            maxWidth: "1120px",
            background: "white",
            spacing: "normal",
        },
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
            maxWidth: "1120px",
            background: "white",
            spacing: "normal",
        },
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
            maxWidth: "1120px",
            background: "white",
            spacing: "normal",
        },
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
            maxWidth: "1200px",
            background: "white",
            spacing: "normal",
        },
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
            maxWidth: "1120px",
            background: "white",
            spacing: "normal",
        },
    },
];

export const STUDIO_CONTAINERS = RAW_STUDIO_CONTAINERS.filter((item) =>
    isRenderableCustomSection(item.sectionType)
);

export const STUDIO_CONTAINER_BY_ID = new Map(
    STUDIO_CONTAINERS.map((item) => [item.id, item])
);
