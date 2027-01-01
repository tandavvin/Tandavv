// src/features/admin-template-studio/section-library/SectionLibraryPanel.jsx

import { useState } from "react";
import { BookmarkPlus, Search } from "lucide-react";
import SectionLibraryItem from "./SectionLibraryItem";

export default function SectionLibraryPanel({
    sections = [],
    canSaveCurrentSection,
    currentSectionLabel,
    sidebarTheme = "light",
    onSaveCurrentSection,
    onInsertSection,
    onRenameSection,
    onDuplicateSection,
    onDeleteSection,
}) {
    const [query, setQuery] = useState("");
    const [customName, setCustomName] = useState("");
    const [activeCategory, setActiveCategory] = useState("All");
    const isDark = sidebarTheme === "dark";

    const categories = ["All", ...new Set(sections.map((s) => s.category || "Reusable"))];
    const q = query.trim().toLowerCase();

    const filtered = sections.filter((s) => {
        if (activeCategory !== "All" && (s.category || "Reusable") !== activeCategory) {
            return false;
        }
        if (!q) return true;
        return (
            s.name?.toLowerCase().includes(q) ||
            s.category?.toLowerCase().includes(q) ||
            s.sectionType?.toLowerCase().includes(q)
        );
    });

    const handleSave = (e) => {
        e.preventDefault();
        onSaveCurrentSection?.(customName.trim() || currentSectionLabel || "Saved Section");
        setCustomName("");
    };

    return (
        <div className="animate-fadeIn flex h-full min-h-0 flex-col">
            <div className="space-y-2.5 p-3 pb-2.5">
                {canSaveCurrentSection && (
                    <form
                        onSubmit={handleSave}
                        className={`space-y-2 rounded-lg border p-2.5 ${
                            isDark
                                ? "border-[#EA580C]/40 bg-[#EA580C]/10"
                                : "border-orange-200 bg-orange-50/50"
                        }`}
                    >
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">
                            Save Selected Section
                        </p>
                        <div className="flex gap-1.5">
                            <input
                                type="text"
                                value={customName}
                                onChange={(e) => setCustomName(e.target.value)}
                                placeholder={currentSectionLabel || "Section name"}
                                className={`min-w-0 flex-1 rounded-md border px-2 py-1 text-xs outline-none ${
                                    isDark
                                        ? "border-neutral-700 bg-neutral-900 text-white"
                                        : "border-orange-200 bg-white text-gray-900"
                                }`}
                            />
                            <button
                                type="submit"
                                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md bg-[#EA580C] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-orange-700"
                            >
                                <BookmarkPlus size={12} />
                                Save
                            </button>
                        </div>
                    </form>
                )}

                <div className="relative">
                    <Search
                        size={12}
                        className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 ${
                            isDark ? "text-neutral-500" : "text-gray-400"
                        }`}
                    />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search saved sections..."
                        className={`w-full rounded-lg border py-1.5 pl-7 pr-2.5 text-xs outline-none transition ${
                            isDark
                                ? "border-neutral-700 bg-neutral-900 text-neutral-100 placeholder:text-neutral-500 focus:border-[#EA580C]"
                                : "border-gray-200 bg-gray-50 text-gray-900 placeholder:text-gray-400 focus:border-[#EA580C] focus:bg-white"
                        }`}
                    />
                </div>

                {categories.length > 1 && (
                    <div className="flex flex-wrap gap-1">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setActiveCategory(cat)}
                                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                    activeCategory === cat
                                        ? "bg-[#EA580C] text-white"
                                        : isDark
                                        ? "bg-neutral-800 text-neutral-400"
                                        : "bg-gray-100 text-gray-600"
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div
                className={`min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 pb-4 [scrollbar-width:thin] ${
                    isDark
                        ? "[scrollbar-color:#404040_transparent]"
                        : "[scrollbar-color:#d1d5db_transparent]"
                }`}
            >
                {filtered.length === 0 ? (
                    <div
                        className={`rounded-lg border border-dashed p-5 text-center text-xs ${
                            isDark
                                ? "border-neutral-800 text-neutral-400"
                                : "border-gray-200 text-gray-400"
                        }`}
                    >
                        <p className="font-semibold">No saved sections yet</p>
                        <p className="mt-1 text-[11px] leading-4">
                            Right-click or select any section to save and reuse it across pages.
                        </p>
                    </div>
                ) : (
                    filtered.map((entry) => (
                        <SectionLibraryItem
                            key={entry.id}
                            entry={entry}
                            sidebarTheme={sidebarTheme}
                            onInsert={onInsertSection}
                            onRename={onRenameSection}
                            onDuplicate={onDuplicateSection}
                            onDelete={onDeleteSection}
                        />
                    ))
                )}
            </div>
        </div>
    );
}
