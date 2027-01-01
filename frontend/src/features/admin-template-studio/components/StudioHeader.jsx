// src/features/admin-template-studio/components/StudioHeader.jsx

import { ArrowLeft, Save, Globe, Loader2, CheckCircle2, LayoutGrid } from "lucide-react";
import StudioToolbar from "./StudioToolbar";

export default function StudioHeader({
    studio,
    onBack,
}) {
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
        publishing,
        dirty,
        statusMessage,
        saveDraft,
        togglePublish,
        setIsMultiPageOverviewOpen,
    } = studio;

    return (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5">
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
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                templateMeta.isPublished
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                            }`}
                        >
                            {templateMeta.isPublished ? "Published" : "Draft"}
                        </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                        Admin Template Studio · /{templateMeta.slug || "template"}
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

            <div className="flex items-center gap-2">
                {statusMessage && (
                    <span className="hidden items-center gap-1 text-xs font-medium text-emerald-600 md:inline-flex">
                        <CheckCircle2 size={13} />
                        {statusMessage}
                    </span>
                )}

                <button
                    type="button"
                    title="Multi-page website overview"
                    onClick={() => setIsMultiPageOverviewOpen?.(true)}
                    className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 lg:inline-flex"
                >
                    <LayoutGrid size={13} />
                    {(studioConfig.pages || []).length} Pages
                </button>

                <button
                    type="button"
                    disabled={saving}
                    onClick={saveDraft}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                >
                    {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                    {dirty ? "Save Draft*" : "Save Draft"}
                </button>

                <button
                    type="button"
                    disabled={publishing}
                    onClick={() => togglePublish(!templateMeta.isPublished)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-orange-700 disabled:opacity-60"
                >
                    {publishing ? (
                        <Loader2 size={13} className="animate-spin" />
                    ) : (
                        <Globe size={13} />
                    )}
                    {templateMeta.isPublished ? "Unpublish" : "Publish"}
                </button>
            </div>
        </header>
    );
}
