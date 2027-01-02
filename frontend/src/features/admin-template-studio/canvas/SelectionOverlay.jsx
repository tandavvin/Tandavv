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
    ArrowUpLeft,
    ArrowDown,
    Trash2,
    Copy,
    Files,
    BookmarkPlus,
    Move,
} from "lucide-react";
import {
    computeConstrainedDrag,
    computeEightWayResize,
    measureRelativeBox,
    parseCssLengthPx,
} from "./canvasMath";

const RESIZE_HANDLES = [
    { id: "nw", cursor: "cursor-nwse-resize", cls: "-top-1.5 -left-1.5 h-3 w-3 rounded-xs", title: "Resize top-left" },
    { id: "n", cursor: "cursor-ns-resize", cls: "-top-1.5 left-1/2 h-2.5 w-5 -translate-x-1/2 rounded-full", title: "Resize height from top" },
    { id: "ne", cursor: "cursor-nesw-resize", cls: "-top-1.5 -right-1.5 h-3 w-3 rounded-xs", title: "Resize top-right" },
    { id: "e", cursor: "cursor-ew-resize", cls: "top-1/2 -right-1.5 h-5 w-2.5 -translate-y-1/2 rounded-full", title: "Resize width from right" },
    { id: "se", cursor: "cursor-nwse-resize", cls: "-bottom-1.5 -right-1.5 h-3 w-3 rounded-xs", title: "Resize bottom-right" },
    { id: "s", cursor: "cursor-ns-resize", cls: "-bottom-1.5 left-1/2 h-2.5 w-5 -translate-x-1/2 rounded-full", title: "Resize height from bottom" },
    { id: "sw", cursor: "cursor-nesw-resize", cls: "-bottom-1.5 -left-1.5 h-3 w-3 rounded-xs", title: "Resize bottom-left" },
    { id: "w", cursor: "cursor-ew-resize", cls: "top-1/2 -left-1.5 h-5 w-2.5 -translate-y-1/2 rounded-full", title: "Resize width from left" },
];

const DRAG_THRESHOLD_PX = 4;

function findOverlayTargetElement(viewportEl, selectedNodeId) {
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
            const parentContPath =
                parts.length >= 5 ? parts.slice(2, -1).join(":") : "navbar";
            const leafId = parts[parts.length - 1];
            const navTarget =
                (parts[4]
                    ? viewportEl.querySelector(
                          `[data-artboard-id="${parts[1]}"] [data-studio-navbar-link="${parts[4]}"]`
                      )
                    : null) ||
                viewportEl.querySelector(
                    `[data-artboard-id="${parts[1]}"] [data-studio-container="${parentContPath}"] > [data-studio-child="${leafId}"]`
                ) ||
                (leafId
                    ? viewportEl.querySelector(
                          `[data-artboard-id="${parts[1]}"] [data-studio-navbar-child="${leafId}"]`
                      )
                    : null);
            return (
                navTarget ||
                viewportEl.querySelector(`[data-artboard-id="${parts[1]}"] #sec-navbar`)
            );
        }

        const parentContPath =
            parts.length >= 4 ? parts.slice(2, -1).join(":") : parts[2];
        const leafId = parts[parts.length - 1];
        const containerChild = leafId
            ? viewportEl.querySelector(
                  `[data-artboard-id="${parts[1]}"] [data-studio-container="${parentContPath}"] > [data-studio-child="${leafId}"]`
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

function measureParentBoundsUnscaled(target, scale) {
    if (!target) return null;
    const parentEl =
        target.parentElement?.closest?.(
            "[data-studio-container], #sec-navbar, [data-artboard-id]"
        ) || target.parentElement;
    if (!parentEl) return null;
    const pRect = parentEl.getBoundingClientRect();
    return {
        width: Math.max(24, Math.round(pRect.width / scale)),
        height: Math.max(20, Math.round(pRect.height / scale)),
    };
}

export default function SelectionOverlay({
    viewportElRef,
    selectedNodeId,
    selectedNodeLayout = null,
    selectedLabel,
    parentNodeId = null,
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
    onSelectParent,
    onMoveUp,
    onMoveDown,
    onBeginInteraction,
    onReposition,
    onCommitInteraction,
    onCancelInteraction,
    onCopy,
    onDuplicate,
    onSaveToLibrary,
    onDelete,
    onResizeWidth,
    onResizeBox,
}) {
    const [box, setBox] = useState(null);
    const [activeGesture, setActiveGesture] = useState(null); // null | { kind, handle }
    const rafRef = useRef(0);
    const dragActionRef = useRef(null);

    const measure = useCallback(() => {
        const vp = viewportElRef?.current;
        if (!vp || !selectedNodeId) {
            setBox(null);
            return;
        }
        const target = findOverlayTargetElement(vp, selectedNodeId);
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

        const target = findOverlayTargetElement(vp, selectedNodeId);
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

    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key === "Escape" && dragActionRef.current) {
                e.preventDefault();
                e.stopPropagation();
                dragActionRef.current = null;
                setActiveGesture(null);
                onCancelInteraction?.();
                scheduleMeasure();
            }
        };
        window.addEventListener("keydown", onKeyDown, true);
        return () => window.removeEventListener("keydown", onKeyDown, true);
    }, [onCancelInteraction, scheduleMeasure]);

    const scale = Math.max(0.25, Number(zoom || 100) / 100);
    const unscaledW = box ? Math.round(box.width / scale) : 0;
    const unscaledH = box ? Math.round(box.height / scale) : 0;

    const startPointerOp = (mode, handle, e) => {
        if (!box) return;
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture?.(e.pointerId);

        const vp = viewportElRef?.current;
        const target = findOverlayTargetElement(vp, selectedNodeId);
        const parentBox = measureParentBoundsUnscaled(target, scale);
        const lay = selectedNodeLayout || {};
        const pos = lay.position || (lay.mode === "absolute" ? "absolute" : "static");
        const isPositioned = pos !== "static";

        const startXCoord =
            parseCssLengthPx(lay.left, null) ??
            (Number.isFinite(Number(lay.x)) ? Number(lay.x) : 0);
        const startYCoord =
            parseCssLengthPx(lay.top, null) ??
            (Number.isFinite(Number(lay.y)) ? Number(lay.y) : 0);

        dragActionRef.current = {
            pointerId: e.pointerId,
            mode, // "move" | "resize"
            handle: handle || null,
            thresholdMet: false,
            clientStartX: e.clientX,
            clientStartY: e.clientY,
            startWidth: unscaledW,
            startHeight: unscaledH,
            startXCoord,
            startYCoord,
            startLayout: lay,
            parentBox,
            isPositioned,
        };
    };

    const handlePointerMoveOp = (e) => {
        const drag = dragActionRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;

        const screenDist = Math.hypot(
            e.clientX - drag.clientStartX,
            e.clientY - drag.clientStartY
        );
        if (!drag.thresholdMet) {
            if (screenDist < DRAG_THRESHOLD_PX) return;
            drag.thresholdMet = true;
            setActiveGesture({ kind: drag.mode, handle: drag.handle });
            onBeginInteraction?.();
        }

        const dx = (e.clientX - drag.clientStartX) / scale;
        const dy = (e.clientY - drag.clientStartY) / scale;
        const constrainToParent = drag.startLayout?.constrainToParent !== false;

        if (drag.mode === "move") {
            const { x, y } = computeConstrainedDrag({
                startX: drag.startXCoord,
                startY: drag.startYCoord,
                deltaX: dx,
                deltaY: dy,
                elementWidth: drag.startWidth,
                elementHeight: drag.startHeight,
                parentBox: drag.parentBox,
                constrainToParent,
                snapToGrid,
            });
            onReposition?.({ x, y });
            scheduleMeasure();
            return;
        }

        if (onResizeWidth && selectedNodeId?.startsWith("page:")) {
            const res = computeEightWayResize({
                handle: drag.handle,
                startWidth: drag.startWidth,
                startHeight: drag.startHeight,
                deltaX: dx,
                deltaY: dy,
                startLayout: { ...drag.startLayout, minWidth: "240px" },
                snapToGrid,
            });
            if (res.patch.width) {
                onResizeWidth(Math.max(240, res.width));
            }
            scheduleMeasure();
            return;
        }

        const res = computeEightWayResize({
            handle: drag.handle,
            startWidth: drag.startWidth,
            startHeight: drag.startHeight,
            startX: drag.startXCoord,
            startY: drag.startYCoord,
            deltaX: dx,
            deltaY: dy,
            startLayout: drag.startLayout,
            parentBox: drag.parentBox,
            isPositioned: drag.isPositioned,
            constrainToParent,
            lockAspectRatio: Boolean(drag.startLayout?.lockAspectRatio),
            shiftKey: e.shiftKey,
            snapToGrid,
        });

        onResizeBox?.(res.patch);
        scheduleMeasure();
    };

    const handlePointerUpOp = (e) => {
        const drag = dragActionRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        const didMutate = drag.thresholdMet;
        dragActionRef.current = null;
        setActiveGesture(null);
        try {
            e.currentTarget.releasePointerCapture?.(e.pointerId);
        } catch {
            // ignore
        }
        if (didMutate) {
            onCommitInteraction?.();
        }
    };

    const toolbarTop = box ? Math.max(8, box.top - 36) : 10;
    const toolbarLeft = box ? Math.max(8, box.left) : null;
    const isPageNode = Boolean(selectedNodeId?.startsWith("page:"));
    const showResizeHandles = Boolean(onResizeBox || onResizeWidth);
    const activeHandles = isPageNode
        ? RESIZE_HANDLES.filter((h) => h.id === "e" || h.id === "se")
        : RESIZE_HANDLES;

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

            {/* Crisp 1px Screen-Space Selection Box + 8-Direction Resize Handles + Dimension Badge */}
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
                    {showResizeHandles &&
                        activeHandles.map((handle) => (
                            <div
                                key={handle.id}
                                data-resize-handle={handle.id}
                                title={handle.title}
                                onPointerDown={(e) => startPointerOp("resize", handle.id, e)}
                                onPointerMove={handlePointerMoveOp}
                                onPointerUp={handlePointerUpOp}
                                onPointerCancel={handlePointerUpOp}
                                className={`pointer-events-auto absolute border border-[#EA580C] bg-white shadow-xs transition-colors hover:bg-[#EA580C] ${handle.cursor} ${handle.cls}`}
                            />
                        ))}

                    {/* Dimension & Coordinate Badge */}
                    <span className="absolute -bottom-6 right-0 whitespace-nowrap rounded bg-[#EA580C] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white shadow-xs">
                        {unscaledW} × {unscaledH}
                        {activeGesture?.kind === "move" &&
                        selectedNodeLayout?.x !== undefined
                            ? ` · X:${Math.round(selectedNodeLayout.x || 0)} Y:${Math.round(
                                  selectedNodeLayout.y || 0
                              )}`
                            : ""}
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
                    className="pointer-events-auto absolute flex w-fit items-center gap-1.5 rounded-full border border-orange-200 bg-white/95 px-2.5 py-1 text-xs shadow-md backdrop-blur"
                >
                    {parentNodeId && (
                        <button
                            type="button"
                            onClick={() => onSelectParent?.(parentNodeId)}
                            title="Select parent node (Esc)"
                            className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 transition hover:bg-orange-100 hover:text-[#EA580C]"
                        >
                            <ArrowUpLeft size={11} />
                            Parent
                        </button>
                    )}

                    <span className="inline-flex items-center gap-1 font-semibold text-[#EA580C]">
                        <Layers size={12} />
                        {selectedLabel}
                    </span>

                    {canReposition && (
                        <button
                            type="button"
                            onPointerDown={(e) => startPointerOp("move", null, e)}
                            onPointerMove={handlePointerMoveOp}
                            onPointerUp={handlePointerUpOp}
                            onPointerCancel={handlePointerUpOp}
                            title="Drag (>4px) to reposition X/Y freely"
                            className="inline-flex cursor-move items-center gap-1 rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#EA580C] hover:bg-orange-100"
                        >
                            <Move size={11} />
                            Move
                        </button>
                    )}

                    {canCopy && (
                        <div className="flex items-center gap-0.5 border-l border-slate-200 pl-1.5">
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
                        <div className="flex items-center gap-0.5 border-l border-slate-200 pl-1.5">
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
