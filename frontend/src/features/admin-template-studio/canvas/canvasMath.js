// src/features/admin-template-studio/canvas/canvasMath.js
//
// Pure Screen-Space <-> Canvas-Space geometry, cursor-centered zoom,
// smart alignment snap guides, and viewport culling math.

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2.0;

export function clampZoom(zoom) {
    const num = Number(zoom);
    if (!Number.isFinite(num)) return 1;
    return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, num));
}

/**
 * Convert raw monitor (clientX, clientY) coordinates into unscaled Canvas Space.
 */
export function screenToCanvas({
    clientX,
    clientY,
    viewportRect,
    panX = 0,
    panY = 0,
    zoom = 1,
}) {
    const viewX = clientX - (viewportRect?.left || 0);
    const viewY = clientY - (viewportRect?.top || 0);
    const safeZoom = Math.max(0.05, Number(zoom || 1));

    return {
        viewX,
        viewY,
        canvasX: (viewX - panX) / safeZoom,
        canvasY: (viewY - panY) / safeZoom,
    };
}

/**
 * Compute new (panX, panY, zoom) keeping the exact canvas point under (clientX, clientY) locked.
 */
export function zoomToCursor({
    clientX,
    clientY,
    viewportRect,
    panX = 0,
    panY = 0,
    zoom = 1,
    nextZoom,
}) {
    const clamped = clampZoom(nextZoom);
    const { viewX, viewY, canvasX, canvasY } = screenToCanvas({
        clientX,
        clientY,
        viewportRect,
        panX,
        panY,
        zoom,
    });

    return {
        zoom: clamped,
        panX: Math.round((viewX - canvasX * clamped) * 100) / 100,
        panY: Math.round((viewY - canvasY * clamped) * 100) / 100,
    };
}

/**
 * Convert a DOMRect into coordinates relative to the Screen-Space Viewport Layer.
 */
export function measureRelativeBox({ elementRect, viewportRect }) {
    if (!elementRect || !viewportRect) return null;
    return {
        left: elementRect.left - viewportRect.left,
        top: elementRect.top - viewportRect.top,
        width: elementRect.width,
        height: elementRect.height,
        right: elementRect.right - viewportRect.left,
        bottom: elementRect.bottom - viewportRect.top,
    };
}

/**
 * Compute Smart Guides & alignment snap lines (4px-6px threshold) against sibling boxes.
 */
export function computeSmartSnapGuides({
    targetBox,
    siblingBoxes = [],
    threshold = 6,
}) {
    if (!targetBox || !Array.isArray(siblingBoxes) || siblingBoxes.length === 0) {
        return { guides: [], snappedX: targetBox?.left ?? 0, snappedY: targetBox?.top ?? 0 };
    }

    const tLeft = targetBox.left;
    const tCenterX = targetBox.left + targetBox.width / 2;
    const tRight = targetBox.left + targetBox.width;
    const tTop = targetBox.top;
    const tCenterY = targetBox.top + targetBox.height / 2;
    const tBottom = targetBox.top + targetBox.height;

    const guides = [];
    let bestDx = null;
    let bestDy = null;

    for (const sib of siblingBoxes) {
        if (!sib) continue;
        const sLeft = sib.left;
        const sCenterX = sib.left + sib.width / 2;
        const sRight = sib.left + sib.width;

        const xPairs = [
            [tLeft, sLeft],
            [tCenterX, sCenterX],
            [tRight, sRight],
        ];
        for (const [tVal, sVal] of xPairs) {
            const delta = sVal - tVal;
            if (Math.abs(delta) <= threshold) {
                if (bestDx === null || Math.abs(delta) < Math.abs(bestDx)) {
                    bestDx = delta;
                }
                guides.push({
                    axis: "x",
                    pos: sVal,
                    from: Math.min(tTop, sib.top),
                    to: Math.max(tBottom, sib.bottom),
                });
            }
        }

        const sTop = sib.top;
        const sCenterY = sib.top + sib.height / 2;
        const sBottom = sib.top + sib.height;

        const yPairs = [
            [tTop, sTop],
            [tCenterY, sCenterY],
            [tBottom, sBottom],
        ];
        for (const [tVal, sVal] of yPairs) {
            const delta = sVal - tVal;
            if (Math.abs(delta) <= threshold) {
                if (bestDy === null || Math.abs(delta) < Math.abs(bestDy)) {
                    bestDy = delta;
                }
                guides.push({
                    axis: "y",
                    pos: sVal,
                    from: Math.min(tLeft, sib.left),
                    to: Math.max(tRight, sib.right),
                });
            }
        }
    }

    return {
        snappedX: tLeft + (bestDx || 0),
        snappedY: tTop + (bestDy || 0),
        guides: guides.slice(0, 6),
    };
}

/**
 * Determine whether an artboard DOMRect intersects the visible viewport (with culling margin).
 */
export function isArtboardInViewport({ artboardRect, viewportRect, margin = 320 }) {
    if (!artboardRect || !viewportRect) return true;
    return !(
        artboardRect.right < viewportRect.left - margin ||
        artboardRect.left > viewportRect.right + margin ||
        artboardRect.bottom < viewportRect.top - margin ||
        artboardRect.top > viewportRect.bottom + margin
    );
}
