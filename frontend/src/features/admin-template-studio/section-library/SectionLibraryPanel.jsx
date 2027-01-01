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
        <div className="flex h-full min-h-0 flex-col">
            {canSaveCurrentSection && (
                <form
                    onSubmit={handleSave}
                    className="space-y-2 border-b border-slate-200 bg-orange-50/40 p-2.5"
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
                            className="min-w-0 flex-1 rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#EA580C]"
                        />
                        <button
                            type="submit"
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#EA580C] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-orange-700"
                        >
                            <BookmarkPlus size={12} />
                            Save
                        </button>
                    </div>
                </form>
            )}

            <div className="border-b border-slate-100 p-2.5">
                <div className="relative">
                    <Search
                        size={13}
                        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search saved sections..."
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs outline-none focus:border-[#EA580C] focus:bg-white"
                    />
                </div>
            </div>

            <div className="studio-canvas-scroll min-h-0 flex-1 space-y-2 overflow-y-auto p-2.5">
                {filtered.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                        <p className="font-medium text-slate-500">No saved sections yet</p>
                        <p className="mt-1 text-[11px]">
                            Select any section on the canvas and save it here to reuse across pages or templates.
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
