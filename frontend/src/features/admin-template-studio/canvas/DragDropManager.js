// src/features/admin-template-studio/canvas/DragDropManager.js

export const STUDIO_DRAG_MIME = "application/tandav-studio-node";

export function startStudioDrag(event, payload) {
    if (!event?.dataTransfer) return;
    event.dataTransfer.setData(STUDIO_DRAG_MIME, JSON.stringify(payload));
    event.dataTransfer.effectAllowed = "copy";
}

export function readStudioDrag(event) {
    const raw = event?.dataTransfer?.getData(STUDIO_DRAG_MIME);
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

export function hasStudioDrag(event) {
    return Boolean(event?.dataTransfer?.types?.includes(STUDIO_DRAG_MIME));
}
