// src/features/admin-template-studio/properties/style/BorderSpacingSection.jsx
// Visual Box-Model Spacing Editor (Margin & Padding) + Border & Per-Corner Radius Controls

import { useState } from "react";
import { Link2, Unlink, RotateCcw } from "lucide-react";
import ColorControl from "./ColorControl";

const inputCls =
    "w-full rounded-md border border-slate-200 bg-white px-1.5 py-1 text-center text-[11px] text-slate-800 outline-none focus:border-[#EA580C]";
const SPACING_UNITS = ["px", "rem", "em", "%", "vw", "vh"];

function parseBox(raw, fallback = { top: "", right: "", bottom: "", left: "" }) {
    if (!raw) return fallback;
    if (typeof raw === "object") {
        return {
            top: raw.top ?? "",
            right: raw.right ?? "",
            bottom: raw.bottom ?? "",
            left: raw.left ?? "",
        };
    }
    return { top: raw, right: raw, bottom: raw, left: raw };
}

function parseRadiusCorners(raw) {
    if (!raw) return { topLeft: "", topRight: "", bottomRight: "", bottomLeft: "" };
    if (typeof raw === "object") {
        return {
            topLeft: raw.topLeft ?? "",
            topRight: raw.topRight ?? "",
            bottomRight: raw.bottomRight ?? "",
            bottomLeft: raw.bottomLeft ?? "",
        };
    }
    return { topLeft: raw, topRight: raw, bottomRight: raw, bottomLeft: raw };
}

function formatWithUnit(raw, unit) {
    const str = String(raw || "").trim();
    if (!str) return "";
    return /^-?\d+(\.\d+)?$/.test(str) ? `${str}${unit}` : str;
}

export function BorderSection({ styles = {}, onChangeStyle }) {
    const [linkRadius, setLinkRadius] = useState(
        typeof styles.borderRadius !== "object"
    );
    const [linkBorderSides, setLinkBorderSides] = useState(
        typeof styles.borderWidth !== "object"
    );

    const corners = parseRadiusCorners(styles.borderRadius);
    const bwSides = parseBox(styles.borderWidth);

    const updateRadiusCorner = (cornerKey, rawVal) => {
        const val = formatWithUnit(rawVal, "px");
        if (linkRadius) {
            onChangeStyle("borderRadius", val);
            return;
        }
        onChangeStyle("borderRadius", {
            ...corners,
            [cornerKey]: val,
        });
    };

    const updateBorderSide = (sideKey, rawVal) => {
        const val = formatWithUnit(rawVal, "px");
        if (linkBorderSides) {
            onChangeStyle("borderWidth", val);
            return;
        }
        onChangeStyle("borderWidth", {
            ...bwSides,
            [sideKey]: val,
        });
    };

    return (
        <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className="mb-1 block text-[10px] font-semibold text-slate-600">Border Style</label>
                    <select
                        value={styles.borderStyle || "none"}
                        onChange={(e) => onChangeStyle("borderStyle", e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-[#EA580C]"
                    >
                        <option value="none">None</option>
                        <option value="solid">Solid</option>
                        <option value="dashed">Dashed</option>
                        <option value="dotted">Dotted</option>
                        <option value="double">Double</option>
                    </select>
                </div>

                <div>
                    <div className="mb-1 flex items-center justify-between">
                        <label className="text-[10px] font-semibold text-slate-600">Border Width</label>
                        <button
                            type="button"
                            onClick={() => setLinkBorderSides((v) => !v)}
                            title={linkBorderSides ? "Edit per side" : "Link all sides"}
                            className="text-slate-400 hover:text-[#EA580C]"
                        >
                            {linkBorderSides ? <Link2 size={11} /> : <Unlink size={11} />}
                        </button>
                    </div>
                    {linkBorderSides ? (
                        <input
                            type="text"
                            value={typeof styles.borderWidth === "string" ? styles.borderWidth : bwSides.top || ""}
                            onChange={(e) => updateBorderSide("top", e.target.value)}
                            placeholder="1px"
                            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-[#EA580C]"
                        />
                    ) : (
                        <span className="block py-1.5 text-[10px] text-slate-400">Per-side active below</span>
                    )}
                </div>
            </div>

            {!linkBorderSides && (
                <div className="grid grid-cols-4 gap-1.5">
                    {["top", "right", "bottom", "left"].map((side) => (
                        <div key={side}>
                            <span className="mb-0.5 block text-center text-[9px] uppercase text-slate-400">
                                {side}
                            </span>
                            <input
                                type="text"
                                value={bwSides[side]}
                                onChange={(e) => updateBorderSide(side, e.target.value)}
                                placeholder="0px"
                                className={inputCls}
                            />
                        </div>
                    ))}
                </div>
            )}

            <ColorControl
                label="Border Color"
                value={typeof styles.borderColor === "string" ? styles.borderColor : ""}
                onChange={(val) => onChangeStyle("borderColor", val)}
                placeholder="#e2e8f0"
            />

            {/* Corner Radius (Linked or Independent TL/TR/BR/BL) */}
            <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
                <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-slate-600">Border Radius</span>
                    <button
                        type="button"
                        onClick={() => {
                            if (!linkRadius) {
                                onChangeStyle("borderRadius", corners.topLeft || "");
                            } else {
                                onChangeStyle("borderRadius", corners);
                            }
                            setLinkRadius((v) => !v);
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#EA580C]"
                    >
                        {linkRadius ? <Link2 size={11} /> : <Unlink size={11} />}
                        {linkRadius ? "Linked" : "Per Corner"}
                    </button>
                </div>

                {linkRadius ? (
                    <input
                        type="text"
                        value={typeof styles.borderRadius === "string" ? styles.borderRadius : corners.topLeft || ""}
                        onChange={(e) => updateRadiusCorner("topLeft", e.target.value)}
                        placeholder="12px / 9999px"
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#EA580C]"
                    />
                ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                        {[
                            ["topLeft", "Top Left"],
                            ["topRight", "Top Right"],
                            ["bottomLeft", "Bottom Left"],
                            ["bottomRight", "Bottom Right"],
                        ].map(([k, lbl]) => (
                            <div key={k}>
                                <span className="mb-0.5 block text-[9px] text-slate-400">{lbl}</span>
                                <input
                                    type="text"
                                    value={corners[k]}
                                    onChange={(e) => updateRadiusCorner(k, e.target.value)}
                                    placeholder="12px"
                                    className={inputCls}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export function SpacingBoxModelSection({ layout = {}, onBatchLayout }) {
    const [unit, setUnit] = useState("px");
    const [linkMargin, setLinkMargin] = useState(false);
    const [linkPadding, setLinkPadding] = useState(false);

    const m = {
        top: layout.marginTop ?? (typeof layout.margin === "object" ? layout.margin?.top : "") ?? "",
        right: layout.marginRight ?? (typeof layout.margin === "object" ? layout.margin?.right : "") ?? "",
        bottom: layout.marginBottom ?? (typeof layout.margin === "object" ? layout.margin?.bottom : "") ?? "",
        left: layout.marginLeft ?? (typeof layout.margin === "object" ? layout.margin?.left : "") ?? "",
    };
    const p = {
        top: layout.paddingTop ?? (typeof layout.padding === "object" ? layout.padding?.top : "") ?? "",
        right: layout.paddingRight ?? (typeof layout.padding === "object" ? layout.padding?.right : "") ?? "",
        bottom: layout.paddingBottom ?? (typeof layout.padding === "object" ? layout.padding?.bottom : "") ?? "",
        left: layout.paddingLeft ?? (typeof layout.padding === "object" ? layout.padding?.left : "") ?? "",
    };

    const writeSpacingSide = (box, side, rawVal) => {
        const val = formatWithUnit(rawVal, unit);
        const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
        const isLinked = box === "margin" ? linkMargin : linkPadding;
        if (isLinked) {
            onBatchLayout?.({
                [`${box}Top`]: val,
                [`${box}Right`]: val,
                [`${box}Bottom`]: val,
                [`${box}Left`]: val,
            });
            return;
        }
        onBatchLayout?.({ [`${box}${cap(side)}`]: val });
    };

    const resetSpacing = () => {
        onBatchLayout?.({
            margin: "",
            marginTop: "",
            marginRight: "",
            marginBottom: "",
            marginLeft: "",
            padding: "",
            paddingTop: "",
            paddingRight: "",
            paddingBottom: "",
            paddingLeft: "",
        });
    };

    return (
        <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-slate-600">Unit</span>
                    <select
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                        className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700"
                    >
                        {SPACING_UNITS.map((u) => (
                            <option key={u} value={u}>{u}</option>
                        ))}
                    </select>
                </div>
                <button
                    type="button"
                    onClick={resetSpacing}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-[#EA580C]"
                >
                    <RotateCcw size={10} /> Reset
                </button>
            </div>

            {/* Visual Box-Model Margin (outer) + Padding (inner) */}
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-2">
                <div className="mb-1 flex items-center justify-between px-1 text-[9px] font-bold uppercase tracking-wider text-amber-700">
                    <span>Margin</span>
                    <button
                        type="button"
                        onClick={() => setLinkMargin((v) => !v)}
                        title={linkMargin ? "Unlink Margin sides" : "Link Margin sides"}
                    >
                        {linkMargin ? <Link2 size={10} /> : <Unlink size={10} />}
                    </button>
                </div>

                <div className="mx-auto mb-1 w-16">
                    <input
                        aria-label="Margin top"
                        value={m.top}
                        onChange={(e) => writeSpacingSide("margin", "top", e.target.value)}
                        placeholder="0"
                        className={inputCls}
                    />
                </div>

                <div className="flex items-center gap-1.5">
                    <input
                        aria-label="Margin left"
                        value={m.left}
                        onChange={(e) => writeSpacingSide("margin", "left", e.target.value)}
                        placeholder="0"
                        className={`${inputCls} w-12 shrink-0`}
                    />

                    {/* Inner Padding Box */}
                    <div className="flex-1 rounded-lg border border-orange-200 bg-orange-50/70 p-2">
                        <div className="mb-1 flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-[#EA580C]">
                            <span>Padding</span>
                            <button
                                type="button"
                                onClick={() => setLinkPadding((v) => !v)}
                                title={linkPadding ? "Unlink Padding sides" : "Link Padding sides"}
                            >
                                {linkPadding ? <Link2 size={10} /> : <Unlink size={10} />}
                            </button>
                        </div>
                        <div className="mx-auto mb-1 w-14">
                            <input
                                aria-label="Padding top"
                                value={p.top}
                                onChange={(e) => writeSpacingSide("padding", "top", e.target.value)}
                                placeholder="0"
                                className={inputCls}
                            />
                        </div>
                        <div className="flex items-center justify-between gap-1">
                            <input
                                aria-label="Padding left"
                                value={p.left}
                                onChange={(e) => writeSpacingSide("padding", "left", e.target.value)}
                                placeholder="0"
                                className={`${inputCls} w-11`}
                            />
                            <span className="text-[9px] font-mono text-slate-400">BOX</span>
                            <input
                                aria-label="Padding right"
                                value={p.right}
                                onChange={(e) => writeSpacingSide("padding", "right", e.target.value)}
                                placeholder="0"
                                className={`${inputCls} w-11`}
                            />
                        </div>
                        <div className="mx-auto mt-1 w-14">
                            <input
                                aria-label="Padding bottom"
                                value={p.bottom}
                                onChange={(e) => writeSpacingSide("padding", "bottom", e.target.value)}
                                placeholder="0"
                                className={inputCls}
                            />
                        </div>
                    </div>

                    <input
                        aria-label="Margin right"
                        value={m.right}
                        onChange={(e) => writeSpacingSide("margin", "right", e.target.value)}
                        placeholder="0"
                        className={`${inputCls} w-12 shrink-0`}
                    />
                </div>

                <div className="mx-auto mt-1 w-16">
                    <input
                        aria-label="Margin bottom"
                        value={m.bottom}
                        onChange={(e) => writeSpacingSide("margin", "bottom", e.target.value)}
                        placeholder="0"
                        className={inputCls}
                    />
                </div>
            </div>
        </div>
    );
}
