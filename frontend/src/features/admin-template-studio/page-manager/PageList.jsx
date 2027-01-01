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
        <div className="space-y-2.5">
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

            {creating ? (
                <form
                    onSubmit={handleCreate}
                    className="space-y-2 rounded-xl border border-orange-200 bg-orange-50/40 p-2.5"
                >
                    <input
                        type="text"
                        required
                        autoFocus
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Page name (e.g. Pricing)"
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#EA580C]"
                    />
                    <input
                        type="text"
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        placeholder="URL slug (e.g. /pricing)"
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#EA580C]"
                    />
                    <div className="flex justify-end gap-1.5">
                        <button
                            type="button"
                            onClick={() => setCreating(false)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="rounded-lg bg-[#EA580C] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-orange-700"
                        >
                            Create Page
                        </button>
                    </div>
                </form>
            ) : (
                <button
                    type="button"
                    onClick={() => setCreating(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 py-2 text-xs font-semibold text-slate-600 transition hover:border-[#EA580C] hover:bg-orange-50/40 hover:text-[#EA580C]"
                >
                    <Plus size={14} />
                    Add New Page
                </button>
            )}
        </div>
    );
}
