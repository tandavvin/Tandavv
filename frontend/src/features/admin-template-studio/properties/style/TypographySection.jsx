// src/features/admin-template-studio/properties/style/TypographySection.jsx

import { AlignLeft, AlignCenter, AlignRight, AlignJustify } from "lucide-react";
import ColorControl from "./ColorControl";
import { FONT_OPTIONS } from "../../../../utils/theme";
import { isValidFontWeight } from "../../../templates/shared/utils/sectionStyles";

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";

const WEIGHT_OPTIONS = [
    { value: "", label: "Default" },
    { value: "100", label: "100 · Thin" },
    { value: "200", label: "200 · Extra Light" },
    { value: "300", label: "300 · Light" },
    { value: "400", label: "400 · Regular" },
    { value: "500", label: "500 · Medium" },
    { value: "600", label: "600 · Semibold" },
    { value: "700", label: "700 · Bold" },
    { value: "800", label: "800 · Extra Bold" },
    { value: "900", label: "900 · Black" },
];

const UNITS = ["px", "rem", "em", "%"];

function splitUnitValue(raw = "", defaultUnit = "px") {
    const str = String(raw || "").trim();
    if (!str) return { num: "", unit: defaultUnit };
    const m = str.match(/^(-?\d+(?:\.\d+)?)\s*(px|rem|em|%|vw|vh)?$/i);
    if (!m) return { num: str, unit: "" };
    return { num: m[1], unit: m[2] || defaultUnit };
}

export default function TypographySection({ styles = {}, onChangeStyle }) {
    const sizeParts = splitUnitValue(styles.fontSize, "px");

    const updateFontSize = (nextNum, nextUnit) => {
        if (nextNum === "") {
            onChangeStyle("fontSize", "");
            return;
        }
        onChangeStyle("fontSize", `${nextNum}${nextUnit || "px"}`);
    };

    const weightInvalid = styles.fontWeight !== undefined && styles.fontWeight !== "" && !isValidFontWeight(styles.fontWeight);

    return (
        <div className="space-y-3">
            <div>
                <label className="mb-1 block text-[10px] font-semibold text-slate-600">Font Family</label>
                <select
                    value={styles.fontFamily || ""}
                    onChange={(e) => onChangeStyle("fontFamily", e.target.value)}
                    className={inputCls}
                >
                    <option value="">Inherit Theme Font</option>
                    {FONT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.family}>
                            {opt.label}
                        </option>
                    ))}
                </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className="mb-1 block text-[10px] font-semibold text-slate-600">Font Size</label>
                    <div className="flex gap-1">
                        <input
                            type="number"
                            value={sizeParts.num}
                            onChange={(e) => updateFontSize(e.target.value, sizeParts.unit)}
                            placeholder="16"
                            className={inputCls}
                        />
                        <select
                            aria-label="Font size unit"
                            value={sizeParts.unit || "px"}
                            onChange={(e) =>
                                sizeParts.num !== "" && updateFontSize(sizeParts.num, e.target.value)
                            }
                            className="rounded-lg border border-slate-200 bg-slate-50 px-1.5 text-[11px] font-semibold text-slate-700 outline-none"
                        >
                            {UNITS.map((u) => (
                                <option key={u} value={u}>
                                    {u}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
                <div>
                    <label className="mb-1 block text-[10px] font-semibold text-slate-600">Font Weight</label>
                    <select
                        value={styles.fontWeight ? String(styles.fontWeight) : ""}
                        onChange={(e) => onChangeStyle("fontWeight", e.target.value)}
                        className={`${inputCls} ${weightInvalid ? "border-red-400" : ""}`}
                    >
                        {WEIGHT_OPTIONS.map((w) => (
                            <option key={w.value} value={w.value}>
                                {w.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="mb-1 block text-[10px] font-semibold text-slate-600">Style</label>
                    <select
                        value={styles.fontStyle || "normal"}
                        onChange={(e) => onChangeStyle("fontStyle", e.target.value)}
                        className={inputCls}
                    >
                        <option value="normal">Normal</option>
                        <option value="italic">Italic</option>
                    </select>
                </div>
                <div>
                    <label className="mb-1 block text-[10px] font-semibold text-slate-600">Line Height</label>
                    <input
                        type="text"
                        value={styles.lineHeight || ""}
                        onChange={(e) => onChangeStyle("lineHeight", e.target.value)}
                        placeholder="1.5 / 24px"
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-[10px] font-semibold text-slate-600">Letter Spacing</label>
                    <input
                        type="text"
                        value={styles.letterSpacing || ""}
                        onChange={(e) => onChangeStyle("letterSpacing", e.target.value)}
                        placeholder="0em / 0.04em"
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-[10px] font-semibold text-slate-600">Word Spacing</label>
                    <input
                        type="text"
                        value={styles.wordSpacing || ""}
                        onChange={(e) => onChangeStyle("wordSpacing", e.target.value)}
                        placeholder="normal / 2px"
                        className={inputCls}
                    />
                </div>
            </div>

            <div>
                <label className="mb-1 block text-[10px] font-semibold text-slate-600">Text Alignment</label>
                <div className="grid grid-cols-4 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                    {[
                        { val: "left", icon: AlignLeft, title: "Left" },
                        { val: "center", icon: AlignCenter, title: "Center" },
                        { val: "right", icon: AlignRight, title: "Right" },
                        { val: "justify", icon: AlignJustify, title: "Justify" },
                    ].map((opt) => {
                        const Icon = opt.icon;
                        const active = styles.textAlign === opt.val;
                        return (
                            <button
                                key={opt.val}
                                type="button"
                                title={opt.title}
                                onClick={() => onChangeStyle("textAlign", active ? "" : opt.val)}
                                className={`flex items-center justify-center rounded py-1 transition ${
                                    active
                                        ? "bg-white text-[#EA580C] shadow-xs"
                                        : "text-slate-500 hover:text-slate-900"
                                }`}
                            >
                                <Icon size={13} />
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className="mb-1 block text-[10px] font-semibold text-slate-600">Decoration</label>
                    <select
                        value={styles.textDecoration || "none"}
                        onChange={(e) => onChangeStyle("textDecoration", e.target.value)}
                        className={inputCls}
                    >
                        <option value="none">None</option>
                        <option value="underline">Underline</option>
                        <option value="line-through">Line Through</option>
                        <option value="overline">Overline</option>
                    </select>
                </div>
                <div>
                    <label className="mb-1 block text-[10px] font-semibold text-slate-600">Transform</label>
                    <select
                        value={styles.textTransform || "none"}
                        onChange={(e) => onChangeStyle("textTransform", e.target.value)}
                        className={inputCls}
                    >
                        <option value="none">None</option>
                        <option value="uppercase">UPPERCASE</option>
                        <option value="lowercase">lowercase</option>
                        <option value="capitalize">Capitalize</option>
                    </select>
                </div>
                <div>
                    <label className="mb-1 block text-[10px] font-semibold text-slate-600">White Space</label>
                    <select
                        value={styles.whiteSpace || ""}
                        onChange={(e) => onChangeStyle("whiteSpace", e.target.value)}
                        className={inputCls}
                    >
                        <option value="">Default Wrap</option>
                        <option value="normal">Normal</option>
                        <option value="nowrap">No Wrap</option>
                        <option value="pre-line">Preserve Newlines</option>
                    </select>
                </div>
                <div>
                    <label className="mb-1 block text-[10px] font-semibold text-slate-600">Text Overflow</label>
                    <select
                        value={styles.textOverflow || ""}
                        onChange={(e) => onChangeStyle("textOverflow", e.target.value)}
                        className={inputCls}
                    >
                        <option value="">Default Clip</option>
                        <option value="ellipsis">Ellipsis (...)</option>
                        <option value="clip">Clip</option>
                    </select>
                </div>
            </div>

            <ColorControl
                label="Text Color"
                value={styles.color || ""}
                onChange={(val) => onChangeStyle("color", val)}
                placeholder="#0f172a"
            />
        </div>
    );
}
