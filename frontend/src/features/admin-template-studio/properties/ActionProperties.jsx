// src/features/admin-template-studio/properties/ActionProperties.jsx
//
// Declarative Action Builder for Studio buttons, links, cards, and interactive elements.

import { AlertCircle, Zap } from "lucide-react";
import {
    STUDIO_ACTIONS,
    STUDIO_ACTION_BY_ID,
    normalizeActionType,
    validateActionConfig,
} from "../registry/actionRegistry";
import { STUDIO_API_SOURCES } from "../api-library/apiRegistryService";

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";
const labelCls = "mb-1 block text-[11px] font-semibold text-slate-600";

export default function ActionProperties({ nodeData, onUpdate }) {
    const action = nodeData?.action || { type: "none", target: "", config: {} };
    const normalizedType = normalizeActionType(action.type || "none");
    const spec = STUDIO_ACTION_BY_ID.get(normalizedType) || STUDIO_ACTION_BY_ID.get("none");
    const validation = validateActionConfig(action);
    const configFields = spec?.configFields || [];

    const setActionField = (patch) => {
        onUpdate((d) => {
            const cur = d.action || { type: normalizedType, target: "", config: {} };
            d.action = {
                ...cur,
                ...patch,
            };
        });
    };

    const setConfigField = (key, val) => {
        onUpdate((d) => {
            const cur = d.action || { type: normalizedType, target: "", config: {} };
            d.action = {
                ...cur,
                config: {
                    ...(cur.config || {}),
                    [key]: val,
                },
            };
        });
    };

    return (
        <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Zap size={13} className="text-[#EA580C]" />
                    Interaction Action
                </div>
                <label className={labelCls}>On Click Event</label>
                <select
                    value={normalizedType}
                    onChange={(e) =>
                        onUpdate((d) => {
                            d.action = {
                                ...(d.action || {}),
                                type: e.target.value,
                                config: d.action?.config || {},
                            };
                        })
                    }
                    className={inputCls}
                >
                    {STUDIO_ACTIONS.map((a) => (
                        <option key={a.id} value={a.id}>
                            {a.label}
                        </option>
                    ))}
                </select>
                {spec?.description && (
                    <p className="mt-1.5 text-[11px] text-slate-500">{spec.description}</p>
                )}
            </div>

            {!validation.valid && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-[11px] text-red-700">
                    <p className="flex items-center gap-1 font-bold">
                        <AlertCircle size={12} />
                        Action Validation Error
                    </p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                        {validation.errors.map((err, idx) => (
                            <li key={idx}>{err}</li>
                        ))}
                    </ul>
                </div>
            )}

            {spec?.requiresTarget && normalizedType !== "submit_api" && normalizedType !== "navigate_product" && (
                <div>
                    <label className={labelCls}>Action Target</label>
                    <input
                        type="text"
                        value={action.target || ""}
                        onChange={(e) => setActionField({ target: e.target.value })}
                        placeholder={spec.targetPlaceholder || ""}
                        className={inputCls}
                    />
                </div>
            )}

            {normalizedType === "submit_api" && (
                <div>
                    <label className={labelCls}>Registered API to Trigger</label>
                    <select
                        value={action.target || ""}
                        onChange={(e) => setActionField({ target: e.target.value })}
                        className={inputCls}
                    >
                        <option value="">Select allowlisted API...</option>
                        {STUDIO_API_SOURCES.map((src) => (
                            <option key={src.id} value={src.id}>
                                [{src.method}] {src.name}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {configFields.includes("productId") && (
                <div>
                    <label className={labelCls}>
                        Product ID Expression (supports {"{{item._id}}"})
                    </label>
                    <input
                        type="text"
                        value={action.config?.productId || action.target || ""}
                        onChange={(e) => setConfigField("productId", e.target.value)}
                        placeholder="{{item._id}} or prod-1"
                        className={inputCls}
                    />
                </div>
            )}

            {configFields.includes("quantity") && (
                <div>
                    <label className={labelCls}>Quantity to Add</label>
                    <input
                        type="number"
                        min={1}
                        max={99}
                        value={action.config?.quantity ?? 1}
                        onChange={(e) =>
                            setConfigField("quantity", Math.max(1, Number(e.target.value) || 1))
                        }
                        className={inputCls}
                    />
                </div>
            )}

            {configFields.includes("delta") && (
                <div>
                    <label className={labelCls}>Quantity Change (+/-)</label>
                    <input
                        type="number"
                        value={action.config?.delta ?? 1}
                        onChange={(e) =>
                            setConfigField("delta", Number(e.target.value) || 1)
                        }
                        className={inputCls}
                    />
                </div>
            )}

            {configFields.includes("query") && (
                <div>
                    <label className={labelCls}>Default Search Keyword</label>
                    <input
                        type="text"
                        value={action.config?.query || ""}
                        onChange={(e) => setConfigField("query", e.target.value)}
                        placeholder="e.g. Consulting"
                        className={inputCls}
                    />
                </div>
            )}

            {configFields.includes("feedbackText") && (
                <div>
                    <label className={labelCls}>Toast / Feedback Message</label>
                    <input
                        type="text"
                        value={action.config?.feedbackText || ""}
                        onChange={(e) => setConfigField("feedbackText", e.target.value)}
                        placeholder="Added to bag"
                        className={inputCls}
                    />
                </div>
            )}

            {configFields.includes("successMessage") && (
                <div>
                    <label className={labelCls}>Success Message</label>
                    <input
                        type="text"
                        value={action.config?.successMessage || ""}
                        onChange={(e) => setConfigField("successMessage", e.target.value)}
                        placeholder="Thank you! Your inquiry was submitted."
                        className={inputCls}
                    />
                </div>
            )}

            {configFields.includes("errorMessage") && (
                <div>
                    <label className={labelCls}>Error Message</label>
                    <input
                        type="text"
                        value={action.config?.errorMessage || ""}
                        onChange={(e) => setConfigField("errorMessage", e.target.value)}
                        placeholder="Please complete all required fields."
                        className={inputCls}
                    />
                </div>
            )}

            {configFields.includes("openInNewTab") && (
                <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700">
                    <span>Open in New Tab</span>
                    <input
                        type="checkbox"
                        checked={Boolean(action.config?.openInNewTab)}
                        onChange={(e) => setConfigField("openInNewTab", e.target.checked)}
                        className="h-4 w-4 accent-[#EA580C]"
                    />
                </label>
            )}
        </div>
    );
}
