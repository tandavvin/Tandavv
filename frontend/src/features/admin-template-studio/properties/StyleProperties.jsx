// src/features/admin-template-studio/properties/StyleProperties.jsx
//
// Phase 3 Complete Visual Styling Controls:
// Driven by registry capabilities (`getNodeStyleCapabilities`) with Desktop -> Tablet -> Mobile
// isolated responsive style inheritance and collapsible sections:
// Typography · Background & Gradients · Border & Corner Radius · Box-Model Spacing ·
// Shadow & Effects · Interaction States · Element Appearance

import { useState } from "react";
import { ChevronDown, ChevronRight, Monitor, Tablet, Smartphone, RotateCcw } from "lucide-react";
import { BRAND_OPTIONS, FONT_OPTIONS, PAGE_BG_OPTIONS } from "../../../utils/theme";
import { getNodeStyleCapabilities } from "../registry/propertyRegistry";
import {
    clearNodeViewportStyleOverride,
    patchNodeLayoutForViewport,
    patchNodeStylesForViewport,
    resolveNodeLayoutForViewport,
    resolveNodeStylesForViewport,
} from "../utils/layoutEngine";
import DynamicFieldRenderer from "./DynamicFieldRenderer";
import TypographySection from "./style/TypographySection";
import BackgroundSection from "./style/BackgroundSection";
import { BorderSection, SpacingBoxModelSection } from "./style/BorderSpacingSection";
import {
    InteractionStatesSection,
    ShadowEffectsSection,
} from "./style/ShadowEffectsStatesSection";

const BREAKPOINTS = [
    { id: "desktop", label: "Desktop", icon: Monitor },
    { id: "tablet", label: "Tablet", icon: Tablet },
    { id: "mobile", label: "Mobile", icon: Smartphone },
];

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";
const labelCls = "mb-1 block text-[11px] font-semibold text-slate-600";

function StyleAccordion({ title, defaultOpen = false, badge = "", children }) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className="flex w-full items-center justify-between gap-2 bg-slate-50/70 px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wider text-slate-700 transition hover:bg-slate-100/70"
            >
                <span className="flex items-center gap-1.5">
                    {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    {title}
                </span>
                {badge && (
                    <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[9px] font-bold text-[#EA580C]">
                        {badge}
                    </span>
                )}
            </button>
            {open && <div className="border-t border-slate-100 p-3">{children}</div>}
        </div>
    );
}

export default function StyleProperties({
    nodeInfo,
    nodeData,
    schema = [],
    studioConfig,
    viewport = "desktop",
    onChangeViewport,
    onUpdate,
    onUpdateTheme,
}) {
    if (!nodeInfo) return null;

    if (nodeInfo.nodeType === "website") {
        const theme = studioConfig?.theme || {};
        return (
            <div className="space-y-3">
                <div>
                    <label className={labelCls}>Brand Color</label>
                    <select
                        value={theme.brand || "blue"}
                        onChange={(e) => onUpdateTheme?.("brand", e.target.value)}
                        className={inputCls}
                    >
                        {BRAND_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className={labelCls}>Font Family</label>
                    <select
                        value={theme.font || "inter"}
                        onChange={(e) => onUpdateTheme?.("font", e.target.value)}
                        className={inputCls}
                    >
                        {FONT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className={labelCls}>Page Background</label>
                    <select
                        value={theme.pageBackground || "white"}
                        onChange={(e) => onUpdateTheme?.("pageBackground", e.target.value)}
                        className={inputCls}
                    >
                        {PAGE_BG_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        );
    }

    const capabilities = getNodeStyleCapabilities(nodeInfo);
    const resolvedStyles = resolveNodeStylesForViewport(nodeData, viewport);
    const resolvedLayout = resolveNodeLayoutForViewport(nodeData, viewport);
    const hasStyleOverride = Boolean(
        nodeData?.responsive?.[viewport]?.styles &&
            Object.keys(nodeData.responsive[viewport].styles).length > 0
    );

    const styleFields = schema.filter(
        (f) =>
            f.tab === "style" &&
            ![
                "styles.color",
                "styles.fontFamily",
                "styles.fontSize",
                "styles.fontWeight",
                "styles.backgroundColor",
                "styles.borderRadius",
            ].includes(f.path)
    );

    const changeStyle = (key, val) => {
        onUpdate?.((d) => {
            patchNodeStylesForViewport(d, viewport, { [key]: val });
        });
    };

    const batchStyles = (patch) => {
        onUpdate?.((d) => {
            patchNodeStylesForViewport(d, viewport, patch);
        });
    };

    const batchLayout = (patch) => {
        onUpdate?.((d) => {
            patchNodeLayoutForViewport(d, viewport, patch);
        });
    };

    return (
        <div className="space-y-3">
            {/* Responsive Styling Breakpoint Switcher */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Style · {viewport}
                    </span>
                    <div className="flex items-center gap-1">
                        {hasStyleOverride && viewport !== "desktop" && (
                            <button
                                type="button"
                                onClick={() =>
                                    onUpdate?.((d) => clearNodeViewportStyleOverride(d, viewport))
                                }
                                title="Reset breakpoint styles"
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
                                        title={`Edit ${bp.label} styling`}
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

            {capabilities.typography && (
                <StyleAccordion title="Typography" defaultOpen>
                    <TypographySection styles={resolvedStyles} onChangeStyle={changeStyle} />
                </StyleAccordion>
            )}

            {capabilities.background && (
                <StyleAccordion
                    title="Background & Color"
                    defaultOpen={!capabilities.typography}
                >
                    <BackgroundSection
                        styles={resolvedStyles}
                        onChangeStyle={changeStyle}
                        onBatchStyle={batchStyles}
                    />
                </StyleAccordion>
            )}

            {capabilities.border && (
                <StyleAccordion title="Border & Corner Radius">
                    <BorderSection styles={resolvedStyles} onChangeStyle={changeStyle} />
                </StyleAccordion>
            )}

            {capabilities.spacing && (
                <StyleAccordion title="Spacing (Box Model)">
                    <SpacingBoxModelSection
                        layout={resolvedLayout}
                        onBatchLayout={batchLayout}
                    />
                </StyleAccordion>
            )}

            {capabilities.shadowEffects && (
                <StyleAccordion title="Shadow & Effects">
                    <ShadowEffectsSection
                        styles={resolvedStyles}
                        hasTypography={capabilities.typography}
                        onChangeStyle={changeStyle}
                        onBatchStyle={batchStyles}
                    />
                </StyleAccordion>
            )}

            {capabilities.interactionStates && (
                <StyleAccordion title="Interaction States" badge="Hover/Focus">
                    <InteractionStatesSection
                        styles={resolvedStyles}
                        onChangeStyle={changeStyle}
                    />
                </StyleAccordion>
            )}

            {styleFields.length > 0 && (
                <StyleAccordion title="Element Appearance" defaultOpen>
                    <DynamicFieldRenderer
                        fields={styleFields}
                        nodeData={nodeData}
                        onUpdate={onUpdate}
                    />
                </StyleAccordion>
            )}
        </div>
    );
}
