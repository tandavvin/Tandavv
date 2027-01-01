// src/features/admin-template-studio/canvas/CanvasViewport.jsx
//
// Layer 1 (Viewport Container) + Layer 2 (GPU-Accelerated Infinite Stage)
// Implements unified Pointer Events Spacebar/Hand panning, wheel pan & Ctrl+Wheel
// cursor-centered zooming, Rulers, Alignment Grid, and Screen-Space Overlay slot.

import { useCallback, useEffect, useRef, useState } from "react";
import { clampZoom, zoomToCursor } from "./canvasMath";

const RULER_TICKS = Array.from({ length: 24 }, (_, idx) => idx * 100);

export default function CanvasViewport({
    viewportElRef,
    stageRef,
    panX = 24,
    panY = 24,
    zoom = 100,
    panMode = false,
    showRulers = false,
    showGrid = false,
    snapToGrid = true,
    dragOver = false,
    onChangeTransform,
    onDragOver,
    onDragLeave,
    onDrop,
    overlayLayer,
    children,
}) {
    const internalViewportRef = useRef(null);
    const setViewportRef = useCallback(
        (node) => {
            internalViewportRef.current = node;
            if (viewportElRef) viewportElRef.current = node;
        },
        [viewportElRef]
    );

    const [spacePressed, setSpacePressed] = useState(false);
    const [isDraggingPan, setIsDraggingPan] = useState(false);

    const dragStateRef = useRef(null);
    const rafRef = useRef(0);
    const latestTransformRef = useRef({ panX, panY, zoom });

    useEffect(() => {
        latestTransformRef.current = { panX, panY, zoom };
    }, [panX, panY, zoom]);

    useEffect(() => {
        const isTyping = (target) => {
            if (!target || !(target instanceof HTMLElement)) return false;
            return (
                target.tagName === "INPUT" ||
                target.tagName === "TEXTAREA" ||
                target.tagName === "SELECT" ||
                target.isContentEditable
            );
        };

        const handleKeyDown = (e) => {
            if (e.code === "Space" && !e.repeat && !isTyping(e.target)) {
                e.preventDefault();
                setSpacePressed(true);
            }
        };
        const handleKeyUp = (e) => {
            if (e.code === "Space") {
                setSpacePressed(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("keyup", handleKeyUp);
        };
    }, []);

    useEffect(() => {
        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, []);

    const scheduleTransform = useCallback(
        (next) => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            rafRef.current = requestAnimationFrame(() => {
                onChangeTransform?.(next);
            });
        },
        [onChangeTransform]
    );

    // Non-passive wheel listener so mouse/trackpad zoom & pan stay strictly isolated to the Canvas
    useEffect(() => {
        const vpEl = internalViewportRef.current;
        if (!vpEl) return undefined;

        const handleNativeWheel = (e) => {
            const cur = latestTransformRef.current;
            const currentScale = clampZoom(cur.zoom / 100);

            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                e.stopPropagation();
                const factor = e.deltaY < 0 ? 1.08 : 0.92;
                const nextScale = clampZoom(currentScale * factor);
                const result = zoomToCursor({
                    clientX: e.clientX,
                    clientY: e.clientY,
                    viewportRect: vpEl.getBoundingClientRect(),
                    panX: cur.panX,
                    panY: cur.panY,
                    zoom: currentScale,
                    nextZoom: nextScale,
                });
                const nextTransform = {
                    panX: result.panX,
                    panY: result.panY,
                    zoom: Math.round(result.zoom * 100),
                };
                latestTransformRef.current = nextTransform;
                onChangeTransform?.(nextTransform);
                return;
            }

            // Standard mouse wheel / trackpad 2-axis pan inside Canvas only
            e.preventDefault();
            e.stopPropagation();
            const deltaX = e.shiftKey && e.deltaX === 0 ? e.deltaY : e.deltaX;
            const deltaY = e.shiftKey && e.deltaX === 0 ? 0 : e.deltaY;

            const nextTransform = {
                panX: Math.round(cur.panX - deltaX),
                panY: Math.round(cur.panY - deltaY),
                zoom: cur.zoom,
            };
            latestTransformRef.current = nextTransform;
            scheduleTransform(nextTransform);
        };

        vpEl.addEventListener("wheel", handleNativeWheel, { passive: false });
        return () => {
            vpEl.removeEventListener("wheel", handleNativeWheel);
        };
    }, [onChangeTransform, scheduleTransform]);

    const isPanInteractionActive = panMode || spacePressed;

    const handlePointerDown = (e) => {
        const isMiddleMouse = e.button === 1;
        if (!isPanInteractionActive && !isMiddleMouse) return;

        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture?.(e.pointerId);

        const cur = latestTransformRef.current;
        dragStateRef.current = {
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            originPanX: cur.panX,
            originPanY: cur.panY,
        };
        setIsDraggingPan(true);
    };

    const handlePointerMove = (e) => {
        const drag = dragStateRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        const cur = latestTransformRef.current;
        scheduleTransform({
            panX: Math.round(drag.originPanX + dx),
            panY: Math.round(drag.originPanY + dy),
            zoom: cur.zoom,
        });
    };

    const handlePointerUp = (e) => {
        const drag = dragStateRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        dragStateRef.current = null;
        setIsDraggingPan(false);
        try {
            e.currentTarget.releasePointerCapture?.(e.pointerId);
        } catch {
            // ignore release error
        }
    };

    const scale = clampZoom(zoom / 100);

    return (
        <div
            ref={setViewportRef}
            onPointerDownCapture={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            data-snap-grid={snapToGrid ? "true" : "false"}
            style={{ touchAction: "none" }}
            className={`relative min-h-0 flex-1 overflow-hidden bg-slate-200/90 select-none ${
                isDraggingPan
                    ? "cursor-grabbing"
                    : isPanInteractionActive
                    ? "cursor-grab"
                    : "cursor-default"
            } ${dragOver ? "ring-4 ring-inset ring-[#EA580C]/40" : ""}`}
        >
            {/* Subtle Background Alignment Grid */}
            {showGrid && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0 opacity-60"
                    style={{
                        backgroundImage:
                            "linear-gradient(to right, rgba(100, 116, 139, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(100, 116, 139, 0.14) 1px, transparent 1px)",
                        backgroundPosition: `${panX}px ${panY}px`,
                        backgroundSize: `${Math.max(8, (snapToGrid ? 16 : 24) * scale)}px ${Math.max(
                            8,
                            (snapToGrid ? 16 : 24) * scale
                        )}px`,
                    }}
                />
            )}

            {/* Pixel Rulers (Screen-Space synced with pan & zoom) */}
            {showRulers && (
                <>
                    <div
                        data-studio-overlay="true"
                        className="pointer-events-none absolute inset-x-0 top-0 z-30 flex h-5 items-end overflow-hidden border-b border-slate-300/80 bg-white/90 text-[9px] font-mono text-slate-500 backdrop-blur-xs"
                    >
                        {RULER_TICKS.map((px) => (
                            <span
                                key={px}
                                style={{
                                    position: "absolute",
                                    left: `${Math.round(panX + px * scale)}px`,
                                }}
                                className="border-l border-slate-300 pl-1"
                            >
                                {px}
                            </span>
                        ))}
                    </div>
                    <div
                        data-studio-overlay="true"
                        className="pointer-events-none absolute inset-y-0 left-0 top-5 z-30 w-5 overflow-hidden border-r border-slate-300/80 bg-white/90 text-[8px] font-mono text-slate-500 backdrop-blur-xs"
                    >
                        {RULER_TICKS.map((py) => (
                            <span
                                key={py}
                                style={{
                                    position: "absolute",
                                    top: `${Math.round(panY - 20 + py * scale)}px`,
                                }}
                                className="block w-full border-t border-slate-300 px-0.5 pt-0.5"
                            >
                                {py}
                            </span>
                        ))}
                    </div>
                </>
            )}

            {/* Layer 2: GPU-Accelerated Infinite Stage */}
            <div
                ref={stageRef}
                style={{
                    transform: `translate3d(${panX}px, ${panY}px, 0) scale(${scale})`,
                    transformOrigin: "0 0",
                    pointerEvents: isPanInteractionActive ? "none" : "auto",
                }}
                className="absolute left-0 top-0 z-10 will-change-transform"
            >
                {children}
            </div>

            {/* Panning Hint Pill when Spacebar or Hand Tool is active */}
            {isPanInteractionActive && (
                <div
                    data-studio-overlay="true"
                    className="pointer-events-none absolute bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900/90 px-3 py-1 text-[11px] font-semibold text-white shadow-lg"
                >
                    Drag to pan canvas · Ctrl+Scroll to zoom
                </div>
            )}

            {/* Layer 4: Screen-Space Overlay Slot */}
            {overlayLayer}
        </div>
    );
}
