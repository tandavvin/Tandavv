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

    const isVisible = nodeData?.visible !== false;
    const isLocked = Boolean(nodeData?.locked);

    return (
        <div className="space-y-3">
            <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Visibility & Lock
                </p>
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
                    <span>Visible</span>
                    <input
                        type="checkbox"
                        checked={isVisible}
                        onChange={() =>
                            onUpdate((d) => {
                                d.visible = d.visible === false;
                            })
                        }
                        className="h-4 w-4 accent-[#EA580C]"
                    />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
                    <span>Lock position & editing</span>
                    <input
                        type="checkbox"
                        checked={isLocked}
                        onChange={() =>
                            onUpdate((d) => {
                                d.locked = !d.locked;
                            })
                        }
                        className="h-4 w-4 accent-[#EA580C]"
                    />
                </label>
            </div>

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

            {nodeInfo?.nodeType !== "page" && (
                <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        CSS Class Name
                    </label>
                    <input
                        type="text"
                        value={nodeData?.className || ""}
                        onChange={(e) => onUpdate((d) => { d.className = e.target.value; })}
                        placeholder="custom-card highlight"
                        className={inputCls}
                    />
                </div>
            )}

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
