// src/features/admin-template-studio/properties/style/ColorControl.jsx
// Reusable HEX / RGB / RGBA color control with alpha opacity slider and transparent preset.

function parseColorAndAlpha(rawVal) {
    const val = String(rawVal || "").trim();
    if (!val || val === "transparent") {
        return { hex: "#000000", alpha: val === "transparent" ? 0 : 1, isTransparent: val === "transparent" };
    }
    if (/^#[0-9a-f]{6}$/i.test(val)) {
        return { hex: val, alpha: 1, isTransparent: false };
    }
    if (/^#[0-9a-f]{3}$/i.test(val)) {
        const hex = `#${val[1]}${val[1]}${val[2]}${val[2]}${val[3]}${val[3]}`;
        return { hex, alpha: 1, isTransparent: false };
    }
    const rgba = val.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*([\d.]+))?\s*\)$/i);
    if (rgba) {
        const toHex = (n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, "0");
        const hex = `#${toHex(rgba[1])}${toHex(rgba[2])}${toHex(rgba[3])}`;
        const alpha = rgba[4] !== undefined ? Math.max(0, Math.min(1, Number(rgba[4]))) : 1;
        return { hex, alpha, isTransparent: alpha === 0 };
    }
    return { hex: "#0f172a", alpha: 1, isTransparent: false };
}

function hexToRgba(hex, alpha) {
    const clean = hex.replace("#", "");
    if (clean.length !== 6) return hex;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (alpha >= 1) return hex;
    return `rgba(${r}, ${g}, ${b}, ${Math.round(alpha * 100) / 100})`;
}

export default function ColorControl({
    label,
    value = "",
    onChange,
    placeholder = "#0f172a / rgba(...)",
    allowTransparent = true,
}) {
    const { hex, alpha } = parseColorAndAlpha(value);

    return (
        <div>
            {label && (
                <div className="mb-1 flex items-center justify-between gap-2">
                    <label className="block text-[10px] font-semibold text-slate-600">{label}</label>
                    {allowTransparent && (
                        <button
                            type="button"
                            onClick={() => onChange?.("transparent")}
                            className="text-[10px] font-medium text-slate-400 hover:text-[#EA580C]"
                        >
                            Transparent
                        </button>
                    )}
                </div>
            )}
            <div className="flex items-center gap-1.5">
                <input
                    type="color"
                    value={hex}
                    onChange={(e) => onChange?.(alpha < 1 ? hexToRgba(e.target.value, alpha) : e.target.value)}
                    className="h-7 w-8 shrink-0 cursor-pointer rounded-md border border-slate-200 p-0.5"
                />
                <input
                    type="text"
                    value={value || ""}
                    onChange={(e) => onChange?.(e.target.value)}
                    placeholder={placeholder}
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] text-slate-800 outline-none focus:border-[#EA580C]"
                />
                {value && (
                    <button
                        type="button"
                        title="Clear color"
                        onClick={() => onChange?.("")}
                        className="rounded border border-slate-200 px-1.5 py-1 text-[10px] text-slate-400 hover:text-slate-700"
                    >
                        Reset
                    </button>
                )}
            </div>
            <div className="mt-1 flex items-center gap-2">
                <span className="text-[9px] text-slate-400">Alpha {Math.round(alpha * 100)}%</span>
                <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(alpha * 100)}
                    onChange={(e) => {
                        const nextAlpha = Number(e.target.value) / 100;
                        onChange?.(nextAlpha === 0 ? "transparent" : hexToRgba(hex, nextAlpha));
                    }}
                    className="h-1 flex-1 accent-[#EA580C]"
                />
            </div>
        </div>
    );
}
