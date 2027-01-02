// src/features/admin-template-studio/components/ValidationPanel.jsx

import { AlertCircle, AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck, X } from "lucide-react";

export default function ValidationPanel({
    open,
    report,
    onClose,
    onRevalidate,
    onSelectIssueNode,
    onOpenPublish,
}) {
    if (!open) return null;

    const issues = Array.isArray(report?.issues) ? report.issues : [];
    const errors = issues.filter((i) => i.severity === "error");
    const warnings = issues.filter((i) => i.severity === "warning");

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/40 backdrop-blur-[1px]">
            <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <div className="flex items-center gap-2">
                        <ShieldCheck size={18} className="text-[#EA580C]" />
                        <div>
                            <h2 className="text-sm font-bold text-slate-900">
                                Pre-Publish Validation
                            </h2>
                            <p className="text-[11px] text-slate-500">
                                Structure, CSS safety, API bindings & action checks
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs">
                    <div className="flex items-center gap-3">
                        <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold ${
                                errors.length === 0
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-red-50 text-red-700"
                            }`}
                        >
                            {errors.length === 0 ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                            {errors.length} Blocking {errors.length === 1 ? "Error" : "Errors"}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700">
                            <AlertTriangle size={12} />
                            {warnings.length} {warnings.length === 1 ? "Warning" : "Warnings"}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={onRevalidate}
                        className="inline-flex items-center gap-1 font-semibold text-[#EA580C] hover:underline"
                    >
                        <RefreshCw size={12} />
                        Re-run
                    </button>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                    {issues.length === 0 ? (
                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
                            <CheckCircle2 size={28} className="mx-auto text-emerald-600" />
                            <p className="mt-2 text-sm font-bold text-emerald-900">
                                Ready to Publish
                            </p>
                            <p className="mt-1 text-xs text-emerald-700">
                                Zero structural errors or warnings detected across pages, components, and API bindings.
                            </p>
                        </div>
                    ) : (
                        issues.map((issue, idx) => {
                            const isErr = issue.severity === "error";
                            return (
                                <div
                                    key={idx}
                                    className={`rounded-xl border p-3 text-xs ${
                                        isErr
                                            ? "border-red-200 bg-red-50/70 text-red-900"
                                            : "border-amber-200 bg-amber-50/70 text-amber-900"
                                    }`}
                                >
                                    <div className="flex items-start gap-2">
                                        {isErr ? (
                                            <AlertCircle size={14} className="mt-0.5 shrink-0 text-red-600" />
                                        ) : (
                                            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-600" />
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <p className="font-semibold">
                                                {isErr ? "Blocking Error" : "Warning"}
                                                {issue.nodeLabel ? ` · ${issue.nodeLabel}` : ""}
                                            </p>
                                            <p className="mt-0.5 leading-relaxed opacity-90">
                                                {issue.message}
                                            </p>
                                            {issue.nodeId && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        onSelectIssueNode?.(issue.nodeId);
                                                        onClose?.();
                                                    }}
                                                    className="mt-2 text-[11px] font-bold text-[#EA580C] hover:underline"
                                                >
                                                    Go to affected component →
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-5 py-3.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                        Close
                    </button>
                    <button
                        type="button"
                        disabled={errors.length > 0}
                        onClick={() => {
                            onClose?.();
                            onOpenPublish?.();
                        }}
                        className="rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-bold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                        Continue to Publish
                    </button>
                </div>
            </div>
        </div>
    );
}
