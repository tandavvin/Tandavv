// src/features/admin-template-studio/properties/LayoutProperties.jsx
//
// Visual Position, Size & Responsive Layout Controls:
// - Breakpoint-isolated Position (X, Y) & Size (Width, Height)
// - Flex / Grid / Absolute Free-Position layout mode switching
// - Padding, Gap, Direction, Justify, Align controls + schema fields

import { Monitor, Tablet, Smartphone, RotateCcw } from "lucide-react";
import DynamicFieldRenderer from "./DynamicFieldRenderer";
import {
    clearNodeViewportLayoutOverride,
    patchNodeLayoutForViewport,
    resolveNodeLayoutForViewport,
} from "../utils/layoutEngine";

const BREAKPOINTS = [
    { id: "desktop", label: "Desktop", icon: Monitor },
    { id: "tablet", label: "Tablet", icon: Tablet },
    { id: "mobile", label: "Mobile", icon: Smartphone },
];

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";

export default function LayoutProperties({
    schema = [],
    nodeInfo,
    nodeData,
    viewport = "desktop",
    onChangeViewport,
    onUpdate,
}) {
    const layoutFields = schema.filter((f) => f.tab === "layout");
    const resolvedLayout = resolveNodeLayoutForViewport(nodeData, viewport);
    const hasOverride = Boolean(
        nodeData?.responsive?.[viewport]?.layout &&
            Object.keys(nodeData.responsive[viewport].layout).length > 0
    );

    const isContainerLike =
        nodeInfo?.nodeType === "container" ||
        nodeInfo?.sectionId === "navbar" ||
        nodeData?.kind === "nav_links_group";

    const currentMode =
        (isContainerLike && nodeData?.layoutMode) || resolvedLayout.mode || "flex";

    const updateLayoutField = (field, val) => {
        onUpdate?.((d) => {
            patchNodeLayoutForViewport(d, viewport, { [field]: val });
            if (isContainerLike && field === "mode" && d.type === "container") {
                d.layoutMode = val;
            }
        });
    };

    const handleResetOverride = () => {
        onUpdate?.((d) => {
            clearNodeViewportLayoutOverride(d, viewport);
        });
    };

    return (
        <div className="space-y-4">
            {/* Active Breakpoint Inheritance Bar */}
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

            {/* Layout Mode Switcher */}
            <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Layout Mode
                </label>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
                    {[
                        { id: "flex", label: "Flex (Responsive)" },
                        { id: "absolute", label: "Absolute (Free X/Y)" },
                    ].map((opt) => {
                        const active =
                            opt.id === "absolute"
                                ? currentMode === "absolute"
                                : currentMode !== "absolute";
                        return (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => updateLayoutField("mode", opt.id)}
                                className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                                    active
                                        ? "bg-white text-[#EA580C] shadow-xs"
                                        : "text-slate-500 hover:text-slate-800"
                                }`}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Position & Size (X, Y, Width, Height) */}
            <div className="space-y-2 border-t border-slate-200 pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Position & Size ({viewport})
                </p>
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            X Position (px)
                        </label>
                        <input
                            type="number"
                            value={resolvedLayout.x ?? ""}
                            onChange={(e) =>
                                updateLayoutField(
                                    "x",
                                    e.target.value === "" ? "" : Number(e.target.value)
                                )
                            }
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
                            onChange={(e) =>
                                updateLayoutField(
                                    "y",
                                    e.target.value === "" ? "" : Number(e.target.value)
                                )
                            }
                            placeholder="0"
                            className={inputCls}
                        />
                    </div>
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
                </div>
            </div>

            {/* Flex / Container Alignment Controls */}
            {isContainerLike && (
                <div className="space-y-2.5 border-t border-slate-200 pt-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Flex & Spacing
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                Direction
                            </label>
                            <select
                                value={resolvedLayout.flexDirection || resolvedLayout.direction || "row"}
                                onChange={(e) => {
                                    updateLayoutField("flexDirection", e.target.value);
                                    updateLayoutField("direction", e.target.value);
                                }}
                                className={inputCls}
                            >
                                <option value="row">Row (Horizontal)</option>
                                <option value="column">Column (Vertical)</option>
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
                                Justify Content
                            </label>
                            <select
                                value={resolvedLayout.justifyContent || ""}
                                onChange={(e) =>
                                    updateLayoutField("justifyContent", e.target.value)
                                }
                                className={inputCls}
                            >
                                <option value="">Default</option>
                                <option value="flex-start">Start</option>
                                <option value="center">Center</option>
                                <option value="space-between">Space Between</option>
                                <option value="space-around">Space Around</option>
                                <option value="flex-end">End</option>
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                Align Items
                            </label>
                            <select
                                value={resolvedLayout.alignItems || ""}
                                onChange={(e) => updateLayoutField("alignItems", e.target.value)}
                                className={inputCls}
                            >
                                <option value="">Default</option>
                                <option value="stretch">Stretch</option>
                                <option value="flex-start">Top / Start</option>
                                <option value="center">Center</option>
                                <option value="flex-end">Bottom / End</option>
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                                Padding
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
                                Min Height
                            </label>
                            <input
                                type="text"
                                value={resolvedLayout.minHeight ?? ""}
                                onChange={(e) => updateLayoutField("minHeight", e.target.value)}
                                placeholder="80px"
                                className={inputCls}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Schema Layout Fields */}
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
