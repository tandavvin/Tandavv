// src/features/admin-template-studio/canvas/CanvasViewport.jsx

const RULER_TICKS = Array.from({ length: 16 }, (_, idx) => idx * 100);

export default function CanvasViewport({
    viewportWidthClass,
    zoom = 100,
    showRulers = false,
    showGrid = false,
    snapToGrid = true,
    dragOver = false,
    canvasRootRef,
    onScroll,
    children,
}) {
    const scale = Math.max(0.4, Math.min(1.5, Number(zoom || 100) / 100));

    return (
        <div
            ref={canvasRootRef}
            onScroll={onScroll}
            data-snap-grid={snapToGrid ? "true" : "false"}
            className={`studio-canvas-scroll relative mx-auto min-h-[380px] flex-1 overflow-y-scroll overflow-x-auto rounded-xl border border-slate-300/80 bg-white shadow-2xl transition-[width] duration-300 ${viewportWidthClass} ${
                dragOver ? "ring-4 ring-[#EA580C]/40" : ""
            }`}
        >
            {/* Top Pixel Ruler */}
            {showRulers && (
                <div className="sticky top-0 z-[55] flex h-5 items-end border-b border-slate-200 bg-slate-50/95 px-2 text-[9px] font-mono text-slate-400 select-none backdrop-blur-xs">
                    <div className="flex w-full justify-between overflow-hidden">
                        {RULER_TICKS.map((px) => (
                            <span key={px} className="border-l border-slate-300 pl-1">
                                {px}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Alignment Grid Overlay */}
            {showGrid && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-[45] opacity-35"
                    style={{
                        backgroundImage:
                            "linear-gradient(to right, rgba(234, 88, 12, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(234, 88, 12, 0.14) 1px, transparent 1px)",
                        backgroundSize: snapToGrid ? "16px 16px" : "24px 24px",
                    }}
                />
            )}

            {/* Scaled Full-Page Website Frame */}
            <div
                style={
                    scale !== 1
                        ? {
                              transform: `scale(${scale})`,
                              transformOrigin: "top center",
                              width: `${(100 / scale).toFixed(2)}%`,
                          }
                        : undefined
                }
                className="min-h-full w-full"
            >
                {children}
            </div>
        </div>
    );
}
