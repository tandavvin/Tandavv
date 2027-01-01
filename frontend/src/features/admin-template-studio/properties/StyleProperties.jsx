// src/features/admin-template-studio/properties/StyleProperties.jsx

import { BRAND_OPTIONS, FONT_OPTIONS, PAGE_BG_OPTIONS } from "../../../utils/theme";
import DynamicFieldRenderer from "./DynamicFieldRenderer";

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";
const labelCls = "mb-1 block text-[11px] font-semibold text-slate-600";

export default function StyleProperties({
    nodeInfo,
    nodeData,
    schema = [],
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

    const styleFields = schema.filter((f) => f.tab === "style");
    return (
        <DynamicFieldRenderer
            fields={styleFields}
            nodeData={nodeData}
            onUpdate={onUpdate}
        />
    );
}
