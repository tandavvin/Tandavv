// src/features/admin-template-studio/utils/elementUtils.js
//
// Node factories for Pages, Sections, Containers, and Elements.
// Generates IDs compatible with backend/utils/sanitize.js (^[a-z0-9][a-z0-9_-]{0,39}$).

import { STUDIO_ELEMENT_BY_ID } from "../registry/elementRegistry";
import { STUDIO_CONTAINER_BY_ID } from "../registry/containerRegistry";
import { STUDIO_SECTION_BY_ID } from "../registry/sectionRegistry";

export function makeSafeStudioId(prefix = "node", existingSet = new Set()) {
    const cleanPrefix = String(prefix || "node")
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "")
        .replace(/^[^a-z0-9]+/, "")
        .slice(0, 18) || "item";

    let counter = 1;
    let candidate = `${cleanPrefix}-${counter}`;
    while (existingSet.has(candidate)) {
        counter += 1;
        candidate = `${cleanPrefix}-${counter}`;
    }
    return candidate.slice(0, 40);
}

export function createElementNode(elementTypeId, existingIds = new Set()) {
    const spec = STUDIO_ELEMENT_BY_ID.get(elementTypeId) || {
        id: "heading",
        label: "Heading",
        elementKind: "heading",
        defaultData: { tag: "h2", text: "New Heading", align: "left" },
        defaultStyles: {},
        defaultLayout: {},
    };

    const id = makeSafeStudioId(`el-${spec.id}`, existingIds);

    return {
        id,
        kind: spec.elementKind,
        label: spec.label,
        libraryElementId: spec.id,
        visible: true,
        data: structuredClone(spec.defaultData || {}),
        styles: structuredClone(spec.defaultStyles || {}),
        layout: structuredClone(spec.defaultLayout || {}),
        responsive: { hideOnMobile: false, hideOnTablet: false, hideOnDesktop: false },
        dataSource: null,
        action: { type: "none", target: "" },
        customCss: "",
    };
}

export function createContainerNode(containerTypeId, existingIds = new Set()) {
    const spec = STUDIO_CONTAINER_BY_ID.get(containerTypeId) || {
        id: "container",
        label: "Container",
        layoutMode: "stack",
        defaults: {
            heading: "",
            subtitle: "",
            layoutMode: "stack",
            gap: "16px",
            maxWidth: "1120px",
            background: "white",
            spacing: "normal",
        },
    };

    const id = makeSafeStudioId(spec.id, existingIds);

    return {
        id,
        label: spec.label,
        type: "container",
        config: {
            type: "container",
            ...structuredClone(spec.defaults || {}),
            layout: {
                mode: spec.defaults?.layoutMode || spec.layoutMode || "stack",
                gap: spec.defaults?.gap || "16px",
            },
            elements: [],
            responsive: { hideOnMobile: false, hideOnTablet: false, hideOnDesktop: false },
            dataSource: null,
            styles: {},
            customCss: "",
        },
    };
}

export function createNestedContainerNode(containerTypeId, existingIds = new Set()) {
    const spec = STUDIO_CONTAINER_BY_ID.get(containerTypeId) || {
        id: "container",
        label: "Container",
        layoutMode: "flex",
        defaults: {
            heading: "",
            subtitle: "",
            layoutMode: "flex",
            gap: "12px",
            maxWidth: "100%",
            background: "transparent",
            spacing: "compact",
        },
    };

    const id = makeSafeStudioId(spec.id, existingIds);
    const mode = spec.defaults?.layoutMode || spec.layoutMode || "flex";

    return {
        id,
        kind: "container",
        type: "container",
        label: spec.label,
        visible: true,
        locked: false,
        layoutMode: mode,
        gap: spec.defaults?.gap || "12px",
        maxWidth: spec.defaults?.maxWidth || "100%",
        background: spec.defaults?.background || "white",
        spacing: spec.defaults?.spacing || "compact",
        elements: [],
        styles: {},
        layout: {
            mode,
            gap: spec.defaults?.gap || "12px",
            flexDirection: mode === "stack" ? "column" : "row",
            flexWrap: mode === "flex" || mode === "flex-wrap" ? "wrap" : "nowrap",
        },
        responsive: { hideOnMobile: false, hideOnTablet: false, hideOnDesktop: false },
        dataSource: null,
        customCss: "",
    };
}

export function createSectionNode(sectionId, existingIds = new Set()) {
    const spec = STUDIO_SECTION_BY_ID.get(sectionId);
    if (!spec) {
        const fallbackId = makeSafeStudioId("section", existingIds);
        return {
            id: fallbackId,
            label: "Custom Section",
            kind: "custom",
            type: "text",
            config: {
                type: "text",
                heading: "New Section",
                body: "Add content in the right Properties panel.",
                background: "white",
                spacing: "normal",
            },
        };
    }

    if (spec.kind === "core") {
        return {
            id: spec.coreId,
            label: spec.label,
            kind: "core",
            config: {
                ...structuredClone(spec.defaults || {}),
                visible: true,
            },
        };
    }

    const id = makeSafeStudioId(spec.sectionType, existingIds);
    return {
        id,
        label: spec.label,
        kind: "custom",
        type: spec.sectionType,
        config: {
            ...structuredClone(spec.defaults || {}),
            type: spec.sectionType,
            visible: true,
        },
    };
}

export function createPageNode({ name, slug, existingPages = [] }) {
    const existingIds = new Set(existingPages.map((p) => p.id));
    const cleanSlug =
        "/" +
        String(slug || name || "page")
            .trim()
            .toLowerCase()
            .replace(/^\/+|\/+$/g, "")
            .replace(/[^a-z0-9/_-]+/g, "-")
            .replace(/-+/g, "-");

    const baseId = cleanSlug.replace(/^\/+/, "").replace(/\//g, "-") || "page";
    const id = makeSafeStudioId(baseId, existingIds);

    return {
        id,
        name: String(name || "New Page").trim() || "New Page",
        slug: cleanSlug === "/" ? `/${id}` : cleanSlug,
        isHomePage: false,
        sections: [
            { id: "navbar", label: "Navbar" },
            { id: "hero", label: `${name || "Page"} Hero` },
            { id: "footer", label: "Footer" },
        ],
        content: {
            hero: {
                variant: "centered",
                visible: true,
                eyebrow: name || "Page",
                title: `${name || "New"} Page`,
                subtitle: "Add containers, sections, and elements from the + Add panel.",
                buttonText: "Get Started",
                buttonLink: "#footer",
            },
            products: { visible: false },
            about: { visible: false },
            testimonials: { visible: false },
        },
        custom: {},
        seo: { title: name || "New Page", description: "" },
    };
}
