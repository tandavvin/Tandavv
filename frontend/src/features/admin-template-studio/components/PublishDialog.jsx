// src/features/admin-template-studio/components/PublishDialog.jsx

import { useState } from "react";
import {
    AlertCircle,
    AlertTriangle,
    CheckCircle2,
    Globe,
    Loader2,
    X,
} from "lucide-react";

export default function PublishDialog({
    open,
    templateMeta,
    validationReport,
    publishing = false,
    onClose,
    onConfirmPublish,
    onOpenValidation,
}) {
    const [versionLabel, setVersionLabel] = useState(templateMeta?.version || "1.0.0");
    const [summary, setSummary] = useState("");

    if (!open) return null;

    const errors = validationReport?.errors || [];
    const warnings = validationReport?.warnings || [];
    const canPublish = errors.length === 0 && templateMeta?.status !== "archived";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]">
            <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <div className="flex items-center gap-2">
                        <Globe size={18} className="text-[#EA580C]" />
                        <h2 className="text-base font-bold text-slate-900">
                            Publish Template Revision
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="space-y-4 p-6 text-xs">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-600">Target Template</span>
                            <span className="font-bold text-slate-900">{templateMeta?.name}</span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between">
                            <span className="font-semibold text-slate-600">Draft Revision</span>
                            <span className="font-mono font-bold text-slate-900">
                                Rev #{templateMeta?.draftRevision || 1}
                            </span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between">
                            <span className="font-semibold text-slate-600">Current Published</span>
                            <span className="font-mono text-slate-700">
                                {templateMeta?.publishedRevision
                                    ? `Rev #${templateMeta.publishedRevision}`
                                    : "Not published yet"}
                            </span>
                        </div>
                    </div>

                    {/* Validation summary */}
                    <div
                        className={`rounded-xl border p-3.5 ${
                            errors.length > 0
                                ? "border-red-200 bg-red-50 text-red-800"
                                : "border-emerald-200 bg-emerald-50 text-emerald-800"
                        }`}
                    >
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 font-bold">
                                {errors.length > 0 ? (
                                    <AlertCircle size={14} />
                                ) : (
                                    <CheckCircle2 size={14} />
                                )}
                                {errors.length > 0
                                    ? `${errors.length} Blocking Error(s) Found`
                                    : "All Structural & Safety Checks Passed"}
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    onClose?.();
                                    onOpenValidation?.();
                                }}
                                className="font-bold underline"
                            >
                                Inspect Details
                            </button>
                        </div>
                        {warnings.length > 0 && (
                            <p className="mt-1.5 flex items-center gap-1 text-[11px] text-amber-700">
                                <AlertTriangle size={12} />
                                {warnings.length} non-blocking warning(s) noted.
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        <div className="col-span-1">
                            <label className="mb-1 block font-semibold text-slate-700">
                                Version Label
                            </label>
                            <input
                                type="text"
                                value={versionLabel}
                                onChange={(e) => setVersionLabel(e.target.value)}
                                placeholder="1.0.1"
                                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#EA580C]"
                            />
                        </div>
                        <div className="col-span-2">
                            <label className="mb-1 block font-semibold text-slate-700">
                                Release Summary (optional)
                            </label>
                            <input
                                type="text"
                                value={summary}
                                onChange={(e) => setSummary(e.target.value)}
                                placeholder="Updated product grid & hero layout"
                                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#EA580C]"
                            />
                        </div>
                    </div>

                    <p className="text-[11px] text-slate-500">
                        Publishing creates an immutable snapshot and updates the public marketplace runtime atomically. Historical revisions remain preserved.
                    </p>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-6 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={!canPublish || publishing}
                        onClick={() => onConfirmPublish?.({ versionLabel, summary })}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                        {publishing ? (
                            <Loader2 size={14} className="animate-spin" />
                        ) : (
                            <Globe size={14} />
                        )}
                        Confirm & Publish
                    </button>
                </div>
            </div>
        </div>
    );
}
