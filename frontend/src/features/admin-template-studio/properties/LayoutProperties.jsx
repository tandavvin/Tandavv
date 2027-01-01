// src/features/admin-template-studio/properties/LayoutProperties.jsx

import { SPACING_OPTIONS } from "../registry/propertyRegistry";

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";
const labelCls = "mb-1 block text-[11px] font-semibold text-slate-600";

export default function LayoutProperties({ nodeInfo, nodeData, onUpdate }) {
    if (!nodeInfo) return null;

    if (nodeInfo.nodeType === "element") {
        const layout = nodeData?.layout || {};
        const setLayout = (key, value) =>
            onUpdate((d) => {
                d.layout = d.layout || {};
                d.layout[key] = value;
            });

        return (
            <div className="space-y-3">
                <div>
                    <label className={labelCls}>Text Align</label>
                    <select
                        value={layout.textAlign || "left"}
                        onChange={(e) => setLayout("textAlign", e.target.value)}
                        className={inputCls}
                    >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                    </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className={labelCls}>Padding Top</label>
                        <input
                            type="text"
                            value={layout.paddingTop || ""}
                            onChange={(e) => setLayout("paddingTop", e.target.value)}
                            placeholder="8px"
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className={labelCls}>Padding Bottom</label>
                        <input
                            type="text"
                            value={layout.paddingBottom || ""}
                            onChange={(e) => setLayout("paddingBottom", e.target.value)}
                            placeholder="8px"
                            className={inputCls}
                        />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className={labelCls}>Width</label>
                        <input
                            type="text"
                            value={layout.width || ""}
                            onChange={(e) => setLayout("width", e.target.value)}
                            placeholder="auto"
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className={labelCls}>Max Width</label>
                        <input
                            type="text"
                            value={layout.maxWidth || ""}
                            onChange={(e) => setLayout("maxWidth", e.target.value)}
                            placeholder="100%"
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
                <label className={labelCls}>Vertical Spacing</label>
                <select
                    value={nodeData?.spacing || "normal"}
                    onChange={(e) => onUpdate((d) => { d.spacing = e.target.value; })}
                    className={inputCls}
                >
                    {SPACING_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
            </div>
            {nodeInfo.nodeType === "container" && (
                <div>
                    <label className={labelCls}>Gap Between Children</label>
                    <input
                        type="text"
                        value={nodeData?.gap || "16px"}
                        onChange={(e) => onUpdate((d) => { d.gap = e.target.value; })}
                        className={inputCls}
                    />
                </div>
            )}
        </div>
    );
}
