// src/features/admin-template-studio/canvas/DragDropManager.js

import { measureRelativeBox } from "./canvasMath";

export const STUDIO_DRAG_MIME = "application/tandav-studio-node";
export const RUNTIME_COMPONENT_MIME = "application/tandav-component";

export function startStudioDrag(event, payload) {
    if (!event?.dataTransfer) return;
    const raw = JSON.stringify(payload);
    event.dataTransfer.setData(STUDIO_DRAG_MIME, raw);
    event.dataTransfer.setData(RUNTIME_COMPONENT_MIME, raw);
    event.dataTransfer.effectAllowed =
        payload?.moveExistingChild || payload?.moveExistingSectionElement
            ? "move"
            : "copy";
}

export function readStudioDrag(event) {
    const raw =
        event?.dataTransfer?.getData(STUDIO_DRAG_MIME) ||
        event?.dataTransfer?.getData(RUNTIME_COMPONENT_MIME);
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

export function hasStudioDrag(event) {
    const types = event?.dataTransfer?.types;
    return Boolean(
        types?.includes(STUDIO_DRAG_MIME) || types?.includes(RUNTIME_COMPONENT_MIME)
    );
}

/**
 * Midpoint hit-testing via document.elementsFromPoint to resolve container/section drop targets
 * and compute a screen-space 2px drop indicator rectangle relative to the viewport.
 */
export function hitTestContainerDrop({ clientX, clientY, viewportEl }) {
    if (
        typeof document === "undefined" ||
        typeof document.elementsFromPoint !== "function" ||
        !viewportEl
    ) {
        return null;
    }

    const viewportRect = viewportEl.getBoundingClientRect();
    const stack = document.elementsFromPoint(clientX, clientY) || [];
    const filtered = stack.filter((el) => !el.closest?.("[data-studio-overlay='true']"));

    const containerEl = filtered.find((el) => el.hasAttribute?.("data-studio-container")) || null;
    if (containerEl) {
        const containerId = containerEl.getAttribute("data-studio-container");
        const layoutMode = containerEl.getAttribute("data-layout-mode") || "stack";
        const isHorizontal =
            layoutMode === "flex" ||
            layoutMode === "flex-wrap" ||
            layoutMode === "grid" ||
            layoutMode.startsWith("grid-");
        const children = Array.from(
            containerEl.querySelectorAll(":scope > [data-studio-child]")
        );

        if (children.length === 0) {
            const box = measureRelativeBox({
                elementRect: containerEl.getBoundingClientRect(),
                viewportRect,
            });
            return {
                kind: "container",
                containerId,
                containerPath: containerId,
                beforeElementId: null,
                position: "inside",
                indicatorRect: box,
            };
        }

        for (const childEl of children) {
            const rect = childEl.getBoundingClientRect();
            const mid = isHorizontal
                ? rect.left + rect.width / 2
                : rect.top + rect.height / 2;
            const cursor = isHorizontal ? clientX : clientY;

            if (cursor < mid) {
                const rel = measureRelativeBox({ elementRect: rect, viewportRect });
                return {
                    kind: "container",
                    containerId,
                    containerPath: containerId,
                    beforeElementId: childEl.getAttribute("data-studio-child"),
                    position: "before",
                    indicatorRect: isHorizontal
                        ? { left: rel.left - 1, top: rel.top, width: 2, height: rel.height }
                        : { left: rel.left, top: rel.top - 1, width: rel.width, height: 2 },
                };
            }
        }

        const lastEl = children[children.length - 1];
        const rel = measureRelativeBox({
            elementRect: lastEl.getBoundingClientRect(),
            viewportRect,
        });
        return {
            kind: "container",
            containerId,
            containerPath: containerId,
            beforeElementId: null,
            position: "after",
            indicatorRect: isHorizontal
                ? { left: rel.right - 1, top: rel.top, width: 2, height: rel.height }
                : { left: rel.left, top: rel.bottom - 1, width: rel.width, height: 2 },
        };
    }

    const sectionEl = filtered.find((el) => el.hasAttribute?.("data-section")) || null;
    if (sectionEl) {
        const sectionId = sectionEl.getAttribute("data-section");
        const rect = sectionEl.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        const pos = clientY < midY ? "before" : "after";
        const rel = measureRelativeBox({ elementRect: rect, viewportRect });
        return {
            kind: "section",
            sectionId,
            position: pos,
            indicatorRect: {
                left: rel.left,
                top: pos === "before" ? rel.top : rel.bottom - 2,
                width: rel.width,
                height: 2,
            },
        };
    }

    return null;
}
