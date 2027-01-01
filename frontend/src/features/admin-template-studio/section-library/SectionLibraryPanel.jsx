// src/features/admin-template-studio/section-library/SectionLibraryPanel.jsx

import { useState } from "react";
import { BookmarkPlus, Search } from "lucide-react";
import SectionLibraryItem from "./SectionLibraryItem";

export default function SectionLibraryPanel({
    sections = [],
    canSaveCurrentSection,
    currentSectionLabel,
    onSaveCurrentSection,
    onInsertSection,
    onDeleteSection,
}) {
    const [query, setQuery] = useState("");
    const [customName, setCustomName] = useState("");

    const q = query.trim().toLowerCase();
    const filtered = sections.filter(
        (s) =>
            !q ||
            s.name?.toLowerCase().includes(q) ||
            s.category?.toLowerCase().includes(q) ||
            s.sectionType?.toLowerCase().includes(q)
    );

    const handleSave = (e) => {
        e.preventDefault();
        onSaveCurrentSection?.(customName.trim() || currentSectionLabel || "Saved Section");
        setCustomName("");
    };

    return (
        <div className="animate-fadeIn flex h-full min-h-0 flex-col">
            <div className="space-y-3 p-4 pb-3">
                <div>
                    <h3 className="text-sm font-bold text-gray-900">
                        Section Library
                    </h3>
                    <p className="mt-0.5 text-[11px] text-gray-400">
                        Reuse saved sections across any page or template.
                    </p>
                </div>

                {canSaveCurrentSection && (
                    <form
                        onSubmit={handleSave}
                        className="space-y-2 rounded-xl border border-orange-200 bg-orange-50/50 p-3"
                    >
                        <p className="text-[10px] font-bold uppercase tracking-wider text-orange-600">
                            Save Selected Section
                        </p>
                        <div className="flex gap-1.5">
                            <input
                                type="text"
                                value={customName}
                                onChange={(e) => setCustomName(e.target.value)}
                                placeholder={currentSectionLabel || "Section name"}
                                className="min-w-0 flex-1 rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-orange-500"
                            />
                            <button
                                type="submit"
                                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-orange-700"
                            >
                                <BookmarkPlus size={12} />
                                Save
                            </button>
                        </div>
                    </form>
                )}

                <div className="relative">
                    <Search
                        size={13}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search saved sections..."
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-8 pr-3 text-xs outline-none transition focus:border-orange-500 focus:bg-white"
                    />
                </div>

                <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Saved Sections
                    </span>
                    <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-500">
                        {sections.length} Saved
                    </span>
                </div>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 pb-4 [scrollbar-width:thin] [scrollbar-color:#d1d5db_transparent]">
                {filtered.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/70 p-5 text-center text-xs text-gray-400">
                        <p className="font-semibold text-gray-600">No saved sections yet</p>
                        <p className="mt-1 text-[11px] leading-4">
                            Select any section on the canvas and save it here to reuse across pages.
                        </p>
                    </div>
                ) : (
                    filtered.map((entry) => (
                        <SectionLibraryItem
                            key={entry.id}
                            entry={entry}
                            onInsert={onInsertSection}
                            onDelete={onDeleteSection}
                        />
                    ))
                )}
            </div>
        </div>
    );
}
