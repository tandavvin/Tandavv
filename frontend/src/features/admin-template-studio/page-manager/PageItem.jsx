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
    Pencil,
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
            className={`rounded-xl border p-2 transition-all ${
                isActive
                    ? "border-orange-300 bg-orange-50/70 shadow-sm"
                    : "border-gray-200 bg-white hover:border-orange-200"
            }`}
        >
            {editing ? (
                <form onSubmit={commitRename} className="space-y-1.5 p-1">
                    <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        placeholder="Page name"
                        autoFocus
                        className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-orange-500"
                    />
                    {!page.isHomePage && (
                        <input
                            type="text"
                            value={draftSlug}
                            onChange={(e) => setDraftSlug(e.target.value)}
                            placeholder="/slug"
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] text-gray-600 outline-none focus:border-orange-500"
                        />
                    )}
                    <div className="flex justify-end gap-1">
                        <button
                            type="button"
                            onClick={() => setEditing(false)}
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                        >
                            <X size={13} />
                        </button>
                        <button
                            type="submit"
                            className="rounded-lg bg-orange-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-orange-700"
                        >
                            <Check size={13} />
                        </button>
                    </div>
                </form>
            ) : (
                <>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => onSelect?.(page.id)}
                            aria-pressed={isActive}
                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 p-1 text-left"
                        >
                            <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                    isActive
                                        ? "bg-orange-100 text-orange-600"
                                        : "bg-gray-100 text-gray-500"
                                }`}
                            >
                                {page.isHomePage ? (
                                    <Home size={17} />
                                ) : (
                                    <FileText size={17} />
                                )}
                            </div>

                            <div className="min-w-0 flex-1">
                                <p
                                    className={`truncate text-xs font-semibold ${
                                        isActive ? "text-orange-700" : "text-gray-800"
                                    }`}
                                >
                                    {page.name}
                                    {page.isHomePage && (
                                        <span className="ml-1 text-[9px] font-medium text-gray-400">
                                            (Homepage)
                                        </span>
                                    )}
                                </p>
                                <div className="mt-0.5 flex items-center gap-1.5">
                                    <span className="truncate text-[10px] text-gray-400">
                                        {page.slug}
                                    </span>
                                    {hiddenInNav && (
                                        <span className="rounded bg-gray-100 px-1 py-0.5 text-[9px] font-medium text-gray-500">
                                            Hidden
                                        </span>
                                    )}
                                </div>
                            </div>

                            {isActive && (
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-600 text-white">
                                    <Check size={13} />
                                </span>
                            )}
                        </button>

                        <div className="flex shrink-0 items-center gap-0.5">
                            <button
                                type="button"
                                title="Rename / Edit URL"
                                onClick={() => {
                                    setDraftName(page.name || "");
                                    setDraftSlug(page.slug || "/");
                                    setEditing(true);
                                }}
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-100 hover:text-orange-600"
                            >
                                <Pencil size={13} />
                            </button>

                            {!page.isHomePage && (
                                <button
                                    type="button"
                                    title="Delete page"
                                    onClick={() => onDelete?.(page.id)}
                                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-100 hover:text-red-600"
                                >
                                    <Trash2 size={13} />
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 border-t border-gray-100 px-1 pt-1.5 text-[10px]">
                        <div className="flex items-center gap-0.5">
                            <button
                                type="button"
                                disabled={isFirst}
                                title="Move page up"
                                onClick={() => onMove?.(page.id, "up")}
                                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30"
                            >
                                <ArrowUp size={11} />
                            </button>
                            <button
                                type="button"
                                disabled={isLast}
                                title="Move page down"
                                onClick={() => onMove?.(page.id, "down")}
                                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30"
                            >
                                <ArrowDown size={11} />
                            </button>
                            <button
                                type="button"
                                title={hiddenInNav ? "Show in navigation" : "Hide from navigation"}
                                onClick={() => onToggleNav?.(page.id)}
                                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-800"
                            >
                                {hiddenInNav ? <EyeOff size={11} /> : <Eye size={11} />}
                            </button>
                            <button
                                type="button"
                                title="Duplicate page"
                                onClick={() => onDuplicate?.(page.id)}
                                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-800"
                            >
                                <Copy size={11} />
                            </button>
                            <button
                                type="button"
                                title="Preview page fullscreen"
                                onClick={() => onPreview?.(page.id)}
                                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-800"
                            >
                                <ExternalLink size={11} />
                            </button>
                        </div>

                        <div className="flex items-center gap-1">
                            {!page.isHomePage && (
                                <button
                                    type="button"
                                    onClick={() => onSetHomepage?.(page.id)}
                                    className="rounded px-1.5 py-0.5 font-semibold text-gray-500 hover:bg-orange-50 hover:text-orange-600"
                                >
                                    Set Home
                                </button>
                            )}
                            <button
                                type="button"
                                title="Open in Navigator"
                                onClick={() => onOpenNavigator?.(page.id)}
                                className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-semibold text-gray-500 hover:bg-orange-50 hover:text-orange-600"
                            >
                                <Layers3 size={11} />
                                Layers
                            </button>
                            <button
                                type="button"
                                title="Page settings & SEO"
                                onClick={() => onOpenSettings?.(page.id)}
                                className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-semibold text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                            >
                                <Settings2 size={11} />
                                SEO
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
