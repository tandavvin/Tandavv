// src/features/admin-template-studio/properties/StyleProperties.jsx

import { BACKGROUND_OPTIONS } from "../registry/propertyRegistry";
import { BRAND_OPTIONS, FONT_OPTIONS, PAGE_BG_OPTIONS } from "../../../utils/theme";

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";
const labelCls = "mb-1 block text-[11px] font-semibold text-slate-600";

export default function StyleProperties({
    nodeInfo,
    nodeData,
    studioConfig,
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

    if (nodeInfo.nodeType === "element") {
        const styles = nodeData?.styles || {};
        const setStyle = (k, v) =>
            onUpdate((d) => {
                d.styles = d.styles || {};
                d.styles[k] = v;
            });

        return (
            <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className={labelCls}>Text Color</label>
                        <input
                            type="color"
                            value={styles.color || "#0f172a"}
                            onChange={(e) => setStyle("color", e.target.value)}
                            className="h-8 w-full cursor-pointer rounded-lg border border-slate-200 p-0.5"
                        />
                    </div>
                    <div>
                        <label className={labelCls}>Background</label>
                        <input
                            type="color"
                            value={styles.backgroundColor || "#ffffff"}
                            onChange={(e) => setStyle("backgroundColor", e.target.value)}
                            className="h-8 w-full cursor-pointer rounded-lg border border-slate-200 p-0.5"
                        />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className={labelCls}>Font Size</label>
                        <input
                            type="text"
                            value={styles.fontSize || ""}
                            onChange={(e) => setStyle("fontSize", e.target.value)}
                            placeholder="16px"
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className={labelCls}>Radius</label>
                        <input
                            type="text"
                            value={styles.borderRadius || ""}
                            onChange={(e) => setStyle("borderRadius", e.target.value)}
                            placeholder="12px"
                            className={inputCls}
                        />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div>
                <label className={labelCls}>Section Surface Background</label>
                <select
                    value={nodeData?.background || "white"}
                    onChange={(e) => onUpdate((d) => { d.background = e.target.value; })}
                    className={inputCls}
                >
                    {BACKGROUND_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
            </div>
        </div>
    );
}
