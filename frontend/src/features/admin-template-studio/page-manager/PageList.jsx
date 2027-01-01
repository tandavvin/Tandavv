// src/features/admin-template-studio/page-manager/PageList.jsx

import { useState } from "react";
import { Plus } from "lucide-react";
import PageItem from "./PageItem";

export default function PageList({
    pages = [],
    selectedPageId,
    onSelectPage,
    onAddPage,
    onRenamePage,
    onUpdatePageSlug,
    onDuplicatePage,
    onDeletePage,
    onSetHomepage,
    onReorderPage,
    onTogglePageNav,
    onOpenSettings,
    onOpenNavigator,
    onPreviewPage,
}) {
    const [creating, setCreating] = useState(false);
    const [name, setName] = useState("");
    const [slug, setSlug] = useState("");

    const handleCreate = (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        const ok = onAddPage?.({
            name: name.trim(),
            slug: slug.trim() || `/${name.trim().toLowerCase().replace(/\s+/g, "-")}`,
        });
        if (ok) {
            setName("");
            setSlug("");
            setCreating(false);
        }
    };

    return (
        <div className="space-y-4">
            {creating ? (
                <form
                    onSubmit={handleCreate}
                    className="space-y-2.5 rounded-xl border border-orange-200 bg-orange-50/50 p-3"
                >
                    <input
                        type="text"
                        required
                        autoFocus
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Page name (e.g. Pricing)"
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-500"
                    />
                    <input
                        type="text"
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        placeholder="URL slug (e.g. /pricing)"
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-500"
                    />
                    <div className="flex justify-end gap-1.5">
                        <button
                            type="button"
                            onClick={() => setCreating(false)}
                            className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="rounded-lg bg-orange-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-orange-700"
                        >
                            Create Page
                        </button>
                    </div>
                </form>
            ) : (
                <button
                    type="button"
                    onClick={() => setCreating(true)}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-700"
                >
                    <Plus size={16} />
                    Add New Page
                </button>
            )}

            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Your Pages
                </span>
                <span className="rounded-md bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-500">
                    {pages.length} {pages.length === 1 ? "Page" : "Pages"}
                </span>
            </div>

            <div className="space-y-2">
                {pages.map((page, index) => (
                    <PageItem
                        key={page.id}
                        page={page}
                        isActive={page.id === selectedPageId}
                        isFirst={index === 0}
                        isLast={index === pages.length - 1}
                        onSelect={onSelectPage}
                        onRename={onRenamePage}
                        onUpdateSlug={onUpdatePageSlug}
                        onDuplicate={onDuplicatePage}
                        onDelete={onDeletePage}
                        onSetHomepage={onSetHomepage}
                        onMove={onReorderPage}
                        onToggleNav={onTogglePageNav}
                        onOpenSettings={onOpenSettings}
                        onOpenNavigator={onOpenNavigator}
                        onPreview={onPreviewPage}
                    />
                ))}
            </div>
        </div>
    );
}
