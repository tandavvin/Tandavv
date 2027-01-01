// src/features/admin-template-studio/clipboard/copyNode.js

import { getPageById, getSectionData } from "../utils/treeUtils";

const CORE_IDS = new Set([
    "navbar",
    "hero",
    "products",
    "about",
    "testimonials",
    "footer",
]);

function extractSectionSnapshot(studioConfig, pageId, sectionId) {
    const page = getPageById(studioConfig, pageId);
    if (!page || !sectionId) return null;

    const entry = (page.sections || []).find((s) => s.id === sectionId);
    if (!entry) return null;

    const isCore = CORE_IDS.has(sectionId);
    const data = structuredClone(getSectionData(studioConfig, pageId, sectionId) || {});

    return {
        isCore,
        sourcePageId: page.id,
        sectionEntry: structuredClone(entry),
        sectionData: data,
    };
}

/**
 * Extract a self-contained clipboard snapshot for Element, Section, Multi-Selection, or Page.
 */
export function extractCopyPayload(studioConfig, nodeId, selectedNodeIds = []) {
    if (!studioConfig) return null;

    // Multi-selection support (when multiple nodes are selected)
    const uniqueMulti = Array.from(new Set(selectedNodeIds)).filter(
        (id) => id && id !== "website" && !id.startsWith("page:")
    );
    if (uniqueMulti.length > 1) {
        const sections = [];
        for (const nid of uniqueMulti) {
            const parts = nid.split(":");
            if (parts[0] === "section" && parts[1] && parts[2]) {
                const snap = extractSectionSnapshot(studioConfig, parts[1], parts[2]);
                if (snap && snap.sectionEntry.id !== "navbar" && snap.sectionEntry.id !== "footer") {
                    sections.push(snap);
                }
            }
        }
        if (sections.length > 1) {
            return {
                kind: "sections",
                copiedAt: Date.now(),
                sections,
            };
        }
    }

    if (!nodeId || nodeId === "website") return null;

    const parts = nodeId.split(":");
    const kind = parts[0];

    if (kind === "page" && parts[1]) {
        const page = getPageById(studioConfig, parts[1]);
        if (!page) return null;
        return {
            kind: "page",
            copiedAt: Date.now(),
            page: structuredClone(page),
        };
    }

    if (kind === "section" && parts[1] && parts[2]) {
        const snap = extractSectionSnapshot(studioConfig, parts[1], parts[2]);
        if (!snap) return null;
        return {
            kind: "section",
            copiedAt: Date.now(),
            ...snap,
        };
    }

    if (kind === "element" && parts[1] && parts[2]) {
        const [, pageId, sectionId, elementId] = parts;
        const page = getPageById(studioConfig, pageId);
        const secCfg = page?.custom?.[sectionId];
        if (!secCfg) return null;

        let element = null;
        if (secCfg.type === "container") {
            element = (secCfg.elements || []).find((el) => el.id === elementId) || null;
        } else if (secCfg.type === "element") {
            element = secCfg.element || {
                id: elementId || sectionId,
                kind: secCfg.kind,
                label: page.sections?.find((s) => s.id === sectionId)?.label || secCfg.kind,
                visible: secCfg.visible !== false,
                data: secCfg.data || {},
                styles: secCfg.styles || {},
                layout: secCfg.layout || {},
                responsive: secCfg.responsive || {},
                dataSource: secCfg.dataSource || null,
                action: secCfg.action || { type: "none", target: "" },
                customCss: secCfg.customCss || "",
            };
        }

        if (!element) return null;
        return {
            kind: "element",
            copiedAt: Date.now(),
            sourcePageId: pageId,
            element: structuredClone(element),
        };
    }

    return null;
}
