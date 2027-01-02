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

/**
 * Parse a pixel CSS value like "120px" or numeric `120`. Returns fallback for "auto"/"%".
 */
export function parseCssLengthPx(value, fallback = null) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value !== "string") return fallback;
    const trimmed = value.trim().toLowerCase();
    if (!trimmed || trimmed === "auto" || trimmed.endsWith("%")) return fallback;
    const match = trimmed.match(/^(-?\d+(?:\.\d+)?)(px)?$/);
    if (!match) return fallback;
    const parsed = Number(match[1]);
    return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Resolve numeric dimension bounds from a node's layout.
 */
export function resolveDimensionBounds(layout = {}, defaults = {}) {
    const minW = Math.max(8, parseCssLengthPx(layout?.minWidth, defaults.minWidth ?? 24) ?? 24);
    const maxW = Math.max(minW, parseCssLengthPx(layout?.maxWidth, defaults.maxWidth ?? Infinity) ?? Infinity);
    const minH = Math.max(8, parseCssLengthPx(layout?.minHeight, defaults.minHeight ?? 20) ?? 20);
    const maxH = Math.max(minH, parseCssLengthPx(layout?.maxHeight, defaults.maxHeight ?? Infinity) ?? Infinity);
    return {
        minWidth: minW,
        maxWidth: maxW,
        minHeight: minH,
        maxHeight: maxH,
    };
}

/**
 * Generic 8-direction resize calculation ("n","s","e","w","ne","nw","se","sw")
 * supporting min/max bounds, parent boundary clamping, and Shift/aspect-ratio locking.
 */
export function computeEightWayResize({
    handle = "se",
    startWidth = 100,
    startHeight = 40,
    startX = 0,
    startY = 0,
    deltaX = 0,
    deltaY = 0,
    startLayout = {},
    parentBox = null,
    isPositioned = false,
    constrainToParent = false,
    lockAspectRatio = false,
    shiftKey = false,
    snapToGrid = true,
    gridStep = 4,
}) {
    const snap = (v) => (snapToGrid ? Math.round(v / gridStep) * gridStep : Math.round(v));
    const bounds = resolveDimensionBounds(startLayout);

    const hasW = handle.includes("w");
    const hasE = handle.includes("e");
    const hasN = handle.includes("n");
    const hasS = handle.includes("s");
    const isCorner = (hasW || hasE) && (hasN || hasS);
    const keepAspect = Boolean(lockAspectRatio || shiftKey);
    const safeStartW = Math.max(bounds.minWidth, Number(startWidth) || 24);
    const safeStartH = Math.max(bounds.minHeight, Number(startHeight) || 20);
    const aspectRatio = safeStartW / safeStartH;

    let maxAllowedW = bounds.maxWidth;
    let maxAllowedH = bounds.maxHeight;

    if (constrainToParent && parentBox) {
        if (hasE) {
            maxAllowedW = Math.min(maxAllowedW, Math.max(bounds.minWidth, parentBox.width - (isPositioned ? Math.max(0, startX) : 0)));
        } else if (hasW && isPositioned) {
            maxAllowedW = Math.min(maxAllowedW, Math.max(bounds.minWidth, startX + safeStartW));
        } else if (!isPositioned) {
            maxAllowedW = Math.min(maxAllowedW, Math.max(bounds.minWidth, parentBox.width));
        }

        if (hasS) {
            maxAllowedH = Math.min(maxAllowedH, Math.max(bounds.minHeight, parentBox.height - (isPositioned ? Math.max(0, startY) : 0)));
        } else if (hasN && isPositioned) {
            maxAllowedH = Math.min(maxAllowedH, Math.max(bounds.minHeight, startY + safeStartH));
        }
    }

    let nextW = safeStartW;
    let nextH = safeStartH;

    if (hasE) nextW = snap(safeStartW + deltaX);
    if (hasW) nextW = snap(safeStartW - deltaX);
    if (hasS) nextH = snap(safeStartH + deltaY);
    if (hasN) nextH = snap(safeStartH - deltaY);

    nextW = Math.max(bounds.minWidth, Math.min(maxAllowedW, nextW));
    nextH = Math.max(bounds.minHeight, Math.min(maxAllowedH, nextH));

    if (keepAspect && (isCorner || lockAspectRatio)) {
        const wDeltaRatio = Math.abs(nextW - safeStartW) / safeStartW;
        const hDeltaRatio = Math.abs(nextH - safeStartH) / safeStartH;

        if ((hasE || hasW) && (!(hasN || hasS) || wDeltaRatio >= hDeltaRatio)) {
            const candidateH = Math.round(nextW / aspectRatio);
            const clampedH = Math.max(bounds.minHeight, Math.min(maxAllowedH, candidateH));
            nextH = clampedH;
            if (clampedH !== candidateH) {
                nextW = Math.max(bounds.minWidth, Math.min(maxAllowedW, Math.round(clampedH * aspectRatio)));
            }
        } else if (hasN || hasS) {
            const candidateW = Math.round(nextH * aspectRatio);
            const clampedW = Math.max(bounds.minWidth, Math.min(maxAllowedW, candidateW));
            nextW = clampedW;
            if (clampedW !== candidateW) {
                nextH = Math.max(bounds.minHeight, Math.min(maxAllowedH, Math.round(clampedW / aspectRatio)));
            }
        }
    }

    let nextX = startX;
    let nextY = startY;
    if (isPositioned) {
        if (hasW) {
            nextX = snap(startX + (safeStartW - nextW));
            if (constrainToParent && parentBox) {
                nextX = Math.max(0, nextX);
            }
        }
        if (hasN) {
            nextY = snap(startY + (safeStartH - nextH));
            if (constrainToParent && parentBox) {
                nextY = Math.max(0, nextY);
            }
        }
    }

    const patch = {};
    if (hasE || hasW || keepAspect) patch.width = `${Math.round(nextW)}px`;
    if (hasN || hasS || keepAspect) patch.height = `${Math.round(nextH)}px`;
    if (isPositioned && hasW) {
        patch.x = Math.round(nextX);
        patch.left = `${Math.round(nextX)}px`;
    }
    if (isPositioned && hasN) {
        patch.y = Math.round(nextY);
        patch.top = `${Math.round(nextY)}px`;
    }

    return {
        width: Math.round(nextW),
        height: Math.round(nextH),
        x: Math.round(nextX),
        y: Math.round(nextY),
        patch,
    };
}

/**
 * Constrained pointer reposition calculation for X/Y coordinates inside an optional parent box.
 */
export function computeConstrainedDrag({
    startX = 0,
    startY = 0,
    deltaX = 0,
    deltaY = 0,
    elementWidth = 0,
    elementHeight = 0,
    parentBox = null,
    constrainToParent = false,
    snapToGrid = true,
    gridStep = 4,
}) {
    const snap = (v) => (snapToGrid ? Math.round(v / gridStep) * gridStep : Math.round(v));
    let x = snap(startX + deltaX);
    let y = snap(startY + deltaY);

    if (constrainToParent && parentBox) {
        const maxX = Math.max(0, Math.round(parentBox.width - elementWidth));
        const maxY = Math.max(0, Math.round(parentBox.height - elementHeight));
        x = Math.max(0, Math.min(maxX, x));
        y = Math.max(0, Math.min(maxY, y));
    }

    return { x, y };
}
