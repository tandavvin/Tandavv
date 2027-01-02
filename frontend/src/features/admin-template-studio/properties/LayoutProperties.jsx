// src/features/admin-template-studio/properties/LayoutProperties.jsx
//
// Phase 2 Visual Layout Engine Controls:
// - Breakpoint-isolated Responsive Inheritance (Desktop -> Tablet -> Mobile)
// - Container Modes: Flexbox, CSS Grid, Absolute with safe conversion
// - Relevant mode-specific parent controls (Flexbox OR Grid OR Absolute)
// - Child Item controls (Flex child / Grid placement & span) driven by parent mode
// - Phase 1 Positioning (Static/Relative/Absolute/Sticky/Fixed), Coordinates, Bounds & Rotation

import { Monitor, Tablet, Smartphone, RotateCcw, AlertTriangle } from "lucide-react";
import DynamicFieldRenderer from "./DynamicFieldRenderer";
import {
    clearNodeViewportLayoutOverride,
    convertContainerLayoutMode,
    isContainerNode,
    isSafeGridTrackValue,
    patchNodeLayoutForViewport,
    resolveContainerEffectiveMode,
    resolveEffectivePosition,
    resolveNodeLayoutForViewport,
} from "../utils/layoutEngine";

const BREAKPOINTS = [
    { id: "desktop", label: "Desktop", icon: Monitor },
    { id: "tablet", label: "Tablet", icon: Tablet },
    { id: "mobile", label: "Mobile", icon: Smartphone },
];

const POSITION_OPTIONS = [
    { value: "static", label: "Static (Flow)" },
    { value: "relative", label: "Relative" },
    { value: "absolute", label: "Absolute (Free X/Y)" },
    { value: "sticky", label: "Sticky" },
    { value: "fixed", label: "Fixed" },
];

const FLEX_JUSTIFY_OPTIONS = [
    { value: "flex-start", label: "Start" },
    { value: "center", label: "Center" },
    { value: "flex-end", label: "End" },
    { value: "space-between", label: "Space Between" },
    { value: "space-around", label: "Space Around" },
    { value: "space-evenly", label: "Space Evenly" },
];

const ALIGN_OPTIONS = [
    { value: "stretch", label: "Stretch" },
    { value: "flex-start", label: "Start" },
    { value: "center", label: "Center" },
    { value: "flex-end", label: "End" },
    { value: "baseline", label: "Baseline" },
];

const ALIGN_CONTENT_OPTIONS = [
    { value: "", label: "Default" },
    { value: "flex-start", label: "Start" },
    { value: "center", label: "Center" },
    { value: "flex-end", label: "End" },
    { value: "space-between", label: "Space Between" },
    { value: "space-around", label: "Space Around" },
    { value: "stretch", label: "Stretch" },
];

const GRID_PRESETS = [
    { label: "2 Col", cols: 2, track: "repeat(2, minmax(0, 1fr))" },
    { label: "3 Col", cols: 3, track: "repeat(3, minmax(0, 1fr))" },
    { label: "4 Col", cols: 4, track: "repeat(4, minmax(0, 1fr))" },
    { label: "Equal", cols: 3, track: "1fr 1fr 1fr" },
    { label: "Auto-Fit", cols: "", track: "repeat(auto-fit, minmax(200px, 1fr))" },
    { label: "Auto-Fill", cols: "", track: "repeat(auto-fill, minmax(200px, 1fr))" },
];

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";

function measureDomChildrenRelativeRects(nodeInfo) {
    if (typeof document === "undefined" || !nodeInfo?.pageId) return null;
    const containerKey = nodeInfo.pathSegs?.length
        ? `${nodeInfo.sectionId}:${nodeInfo.pathSegs.join(":")}`
        : nodeInfo.sectionId;
    if (!containerKey) return null;

    const host = document.querySelector(
        `[data-artboard-id="${nodeInfo.pageId}"] [data-studio-container="${containerKey}"]`
    );
    if (!host) return null;
    const hostRect = host.getBoundingClientRect();
    if (!hostRect.width && !hostRect.height) return null;

    const map = {};
    const children = host.querySelectorAll(
        ":scope > [data-studio-child], :scope > [data-studio-navbar-child]"
    );
    children.forEach((el) => {
        const cid =
            el.getAttribute("data-studio-child") ||
            el.getAttribute("data-studio-navbar-child");
        if (!cid) return;
        const r = el.getBoundingClientRect();
        map[cid] = {
            x: Math.max(0, Math.round(r.left - hostRect.left)),
            y: Math.max(0, Math.round(r.top - hostRect.top)),
            width: Math.max(24, Math.round(r.width)),
            height: Math.max(20, Math.round(r.height)),
        };
    });
    return Object.keys(map).length > 0 ? map : null;
}

export default function LayoutProperties({
    schema = [],
    nodeInfo,
    nodeData,
    parentData = null,
    viewport = "desktop",
    onChangeViewport,
    onUpdate,
}) {
    const layoutFields = schema.filter(
        (f) => f.tab === "layout" && f.path !== "gap"
    );
    const resolvedLayout = resolveNodeLayoutForViewport(nodeData, viewport);
    const hasOverride = Boolean(
        nodeData?.responsive?.[viewport]?.layout &&
            Object.keys(nodeData.responsive[viewport].layout).length > 0
    );

    const isContainerLike =
        nodeInfo?.nodeType === "container" ||
        nodeInfo?.sectionId === "navbar" ||
        isContainerNode(nodeData);

    const effectiveContainerMode = isContainerLike
        ? resolveContainerEffectiveMode(nodeData, resolvedLayout)
        : null;

    const parentResolvedLayout = parentData
        ? resolveNodeLayoutForViewport(parentData, viewport)
        : null;
    const parentEffectiveMode = parentData
        ? resolveContainerEffectiveMode(parentData, parentResolvedLayout)
        : null;

    const isFlexContainer =
        effectiveContainerMode === "flex" ||
        effectiveContainerMode === "flex-wrap" ||
        effectiveContainerMode === "stack";
    const isGridContainer = effectiveContainerMode === "grid";
    const isAbsContainer = effectiveContainerMode === "absolute";

    const isInsideFlexParent =
        parentEffectiveMode === "flex" ||
        parentEffectiveMode === "flex-wrap" ||
        parentEffectiveMode === "stack";
    const isInsideGridParent = parentEffectiveMode === "grid";

    const effectivePosition = resolveEffectivePosition(resolvedLayout);
    const isOffsetCapable = effectivePosition !== "static";

    const trackValidationError =
        (resolvedLayout.gridTemplateColumns &&
            !isSafeGridTrackValue(resolvedLayout.gridTemplateColumns)) ||
        (resolvedLayout.gridTemplateRows &&
            !isSafeGridTrackValue(resolvedLayout.gridTemplateRows)) ||
        (resolvedLayout.gridAutoColumns &&
            !isSafeGridTrackValue(resolvedLayout.gridAutoColumns)) ||
        (resolvedLayout.gridAutoRows &&
            !isSafeGridTrackValue(resolvedLayout.gridAutoRows));

    const updateLayoutField = (field, val) => {
        onUpdate?.((d) => {
            patchNodeLayoutForViewport(d, viewport, { [field]: val });
            if (isContainerLike && field === "mode" && (d.type === "container" || d.kind === "container")) {
                d.layoutMode = val;
            }
        });
    };

    const handleConvertContainerMode = (nextMode) => {
        const measuredRects =
            nextMode === "absolute" ? measureDomChildrenRelativeRects(nodeInfo) : null;
        onUpdate?.((d) => {
            convertContainerLayoutMode(d, nextMode, {
                viewport,
                measuredChildRects: measuredRects,
            });
        });
    };

    const handlePositionChange = (nextPos) => {
        onUpdate?.((d) => {
            const patch = { position: nextPos };
            if (nextPos === "absolute") {
                patch.mode = "absolute";
            } else if (!isContainerLike && resolvedLayout.mode === "absolute") {
                patch.mode = "flex";
            }
            patchNodeLayoutForViewport(d, viewport, patch);
            if (isContainerLike && patch.mode && (d.type === "container" || d.kind === "container")) {
                d.layoutMode = patch.mode;
            }
        });
    };

    const handleResetOverride = () => {
        onUpdate?.((d) => {
            clearNodeViewportLayoutOverride(d, viewport);
        });
    };

    const currentColsTrack =
        resolvedLayout.gridTemplateColumns ||
        (resolvedLayout.gridColumns
            ? `repeat(${resolvedLayout.gridColumns}, minmax(0, 1fr))`
            : "");

    return (
        <div className="space-y-4">
            {/* Breakpoint Inheritance Bar */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Breakpoint: {viewport}
                    </span>
                    <div className="flex items-center gap-1">
                        {hasOverride && viewport !== "desktop" && (
                            <button
                                type="button"
                                onClick={handleResetOverride}
                                title="Reset to inherited layout"
                                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-[#EA580C] hover:bg-orange-100"
                            >
                                <RotateCcw size={10} />
                                Inherit
                            </button>
                        )}
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                            {BREAKPOINTS.map((bp) => {
                                const Icon = bp.icon;
                                const active = viewport === bp.id;
                                return (
                                    <button
                                        key={bp.id}
                                        type="button"
                                        title={`Edit ${bp.label} layout`}
                                        onClick={() => onChangeViewport?.(bp.id)}
                                        className={`rounded p-1 transition ${
                                            active
                                                ? "bg-[#EA580C] text-white"
                                                : "text-slate-400 hover:text-slate-700"
                                        }`}
                                    >
                                        <Icon size={12} />
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {/* CONTAINER DISPLAY & CONVERSION (Only when editing a Container / Navbar) */}
            {isContainerLike && (
                <div className="space-y-3">
                    <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Container Display ({viewport})
                        </label>
                        <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                            {[
                                { id: "flex", label: "Flexbox", active: isFlexContainer },
                                { id: "grid", label: "CSS Grid", active: isGridContainer },
                                { id: "absolute", label: "Absolute", active: isAbsContainer },
                            ].map((opt) => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => handleConvertContainerMode(opt.id)}
                                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                                        opt.active
                                            ? "bg-white text-[#EA580C] shadow-xs"
                                            : "text-slate-500 hover:text-slate-800"
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* FLEXBOX CONTROLS */}
                    {isFlexContainer && (
                        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                Flexbox Settings
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Direction
                                    </label>
                                    <select
                                        value={
                                            resolvedLayout.flexDirection ||
                                            resolvedLayout.direction ||
                                            (effectiveContainerMode === "stack" ? "column" : "row")
                                        }
                                        onChange={(e) => {
                                            const dir = e.target.value;
                                            onUpdate?.((d) => {
                                                patchNodeLayoutForViewport(d, viewport, {
                                                    mode: "flex",
                                                    flexDirection: dir,
                                                    direction: dir,
                                                });
                                                if (d.type === "container" || d.kind === "container") {
                                                    d.layoutMode = "flex";
                                                }
                                            });
                                        }}
                                        className={inputCls}
                                    >
                                        <option value="row">Row</option>
                                        <option value="row-reverse">Row Reverse</option>
                                        <option value="column">Column</option>
                                        <option value="column-reverse">Column Reverse</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Wrap
                                    </label>
                                    <select
                                        value={
                                            resolvedLayout.flexWrap ||
                                            (effectiveContainerMode === "flex-wrap" ? "wrap" : "nowrap")
                                        }
                                        onChange={(e) => updateLayoutField("flexWrap", e.target.value)}
                                        className={inputCls}
                                    >
                                        <option value="nowrap">No Wrap</option>
                                        <option value="wrap">Wrap</option>
                                        <option value="wrap-reverse">Wrap Reverse</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Justify Content
                                    </label>
                                    <select
                                        value={resolvedLayout.justifyContent || "flex-start"}
                                        onChange={(e) => updateLayoutField("justifyContent", e.target.value)}
                                        className={inputCls}
                                    >
                                        {FLEX_JUSTIFY_OPTIONS.map((o) => (
                                            <option key={o.value} value={o.value}>
                                                {o.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Align Items
                                    </label>
                                    <select
                                        value={resolvedLayout.alignItems || "stretch"}
                                        onChange={(e) => updateLayoutField("alignItems", e.target.value)}
                                        className={inputCls}
                                    >
                                        {ALIGN_OPTIONS.map((o) => (
                                            <option key={o.value} value={o.value}>
                                                {o.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="col-span-2">
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Align Content
                                    </label>
                                    <select
                                        value={resolvedLayout.alignContent || ""}
                                        onChange={(e) => updateLayoutField("alignContent", e.target.value)}
                                        className={inputCls}
                                    >
                                        {ALIGN_CONTENT_OPTIONS.map((o) => (
                                            <option key={o.value} value={o.value}>
                                                {o.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Gap
                                    </label>
                                    <input
                                        type="text"
                                        value={resolvedLayout.gap ?? ""}
                                        onChange={(e) => updateLayoutField("gap", e.target.value)}
                                        placeholder="16px"
                                        className={inputCls}
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Row / Col Gap
                                    </label>
                                    <div className="flex gap-1">
                                        <input
                                            type="text"
                                            value={resolvedLayout.rowGap ?? ""}
                                            onChange={(e) => updateLayoutField("rowGap", e.target.value)}
                                            placeholder="Row"
                                            className={inputCls}
                                        />
                                        <input
                                            type="text"
                                            value={resolvedLayout.columnGap ?? ""}
                                            onChange={(e) => updateLayoutField("columnGap", e.target.value)}
                                            placeholder="Col"
                                            className={inputCls}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* CSS GRID CONTROLS */}
                    {isGridContainer && (
                        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                CSS Grid Settings
                            </p>

                            {trackValidationError && (
                                <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-medium text-red-700">
                                    <AlertTriangle size={12} />
                                    Unsafe CSS track syntax detected.
                                </div>
                            )}

                            <div className="flex flex-wrap gap-1">
                                {GRID_PRESETS.map((preset) => (
                                    <button
                                        key={preset.label}
                                        type="button"
                                        onClick={() => {
                                            onUpdate?.((d) => {
                                                patchNodeLayoutForViewport(d, viewport, {
                                                    mode: "grid",
                                                    gridColumns: preset.cols || undefined,
                                                    gridTemplateColumns: preset.track,
                                                });
                                            });
                                        }}
                                        className={`rounded-md border px-2 py-1 text-[10px] font-semibold transition ${
                                            currentColsTrack === preset.track
                                                ? "border-orange-300 bg-orange-50 text-[#EA580C]"
                                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                        }`}
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <div className="col-span-2">
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Grid Template Columns
                                    </label>
                                    <input
                                        type="text"
                                        value={resolvedLayout.gridTemplateColumns ?? ""}
                                        onChange={(e) =>
                                            updateLayoutField("gridTemplateColumns", e.target.value)
                                        }
                                        placeholder="repeat(3, 1fr) / minmax(200px, 1fr)"
                                        className={`${inputCls} font-mono`}
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Grid Template Rows
                                    </label>
                                    <input
                                        type="text"
                                        value={resolvedLayout.gridTemplateRows ?? ""}
                                        onChange={(e) =>
                                            updateLayoutField("gridTemplateRows", e.target.value)
                                        }
                                        placeholder="auto / repeat(2, 1fr)"
                                        className={`${inputCls} font-mono`}
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Auto Columns
                                    </label>
                                    <input
                                        type="text"
                                        value={resolvedLayout.gridAutoColumns ?? ""}
                                        onChange={(e) =>
                                            updateLayoutField("gridAutoColumns", e.target.value)
                                        }
                                        placeholder="minmax(160px, 1fr)"
                                        className={inputCls}
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Auto Rows
                                    </label>
                                    <input
                                        type="text"
                                        value={resolvedLayout.gridAutoRows ?? ""}
                                        onChange={(e) =>
                                            updateLayoutField("gridAutoRows", e.target.value)
                                        }
                                        placeholder="auto / 180px"
                                        className={inputCls}
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Auto Flow
                                    </label>
                                    <select
                                        value={resolvedLayout.gridAutoFlow || "row"}
                                        onChange={(e) => updateLayoutField("gridAutoFlow", e.target.value)}
                                        className={inputCls}
                                    >
                                        <option value="row">Row</option>
                                        <option value="column">Column</option>
                                        <option value="dense">Dense</option>
                                        <option value="row dense">Row Dense</option>
                                        <option value="column dense">Column Dense</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Row / Col Gap
                                    </label>
                                    <div className="flex gap-1">
                                        <input
                                            type="text"
                                            value={resolvedLayout.rowGap ?? resolvedLayout.gap ?? ""}
                                            onChange={(e) => updateLayoutField("rowGap", e.target.value)}
                                            placeholder="16px"
                                            className={inputCls}
                                        />
                                        <input
                                            type="text"
                                            value={resolvedLayout.columnGap ?? resolvedLayout.gap ?? ""}
                                            onChange={(e) => updateLayoutField("columnGap", e.target.value)}
                                            placeholder="16px"
                                            className={inputCls}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Justify Items
                                    </label>
                                    <select
                                        value={resolvedLayout.justifyItems || "stretch"}
                                        onChange={(e) => updateLayoutField("justifyItems", e.target.value)}
                                        className={inputCls}
                                    >
                                        <option value="stretch">Stretch</option>
                                        <option value="start">Start</option>
                                        <option value="center">Center</option>
                                        <option value="end">End</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Align Items
                                    </label>
                                    <select
                                        value={resolvedLayout.alignItems || "stretch"}
                                        onChange={(e) => updateLayoutField("alignItems", e.target.value)}
                                        className={inputCls}
                                    >
                                        {ALIGN_OPTIONS.map((o) => (
                                            <option key={o.value} value={o.value}>
                                                {o.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Justify Content
                                    </label>
                                    <select
                                        value={resolvedLayout.justifyContent || ""}
                                        onChange={(e) => updateLayoutField("justifyContent", e.target.value)}
                                        className={inputCls}
                                    >
                                        <option value="">Default</option>
                                        {FLEX_JUSTIFY_OPTIONS.map((o) => (
                                            <option key={o.value} value={o.value}>
                                                {o.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                        Align Content
                                    </label>
                                    <select
                                        value={resolvedLayout.alignContent || ""}
                                        onChange={(e) => updateLayoutField("alignContent", e.target.value)}
                                        className={inputCls}
                                    >
                                        {ALIGN_CONTENT_OPTIONS.map((o) => (
                                            <option key={o.value} value={o.value}>
                                                {o.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* CONTAINER PADDING */}
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                Container Padding
                            </label>
                            <input
                                type="text"
                                value={resolvedLayout.padding ?? ""}
                                onChange={(e) => updateLayoutField("padding", e.target.value)}
                                placeholder="16px 24px"
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                Overflow
                            </label>
                            <select
                                value={resolvedLayout.overflow || ""}
                                onChange={(e) => updateLayoutField("overflow", e.target.value)}
                                className={inputCls}
                            >
                                <option value="">Default</option>
                                <option value="visible">Visible</option>
                                <option value="hidden">Hidden</option>
                                <option value="auto">Auto Scroll</option>
                            </select>
                        </div>
                    </div>
                </div>
            )}

            {/* CHILD ITEM SETTINGS (Shown when node lives inside a Flex or Grid parent) */}
            {(isInsideFlexParent || isInsideGridParent) && (
                <div className="space-y-2.5 border-t border-slate-200 pt-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {isInsideGridParent ? "Grid Child Item" : "Flex Child Item"}
                    </p>

                    {isInsideFlexParent && (
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Align Self
                                </label>
                                <select
                                    value={resolvedLayout.alignSelf || "auto"}
                                    onChange={(e) => updateLayoutField("alignSelf", e.target.value)}
                                    className={inputCls}
                                >
                                    <option value="auto">Auto</option>
                                    {ALIGN_OPTIONS.map((o) => (
                                        <option key={o.value} value={o.value}>
                                            {o.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Order
                                </label>
                                <input
                                    type="number"
                                    value={resolvedLayout.order ?? ""}
                                    onChange={(e) =>
                                        updateLayoutField(
                                            "order",
                                            e.target.value === "" ? "" : Number(e.target.value)
                                        )
                                    }
                                    placeholder="0"
                                    className={inputCls}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Flex Grow
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    value={resolvedLayout.flexGrow ?? ""}
                                    onChange={(e) =>
                                        updateLayoutField(
                                            "flexGrow",
                                            e.target.value === "" ? "" : Number(e.target.value)
                                        )
                                    }
                                    placeholder="0"
                                    className={inputCls}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Flex Shrink
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    value={resolvedLayout.flexShrink ?? ""}
                                    onChange={(e) =>
                                        updateLayoutField(
                                            "flexShrink",
                                            e.target.value === "" ? "" : Number(e.target.value)
                                        )
                                    }
                                    placeholder="1"
                                    className={inputCls}
                                />
                            </div>
                            <div className="col-span-2">
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Flex Basis
                                </label>
                                <input
                                    type="text"
                                    value={resolvedLayout.flexBasis ?? ""}
                                    onChange={(e) => updateLayoutField("flexBasis", e.target.value)}
                                    placeholder="auto / 240px / 50%"
                                    className={inputCls}
                                />
                            </div>
                        </div>
                    )}

                    {isInsideGridParent && (
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Column Span
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    max={24}
                                    value={resolvedLayout.gridColumnSpan ?? ""}
                                    onChange={(e) =>
                                        updateLayoutField(
                                            "gridColumnSpan",
                                            e.target.value === "" ? "" : Number(e.target.value)
                                        )
                                    }
                                    placeholder="1"
                                    className={inputCls}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Row Span
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    max={24}
                                    value={resolvedLayout.gridRowSpan ?? ""}
                                    onChange={(e) =>
                                        updateLayoutField(
                                            "gridRowSpan",
                                            e.target.value === "" ? "" : Number(e.target.value)
                                        )
                                    }
                                    placeholder="1"
                                    className={inputCls}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Col Start / End
                                </label>
                                <div className="flex gap-1">
                                    <input
                                        type="text"
                                        value={resolvedLayout.gridColumnStart ?? ""}
                                        onChange={(e) =>
                                            updateLayoutField("gridColumnStart", e.target.value)
                                        }
                                        placeholder="auto"
                                        className={inputCls}
                                    />
                                    <input
                                        type="text"
                                        value={resolvedLayout.gridColumnEnd ?? ""}
                                        onChange={(e) =>
                                            updateLayoutField("gridColumnEnd", e.target.value)
                                        }
                                        placeholder="auto"
                                        className={inputCls}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Row Start / End
                                </label>
                                <div className="flex gap-1">
                                    <input
                                        type="text"
                                        value={resolvedLayout.gridRowStart ?? ""}
                                        onChange={(e) =>
                                            updateLayoutField("gridRowStart", e.target.value)
                                        }
                                        placeholder="auto"
                                        className={inputCls}
                                    />
                                    <input
                                        type="text"
                                        value={resolvedLayout.gridRowEnd ?? ""}
                                        onChange={(e) =>
                                            updateLayoutField("gridRowEnd", e.target.value)
                                        }
                                        placeholder="auto"
                                        className={inputCls}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Justify Self
                                </label>
                                <select
                                    value={resolvedLayout.justifySelf || "auto"}
                                    onChange={(e) => updateLayoutField("justifySelf", e.target.value)}
                                    className={inputCls}
                                >
                                    <option value="auto">Auto</option>
                                    <option value="start">Start</option>
                                    <option value="center">Center</option>
                                    <option value="end">End</option>
                                    <option value="stretch">Stretch</option>
                                </select>
                            </div>
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Align Self
                                </label>
                                <select
                                    value={resolvedLayout.alignSelf || "auto"}
                                    onChange={(e) => updateLayoutField("alignSelf", e.target.value)}
                                    className={inputCls}
                                >
                                    <option value="auto">Auto</option>
                                    {ALIGN_OPTIONS.map((o) => (
                                        <option key={o.value} value={o.value}>
                                            {o.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* POSITIONING & SIZE (Phase 1 + Rotation/Transform Origin) */}
            <div className="space-y-2.5 border-t border-slate-200 pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Position & Size ({viewport})
                </p>

                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Position
                        </label>
                        <select
                            aria-label="Position mode"
                            value={effectivePosition}
                            onChange={(e) => handlePositionChange(e.target.value)}
                            className={inputCls}
                        >
                            {POSITION_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Z-Index
                        </label>
                        <input
                            type="number"
                            aria-label="Z-Index"
                            value={resolvedLayout.zIndex ?? ""}
                            onChange={(e) =>
                                updateLayoutField(
                                    "zIndex",
                                    e.target.value === "" ? "" : Number(e.target.value)
                                )
                            }
                            placeholder="auto"
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            X Position (px)
                        </label>
                        <input
                            type="number"
                            value={resolvedLayout.x ?? ""}
                            onChange={(e) => {
                                const val = e.target.value === "" ? "" : Number(e.target.value);
                                updateLayoutField("x", val);
                                if (val !== "" && isOffsetCapable) {
                                    updateLayoutField("left", `${val}px`);
                                }
                            }}
                            placeholder="0"
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Y Position (px)
                        </label>
                        <input
                            type="number"
                            value={resolvedLayout.y ?? ""}
                            onChange={(e) => {
                                const val = e.target.value === "" ? "" : Number(e.target.value);
                                updateLayoutField("y", val);
                                if (val !== "" && isOffsetCapable) {
                                    updateLayoutField("top", `${val}px`);
                                }
                            }}
                            placeholder="0"
                            className={inputCls}
                        />
                    </div>

                    {isOffsetCapable && (
                        <>
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Top
                                </label>
                                <input
                                    type="text"
                                    value={resolvedLayout.top ?? ""}
                                    onChange={(e) => updateLayoutField("top", e.target.value)}
                                    placeholder="auto / 16px"
                                    className={inputCls}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Right
                                </label>
                                <input
                                    type="text"
                                    value={resolvedLayout.right ?? ""}
                                    onChange={(e) => updateLayoutField("right", e.target.value)}
                                    placeholder="auto"
                                    className={inputCls}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Bottom
                                </label>
                                <input
                                    type="text"
                                    value={resolvedLayout.bottom ?? ""}
                                    onChange={(e) => updateLayoutField("bottom", e.target.value)}
                                    placeholder="auto"
                                    className={inputCls}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                    Left
                                </label>
                                <input
                                    type="text"
                                    value={resolvedLayout.left ?? ""}
                                    onChange={(e) => updateLayoutField("left", e.target.value)}
                                    placeholder="auto / 24px"
                                    className={inputCls}
                                />
                            </div>
                        </>
                    )}

                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Width
                        </label>
                        <input
                            type="text"
                            value={resolvedLayout.width ?? ""}
                            onChange={(e) => updateLayoutField("width", e.target.value)}
                            placeholder="auto / 100% / 140px"
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Height
                        </label>
                        <input
                            type="text"
                            value={resolvedLayout.height ?? ""}
                            onChange={(e) => updateLayoutField("height", e.target.value)}
                            placeholder="auto / 44px"
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Min Width
                        </label>
                        <input
                            type="text"
                            value={resolvedLayout.minWidth ?? ""}
                            onChange={(e) => updateLayoutField("minWidth", e.target.value)}
                            placeholder="24px"
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Max Width
                        </label>
                        <input
                            type="text"
                            value={resolvedLayout.maxWidth ?? ""}
                            onChange={(e) => updateLayoutField("maxWidth", e.target.value)}
                            placeholder="none / 600px"
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Min Height
                        </label>
                        <input
                            type="text"
                            value={resolvedLayout.minHeight ?? ""}
                            onChange={(e) => updateLayoutField("minHeight", e.target.value)}
                            placeholder="20px"
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Max Height
                        </label>
                        <input
                            type="text"
                            value={resolvedLayout.maxHeight ?? ""}
                            onChange={(e) => updateLayoutField("maxHeight", e.target.value)}
                            placeholder="none / 480px"
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Rotate (deg)
                        </label>
                        <input
                            type="number"
                            value={resolvedLayout.rotate ?? ""}
                            onChange={(e) =>
                                updateLayoutField(
                                    "rotate",
                                    e.target.value === "" ? "" : Number(e.target.value)
                                )
                            }
                            placeholder="0"
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Transform Origin
                        </label>
                        <select
                            value={resolvedLayout.transformOrigin || "center center"}
                            onChange={(e) => updateLayoutField("transformOrigin", e.target.value)}
                            className={inputCls}
                        >
                            <option value="center center">Center</option>
                            <option value="top left">Top Left</option>
                            <option value="top right">Top Right</option>
                            <option value="bottom left">Bottom Left</option>
                            <option value="bottom right">Bottom Right</option>
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-1.5 pt-1">
                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700">
                        <span>Lock aspect ratio (or hold Shift)</span>
                        <input
                            type="checkbox"
                            checked={Boolean(resolvedLayout.lockAspectRatio)}
                            onChange={(e) => updateLayoutField("lockAspectRatio", e.target.checked)}
                            className="h-3.5 w-3.5 accent-[#EA580C]"
                        />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700">
                        <span>Constrain within parent bounds</span>
                        <input
                            type="checkbox"
                            checked={resolvedLayout.constrainToParent !== false}
                            onChange={(e) =>
                                updateLayoutField("constrainToParent", e.target.checked)
                            }
                            className="h-3.5 w-3.5 accent-[#EA580C]"
                        />
                    </label>
                </div>
            </div>

            {layoutFields.length > 0 && (
                <div className="border-t border-slate-200 pt-3">
                    <DynamicFieldRenderer
                        fields={layoutFields}
                        nodeData={nodeData}
                        onUpdate={onUpdate}
                    />
                </div>
            )}
        </div>
    );
}
