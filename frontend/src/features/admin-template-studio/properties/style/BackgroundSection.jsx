// src/features/admin-template-studio/properties/style/BackgroundSection.jsx

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import ColorControl from "./ColorControl";
import { buildGradientCss } from "../../../templates/shared/utils/sectionStyles";

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";

const DEFAULT_GRADIENT = {
    enabled: true,
    type: "linear",
    angle: 135,
    stops: [
        { color: "#EA580C", position: 0 },
        { color: "#171717", position: 100 },
    ],
};

export default function BackgroundSection({ styles = {}, onChangeStyle, onBatchStyle }) {
    const inferredMode = styles.gradient?.enabled
        ? "gradient"
        : styles.backgroundImageUrl
        ? "image"
        : "solid";
    const [tab, setTab] = useState(inferredMode);

    const gradient = styles.gradient || DEFAULT_GRADIENT;
    const stops = Array.isArray(gradient.stops) && gradient.stops.length > 0
        ? gradient.stops
        : DEFAULT_GRADIENT.stops;
    const gradPreviewCss = buildGradientCss({ ...gradient, enabled: true, stops });

    const setGradientPatch = (patch) => {
        const nextGrad = { ...DEFAULT_GRADIENT, ...gradient, ...patch, enabled: true };
        onBatchStyle?.({
            gradient: nextGrad,
            backgroundImage: buildGradientCss(nextGrad),
        });
    };

    return (
        <div className="space-y-3">
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                {[
                    { id: "solid", label: "Solid" },
                    { id: "gradient", label: "Gradient" },
                    { id: "image", label: "Image" },
                ].map((opt) => (
                    <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                            setTab(opt.id);
                            if (opt.id === "solid" && styles.gradient?.enabled) {
                                onBatchStyle?.({
                                    gradient: { ...gradient, enabled: false },
                                    backgroundImage: "",
                                });
                            }
                        }}
                        className={`rounded-md py-1 text-[11px] font-semibold transition ${
                            tab === opt.id
                                ? "bg-white text-[#EA580C] shadow-xs"
                                : "text-slate-500 hover:text-slate-800"
                        }`}
                    >
                        {opt.label}
                    </button>
                ))}
            </div>

            {tab === "solid" && (
                <ColorControl
                    label="Background Color"
                    value={styles.backgroundColor || ""}
                    onChange={(val) => onChangeStyle("backgroundColor", val)}
                    placeholder="#ffffff / rgba(...) / transparent"
                />
            )}

            {tab === "gradient" && (
                <div className="space-y-2.5">
                    <div
                        className="h-7 w-full rounded-lg border border-slate-200"
                        style={{ backgroundImage: gradPreviewCss || undefined }}
                    />
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-600">Type</label>
                            <select
                                value={gradient.type || "linear"}
                                onChange={(e) => setGradientPatch({ type: e.target.value })}
                                className={inputCls}
                            >
                                <option value="linear">Linear</option>
                                <option value="radial">Radial</option>
                            </select>
                        </div>
                        {gradient.type !== "radial" && (
                            <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-600">
                                    Angle ({gradient.angle ?? 135}deg)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    max={360}
                                    value={gradient.angle ?? 135}
                                    onChange={(e) =>
                                        setGradientPatch({ angle: Number(e.target.value) || 0 })
                                    }
                                    className={inputCls}
                                />
                            </div>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-semibold text-slate-600">Color Stops</span>
                            <button
                                type="button"
                                onClick={() =>
                                    setGradientPatch({
                                        stops: [...stops, { color: "#F59E0B", position: 100 }],
                                    })
                                }
                                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-[#EA580C] hover:bg-orange-50"
                            >
                                <Plus size={10} /> Add Stop
                            </button>
                        </div>

                        {stops.map((stop, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                                <input
                                    type="color"
                                    value={/^#[0-9a-f]{6}$/i.test(stop.color || "") ? stop.color : "#EA580C"}
                                    onChange={(e) => {
                                        const nextStops = stops.map((s, i) =>
                                            i === idx ? { ...s, color: e.target.value } : s
                                        );
                                        setGradientPatch({ stops: nextStops });
                                    }}
                                    className="h-7 w-7 shrink-0 rounded border border-slate-200 p-0.5"
                                />
                                <input
                                    type="text"
                                    value={stop.color || ""}
                                    onChange={(e) => {
                                        const nextStops = stops.map((s, i) =>
                                            i === idx ? { ...s, color: e.target.value } : s
                                        );
                                        setGradientPatch({ stops: nextStops });
                                    }}
                                    className={`${inputCls} font-mono`}
                                />
                                <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={stop.position ?? 0}
                                    onChange={(e) => {
                                        const nextStops = stops.map((s, i) =>
                                            i === idx ? { ...s, position: Number(e.target.value) } : s
                                        );
                                        setGradientPatch({ stops: nextStops });
                                    }}
                                    className="w-14 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-xs outline-none"
                                />
                                {stops.length > 2 && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setGradientPatch({
                                                stops: stops.filter((_, i) => i !== idx),
                                            })
                                        }
                                        className="rounded p-1 text-red-500 hover:bg-red-50"
                                    >
                                        <Trash2 size={11} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tab === "image" && (
                <div className="space-y-2">
                    <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-600">
                            Background Image URL
                        </label>
                        <input
                            type="url"
                            value={styles.backgroundImageUrl || ""}
                            onChange={(e) => onChangeStyle("backgroundImageUrl", e.target.value)}
                            placeholder="https://..."
                            className={inputCls}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-600">Size</label>
                            <select
                                value={styles.backgroundSize || "cover"}
                                onChange={(e) => onChangeStyle("backgroundSize", e.target.value)}
                                className={inputCls}
                            >
                                <option value="cover">Cover</option>
                                <option value="contain">Contain</option>
                                <option value="auto">Auto</option>
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-600">Position</label>
                            <select
                                value={styles.backgroundPosition || "center"}
                                onChange={(e) => onChangeStyle("backgroundPosition", e.target.value)}
                                className={inputCls}
                            >
                                <option value="center">Center</option>
                                <option value="top">Top</option>
                                <option value="bottom">Bottom</option>
                                <option value="left">Left</option>
                                <option value="right">Right</option>
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-600">Repeat</label>
                            <select
                                value={styles.backgroundRepeat || "no-repeat"}
                                onChange={(e) => onChangeStyle("backgroundRepeat", e.target.value)}
                                className={inputCls}
                            >
                                <option value="no-repeat">No Repeat</option>
                                <option value="repeat">Repeat</option>
                                <option value="repeat-x">Repeat X</option>
                                <option value="repeat-y">Repeat Y</option>
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-600">Attachment</label>
                            <select
                                value={styles.backgroundAttachment || "scroll"}
                                onChange={(e) => onChangeStyle("backgroundAttachment", e.target.value)}
                                className={inputCls}
                            >
                                <option value="scroll">Scroll</option>
                                <option value="fixed">Fixed</option>
                                <option value="local">Local</option>
                            </select>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
