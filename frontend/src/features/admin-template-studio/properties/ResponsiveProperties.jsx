// src/features/admin-template-studio/properties/ResponsiveProperties.jsx

import { Monitor, Tablet, Smartphone } from "lucide-react";

const BREAKPOINTS = [
    { id: "desktop", label: "Desktop", icon: Monitor },
    { id: "tablet", label: "Tablet", icon: Tablet },
    { id: "mobile", label: "Mobile", icon: Smartphone },
];

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";

export default function ResponsiveProperties({
    nodeInfo,
    nodeData,
    viewport = "desktop",
    onChangeViewport,
    onUpdate,
}) {
    const responsive = nodeData?.responsive || {};
    const bpConfig = responsive[viewport] || {};

    const toggleFlag = (key) =>
        onUpdate((d) => {
            d.responsive = d.responsive || {};
            d.responsive[key] = !d.responsive[key];
        });

    const setBreakpointField = (field, val) =>
        onUpdate((d) => {
            d.responsive = d.responsive || {};
            d.responsive[viewport] = {
                ...(d.responsive[viewport] || {}),
                [field]: val,
            };
        });

    return (
        <div className="space-y-4">
            <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Device Visibility
                </p>
                {[
                    { key: "hideOnDesktop", label: "Hide on Desktop" },
                    { key: "hideOnTablet", label: "Hide on Tablet" },
                    { key: "hideOnMobile", label: "Hide on Mobile" },
                ].map((item) => (
                    <label
                        key={item.key}
                        className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
                    >
                        <span>{item.label}</span>
                        <input
                            type="checkbox"
                            checked={Boolean(responsive[item.key])}
                            onChange={() => toggleFlag(item.key)}
                            className="h-4 w-4 accent-[#EA580C]"
                        />
                    </label>
                ))}
            </div>

            {nodeInfo?.nodeType === "element" && (
                <div className="space-y-3 border-t border-slate-200 pt-3">
                    <div className="flex items-center justify-between">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Breakpoint Overrides
                        </p>
                        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                            {BREAKPOINTS.map((bp) => {
                                const Icon = bp.icon;
                                const active = viewport === bp.id;
                                return (
                                    <button
                                        key={bp.id}
                                        type="button"
                                        title={`Edit ${bp.label} override`}
                                        onClick={() => onChangeViewport?.(bp.id)}
                                        className={`rounded p-1 ${
                                            active
                                                ? "bg-white text-[#EA580C] shadow-xs"
                                                : "text-slate-400 hover:text-slate-700"
                                        }`}
                                    >
                                        <Icon size={12} />
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                                Font Size ({viewport})
                            </label>
                            <input
                                type="text"
                                value={bpConfig.fontSize || ""}
                                onChange={(e) => setBreakpointField("fontSize", e.target.value)}
                                placeholder="Inherit"
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                                Align ({viewport})
                            </label>
                            <select
                                value={bpConfig.textAlign || ""}
                                onChange={(e) => setBreakpointField("textAlign", e.target.value)}
                                className={inputCls}
                            >
                                <option value="">Inherit</option>
                                <option value="left">Left</option>
                                <option value="center">Center</option>
                                <option value="right">Right</option>
                            </select>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
