// src/features/admin-template-studio/clipboard/duplicateNode.js

import { getPageById } from "../utils/treeUtils";
import { makeSafeStudioId } from "../utils/elementUtils";
import { collectSubtreeIds } from "../utils/layoutEngine";
import { extractCopyPayload } from "./copyNode";

/**
 * Validate/preserve element actions when cloning across pages cleanly.
 */
function sanitizeClonedAction(action, validSectionIds = null) {
    if (!action || typeof action !== "object") return { type: "none", target: "" };
    const next = structuredClone(action);
    if (
        validSectionIds &&
        next.type === "scroll" &&
        typeof next.target === "string" &&
        next.target.startsWith("#")
    ) {
        const targetId = next.target.slice(1);
        if (targetId && !validSectionIds.has(targetId)) {
            next.target = "#top";
        }
    }
    return next;
}

/**
 * Regenerate unique element ID without mutating valid bindings/actions.
 */
export function regenerateElementTree(element, existingElIds = new Set(), validSectionIds = null) {
    collectSubtreeIds(element, existingElIds);
    const clone = structuredClone(element || {});
    const isContainer = clone.kind === "container" || clone.type === "container";
    const base = String(
        clone.libraryElementId || (isContainer ? "cont" : clone.kind) || clone.id || "el"
    )
        .replace(/^el-/, "")
        .slice(0, 14);
    const nextId = makeSafeStudioId(isContainer ? base : `el-${base}`, existingElIds);
    existingElIds.add(nextId);

    clone.id = nextId;
    clone.action = sanitizeClonedAction(clone.action, validSectionIds);
    if (clone.dataSource) {
        clone.dataSource = structuredClone(clone.dataSource);
    }
    if (Array.isArray(clone.elements)) {
        clone.elements = clone.elements.map((child) =>
            regenerateElementTree(child, existingElIds, validSectionIds)
        );
    }
    if (Array.isArray(clone.children)) {
        clone.children = clone.children.map((child) =>
            regenerateElementTree(child, existingElIds, validSectionIds)
        );
    }
    return clone;
}

/**
 * Convert a copied section snapshot (core or custom) into a fresh custom/container/core entry
 * with freshly regenerated IDs so copied trees never collide with original sections.
 */
export function cloneSectionWithFreshIds(
    snapshot,
    existingSectionIds = new Set(),
    destPageSectionIds = null,
    { labelSuffix = "" } = {}
) {
    const origEntry = snapshot?.sectionEntry || {};
    const origData = snapshot?.sectionData || {};
    const origId = origEntry.id || "section";

    if (snapshot?.isCore) {
        // Core singletons (navbar/footer/hero/products/about/testimonials):
        // If duplicating within or onto a page where that core ID already exists, convert hero/about/cta
        // or copy as a custom container/section representation if custom, or return core if absent.
        if (!existingSectionIds.has(origId) && origId !== "navbar" && origId !== "footer") {
            existingSectionIds.add(origId);
            return {
                mode: "core",
                id: origId,
                entry: { id: origId, label: origEntry.label || origId },
                data: structuredClone(origData),
            };
        }

        // Fallback: duplicate core Hero/About/Testimonials/Products into a reusable custom section
        const newId = makeSafeStudioId(`${origId}-copy`, existingSectionIds);
        existingSectionIds.add(newId);

        if (origId === "hero") {
            return {
                mode: "custom",
                id: newId,
                entry: {
                    id: newId,
                    label: `${origEntry.label || "Hero"}${labelSuffix}`,
                    type: "cta",
                },
                data: {
                    type: "cta",
                    eyebrow: origData.eyebrow || "",
                    heading: origData.title || "Hero Copy",
                    subtitle: origData.subtitle || "",
                    buttonText: origData.buttonText || "Explore",
                    buttonLink: origData.buttonLink || "#products",
                    background: origData.background || "brand",
                    spacing: origData.spacing || "normal",
                    visible: origData.visible !== false,
                },
            };
        }

        if (origId === "about") {
            return {
                mode: "custom",
                id: newId,
                entry: {
                    id: newId,
                    label: `${origEntry.label || "About"}${labelSuffix}`,
                    type: "text",
                },
                data: {
                    type: "text",
                    eyebrow: origData.badge || "About",
                    heading: origData.title || "About Us",
                    body: origData.description || origData.body || "",
                    background: origData.background || "white",
                    spacing: origData.spacing || "normal",
                    visible: origData.visible !== false,
                },
            };
        }

        if (origId === "products") {
            return {
                mode: "custom",
                id: newId,
                entry: {
                    id: newId,
                    label: `${origEntry.label || "Products"}${labelSuffix}`,
                    type: "cards",
                },
                data: {
                    type: "cards",
                    eyebrow: origData.eyebrow || "Catalog",
                    heading: origData.title || "Featured Items",
                    subtitle: origData.subtitle || "",
                    columns: Number(origData.columns || 3),
                    items: Array.isArray(origData.items) ? structuredClone(origData.items) : [],
                    background: origData.background || "white",
                    spacing: origData.spacing || "normal",
                    visible: origData.visible !== false,
                },
            };
        }

        return {
            mode: "custom",
            id: newId,
            entry: {
                id: newId,
                label: `${origEntry.label || origId}${labelSuffix}`,
                type: "text",
            },
            data: {
                type: "text",
                heading: origData.title || origData.heading || origEntry.label || "Section",
                body: origData.subtitle || origData.description || "",
                background: origData.background || "white",
                spacing: origData.spacing || "normal",
                visible: origData.visible !== false,
            },
        };
    }

    // Custom section / container / standalone element section
    const clonedData = structuredClone(origData);
    const typeSlug = clonedData.type || origEntry.type || "section";
    const nextSecId = makeSafeStudioId(typeSlug, existingSectionIds);
    existingSectionIds.add(nextSecId);

    const nextEntry = {
        ...structuredClone(origEntry),
        id: nextSecId,
        label: `${origEntry.label || typeSlug}${labelSuffix}`,
    };

    if (clonedData.type === "container" && Array.isArray(clonedData.elements)) {
        const childIds = new Set();
        clonedData.elements = clonedData.elements.map((el) =>
            regenerateElementTree(el, childIds, destPageSectionIds)
        );
    } else if (clonedData.type === "element" && clonedData.element) {
        const childIds = new Set();
        clonedData.element = regenerateElementTree(
            clonedData.element,
            childIds,
            destPageSectionIds
        );
        clonedData.data = clonedData.element.data;
        clonedData.styles = clonedData.element.styles;
        clonedData.layout = clonedData.element.layout;
        clonedData.responsive = clonedData.element.responsive;
        clonedData.dataSource = clonedData.element.dataSource;
        clonedData.action = clonedData.element.action;
    }

    return {
        mode: "custom",
        id: nextSecId,
        entry: nextEntry,
        data: clonedData,
    };
}

/**
 * Duplicate a full page, regenerating internal custom IDs and assigning a unique slug & non-home state.
 */
export function clonePageWithFreshIds(origPage, existingPages = [], { nameSuffix = " Copy" } = {}) {
    const existingPageIds = new Set(existingPages.map((p) => p.id));
    const existingSlugs = new Set(existingPages.map((p) => String(p.slug || "").toLowerCase()));

    const baseName = String(origPage?.name || "Page").trim();
    const nextName = `${baseName}${nameSuffix}`.slice(0, 60);
    const nextId = makeSafeStudioId(`${origPage?.id || "page"}-copy`, existingPageIds);

    const rawSlugBase =
        origPage?.slug === "/" ? "/home-copy" : `${origPage?.slug || "/page"}-copy`;
    let slug = rawSlugBase.toLowerCase().replace(/[^a-z0-9/_-]+/g, "-");
    if (!slug.startsWith("/")) slug = `/${slug}`;
    let counter = 2;
    while (existingSlugs.has(slug)) {
        slug = `${rawSlugBase}-${counter}`.toLowerCase();
        counter += 1;
    }

    const cloned = structuredClone(origPage);
    const oldSections = Array.isArray(cloned.sections) ? cloned.sections : [];
    const newSecIds = new Set();
    const nextSections = [];
    const nextCustom = {};

    for (const entry of oldSections) {
        if (
            entry.id === "navbar" ||
            entry.id === "hero" ||
            entry.id === "products" ||
            entry.id === "about" ||
            entry.id === "testimonials" ||
            entry.id === "footer"
        ) {
            newSecIds.add(entry.id);
            nextSections.push({ ...entry });
            continue;
        }
        const secCfg = cloned.custom?.[entry.id];
        if (!secCfg) continue;
        const rebuilt = cloneSectionWithFreshIds(
            { isCore: false, sectionEntry: entry, sectionData: secCfg },
            newSecIds,
            newSecIds
        );
        nextSections.push(rebuilt.entry);
        nextCustom[rebuilt.id] = rebuilt.data;
    }

    return {
        id: nextId,
        name: nextName,
        slug,
        isHomePage: false,
        showInNav: origPage?.showInNav !== false,
        sections: nextSections,
        content: cloned.content && typeof cloned.content === "object" ? cloned.content : {},
        custom: nextCustom,
        seo: {
            ...(cloned.seo || {}),
            title: nextName,
        },
    };
}

/**
 * Duplicate an Element, Section, Container, or Page right beside the original in studioConfig.
 */
export function duplicateStudioNode(studioConfig, nodeId) {
    if (!studioConfig || !nodeId || nodeId === "website") {
        return { nextConfig: studioConfig, selectedNodeId: nodeId };
    }

    const parts = nodeId.split(":");
    const kind = parts[0];
    const next = structuredClone(studioConfig);

    if (kind === "page" && parts[1]) {
        const orig = getPageById(next, parts[1]);
        if (!orig) return { nextConfig: studioConfig, selectedNodeId: nodeId };
        const copyPage = clonePageWithFreshIds(orig, next.pages || []);
        const idx = next.pages.findIndex((p) => p.id === orig.id);
        next.pages.splice(idx + 1, 0, copyPage);
        return { nextConfig: next, selectedNodeId: `page:${copyPage.id}` };
    }

    if (kind === "element" && parts[1] && parts[2]) {
        const [, pageId, sectionId, elementId] = parts;
        const page = getPageById(next, pageId);
        const secCfg = page?.custom?.[sectionId];
        if (!page || !secCfg) return { nextConfig: studioConfig, selectedNodeId: nodeId };

        const pageSecIds = new Set((page.sections || []).map((s) => s.id));
        if (secCfg.type === "container") {
            const list = [...(secCfg.elements || [])];
            const idx = list.findIndex((el) => el.id === elementId);
            if (idx < 0) return { nextConfig: studioConfig, selectedNodeId: nodeId };
            const existingElIds = new Set(list.map((e) => e.id));
            const clonedEl = regenerateElementTree(list[idx], existingElIds, pageSecIds);
            clonedEl.label = `${list[idx].label || list[idx].kind} Copy`;
            list.splice(idx + 1, 0, clonedEl);
            secCfg.elements = list;
            return {
                nextConfig: next,
                selectedNodeId: `element:${page.id}:${sectionId}:${clonedEl.id}`,
            };
        }

        if (secCfg.type === "element") {
            const snap = extractCopyPayload(next, `section:${page.id}:${sectionId}`);
            if (!snap) return { nextConfig: studioConfig, selectedNodeId: nodeId };
            const rebuilt = cloneSectionWithFreshIds(snap, pageSecIds, pageSecIds, {
                labelSuffix: " Copy",
            });
            const secIdx = (page.sections || []).findIndex((s) => s.id === sectionId);
            page.sections.splice(secIdx + 1, 0, rebuilt.entry);
            page.custom = { ...(page.custom || {}), [rebuilt.id]: rebuilt.data };
            return {
                nextConfig: next,
                selectedNodeId: `element:${page.id}:${rebuilt.id}:${rebuilt.data.element?.id || "main"}`,
            };
        }
    }

    if (kind === "section" && parts[1] && parts[2]) {
        const [, pageId, sectionId] = parts;
        if (sectionId === "navbar" || sectionId === "footer") {
            return { nextConfig: studioConfig, selectedNodeId: nodeId };
        }
        const page = getPageById(next, pageId);
        if (!page) return { nextConfig: studioConfig, selectedNodeId: nodeId };

        const snap = extractCopyPayload(next, nodeId);
        if (!snap) return { nextConfig: studioConfig, selectedNodeId: nodeId };

        const pageSecIds = new Set((page.sections || []).map((s) => s.id));
        const rebuilt = cloneSectionWithFreshIds(snap, pageSecIds, pageSecIds, {
            labelSuffix: " Copy",
        });

        const secIdx = (page.sections || []).findIndex((s) => s.id === sectionId);
        const insertIdx = secIdx >= 0 ? secIdx + 1 : page.sections.length;
        page.sections.splice(insertIdx, 0, rebuilt.entry);

        if (rebuilt.mode === "core") {
            page.content = { ...(page.content || {}), [rebuilt.id]: rebuilt.data };
        } else {
            page.custom = { ...(page.custom || {}), [rebuilt.id]: rebuilt.data };
        }

        return {
            nextConfig: next,
            selectedNodeId: `section:${page.id}:${rebuilt.id}`,
        };
    }

    return { nextConfig: studioConfig, selectedNodeId: nodeId };
}
