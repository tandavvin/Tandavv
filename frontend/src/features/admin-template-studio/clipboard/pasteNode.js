// src/features/admin-template-studio/clipboard/pasteNode.js

import { getPageById } from "../utils/treeUtils";
import { makeSafeStudioId } from "../utils/elementUtils";
import {
    clonePageWithFreshIds,
    cloneSectionWithFreshIds,
    regenerateElementTree,
} from "./duplicateNode";

function findInsertAfterIndex(page, targetNodeId) {
    const sections = page.sections || [];
    let anchorId = null;
    if (typeof targetNodeId === "string") {
        const parts = targetNodeId.split(":");
        if ((parts[0] === "section" || parts[0] === "element") && parts[2]) {
            anchorId = parts[2];
        }
    }
    if (anchorId) {
        const idx = sections.findIndex((s) => s.id === anchorId);
        if (idx >= 0 && sections[idx].id !== "footer") {
            return idx + 1;
        }
    }
    const footerIdx = sections.findIndex((s) => s.id === "footer");
    return footerIdx >= 0 ? footerIdx : sections.length;
}

/**
 * Paste any copied Element, Section, Multi-Section bundle, or Page onto targetPageId / targetNodeId.
 * Regenerates all internal IDs cleanly and preserves bindings/actions.
 */
export function pasteStudioPayload(
    studioConfig,
    payload,
    { targetPageId, targetNodeId = null } = {}
) {
    if (!studioConfig || !payload) {
        return { nextConfig: studioConfig, selectedNodeId: targetNodeId };
    }

    const next = structuredClone(studioConfig);

    // 1. Page paste
    if (payload.kind === "page" && payload.page) {
        const clonedPage = clonePageWithFreshIds(payload.page, next.pages || []);
        next.pages = [...(next.pages || []), clonedPage];
        return {
            nextConfig: next,
            selectedNodeId: `page:${clonedPage.id}`,
        };
    }

    const page = getPageById(next, targetPageId);
    if (!page) {
        return { nextConfig: studioConfig, selectedNodeId: targetNodeId };
    }
    const pageSecIds = new Set((page.sections || []).map((s) => s.id));

    // 2. Element paste (inside selected container or as a standalone element section)
    if (payload.kind === "element" && payload.element) {
        let targetContainerId = null;
        if (typeof targetNodeId === "string") {
            const parts = targetNodeId.split(":");
            if ((parts[0] === "section" || parts[0] === "element") && parts[2]) {
                if (page.custom?.[parts[2]]?.type === "container") {
                    targetContainerId = parts[2];
                }
            }
        }

        if (targetContainerId) {
            const container = page.custom[targetContainerId];
            const existingElIds = new Set((container.elements || []).map((e) => e.id));
            const clonedEl = regenerateElementTree(payload.element, existingElIds, pageSecIds);
            container.elements = [...(container.elements || []), clonedEl];
            return {
                nextConfig: next,
                selectedNodeId: `element:${page.id}:${targetContainerId}:${clonedEl.id}`,
            };
        }

        // Paste as standalone element section right after active section
        const newSecId = makeSafeStudioId(
            `el-${payload.element.kind || "item"}`,
            pageSecIds
        );
        const clonedEl = regenerateElementTree(payload.element, new Set(), pageSecIds);
        const insertIdx = findInsertAfterIndex(page, targetNodeId);

        page.sections.splice(insertIdx, 0, {
            id: newSecId,
            label: clonedEl.label || clonedEl.kind || "Element",
            type: "element",
        });
        page.custom = {
            ...(page.custom || {}),
            [newSecId]: {
                type: "element",
                kind: clonedEl.kind,
                element: clonedEl,
                data: clonedEl.data,
                styles: clonedEl.styles,
                layout: clonedEl.layout,
                responsive: clonedEl.responsive,
                dataSource: clonedEl.dataSource,
                action: clonedEl.action,
                customCss: clonedEl.customCss,
                background: "white",
                spacing: "compact",
                visible: true,
            },
        };

        return {
            nextConfig: next,
            selectedNodeId: `element:${page.id}:${newSecId}:${clonedEl.id}`,
        };
    }

    // 3. Single section paste (supports pasting across different pages!)
    if (payload.kind === "section" && payload.sectionEntry) {
        if (payload.sectionEntry.id === "navbar" || payload.sectionEntry.id === "footer") {
            return { nextConfig: studioConfig, selectedNodeId: targetNodeId };
        }
        const rebuilt = cloneSectionWithFreshIds(payload, pageSecIds, pageSecIds);
        const insertIdx = findInsertAfterIndex(page, targetNodeId);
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

    // 4. Multi-section paste
    if (payload.kind === "sections" && Array.isArray(payload.sections)) {
        let insertIdx = findInsertAfterIndex(page, targetNodeId);
        let lastSelected = targetNodeId;

        for (const snap of payload.sections) {
            if (!snap?.sectionEntry || snap.sectionEntry.id === "navbar" || snap.sectionEntry.id === "footer") {
                continue;
            }
            const rebuilt = cloneSectionWithFreshIds(snap, pageSecIds, pageSecIds);
            page.sections.splice(insertIdx, 0, rebuilt.entry);
            insertIdx += 1;

            if (rebuilt.mode === "core") {
                page.content = { ...(page.content || {}), [rebuilt.id]: rebuilt.data };
            } else {
                page.custom = { ...(page.custom || {}), [rebuilt.id]: rebuilt.data };
            }
            lastSelected = `section:${page.id}:${rebuilt.id}`;
        }

        return {
            nextConfig: next,
            selectedNodeId: lastSelected,
        };
    }

    return { nextConfig: studioConfig, selectedNodeId: targetNodeId };
}
