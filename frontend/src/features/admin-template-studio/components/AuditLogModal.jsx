// src/features/admin-template-studio/components/AuditLogModal.jsx

import { ClipboardList, Loader2, X } from "lucide-react";

const ACTION_LABELS = {
    template_created: "Template Created",
    draft_saved: "Draft Saved",
    version_created: "Version Created",
    version_restored: "Version Restored",
    template_published: "Template Published",
    template_unpublished: "Template Unpublished",
    template_archived: "Template Archived",
    template_restored_archive: "Restored From Archive",
    template_duplicated: "Template Duplicated",
    template_renamed: "Template Renamed",
    metadata_updated: "Metadata Updated",
};

export default function AuditLogModal({ open, logs = [], loading = false, onClose }) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]">
            <div className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <div className="flex items-center gap-2">
                        <ClipboardList size={18} className="text-[#EA580C]" />
                        <div>
                            <h2 className="text-base font-bold text-slate-900">
                                Lifecycle Audit Log
                            </h2>
                            <p className="text-xs text-slate-500">
                                Persistent backend audit records for template governance
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5">
                    {loading ? (
                        <div className="flex items-center justify-center py-12 text-xs text-slate-500">
                            <Loader2 size={16} className="mr-2 animate-spin text-[#EA580C]" />
                            Loading audit log...
                        </div>
                    ) : logs.length === 0 ? (
                        <p className="py-12 text-center text-xs text-slate-400">
                            No audit log entries recorded for this template yet.
                        </p>
                    ) : (
                        <div className="space-y-2.5">
                            {logs.map((entry, idx) => (
                                <div
                                    key={entry._id || idx}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs"
                                >
                                    <div>
                                        <span className="font-bold text-slate-900">
                                            {ACTION_LABELS[entry.action] || entry.action}
                                        </span>
                                        {entry.revisionNumber && (
                                            <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                                                Rev #{entry.revisionNumber}
                                            </span>
                                        )}
                                        <p className="mt-0.5 text-[11px] text-slate-500">
                                            {entry.actorName || "Admin"}
                                            {entry.actorRole ? ` (${entry.actorRole})` : ""}
                                        </p>
                                    </div>
                                    <span className="text-[11px] text-slate-400">
                                        {entry.createdAt
                                            ? new Date(entry.createdAt).toLocaleString()
                                            : ""}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
