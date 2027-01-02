// src/features/admin-template-studio/registry/propertyRegistry.js
//
// Resolves the dynamic `propertySchema` for any selected Studio node directly
// from element, container, section, page, or website registry definitions.

import { findElementSchemaSpec } from "./elementRegistry";
import { getContainerPropertySchema } from "./containerRegistry";
import { findSectionSchemaSpec } from "./sectionRegistry";

export const PROPERTY_TABS = [
    { id: "content", label: "Content" },
    { id: "style", label: "Style" },
    { id: "layout", label: "Layout" },
    { id: "responsive", label: "Responsive" },
    { id: "data", label: "Data" },
    { id: "action", label: "Action" },
    { id: "advanced", label: "Advanced" },
];

export const TABS_BY_NODE_TYPE = {
    website: ["style", "advanced"],
    page: ["content", "advanced"],
    section: ["content", "style", "layout", "responsive", "data", "action", "advanced"],
    container: ["content", "style", "layout", "responsive", "data", "action", "advanced"],
    element: ["content", "style", "layout", "responsive", "data", "action", "advanced"],
};

const PAGE_SCHEMA = [
    { tab: "content", path: "name", label: "Page Name", type: "text" },
    {
        tab: "content",
        path: "slug",
        label: "Page URL Slug",
        type: "text",
        disabledIf: (data) => Boolean(data?.isHomePage),
    },
    { tab: "content", path: "seo.title", label: "SEO Meta Title", type: "text" },
    { tab: "content", path: "seo.description", label: "SEO Description", type: "textarea", rows: 3 },
];

const FALLBACK_SECTION_SCHEMA = [
    { tab: "content", path: "heading", label: "Heading", type: "text" },
    { tab: "content", path: "subtitle", label: "Subtitle", type: "textarea", rows: 3 },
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
];

const NAV_LINKS_GROUP_SCHEMA = [
    { tab: "content", path: "label", label: "Container Name", type: "text" },
    { tab: "layout", path: "layout.gap", label: "Link Gap", type: "text", placeholder: "24px" },
    {
        tab: "layout",
        path: "layout.justifyContent",
        label: "Horizontal Align",
        type: "select",
        options: [
            { value: "flex-start", label: "Start" },
            { value: "center", label: "Center" },
            { value: "flex-end", label: "End" },
            { value: "space-between", label: "Space Between" },
        ],
    },
];

const NAV_LINK_ITEM_SCHEMA = [
    { tab: "content", path: "data.text", label: "Link Label", type: "text" },
    { tab: "content", path: "data.link", label: "Link URL", type: "url", placeholder: "/about" },
    { tab: "content", path: "data.badge", label: "Badge (optional)", type: "text", placeholder: "New" },
    { tab: "content", path: "data.openInNewTab", label: "Open in New Tab", type: "toggle" },
    { tab: "content", path: "data.active", label: "Mark Link Active", type: "toggle" },
    { tab: "content", path: "data.underline", label: "Underline Hover", type: "toggle" },
    { tab: "style", path: "styles.transition", label: "Transition", type: "text", placeholder: "all 200ms ease" },
    { tab: "style", path: "styles.hoverColor", label: "Quick Hover Color", type: "color" },
];

const TEXT_ELEMENT_KINDS = new Set([
    "heading",
    "paragraph",
    "text_link",
    "badge",
    "button",
    "button_group",
    "list",
    "alert",
    "card",
]);

/**
 * Registry-driven capability flags describing which styling controls apply
 * for the selected node so irrelevant sections (e.g. typography on an Image) stay hidden.
 */
export function getNodeStyleCapabilities(nodeInfo) {
    if (!nodeInfo || nodeInfo.nodeType === "website" || nodeInfo.nodeType === "page") {
        return {
            typography: false,
            background: false,
            border: false,
            shadowEffects: false,
            spacing: false,
            interactionStates: false,
        };
    }

    if (nodeInfo.nodeType === "container" || nodeInfo.nodeType === "section") {
        return {
            typography: false,
            background: true,
            border: true,
            shadowEffects: true,
            spacing: true,
            interactionStates: true,
            containerAppearance: true,
        };
    }

    const kind = nodeInfo.data?.kind || "";
    const role = nodeInfo.data?.role || "";
    const isNavLink = kind === "text_link" || role === "nav-link";
    const isImage = kind === "image";
    const isButton = kind === "button" || kind === "button_group";
    const isBadge = kind === "badge";
    const hasTypography =
        TEXT_ELEMENT_KINDS.has(kind) ||
        isNavLink ||
        role === "nav-brand" ||
        kind === "commerce_widget" ||
        kind === "interactive_widget";

    return {
        typography: hasTypography && !isImage,
        background: true,
        border: true,
        shadowEffects: true,
        spacing: true,
        interactionStates: true,
        mediaAppearance: isImage,
        buttonAppearance: isButton,
        navLinkAppearance: isNavLink,
        badgeAppearance: isBadge,
    };
}

export function getPropertySchemaForNode(nodeInfo) {
    if (!nodeInfo) return [];
    if (nodeInfo.nodeType === "page") return PAGE_SCHEMA;
    if (nodeInfo.nodeType === "container" || nodeInfo.data?.kind === "container" || nodeInfo.data?.type === "container") {
        return getContainerPropertySchema();
    }
    if (nodeInfo.nodeType === "element") {
        if (nodeInfo.data?.kind === "nav_links_group" || nodeInfo.data?.role === "nav-links") {
            return NAV_LINKS_GROUP_SCHEMA;
        }
        if (nodeInfo.data?.kind === "text_link" || nodeInfo.data?.role === "nav-link") {
            return NAV_LINK_ITEM_SCHEMA;
        }
        const spec = findElementSchemaSpec(nodeInfo.data);
        return spec?.propertySchema || [
            { tab: "content", path: "label", label: "Element Label", type: "text" },
            { tab: "content", path: "data.text", label: "Text", type: "textarea", rows: 2 },
        ];
    }
    if (nodeInfo.nodeType === "section") {
        const spec = findSectionSchemaSpec(nodeInfo.sectionId, nodeInfo.data);
        return spec?.propertySchema || FALLBACK_SECTION_SCHEMA;
    }
    return [];
}

export function getByDotPath(obj, dotPath) {
    if (!obj || !dotPath) return undefined;
    return String(dotPath)
        .split(".")
        .reduce((acc, part) => (acc != null ? acc[part] : undefined), obj);
}

export function setByDotPath(obj, dotPath, value) {
    if (!obj || !dotPath) return;
    const parts = String(dotPath).split(".");
    let cursor = obj;
    for (let i = 0; i < parts.length - 1; i += 1) {
        const key = parts[i];
        if (!cursor[key] || typeof cursor[key] !== "object") {
            cursor[key] = {};
        }
        cursor = cursor[key];
    }
    cursor[parts[parts.length - 1]] = value;
}
