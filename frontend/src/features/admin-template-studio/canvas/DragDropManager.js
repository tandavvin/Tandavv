// src/features/admin-template-studio/canvas/DragDropManager.js

export const STUDIO_DRAG_MIME = "application/tandav-studio-node";
export const RUNTIME_COMPONENT_MIME = "application/tandav-component";

export function startStudioDrag(event, payload) {
    if (!event?.dataTransfer) return;
    const raw = JSON.stringify(payload);
    event.dataTransfer.setData(STUDIO_DRAG_MIME, raw);
    event.dataTransfer.setData(RUNTIME_COMPONENT_MIME, raw);
    event.dataTransfer.effectAllowed = payload?.moveExistingChild || payload?.moveExistingSectionElement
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
