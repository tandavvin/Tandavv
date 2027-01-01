// src/features/admin-template-studio/page-manager/MultiPageOverviewModal.jsx

import { X, Home, FileText, Copy, Eye, EyeOff, ArrowRight } from "lucide-react";

export default function MultiPageOverviewModal({
    open,
    pages = [],
    selectedPageId,
    onClose,
    onSelectPage,
    onDuplicatePage,
}) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <div>
                        <h2 className="text-base font-bold text-slate-900">
                            Multi-Page Website Structure
                        </h2>
                        <p className="text-xs text-slate-500">
                            Inspect all {pages.length} pages, their URLs, navigation visibility, and section flow.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="studio-canvas-scroll min-h-0 flex-1 overflow-y-auto p-5">
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {pages.map((page) => {
                            const active = page.id === selectedPageId;
                            const hiddenNav = page.showInNav === false;
                            return (
                                <div
                                    key={page.id}
                                    className={`flex flex-col rounded-2xl border p-4 transition ${
                                        active
                                            ? "border-orange-300 bg-orange-50/40 shadow-sm"
                                            : "border-slate-200 bg-white hover:border-slate-300"
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            {page.isHomePage ? (
                                                <Home size={15} className="text-[#EA580C]" />
                                            ) : (
                                                <FileText size={15} className="text-slate-400" />
                                            )}
                                            <div>
                                                <p className="text-sm font-bold text-slate-900">
                                                    {page.name}
                                                </p>
                                                <p className="text-[11px] font-medium text-slate-500">
                                                    {page.slug}
                                                </p>
                                            </div>
                                        </div>

                                        <span
                                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                hiddenNav
                                                    ? "bg-slate-100 text-slate-500"
                                                    : "bg-emerald-50 text-emerald-700"
                                            }`}
                                        >
                                            {hiddenNav ? <EyeOff size={10} /> : <Eye size={10} />}
                                            {hiddenNav ? "Hidden" : "In Nav"}
                                        </span>
                                    </div>

                                    <div className="mt-3 flex-1 space-y-1 rounded-xl border border-slate-100 bg-slate-50 p-2.5">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            Sections ({(page.sections || []).length})
                                        </p>
                                        <div className="flex flex-wrap gap-1">
                                            {(page.sections || []).map((sec) => (
                                                <span
                                                    key={sec.id}
                                                    className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200"
                                                >
                                                    {sec.label || sec.id}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="mt-3 flex items-center justify-between gap-2 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => onDuplicatePage?.(page.id)}
                                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                                        >
                                            <Copy size={11} />
                                            Duplicate
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                onSelectPage?.(page.id);
                                                onClose?.();
                                            }}
                                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#EA580C]"
                                        >
                                            Edit Page
                                            <ArrowRight size={11} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
