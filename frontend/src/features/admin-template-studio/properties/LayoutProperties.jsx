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

    const effectivePosition = resolveEffectivePosition(resolvedLayout);
    const currentMode =
        (isContainerLike && nodeData?.layoutMode) || resolvedLayout.mode || "flex";
    const isOffsetCapable = effectivePosition !== "static";

    const updateLayoutField = (field, val) => {
        onUpdate?.((d) => {
            patchNodeLayoutForViewport(d, viewport, { [field]: val });
            if (isContainerLike && field === "mode" && d.type === "container") {
                d.layoutMode = val;
            }
        });
    };

    const handlePositionChange = (nextPos) => {
        onUpdate?.((d) => {
            const patch = { position: nextPos };
            if (nextPos === "absolute") {
                patch.mode = "absolute";
            } else if (!isContainerLike && resolvedLayout.mode === "absolute") {
                patch.mode = "flex";
            } else if (isContainerLike && resolvedLayout.mode === "absolute") {
                patch.mode = "flex";
            }
            patchNodeLayoutForViewport(d, viewport, patch);
            if (isContainerLike && patch.mode && d.type === "container") {
                d.layoutMode = patch.mode;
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

            {/* Layout Mode + CSS Positioning */}
            <div className="space-y-2.5">
                {isContainerLike && (
                    <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Container Mode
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
                                        onClick={() => {
                                            updateLayoutField("mode", opt.id);
                                            if (opt.id === "absolute") {
                                                updateLayoutField("position", "absolute");
                                            }
                                        }}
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
                )}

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
                </div>
            </div>

            {/* Position & Size (X, Y, Top/Right/Bottom/Left, Width/Height, Constraints) */}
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
