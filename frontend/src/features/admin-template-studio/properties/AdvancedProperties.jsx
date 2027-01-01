// src/features/admin-template-studio/properties/AdvancedProperties.jsx

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800 outline-none focus:border-[#EA580C]";

export default function AdvancedProperties({
    nodeInfo,
    nodeData,
    templateMeta,
    onUpdateTemplateMeta,
    onUpdate,
}) {
    if (nodeInfo?.nodeType === "website") {
        return (
            <div className="space-y-3">
                <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Template Name
                    </label>
                    <input
                        type="text"
                        value={templateMeta?.name || ""}
                        onChange={(e) =>
                            onUpdateTemplateMeta?.((prev) => ({ ...prev, name: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#EA580C]"
                    />
                </div>
                <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Template Version
                    </label>
                    <input
                        type="text"
                        value={templateMeta?.version || "1.0.0"}
                        onChange={(e) =>
                            onUpdateTemplateMeta?.((prev) => ({
                                ...prev,
                                version: e.target.value,
                            }))
                        }
                        className={inputCls}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Node Identifier
                </label>
                <input
                    type="text"
                    readOnly
                    value={nodeInfo?.nodeId || ""}
                    className={`${inputCls} bg-slate-50 text-slate-500`}
                />
            </div>

            {nodeInfo?.nodeType === "element" && (
                <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Custom Inline CSS
                    </label>
                    <textarea
                        rows={4}
                        value={nodeData?.customCss || ""}
                        onChange={(e) => onUpdate((d) => { d.customCss = e.target.value; })}
                        placeholder="letter-spacing: 0.04em; opacity: 0.95;"
                        className={inputCls}
                    />
                </div>
            )}
        </div>
    );
}
