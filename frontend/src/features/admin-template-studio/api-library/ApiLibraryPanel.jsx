// src/features/admin-template-studio/api-library/ApiLibraryPanel.jsx

import { Database, Link2, CheckCircle2, X, Play } from "lucide-react";
import { STUDIO_API_SOURCES, getApiSourceById } from "./apiRegistryService";
import { mapResponseToBindings } from "./responseMapper";

export default function ApiLibraryPanel({
    dataSource,
    onChangeDataSource,
    onApplyMappedPreview,
}) {
    const activeSource = dataSource?.sourceId
        ? getApiSourceById(dataSource.sourceId)
        : null;
    const bindings = dataSource?.bindings || {};

    const previewResolved = activeSource
        ? mapResponseToBindings(activeSource.samplePayload, bindings)
        : {};

    const targetKeys =
        activeSource?.id === "store-products"
            ? ["items", "title", "subtitle", "price"]
            : ["text", "title", "subtitle", "buttonText"];

    return (
        <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <Database size={13} className="text-[#EA580C]" />
                        API Library Source
                    </span>
                    {activeSource && (
                        <button
                            type="button"
                            onClick={() => onChangeDataSource?.(null)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline"
                        >
                            <X size={12} />
                            Disconnect
                        </button>
                    )}
                </div>

                <select
                    value={dataSource?.sourceId || ""}
                    onChange={(e) => {
                        const nextId = e.target.value;
                        if (!nextId) {
                            onChangeDataSource?.(null);
                            return;
                        }
                        const defaultBindings =
                            nextId === "store-products"
                                ? { items: "items", price: "items[0].price" }
                                : nextId === "store-cart" || nextId === "store-auth"
                                ? { title: "title", subtitle: "subtitle", buttonText: "buttonText" }
                                : dataSource?.bindings || {};
                        onChangeDataSource?.({
                            sourceId: nextId,
                            bindings: defaultBindings,
                        });
                    }}
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-[#EA580C]"
                >
                    <option value="">Static content (No API bound)</option>
                    {STUDIO_API_SOURCES.map((src) => (
                        <option key={src.id} value={src.id}>
                            {src.name} ({src.method})
                        </option>
                    ))}
                </select>
            </div>

            {activeSource && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex items-start gap-2">
                        <Link2 size={13} className="mt-0.5 shrink-0 text-[#EA580C]" />
                        <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900">
                                {activeSource.endpoint}
                            </p>
                            <p className="text-[11px] text-slate-500">
                                {activeSource.description}
                            </p>
                        </div>
                    </div>

                    <div className="space-y-2 border-t border-slate-100 pt-2.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Field Mapping
                        </p>
                        {targetKeys.map((propKey) => (
                            <div key={propKey} className="grid grid-cols-5 items-center gap-2">
                                <span className="col-span-2 truncate text-[11px] font-medium text-slate-600">
                                    {propKey}
                                </span>
                                <select
                                    value={bindings[propKey] || ""}
                                    onChange={(e) =>
                                        onChangeDataSource?.({
                                            sourceId: activeSource.id,
                                            bindings: {
                                                ...bindings,
                                                [propKey]: e.target.value,
                                            },
                                        })
                                    }
                                    className="col-span-3 rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-700"
                                >
                                    <option value="">Unbound</option>
                                    {activeSource.sampleFields.map((field) => (
                                        <option key={field} value={field}>
                                            {field}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        ))}
                    </div>

                    {Object.keys(previewResolved).length > 0 && (
                        <div className="space-y-2 rounded-lg bg-emerald-50 p-2.5 text-[11px] text-emerald-800">
                            <p className="flex items-center gap-1 font-semibold">
                                <CheckCircle2 size={12} />
                                Mapped Output Ready
                            </p>
                            <pre className="max-h-28 overflow-auto text-[10px]">
                                {JSON.stringify(previewResolved, null, 2)}
                            </pre>
                            {onApplyMappedPreview && (
                                <button
                                    type="button"
                                    onClick={() => onApplyMappedPreview(previewResolved)}
                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                                >
                                    <Play size={11} />
                                    Apply API Data to Canvas
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
