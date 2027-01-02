// src/features/admin-template-studio/components/VersionHistoryModal.jsx

import { useMemo, useState } from "react";
import {
    BookmarkPlus,
    Eye,
    GitCompare,
    History,
    Loader2,
    Lock,
    RotateCcw,
    X,
} from "lucide-react";
import { compareTemplateConfigs } from "../utils/versionDiff";

export default function VersionHistoryModal({
    open,
    versions = [],
    loading = false,
    currentDraftConfig,
    publishedRevision,
    onClose,
    onCreateCheckpoint,
    onRestoreVersion,
    onPreviewRevision,
}) {
    const [summaryInput, setSummaryInput] = useState("");
    const [compareRevNum, setCompareRevNum] = useState(null);
    const [restoringRev, setRestoringRev] = useState(null);

    const compareSource = useMemo(
        () => versions.find((v) => v.revisionNumber === compareRevNum) || null,
        [compareRevNum, versions]
    );

    const diffSummary = useMemo(() => {
        if (!compareSource) return null;
        return compareTemplateConfigs(compareSource.config || {}, currentDraftConfig || {});
    }, [compareSource, currentDraftConfig]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]">
            <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <div className="flex items-center gap-2.5">
                        <History size={18} className="text-[#EA580C]" />
                        <div>
                            <h2 className="text-base font-bold text-slate-900">
                                Version History & Snapshots
                            </h2>
                            <p className="text-xs text-slate-500">
                                Published revisions are immutable. Restoring a version creates a new editable draft revision.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Create named checkpoint */}
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50 px-6 py-3">
                    <input
                        type="text"
                        value={summaryInput}
                        onChange={(e) => setSummaryInput(e.target.value)}
                        placeholder="Describe current draft checkpoint (optional)..."
                        className="min-w-[220px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#EA580C]"
                    />
                    <button
                        type="button"
                        onClick={async () => {
                            await onCreateCheckpoint?.(summaryInput.trim());
                            setSummaryInput("");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
                    >
                        <BookmarkPlus size={14} />
                        Save Named Version
                    </button>
                </div>

                <div className="grid min-h-0 flex-1 grid-cols-1 divide-y divide-slate-200 md:grid-cols-12 md:divide-x md:divide-y-0">
                    {/* Left: Revision timeline */}
                    <div className="overflow-y-auto p-4 md:col-span-7">
                        {loading ? (
                            <div className="flex items-center justify-center py-12 text-xs text-slate-500">
                                <Loader2 size={16} className="mr-2 animate-spin text-[#EA580C]" />
                                Loading version history...
                            </div>
                        ) : versions.length === 0 ? (
                            <p className="py-12 text-center text-xs text-slate-400">
                                No saved revisions recorded yet.
                            </p>
                        ) : (
                            <div className="space-y-2.5">
                                {versions.map((rev) => {
                                    const isLivePublished =
                                        rev.kind === "published" &&
                                        rev.revisionNumber === publishedRevision;
                                    const isSelectedCompare = compareRevNum === rev.revisionNumber;

                                    return (
                                        <div
                                            key={rev._id || rev.revisionNumber}
                                            className={`rounded-xl border p-3.5 transition ${
                                                isSelectedCompare
                                                    ? "border-[#EA580C] bg-orange-50/30"
                                                    : "border-slate-200 bg-white hover:border-slate-300"
                                            }`}
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                                                        Rev #{rev.revisionNumber}
                                                    </span>
                                                    {rev.kind === "published" && (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                                            <Lock size={10} />
                                                            {isLivePublished ? "Live Published" : "Published (Immutable)"}
                                                        </span>
                                                    )}
                                                    {rev.kind === "restore" && (
                                                        <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                                                            Restored Draft
                                                        </span>
                                                    )}
                                                    {rev.versionLabel && (
                                                        <span className="text-[11px] font-semibold text-slate-500">
                                                            v{rev.versionLabel}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-[11px] text-slate-400">
                                                    {rev.createdAt
                                                        ? new Date(rev.createdAt).toLocaleString()
                                                        : ""}
                                                </span>
                                            </div>

                                            <p className="mt-1.5 text-xs font-medium text-slate-800">
                                                {rev.summary || "Template revision snapshot"}
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-slate-500">
                                                By {rev.authorName || "Admin"}
                                            </p>

                                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => onPreviewRevision?.(rev)}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                                                >
                                                    <Eye size={12} />
                                                    Preview
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setCompareRevNum(rev.revisionNumber)}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                                                >
                                                    <GitCompare size={12} />
                                                    Compare vs Draft
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={restoringRev === rev.revisionNumber}
                                                    onClick={async () => {
                                                        setRestoringRev(rev.revisionNumber);
                                                        await onRestoreVersion?.(rev.revisionNumber);
                                                        setRestoringRev(null);
                                                    }}
                                                    className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-[#EA580C] hover:bg-orange-100 disabled:opacity-50"
                                                >
                                                    <RotateCcw size={12} />
                                                    {restoringRev === rev.revisionNumber
                                                        ? "Restoring..."
                                                        : "Restore as New Draft"}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Right: Structural diff inspector */}
                    <div className="overflow-y-auto bg-slate-50/70 p-4 md:col-span-5">
                        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                            <GitCompare size={13} className="text-[#EA580C]" />
                            Comparison vs Current Draft
                        </h3>

                        {!compareSource ? (
                            <p className="mt-4 text-xs text-slate-500">
                                Click <strong>Compare vs Draft</strong> on any revision to inspect structural page, component, and theme changes.
                            </p>
                        ) : !diffSummary?.hasChanges ? (
                            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
                                No structural differences between <strong>Rev #{compareSource.revisionNumber}</strong> and the current working draft.
                            </div>
                        ) : (
                            <div className="mt-4 space-y-3 text-xs">
                                <p className="font-semibold text-slate-800">
                                    Rev #{compareSource.revisionNumber} → Current Draft
                                </p>

                                {diffSummary.pagesAdded.length > 0 && (
                                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                                        <p className="font-bold text-emerald-800">Pages Added in Draft</p>
                                        <ul className="mt-1 list-disc pl-4 text-emerald-700">
                                            {diffSummary.pagesAdded.map((p) => (
                                                <li key={p.id}>
                                                    {p.name} ({p.slug})
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {diffSummary.pagesRemoved.length > 0 && (
                                    <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                                        <p className="font-bold text-red-800">Pages Removed Since Rev #{compareSource.revisionNumber}</p>
                                        <ul className="mt-1 list-disc pl-4 text-red-700">
                                            {diffSummary.pagesRemoved.map((p) => (
                                                <li key={p.id}>
                                                    {p.name} ({p.slug})
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {diffSummary.pagesModified.length > 0 && (
                                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                                        <p className="font-bold text-amber-900">Modified Pages</p>
                                        <ul className="mt-1 space-y-1 text-amber-800">
                                            {diffSummary.pagesModified.map((p) => (
                                                <li key={p.id}>
                                                    <strong>{p.name}</strong> ({p.slug}) — sections{" "}
                                                    {p.sectionDelta >= 0 ? `+${p.sectionDelta}` : p.sectionDelta}, elements{" "}
                                                    {p.elementDelta >= 0 ? `+${p.elementDelta}` : p.elementDelta}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {diffSummary.globalChanges.length > 0 && (
                                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                                        <p className="font-bold text-slate-800">Global Changes</p>
                                        <ul className="mt-1 list-disc pl-4 text-slate-600">
                                            {diffSummary.globalChanges.map((item) => (
                                                <li key={item}>{item}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
