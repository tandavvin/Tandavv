// src/features/admin-template-studio/properties/style/ShadowEffectsStatesSection.jsx

import { useState } from "react";
import ColorControl from "./ColorControl";

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-[#EA580C]";

const INTERACTION_STATES = [
    { id: "default", label: "Default" },
    { id: "hover", label: "Hover" },
    { id: "focus", label: "Focus" },
    { id: "active", label: "Active" },
    { id: "disabled", label: "Disabled" },
];

export function ShadowEffectsSection({
    styles = {},
    hasTypography = false,
    onChangeStyle,
    onBatchStyle,
}) {
    const bs =
        styles.boxShadow && typeof styles.boxShadow === "object"
            ? styles.boxShadow
            : { x: 0, y: 8, blur: 24, spread: 0, color: "rgba(15, 23, 42, 0.14)", inset: false, enabled: false };

    const ts =
        styles.textShadow && typeof styles.textShadow === "object"
            ? styles.textShadow
            : { x: 0, y: 2, blur: 6, color: "rgba(0, 0, 0, 0.25)", enabled: false };

    const patchBoxShadow = (patch) => {
        onChangeStyle("boxShadow", { ...bs, enabled: true, ...patch });
    };
    const patchTextShadow = (patch) => {
        onChangeStyle("textShadow", { ...ts, enabled: true, ...patch });
    };

    const opacityNum =
        styles.opacity !== undefined && styles.opacity !== ""
            ? Math.round(Number(styles.opacity) * 100)
            : 100;

    return (
        <div className="space-y-3.5">
            {/* Opacity */}
            <div>
                <div className="mb-1 flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-slate-600">Opacity</span>
                    <span className="font-mono text-[10px] text-slate-500">{opacityNum}%</span>
                </div>
                <input
                    type="range"
                    min={0}
                    max={100}
                    value={opacityNum}
                    onChange={(e) => onChangeStyle("opacity", String(Number(e.target.value) / 100))}
                    className="h-1.5 w-full accent-[#EA580C]"
                />
            </div>

            {/* Box Shadow Builder */}
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/50 p-2">
                <div className="flex items-center justify-between">
                    <label className="flex cursor-pointer items-center gap-1.5 text-[10px] font-bold text-slate-700">
                        <input
                            type="checkbox"
                            checked={Boolean(bs.enabled || (typeof styles.boxShadow === "string" && styles.boxShadow))}
                            onChange={(e) =>
                                e.target.checked
                                    ? patchBoxShadow({ enabled: true })
                                    : onChangeStyle("boxShadow", "")
                            }
                            className="h-3.5 w-3.5 accent-[#EA580C]"
                        />
                        Box Shadow
                    </label>
                    {bs.enabled && (
                        <label className="flex cursor-pointer items-center gap-1 text-[10px] text-slate-600">
                            <input
                                type="checkbox"
                                checked={Boolean(bs.inset)}
                                onChange={(e) => patchBoxShadow({ inset: e.target.checked })}
                                className="h-3 w-3 accent-[#EA580C]"
                            />
                            Inset
                        </label>
                    )}
                </div>

                {bs.enabled && (
                    <>
                        <div className="grid grid-cols-4 gap-1.5">
                            {[
                                ["x", "X"],
                                ["y", "Y"],
                                ["blur", "Blur"],
                                ["spread", "Spread"],
                            ].map(([k, lbl]) => (
                                <div key={k}>
                                    <span className="mb-0.5 block text-[9px] text-slate-400">{lbl}</span>
                                    <input
                                        type="number"
                                        value={bs[k] ?? 0}
                                        onChange={(e) => patchBoxShadow({ [k]: Number(e.target.value) || 0 })}
                                        className={inputCls}
                                    />
                                </div>
                            ))}
                        </div>
                        <ColorControl
                            label="Shadow Color"
                            value={bs.color || ""}
                            onChange={(val) => patchBoxShadow({ color: val })}
                            placeholder="rgba(15, 23, 42, 0.14)"
                        />
                    </>
                )}
            </div>

            {/* Text Shadow Builder */}
            {hasTypography && (
                <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/50 p-2">
                    <label className="flex cursor-pointer items-center gap-1.5 text-[10px] font-bold text-slate-700">
                        <input
                            type="checkbox"
                            checked={Boolean(ts.enabled || (typeof styles.textShadow === "string" && styles.textShadow))}
                            onChange={(e) =>
                                e.target.checked
                                    ? patchTextShadow({ enabled: true })
                                    : onChangeStyle("textShadow", "")
                            }
                            className="h-3.5 w-3.5 accent-[#EA580C]"
                        />
                        Text Shadow
                    </label>
                    {ts.enabled && (
                        <>
                            <div className="grid grid-cols-3 gap-1.5">
                                {[["x", "X"], ["y", "Y"], ["blur", "Blur"]].map(([k, lbl]) => (
                                    <div key={k}>
                                        <span className="mb-0.5 block text-[9px] text-slate-400">{lbl}</span>
                                        <input
                                            type="number"
                                            value={ts[k] ?? 0}
                                            onChange={(e) => patchTextShadow({ [k]: Number(e.target.value) || 0 })}
                                            className={inputCls}
                                        />
                                    </div>
                                ))}
                            </div>
                            <ColorControl
                                label="Text Shadow Color"
                                value={ts.color || ""}
                                onChange={(val) => patchTextShadow({ color: val })}
                            />
                        </>
                    )}
                </div>
            )}

            {/* 2D Transforms & Behavior */}
            <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2.5">
                <div>
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">Rotate (deg)</label>
                    <input
                        type="number"
                        value={styles.rotate ?? ""}
                        onChange={(e) => onChangeStyle("rotate", e.target.value === "" ? "" : Number(e.target.value))}
                        placeholder="0"
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">Scale</label>
                    <input
                        type="number"
                        step="0.05"
                        value={styles.scale ?? ""}
                        onChange={(e) => onChangeStyle("scale", e.target.value === "" ? "" : Number(e.target.value))}
                        placeholder="1"
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">Translate X</label>
                    <input
                        type="text"
                        value={styles.translateX ?? ""}
                        onChange={(e) => onChangeStyle("translateX", e.target.value)}
                        placeholder="0px"
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">Translate Y</label>
                    <input
                        type="text"
                        value={styles.translateY ?? ""}
                        onChange={(e) => onChangeStyle("translateY", e.target.value)}
                        placeholder="0px"
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">Skew X (deg)</label>
                    <input
                        type="number"
                        value={styles.skewX ?? ""}
                        onChange={(e) => onChangeStyle("skewX", e.target.value === "" ? "" : Number(e.target.value))}
                        placeholder="0"
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">Skew Y (deg)</label>
                    <input
                        type="number"
                        value={styles.skewY ?? ""}
                        onChange={(e) => onChangeStyle("skewY", e.target.value === "" ? "" : Number(e.target.value))}
                        placeholder="0"
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">Cursor</label>
                    <select
                        value={styles.cursor || ""}
                        onChange={(e) => onChangeStyle("cursor", e.target.value)}
                        className={inputCls}
                    >
                        <option value="">Default</option>
                        <option value="pointer">Pointer</option>
                        <option value="default">Arrow</option>
                        <option value="not-allowed">Not Allowed</option>
                        <option value="grab">Grab</option>
                    </select>
                </div>
                <div>
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">Pointer Events</label>
                    <select
                        value={styles.pointerEvents || ""}
                        onChange={(e) => onChangeStyle("pointerEvents", e.target.value)}
                        className={inputCls}
                    >
                        <option value="">Auto</option>
                        <option value="none">None (Pass-through)</option>
                    </select>
                </div>
            </div>

            {onBatchStyle && (
                <button
                    type="button"
                    onClick={() =>
                        onBatchStyle({
                            rotate: "",
                            scale: "",
                            translateX: "",
                            translateY: "",
                            skewX: "",
                            skewY: "",
                            transform: "",
                        })
                    }
                    className="text-[10px] font-semibold text-slate-400 hover:text-[#EA580C]"
                >
                    Reset Transforms
                </button>
            )}
        </div>
    );
}

export function InteractionStatesSection({ styles = {}, onChangeStyle }) {
    const [activeState, setActiveState] = useState("hover");
    const statesMap = styles.states && typeof styles.states === "object" ? styles.states : {};
    const stateObj = activeState === "default" ? styles : statesMap[activeState] || {};

    const updateStateField = (key, val) => {
        if (activeState === "default") {
            onChangeStyle(key, val);
            return;
        }
        onChangeStyle("states", {
            ...statesMap,
            [activeState]: {
                ...(statesMap[activeState] || {}),
                [key]: val,
            },
        });
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                {INTERACTION_STATES.map((st) => (
                    <button
                        key={st.id}
                        type="button"
                        onClick={() => setActiveState(st.id)}
                        className={`rounded px-2 py-1 text-[10px] font-semibold transition ${
                            activeState === st.id
                                ? "bg-white text-[#EA580C] shadow-xs"
                                : "text-slate-500 hover:text-slate-800"
                        }`}
                    >
                        {st.label}
                    </button>
                ))}
            </div>

            <div className="space-y-2.5">
                <ColorControl
                    label={`${activeState} Text Color`}
                    value={stateObj.color || ""}
                    onChange={(val) => updateStateField("color", val)}
                />
                <ColorControl
                    label={`${activeState} Background`}
                    value={stateObj.backgroundColor || ""}
                    onChange={(val) => updateStateField("backgroundColor", val)}
                />
                <ColorControl
                    label={`${activeState} Border Color`}
                    value={stateObj.borderColor || ""}
                    onChange={(val) => updateStateField("borderColor", val)}
                />

                {activeState !== "default" && (
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">Scale</label>
                            <input
                                type="number"
                                step="0.02"
                                value={stateObj.scale ?? ""}
                                onChange={(e) =>
                                    updateStateField("scale", e.target.value === "" ? "" : Number(e.target.value))
                                }
                                placeholder="1.02"
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">Opacity (0–1)</label>
                            <input
                                type="number"
                                min={0}
                                max={1}
                                step="0.05"
                                value={stateObj.opacity ?? ""}
                                onChange={(e) =>
                                    updateStateField("opacity", e.target.value)
                                }
                                placeholder={activeState === "disabled" ? "0.5" : "1"}
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">Cursor</label>
                            <select
                                value={stateObj.cursor || ""}
                                onChange={(e) => updateStateField("cursor", e.target.value)}
                                className={inputCls}
                            >
                                <option value="">Default</option>
                                <option value="pointer">Pointer</option>
                                <option value="not-allowed">Not Allowed</option>
                                <option value="default">Arrow</option>
                            </select>
                        </div>
                        <div>
                            <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">Decoration</label>
                            <select
                                value={stateObj.textDecoration || ""}
                                onChange={(e) => updateStateField("textDecoration", e.target.value)}
                                className={inputCls}
                            >
                                <option value="">Inherit</option>
                                <option value="none">None</option>
                                <option value="underline">Underline</option>
                            </select>
                        </div>
                        <div className="col-span-2">
                            <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">Outline (Focus Ring)</label>
                            <input
                                type="text"
                                value={stateObj.outline || ""}
                                onChange={(e) => updateStateField("outline", e.target.value)}
                                placeholder="2px solid #EA580C"
                                className={inputCls}
                            />
                        </div>
                        <div className="col-span-2">
                            <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">State Box Shadow</label>
                            <input
                                type="text"
                                value={typeof stateObj.boxShadow === "string" ? stateObj.boxShadow : ""}
                                onChange={(e) => updateStateField("boxShadow", e.target.value)}
                                placeholder="0 6px 20px rgba(234,88,12,0.28)"
                                className={inputCls}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
