// src/features/admin-template-studio/canvas/SelectionOverlay.jsx
//
// Layer 4: Screen-Space Overlay
// Uses ResizeObserver + MutationObserver + requestAnimationFrame + getBoundingClientRect()
// so selection borders, 2D resize handles, free-position drag handle, dimension badges,
// and drop indicators remain 1px crisp at every zoom level above the transformed stage.

import { useCallback, useEffect, useRef, useState } from "react";
import {
    Layers,
    ArrowUp,
    ArrowDown,
    Trash2,
    Copy,
    Files,
    BookmarkPlus,
    Move,
} from "lucide-react";
import { measureRelativeBox } from "./canvasMath";

function findTargetElement(viewportEl, selectedNodeId) {
    if (!viewportEl || !selectedNodeId) return null;
    if (selectedNodeId === "website") return null;

    const parts = selectedNodeId.split(":");
    const kind = parts[0];

    if (kind === "page" && parts[1]) {
        return viewportEl.querySelector(`[data-artboard-id="${parts[1]}"]`);
    }
    if (kind === "section" && parts[1] && parts[2]) {
        return viewportEl.querySelector(
            `[data-artboard-id="${parts[1]}"] #sec-${parts[2]}`
        );
    }
    if (kind === "element" && parts[1] && parts[2]) {
        if (parts[2] === "navbar") {
            const navTarget = parts[4]
                ? viewportEl.querySelector(
                      `[data-artboard-id="${parts[1]}"] [data-studio-navbar-link="${parts[4]}"]`
                  )
                : parts[3]
                ? viewportEl.querySelector(
                      `[data-artboard-id="${parts[1]}"] [data-studio-navbar-child="${parts[3]}"]`
                  )
                : null;
            return (
                navTarget ||
                viewportEl.querySelector(`[data-artboard-id="${parts[1]}"] #sec-navbar`)
            );
        }

        const containerChild = parts[3]
            ? viewportEl.querySelector(
                  `[data-artboard-id="${parts[1]}"] [data-studio-container="${parts[2]}"] [data-studio-child="${parts[3]}"]`
              )
            : null;
        return (
            containerChild ||
            viewportEl.querySelector(
                `[data-artboard-id="${parts[1]}"] #sec-${parts[2]}`
            )
        );
    }
    return null;
}

export default function SelectionOverlay({
    viewportElRef,
    selectedNodeId,
    selectedLabel,
    zoom = 100,
    panX = 0,
    panY = 0,
    snapToGrid = true,
    dropIndicatorRect = null,
    canMove = false,
    canReposition = false,
    canDelete = false,
    canCopy = false,
    canSaveToLibrary = false,
    onMoveUp,
    onMoveDown,
    onReposition,
    onCopy,
    onDuplicate,
    onSaveToLibrary,
    onDelete,
    onResizeWidth,
    onResizeBox,
}) {
    const [box, setBox] = useState(null);
    const rafRef = useRef(0);
    const dragActionRef = useRef(null);

    const measure = useCallback(() => {
        const vp = viewportElRef?.current;
        if (!vp || !selectedNodeId) {
            setBox(null);
            return;
        }
        const target = findTargetElement(vp, selectedNodeId);
        if (!target) {
            setBox(null);
            return;
        }

        const vpRect = vp.getBoundingClientRect();
        const elRect = target.getBoundingClientRect();
        setBox(measureRelativeBox({ elementRect: elRect, viewportRect: vpRect }));
    }, [selectedNodeId, viewportElRef]);

    const scheduleMeasure = useCallback(() => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(measure);
    }, [measure]);

    useEffect(() => {
        scheduleMeasure();

        const vp = viewportElRef?.current;
        if (!vp) return undefined;

        const target = findTargetElement(vp, selectedNodeId);
        let resizeObserver = null;
        let mutationObserver = null;

        if (typeof ResizeObserver !== "undefined") {
            resizeObserver = new ResizeObserver(scheduleMeasure);
            resizeObserver.observe(vp);
            if (target) resizeObserver.observe(target);
        }

        if (typeof MutationObserver !== "undefined" && target) {
            mutationObserver = new MutationObserver(scheduleMeasure);
            mutationObserver.observe(target, {
                attributes: true,
                childList: true,
                subtree: true,
            });
        }

        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            resizeObserver?.disconnect();
            mutationObserver?.disconnect();
        };
    }, [selectedNodeId, zoom, panX, panY, scheduleMeasure, viewportElRef]);

    const scale = Math.max(0.25, Number(zoom || 100) / 100);
    const unscaledW = box ? Math.round(box.width / scale) : 0;
    const unscaledH = box ? Math.round(box.height / scale) : 0;

    const snapVal = (v) => (snapToGrid ? Math.round(v / 4) * 4 : Math.round(v));

    const startPointerOp = (mode, e) => {
        if (!box) return;
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        dragActionRef.current = {
            pointerId: e.pointerId,
            mode,
            startX: e.clientX,
            startY: e.clientY,
            lastDeltaX: 0,
            lastDeltaY: 0,
            startWidth: unscaledW,
            startHeight: unscaledH,
        };
    };

    const handleStartRightResize = (e) => startPointerOp("resize-w", e);
    const handleStartBottomResize = (e) => startPointerOp("resize-h", e);
    const handleStartCornerResize = (e) => startPointerOp("resize-wh", e);
    const handleStartMoveDrag = (e) => startPointerOp("move", e);

    const handlePointerMoveOp = (e) => {
        const drag = dragActionRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;

        const dx = (e.clientX - drag.startX) / scale;
        const dy = (e.clientY - drag.startY) / scale;

        if (drag.mode === "move") {
            const stepX = snapVal(dx) - drag.lastDeltaX;
            const stepY = snapVal(dy) - drag.lastDeltaY;
            if (stepX !== 0 || stepY !== 0) {
                drag.lastDeltaX += stepX;
                drag.lastDeltaY += stepY;
                onReposition?.({ deltaX: stepX, deltaY: stepY });
                scheduleMeasure();
            }
            return;
        }

        const nextWidth =
            drag.mode === "resize-w" || drag.mode === "resize-wh"
                ? Math.max(24, snapVal(drag.startWidth + dx))
                : undefined;
        const nextHeight =
            drag.mode === "resize-h" || drag.mode === "resize-wh"
                ? Math.max(24, snapVal(drag.startHeight + dy))
                : undefined;

        if (onResizeWidth && selectedNodeId?.startsWith("page:") && nextWidth !== undefined) {
            onResizeWidth(Math.max(240, nextWidth));
        } else {
            onResizeBox?.({
                ...(nextWidth !== undefined ? { width: `${nextWidth}px` } : {}),
                ...(nextHeight !== undefined ? { height: `${nextHeight}px` } : {}),
            });
        }
        scheduleMeasure();
    };

    const handlePointerUpOp = (e) => {
        const drag = dragActionRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        dragActionRef.current = null;
        try {
            e.currentTarget.releasePointerCapture?.(e.pointerId);
        } catch {
            // ignore
        }
    };

    const toolbarTop = box ? Math.max(8, box.top - 34) : 10;
    const toolbarLeft = box ? Math.max(8, box.left) : null;
    const showResizeHandles = Boolean(onResizeBox || onResizeWidth);

    return (
        <div
            data-studio-overlay="true"
            className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
        >
            {/* 2px Blue Hit-Tested Drop Indicator */}
            {dropIndicatorRect && (
                <div
                    style={{
                        left: `${Math.round(dropIndicatorRect.left)}px`,
                        top: `${Math.round(dropIndicatorRect.top)}px`,
                        width: `${Math.max(2, Math.round(dropIndicatorRect.width))}px`,
                        height: `${Math.max(2, Math.round(dropIndicatorRect.height))}px`,
                    }}
                    className="absolute rounded-full bg-blue-600 shadow-[0_0_0_2px_rgba(37,99,235,0.2)]"
                />
            )}

            {/* Crisp 1px Screen-Space Selection Box + Resize Handles + Dimension Badge */}
            {box && box.width > 0 && box.height > 0 && (
                <div
                    style={{
                        left: `${Math.round(box.left)}px`,
                        top: `${Math.round(box.top)}px`,
                        width: `${Math.round(box.width)}px`,
                        height: `${Math.round(box.height)}px`,
                    }}
                    className="absolute border border-[#EA580C]"
                >
                    <span className="absolute -left-1 -top-1 h-2 w-2 rounded-xs border border-[#EA580C] bg-white" />
                    <span className="absolute -right-1 -top-1 h-2 w-2 rounded-xs border border-[#EA580C] bg-white" />
                    <span className="absolute -bottom-1 -left-1 h-2 w-2 rounded-xs border border-[#EA580C] bg-white" />

                    {/* Bottom-Right Corner Resize Handle (Width + Height) */}
                    {showResizeHandles ? (
                        <div
                            onPointerDown={handleStartCornerResize}
                            onPointerMove={handlePointerMoveOp}
                            onPointerUp={handlePointerUpOp}
                            title="Drag to resize width & height"
                            className="pointer-events-auto absolute -bottom-1.5 -right-1.5 h-3 w-3 cursor-nwse-resize rounded-xs border border-[#EA580C] bg-white shadow-xs"
                        />
                    ) : (
                        <span className="absolute -bottom-1 -right-1 h-2 w-2 rounded-xs border border-[#EA580C] bg-white" />
                    )}

                    {/* Right Edge Width Handle */}
                    {showResizeHandles && (
                        <div
                            onPointerDown={handleStartRightResize}
                            onPointerMove={handlePointerMoveOp}
                            onPointerUp={handlePointerUpOp}
                            title="Drag to resize width"
                            className="pointer-events-auto absolute -right-1.5 top-1/2 h-5 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full border border-[#EA580C] bg-white shadow-xs"
                        />
                    )}

                    {/* Bottom Edge Height Handle (for elements/containers) */}
                    {onResizeBox && (
                        <div
                            onPointerDown={handleStartBottomResize}
                            onPointerMove={handlePointerMoveOp}
                            onPointerUp={handlePointerUpOp}
                            title="Drag to resize height"
                            className="pointer-events-auto absolute -bottom-1.5 left-1/2 h-2.5 w-5 -translate-x-1/2 cursor-ns-resize rounded-full border border-[#EA580C] bg-white shadow-xs"
                        />
                    )}

                    {/* Dimension Badge (e.g. 1440 x 420) */}
                    <span className="absolute -bottom-5 right-0 rounded bg-[#EA580C] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white shadow-xs">
                        {unscaledW} × {unscaledH}
                    </span>
                </div>
            )}

            {/* Floating Action Pill (pointer-events: auto) */}
            {selectedLabel && (
                <div
                    style={
                        box && toolbarLeft !== null
                            ? { left: `${Math.round(toolbarLeft)}px`, top: `${Math.round(toolbarTop)}px` }
                            : { left: "50%", top: "10px", transform: "translateX(-50%)" }
                    }
                    className="pointer-events-auto absolute flex w-fit items-center gap-2 rounded-full border border-orange-200 bg-white/95 px-3 py-1 text-xs shadow-md backdrop-blur"
                >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#EA580C]">
                        <Layers size={12} />
                        {selectedLabel}
                    </span>

                    {canReposition && (
                        <button
                            type="button"
                            onPointerDown={handleStartMoveDrag}
                            onPointerMove={handlePointerMoveOp}
                            onPointerUp={handlePointerUpOp}
                            title="Drag to reposition X/Y freely"
                            className="inline-flex cursor-move items-center gap-1 rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#EA580C] hover:bg-orange-100"
                        >
                            <Move size={11} />
                            Move
                        </button>
                    )}

                    {canCopy && (
                        <div className="flex items-center gap-0.5 border-l border-slate-200 pl-2">
                            <button
                                type="button"
                                title="Copy (Ctrl+C)"
                                onClick={onCopy}
                                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                                <Copy size={12} />
                            </button>
                            <button
                                type="button"
                                title="Duplicate (Ctrl+D)"
                                onClick={onDuplicate}
                                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                                <Files size={12} />
                            </button>
                            {canSaveToLibrary && (
                                <button
                                    type="button"
                                    title="Save section to reusable library"
                                    onClick={onSaveToLibrary}
                                    className="rounded p-1 text-slate-500 hover:bg-orange-50 hover:text-[#EA580C]"
                                >
                                    <BookmarkPlus size={12} />
                                </button>
                            )}
                        </div>
                    )}

                    {canMove && (
                        <div className="flex items-center gap-0.5 border-l border-slate-200 pl-2">
                            <button
                                type="button"
                                title="Move section up"
                                onClick={onMoveUp}
                                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                                <ArrowUp size={12} />
                            </button>
                            <button
                                type="button"
                                title="Move section down"
                                onClick={onMoveDown}
                                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                                <ArrowDown size={12} />
                            </button>
                        </div>
                    )}

                    {canDelete && (
                        <button
                            type="button"
                            title="Delete selected (Delete)"
                            onClick={onDelete}
                            className="rounded p-1 text-red-500 hover:bg-red-50"
                        >
                            <Trash2 size={12} />
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
