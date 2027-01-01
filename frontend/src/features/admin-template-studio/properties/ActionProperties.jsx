// src/features/admin-template-studio/properties/ActionProperties.jsx

import { STUDIO_ACTIONS, STUDIO_ACTION_BY_ID } from "../registry/actionRegistry";

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";
const labelCls = "mb-1 block text-[11px] font-semibold text-slate-600";

export default function ActionProperties({ nodeData, onUpdate }) {
    const action = nodeData?.action || { type: "none", target: "" };
    const spec = STUDIO_ACTION_BY_ID.get(action.type || "none");

    return (
        <div className="space-y-3">
            <div>
                <label className={labelCls}>Click Action</label>
                <select
                    value={action.type || "none"}
                    onChange={(e) =>
                        onUpdate((d) => {
                            d.action = { ...(d.action || {}), type: e.target.value };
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
                    <p className="mt-1 text-[11px] text-slate-400">{spec.description}</p>
                )}
            </div>

            {spec?.requiresTarget && (
                <div>
                    <label className={labelCls}>Action Target</label>
                    <input
                        type="text"
                        value={action.target || ""}
                        onChange={(e) =>
                            onUpdate((d) => {
                                d.action = { ...(d.action || {}), target: e.target.value };
                                if (d.data && "link" in d.data) {
                                    d.data.link = e.target.value;
                                }
                            })
                        }
                        placeholder={spec.targetPlaceholder || ""}
                        className={inputCls}
                    />
                </div>
            )}
        </div>
    );
}
