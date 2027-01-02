// src/features/admin-template-studio/properties/DynamicFieldRenderer.jsx
//
// Renders registry-defined `propertySchema` fields dynamically and writes
// updates straight into the single canonical template document via dot-paths.

import { getByDotPath, setByDotPath } from "../registry/propertyRegistry";

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";
const labelCls = "mb-1 block text-[11px] font-semibold text-slate-600";

export default function DynamicFieldRenderer({
    fields = [],
    nodeData = {},
    onUpdate,
}) {
    const visibleFields = fields.filter(
        (field) => typeof field.showIf !== "function" || field.showIf(nodeData)
    );

    if (visibleFields.length === 0) {
        return (
            <p className="py-4 text-center text-xs text-slate-400">
                No editable fields in this tab for the selected node.
            </p>
        );
    }

    const writeField = (field, rawVal) => {
        onUpdate((draft) => {
            setByDotPath(draft, field.path, rawVal);
        });
    };

    return (
        <div className="space-y-3">
            {visibleFields.map((field) => {
                const currentVal = getByDotPath(nodeData, field.path);
                const disabled =
                    typeof field.disabledIf === "function" && field.disabledIf(nodeData);

                if (field.type === "toggle") {
                    return (
                        <label
                            key={field.path}
                            className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
                        >
                            <span className="font-medium">{field.label}</span>
                            <input
                                type="checkbox"
                                disabled={disabled}
                                checked={Boolean(currentVal)}
                                onChange={(e) => writeField(field, e.target.checked)}
                                className="h-4 w-4 accent-[#EA580C]"
                            />
                        </label>
                    );
                }

                if (field.type === "color") {
                    return (
                        <div key={field.path}>
                            <label className={labelCls}>{field.label}</label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="color"
                                    disabled={disabled}
                                    value={currentVal || field.defaultValue || "#0f172a"}
                                    onChange={(e) => writeField(field, e.target.value)}
                                    className="h-8 w-10 shrink-0 cursor-pointer rounded-lg border border-slate-200 p-0.5"
                                />
                                <input
                                    type="text"
                                    disabled={disabled}
                                    value={currentVal || ""}
                                    onChange={(e) => writeField(field, e.target.value)}
                                    placeholder={field.defaultValue || "#0f172a"}
                                    className={inputCls}
                                />
                            </div>
                        </div>
                    );
                }

                if (field.type === "select") {
                    return (
                        <div key={field.path}>
                            <label className={labelCls}>{field.label}</label>
                            <select
                                disabled={disabled}
                                value={currentVal ?? ""}
                                onChange={(e) => {
                                    const matched = (field.options || []).find(
                                        (o) => String(o.value) === e.target.value
                                    );
                                    writeField(field, matched ? matched.value : e.target.value);
                                }}
                                className={inputCls}
                            >
                                {(field.options || []).map((opt) => (
                                    <option key={String(opt.value)} value={String(opt.value)}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    );
                }

                if (field.type === "textarea") {
                    return (
                        <div key={field.path}>
                            <label className={labelCls}>{field.label}</label>
                            <textarea
                                rows={field.rows || 3}
                                disabled={disabled}
                                value={currentVal ?? ""}
                                onChange={(e) => writeField(field, e.target.value)}
                                placeholder={field.placeholder || ""}
                                className={inputCls}
                            />
                        </div>
                    );
                }

                if (field.type === "number") {
                    return (
                        <div key={field.path}>
                            <label className={labelCls}>{field.label}</label>
                            <input
                                type="number"
                                min={field.min}
                                max={field.max}
                                disabled={disabled}
                                value={currentVal ?? ""}
                                onChange={(e) => {
                                    const n = Number(e.target.value);
                                    writeField(field, Number.isFinite(n) ? n : 0);
                                }}
                                className={inputCls}
                            />
                        </div>
                    );
                }

                const validationError =
                    typeof field.validate === "function"
                        ? field.validate(currentVal, nodeData)
                        : "";

                return (
                    <div key={field.path}>
                        <label className={labelCls}>{field.label}</label>
                        <input
                            type={field.type === "url" ? "url" : "text"}
                            disabled={disabled}
                            value={currentVal ?? ""}
                            onChange={(e) => writeField(field, e.target.value)}
                            placeholder={field.placeholder || ""}
                            className={`${inputCls} disabled:bg-slate-100 disabled:text-slate-400 ${
                                validationError ? "border-red-400" : ""
                            }`}
                        />
                        {field.help && (
                            <p className="mt-1 text-[10px] text-slate-400">{field.help}</p>
                        )}
                        {validationError && (
                            <p className="mt-1 text-[10px] font-medium text-red-600">{validationError}</p>
                        )}
                        {field.type === "image" && currentVal && (
                            <img
                                src={currentVal}
                                alt={field.label}
                                className="mt-2 h-24 w-full rounded-lg border border-slate-200 object-cover"
                            />
                        )}
                    </div>
                );
            })}
        </div>
    );
}
