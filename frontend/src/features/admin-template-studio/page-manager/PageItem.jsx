// src/features/admin-template-studio/page-manager/PageItem.jsx

import { useState } from "react";
import {
    Home,
    FileText,
    ArrowUp,
    ArrowDown,
    Copy,
    Trash2,
    Eye,
    EyeOff,
    Settings2,
    ExternalLink,
    Layers3,
    Check,
    X,
} from "lucide-react";

export default function PageItem({
    page,
    isActive,
    isFirst,
    isLast,
    onSelect,
    onRename,
    onUpdateSlug,
    onDuplicate,
    onDelete,
    onSetHomepage,
    onMove,
    onToggleNav,
    onOpenSettings,
    onOpenNavigator,
    onPreview,
}) {
    const [editing, setEditing] = useState(false);
    const [draftName, setDraftName] = useState(page.name || "");
    const [draftSlug, setDraftSlug] = useState(page.slug || "/");

    const commitRename = (e) => {
        e.preventDefault();
        if (draftName.trim()) {
            onRename?.(page.id, draftName.trim());
        }
        if (!page.isHomePage && draftSlug.trim() && draftSlug.trim() !== page.slug) {
            onUpdateSlug?.(page.id, draftSlug.trim());
        }
        setEditing(false);
    };

    const hiddenInNav = page.showInNav === false;

    return (
        <div
            className={`group rounded-xl border p-2.5 transition ${
                isActive
                    ? "border-orange-300 bg-orange-50/70 shadow-2xs"
                    : "border-slate-200 bg-white hover:border-slate-300"
            }`}
        >
            {editing ? (
                <form onSubmit={commitRename} className="space-y-1.5">
                    <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        placeholder="Page name"
                        autoFocus
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold outline-none focus:border-[#EA580C]"
                    />
                    {!page.isHomePage && (
                        <input
                            type="text"
                            value={draftSlug}
                            onChange={(e) => setDraftSlug(e.target.value)}
                            placeholder="/slug"
                            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600 outline-none focus:border-[#EA580C]"
                        />
                    )}
                    <div className="flex justify-end gap-1">
                        <button
                            type="button"
                            onClick={() => setEditing(false)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100"
                        >
                            <X size={12} />
                        </button>
                        <button
                            type="submit"
                            className="rounded bg-[#EA580C] px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-orange-700"
                        >
                            <Check size={12} />
                        </button>
                    </div>
                </form>
            ) : (
                <>
                    <div className="flex items-start justify-between gap-2">
                        <button
                            type="button"
                            onClick={() => onSelect?.(page.id)}
                            onDoubleClick={() => {
                                setDraftName(page.name || "");
                                setDraftSlug(page.slug || "/");
                                setEditing(true);
                            }}
                            className="flex min-w-0 flex-1 items-start gap-2 text-left"
                        >
                            {page.isHomePage ? (
                                <Home
                                    size={14}
                                    className={`mt-0.5 shrink-0 ${
                                        isActive ? "text-[#EA580C]" : "text-slate-500"
                                    }`}
                                />
                            ) : (
                                <FileText
                                    size={14}
                                    className={`mt-0.5 shrink-0 ${
                                        isActive ? "text-[#EA580C]" : "text-slate-400"
                                    }`}
                                />
                            )}
                            <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                    <span
                                        className={`truncate text-xs font-bold ${
                                            isActive ? "text-slate-900" : "text-slate-700"
                                        }`}
                                    >
                                        {page.name}
                                    </span>
                                    {page.isHomePage && (
                                        <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#EA580C]">
                                            Home
                                        </span>
                                    )}
                                    {hiddenInNav && (
                                        <span
                                            title="Hidden from navigation"
                                            className="rounded bg-slate-100 px-1 py-0.5 text-[9px] font-medium text-slate-500"
                                        >
                                            Hidden
                                        </span>
                                    )}
                                </div>
                                <p className="truncate text-[11px] font-medium text-slate-400">
                                    {page.slug}
                                </p>
                            </div>
                        </button>

                        <div className="flex items-center gap-0.5">
                            <button
                                type="button"
                                title="Inspect page layers in Navigator"
                                onClick={() => onOpenNavigator?.(page.id)}
                                className="rounded p-1 text-slate-400 hover:bg-orange-50 hover:text-[#EA580C]"
                            >
                                <Layers3 size={13} />
                            </button>
                            <button
                                type="button"
                                title="Page settings & SEO"
                                onClick={() => onOpenSettings?.(page.id)}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                            >
                                <Settings2 size={13} />
                            </button>
                        </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 pt-1.5 text-[10px]">
                        <div className="flex items-center gap-0.5">
                            <button
                                type="button"
                                disabled={isFirst}
                                title="Move page up"
                                onClick={() => onMove?.(page.id, "up")}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30"
                            >
                                <ArrowUp size={11} />
                            </button>
                            <button
                                type="button"
                                disabled={isLast}
                                title="Move page down"
                                onClick={() => onMove?.(page.id, "down")}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30"
                            >
                                <ArrowDown size={11} />
                            </button>
                            <button
                                type="button"
                                title={hiddenInNav ? "Show in navigation" : "Hide from navigation"}
                                onClick={() => onToggleNav?.(page.id)}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                            >
                                {hiddenInNav ? <EyeOff size={11} /> : <Eye size={11} />}
                            </button>
                            <button
                                type="button"
                                title="Duplicate page"
                                onClick={() => onDuplicate?.(page.id)}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                            >
                                <Copy size={11} />
                            </button>
                            <button
                                type="button"
                                title="Preview page fullscreen"
                                onClick={() => onPreview?.(page.id)}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                            >
                                <ExternalLink size={11} />
                            </button>
                        </div>

                        <div className="flex items-center gap-1">
                            {!page.isHomePage && (
                                <button
                                    type="button"
                                    onClick={() => onSetHomepage?.(page.id)}
                                    className="rounded px-1.5 py-0.5 font-semibold text-slate-500 hover:bg-orange-50 hover:text-[#EA580C]"
                                >
                                    Set Home
                                </button>
                            )}
                            <button
                                type="button"
                                title="Rename / Edit URL"
                                onClick={() => {
                                    setDraftName(page.name || "");
                                    setDraftSlug(page.slug || "/");
                                    setEditing(true);
                                }}
                                className="rounded px-1.5 py-0.5 font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                                Edit
                            </button>
                            {!page.isHomePage && (
                                <button
                                    type="button"
                                    title="Delete page"
                                    onClick={() => onDelete?.(page.id)}
                                    className="rounded p-1 text-red-400 hover:bg-red-50 hover:text-red-600"
                                >
                                    <Trash2 size={11} />
                                </button>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
