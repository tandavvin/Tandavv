// src/features/admin-template-studio/canvas/CanvasToolbar.jsx

import {
    ZoomIn,
    ZoomOut,
    Maximize2,
    Monitor,
    Tablet,
    Smartphone,
    Ruler,
    Grid3X3,
    Magnet,
    ClipboardPaste,
    Layers,
} from "lucide-react";

const VIEWPORT_WIDTH_LABEL = {
    desktop: "1440px",
    tablet: "768px",
    mobile: "390px",
};

const ZOOM_STEPS = [50, 75, 90, 100, 125, 150];

export default function CanvasToolbar({
    activePage,
    viewport = "desktop",
    onChangeViewport,
    zoom = 100,
    onChangeZoom,
    onFitToScreen,
    showRulers = false,
    onToggleRulers,
    showGrid = false,
    onToggleGrid,
    snapToGrid = true,
    onToggleSnap,
    selectedCount = 1,
    clipboardKind = null,
    onPaste,
    onOpenFullscreen,
}) {
    const stepDown = () => {
        const idx = ZOOM_STEPS.findIndex((z) => z >= zoom);
        const prev = idx > 0 ? ZOOM_STEPS[idx - 1] : ZOOM_STEPS[0];
        onChangeZoom?.(prev);
    };

    const stepUp = () => {
        const next = ZOOM_STEPS.find((z) => z > zoom) || ZOOM_STEPS[ZOOM_STEPS.length - 1];
        onChangeZoom?.(next);
    };

    return (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-1.5 text-xs">
            {/* Active Page & Viewport Width */}
            <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-800">
                    <Layers size={12} className="text-[#EA580C]" />
                    {activePage?.name || "Home"}
                    <span className="font-normal text-slate-400">
                        {activePage?.slug || "/"}
                    </span>
                </span>

                <div className="hidden items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 sm:inline-flex">
                    {[
                        { id: "desktop", label: "Desktop (1440px)", Icon: Monitor },
                        { id: "tablet", label: "Tablet (768px)", Icon: Tablet },
                        { id: "mobile", label: "Mobile (390px)", Icon: Smartphone },
                    ].map(({ id, label, Icon }) => {
                        const active = viewport === id;
                        return (
                            <button
                                key={id}
                                type="button"
                                title={label}
                                onClick={() => onChangeViewport?.(id)}
                                className={`rounded p-1 transition ${
                                    active
                                        ? "bg-white text-[#EA580C] shadow-2xs"
                                        : "text-slate-500 hover:text-slate-900"
                                }`}
                            >
                                <Icon size={13} />
                            </button>
                        );
                    })}
                </div>

                <span className="hidden text-[11px] font-medium text-slate-400 md:inline">
                    {VIEWPORT_WIDTH_LABEL[viewport] || "1440px"}
                </span>
            </div>

            {/* Zoom & Visual Designer Guides */}
            <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                    <button
                        type="button"
                        title="Zoom out"
                        onClick={stepDown}
                        className="rounded p-1 text-slate-600 hover:bg-white"
                    >
                        <ZoomOut size={13} />
                    </button>
                    <select
                        aria-label="Canvas zoom level"
                        value={ZOOM_STEPS.includes(zoom) ? zoom : "custom"}
                        onChange={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val)) onChangeZoom?.(val);
                        }}
                        className="bg-transparent px-1.5 text-[11px] font-semibold text-slate-700 outline-none"
                    >
                        {ZOOM_STEPS.map((z) => (
                            <option key={z} value={z}>
                                {z}%
                            </option>
                        ))}
                        {!ZOOM_STEPS.includes(zoom) && (
                            <option value="custom">{zoom}%</option>
                        )}
                    </select>
                    <button
                        type="button"
                        title="Zoom in"
                        onClick={stepUp}
                        className="rounded p-1 text-slate-600 hover:bg-white"
                    >
                        <ZoomIn size={13} />
                    </button>
                    <button
                        type="button"
                        title="Fit page width to screen"
                        onClick={onFitToScreen}
                        className="border-l border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-white hover:text-[#EA580C]"
                    >
                        Fit
                    </button>
                </div>

                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                    <button
                        type="button"
                        title="Toggle Rulers"
                        onClick={onToggleRulers}
                        className={`rounded p-1 transition ${
                            showRulers
                                ? "bg-white text-[#EA580C] shadow-2xs"
                                : "text-slate-500 hover:text-slate-900"
                        }`}
                    >
                        <Ruler size={13} />
                    </button>
                    <button
                        type="button"
                        title="Toggle Alignment Grid"
                        onClick={onToggleGrid}
                        className={`rounded p-1 transition ${
                            showGrid
                                ? "bg-white text-[#EA580C] shadow-2xs"
                                : "text-slate-500 hover:text-slate-900"
                        }`}
                    >
                        <Grid3X3 size={13} />
                    </button>
                    <button
                        type="button"
                        title={snapToGrid ? "Snapping Enabled" : "Enable Snapping"}
                        onClick={onToggleSnap}
                        className={`rounded p-1 transition ${
                            snapToGrid
                                ? "bg-white text-[#EA580C] shadow-2xs"
                                : "text-slate-500 hover:text-slate-900"
                        }`}
                    >
                        <Magnet size={13} />
                    </button>
                </div>

                {clipboardKind && (
                    <button
                        type="button"
                        title="Paste from clipboard (Ctrl+V)"
                        onClick={onPaste}
                        className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2 py-1 text-[11px] font-semibold text-[#EA580C] hover:bg-orange-100"
                    >
                        <ClipboardPaste size={12} />
                        Paste
                    </button>
                )}

                <span
                    title="Hold Shift and click sections to multi-select"
                    className={`hidden rounded-md px-2 py-1 text-[10px] font-semibold lg:inline-block ${
                        selectedCount > 1
                            ? "bg-orange-100 text-[#EA580C]"
                            : "bg-slate-100 text-slate-500"
                    }`}
                >
                    {selectedCount > 1 ? `${selectedCount} selected` : "Multi-select: Shift+Click"}
                </span>

                <button
                    type="button"
                    title="Full-screen interactive preview"
                    onClick={onOpenFullscreen}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                    <Maximize2 size={12} />
                    <span className="hidden xl:inline">Preview</span>
                </button>
            </div>
        </div>
    );
}
