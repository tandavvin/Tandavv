// src/features/admin-template-studio/components/StudioHeader.jsx

import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    ClipboardList,
    Eye,
    Globe,
    History,
    LayoutGrid,
    Loader2,
    Save,
    ShieldCheck,
} from "lucide-react";
import StudioToolbar from "./StudioToolbar";

const STATUS_BADGE = {
    published: "bg-emerald-50 text-emerald-700",
    unpublished: "bg-slate-100 text-slate-700",
    archived: "bg-red-50 text-red-700",
    draft: "bg-amber-50 text-amber-700",
};

export default function StudioHeader({ studio, onBack }) {
    const {
        templateMeta,
        studioConfig,
        selectedPageId,
        selectNode,
        viewport,
        setViewport,
        canUndo,
        canRedo,
        undo,
        redo,
        saving,
        saveState,
        publishing,
        dirty,
        statusMessage,
        saveDraft,
        runValidation,
        fetchVersions,
        fetchAuditLogs,
        togglePublish,
        setIsVersionsOpen,
        setIsAuditOpen,
        setIsPreviewOpen,
        setIsMultiPageOverviewOpen,
    } = studio;

    const statusKey =
        templateMeta.status ||
        (templateMeta.isActive === false
            ? "archived"
            : templateMeta.isPublished
              ? "published"
              : "draft");

    return (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                    <ArrowLeft size={14} />
                    Studio
                </button>

                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <h1 className="truncate text-sm font-bold text-slate-900">
                            {templateMeta.name}
                        </h1>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            v{templateMeta.version || "1.0.0"}
                        </span>
                        <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                                STATUS_BADGE[statusKey] || STATUS_BADGE.draft
                            }`}
                        >
                            {statusKey}
                            {templateMeta.publishedRevision
                                ? ` · Pub #${templateMeta.publishedRevision}`
                                : ""}
                        </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                        Draft Rev #{templateMeta.draftRevision || 1} · /{templateMeta.slug || "template"}
                    </p>
                </div>
            </div>

            <StudioToolbar
                pages={studioConfig.pages}
                selectedPageId={selectedPageId}
                onSelectPage={(pid) => selectNode(`page:${pid}`)}
                viewport={viewport}
                onChangeViewport={setViewport}
                canUndo={canUndo}
                canRedo={canRedo}
                onUndo={undo}
                onRedo={redo}
            />

            <div className="flex flex-wrap items-center gap-1.5">
                {saveState === "failed" ? (
                    <button
                        type="button"
                        onClick={() => saveDraft()}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                    >
                        <AlertCircle size={12} />
                        Save failed · Retry
                    </button>
                ) : saveState === "saving" ? (
                    <span className="hidden items-center gap-1 text-[11px] font-medium text-slate-500 md:inline-flex">
                        <Loader2 size={12} className="animate-spin text-[#EA580C]" />
                        Saving...
                    </span>
                ) : dirty ? (
                    <span className="hidden items-center gap-1 text-[11px] font-semibold text-amber-600 md:inline-flex">
                        Unsaved changes
                    </span>
                ) : statusMessage ? (
                    <span className="hidden items-center gap-1 text-[11px] font-medium text-emerald-600 md:inline-flex">
                        <CheckCircle2 size={12} />
                        {statusMessage}
                    </span>
                ) : (
                    <span className="hidden items-center gap-1 text-[11px] font-medium text-emerald-600 md:inline-flex">
                        <CheckCircle2 size={12} />
                        Saved
                    </span>
                )}

                <button
                    type="button"
                    title="Multi-page website overview"
                    onClick={() => setIsMultiPageOverviewOpen?.(true)}
                    className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 xl:inline-flex"
                >
                    <LayoutGrid size={13} />
                    {(studioConfig.pages || []).length} Pages
                </button>

                <button
                    type="button"
                    title="Protected Draft Preview"
                    onClick={() => setIsPreviewOpen?.(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                    <Eye size={13} />
                    Preview
                </button>

                <button
                    type="button"
                    title="Version History & Compare"
                    onClick={() => {
                        setIsVersionsOpen?.(true);
                        fetchVersions?.();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                    <History size={13} />
                    History
                </button>

                <button
                    type="button"
                    title="Audit Log"
                    onClick={() => {
                        setIsAuditOpen?.(true);
                        fetchAuditLogs?.();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                    <ClipboardList size={13} />
                </button>

                <button
                    type="button"
                    title="Validate Template Structure"
                    onClick={() => runValidation?.({ openPanel: true })}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                    <ShieldCheck size={13} />
                    Validate
                </button>

                <button
                    type="button"
                    disabled={saving || statusKey === "archived"}
                    onClick={() => saveDraft()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                    {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                    {dirty ? "Save*" : "Save"}
                </button>

                {statusKey !== "archived" && (
                    <button
                        type="button"
                        disabled={publishing}
                        onClick={() => togglePublish(!templateMeta.isPublished)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-orange-700 disabled:opacity-60"
                    >
                        {publishing ? (
                            <Loader2 size={13} className="animate-spin" />
                        ) : (
                            <Globe size={13} />
                        )}
                        {templateMeta.isPublished ? "Unpublish" : "Publish"}
                    </button>
                )}
            </div>
        </header>
    );
}
