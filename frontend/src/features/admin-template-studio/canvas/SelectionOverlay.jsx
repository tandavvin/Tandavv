// src/features/admin-template-studio/canvas/SelectionOverlay.jsx
//
// Layer 4: Screen-Space Overlay
// Uses ResizeObserver + MutationObserver + requestAnimationFrame + getBoundingClientRect()
// so selection borders, resize handles, smart guides, dimension badges, and drag indicators
// remain 1px crisp at every zoom level above the transformed stage.

import { useCallback, useEffect, useRef, useState } from "react";
import {
    Layers,
    ArrowUp,
    ArrowDown,
    Trash2,
    Copy,
    Files,
    BookmarkPlus,
} from "lucide-react";
import { computeSmartSnapGuides, measureRelativeBox } from "./canvasMath";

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
    canDelete = false,
    canCopy = false,
    canSaveToLibrary = false,
    onMoveUp,
    onMoveDown,
    onCopy,
    onDuplicate,
    onSaveToLibrary,
    onDelete,
    onResizeWidth,
}) {
    const [box, setBox] = useState(null);
    const [guides, setGuides] = useState([]);
    const rafRef = useRef(0);
    const resizeDragRef = useRef(null);

    const measure = useCallback(() => {
        const vp = viewportElRef?.current;
        if (!vp || !selectedNodeId) {
            setBox(null);
            setGuides([]);
            return;
        }
        const target = findTargetElement(vp, selectedNodeId);
        if (!target) {
            setBox(null);
            setGuides([]);
            return;
        }

        const vpRect = vp.getBoundingClientRect();
        const elRect = target.getBoundingClientRect();
        const rel = measureRelativeBox({ elementRect: elRect, viewportRect: vpRect });
        setBox(rel);

        // Compute smart alignment guides against sibling sections/elements when snap enabled
        if (snapToGrid && target.parentElement) {
            const sibEls = Array.from(target.parentElement.children).filter(
                (ch) => ch !== target
            );
            const sibBoxes = sibEls
                .slice(0, 12)
                .map((s) =>
                    measureRelativeBox({
                        elementRect: s.getBoundingClientRect(),
                        viewportRect: vpRect,
                    })
                );
            const snapResult = computeSmartSnapGuides({
                targetBox: rel,
                siblingBoxes: sibBoxes,
                threshold: 6,
            });
            setGuides(snapResult.guides || []);
        } else {
            setGuides([]);
        }
    }, [selectedNodeId, snapToGrid, viewportElRef]);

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

    const handleStartRightResize = (e) => {
        if (!onResizeWidth || !box) return;
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        resizeDragRef.current = {
            pointerId: e.pointerId,
            edge: "right",
            startX: e.clientX,
            startWidth: unscaledW,
        };
    };

    const moveWidthResize = (e) => {
        const drag = resizeDragRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        const deltaScreen = e.clientX - drag.startX;
        const deltaCanvas =
            (drag.edge === "right" ? deltaScreen : -deltaScreen) / scale;
        const nextWidth = Math.max(240, Math.round(drag.startWidth + deltaCanvas));
        onResizeWidth?.(nextWidth);
        scheduleMeasure();
    };

    const endWidthResize = (e) => {
        const drag = resizeDragRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        resizeDragRef.current = null;
        try {
            e.currentTarget.releasePointerCapture?.(e.pointerId);
        } catch {
            // ignore
        }
    };

    const toolbarTop = box ? Math.max(8, box.top - 34) : 10;
    const toolbarLeft = box ? Math.max(8, box.left) : null;

    return (
        <div
            data-studio-overlay="true"
            className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
        >
            {/* Magenta Smart Alignment Guides */}
            {guides.map((g, idx) =>
                g.axis === "x" ? (
                    <div
                        key={`gx-${idx}`}
                        style={{
                            left: `${Math.round(g.pos)}px`,
                            top: `${Math.max(0, Math.round(g.from - 24))}px`,
                            height: `${Math.max(24, Math.round(g.to - g.from + 48))}px`,
                        }}
                        className="absolute w-px bg-fuchsia-500/80"
                    />
                ) : (
                    <div
                        key={`gy-${idx}`}
                        style={{
                            top: `${Math.round(g.pos)}px`,
                            left: `${Math.max(0, Math.round(g.from - 24))}px`,
                            width: `${Math.max(24, Math.round(g.to - g.from + 48))}px`,
                        }}
                        className="absolute h-px bg-fuchsia-500/80"
                    />
                )
            )}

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
                    {/* 4 Corner Handles */}
                    <span className="absolute -left-1 -top-1 h-2 w-2 rounded-xs border border-[#EA580C] bg-white" />
                    <span className="absolute -right-1 -top-1 h-2 w-2 rounded-xs border border-[#EA580C] bg-white" />
                    <span className="absolute -bottom-1 -left-1 h-2 w-2 rounded-xs border border-[#EA580C] bg-white" />
                    <span className="absolute -bottom-1 -right-1 h-2 w-2 rounded-xs border border-[#EA580C] bg-white" />

                    {/* Optional Width Resize Handle */}
                    {onResizeWidth && (
                        <div
                            onPointerDown={handleStartRightResize}
                            onPointerMove={moveWidthResize}
                            onPointerUp={endWidthResize}
                            title="Drag to resize width"
                            className="pointer-events-auto absolute -right-1.5 top-1/2 h-6 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full border border-[#EA580C] bg-white shadow-xs"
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
